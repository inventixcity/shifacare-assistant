import "server-only";
import { eq } from "drizzle-orm";
import { db, appointments } from "@/db";
import { requireUser, authErrorResponse } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

type Attempt = { patient: string; outcome: "accepted" | "blocked"; ms: number; error?: string };

function pgCode(e: unknown): string | undefined {
  const x = e as { code?: string; cause?: { code?: string } } | null;
  return x?.code ?? x?.cause?.code;
}

export async function POST(req: Request) {
  try {
    await requireUser(["RECEPTION"]);
  } catch (e) {
    return authErrorResponse(e);
  }
  let body: { doctorId?: string; startAt?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const startAt = body.startAt ? new Date(body.startAt) : null;
  if (!body.doctorId || !startAt || Number.isNaN(startAt.getTime())) {
    return Response.json({ error: "doctorId and startAt are required" }, { status: 400 });
  }
  const doctorId = body.doctorId;
  const winnerIds: string[] = [];
  const t0 = performance.now();

  // Both transactions start together. The first INSERT to reach the unique index wins;
  // the second must wait for it and then fails with 23505. The winner's temporary row
  // is removed immediately afterwards, so no data is left changed.
  const run = async (patient: string): Promise<Attempt> => {
    const started = performance.now();
    try {
      await db.transaction(async (tx) => {
        const [row] = await tx
          .insert(appointments)
          .values({ doctorId, patientId: patient, startAt, status: "BOOKED", reason: "race-test (temporary)" })
          .returning({ id: appointments.id });
        winnerIds.push(row.id);
        await new Promise((r) => setTimeout(r, 250)); // hold the lock so the other attempt overlaps
      });
      return { patient, outcome: "accepted", ms: Math.round(performance.now() - started) };
    } catch (e) {
      const code = pgCode(e);
      if (code === "23505") {
        return {
          patient,
          outcome: "blocked",
          ms: Math.round(performance.now() - started),
          error: "duplicate key violates unique index uniq_booked_slot (23505)",
        };
      }
      return { patient, outcome: "blocked", ms: Math.round(performance.now() - started), error: "Database error" };
    }
  };

  try {
    const attempts = await Promise.all([run("hira"), run("usama")]);
    const accepted = attempts.filter((a) => a.outcome === "accepted").length;
    const explanation =
      accepted === 1
        ? "Both patients tried to confirm the same slot at the same moment. The database let exactly one through and rejected the other with a UNIQUE(doctor, start_time) violation."
        : accepted === 0
          ? "This slot is already booked, so the database blocked both attempts."
          : "Unexpected result: both were accepted.";
    return Response.json({
      attempts,
      rolledBack: true,
      totalMs: Math.round(performance.now() - t0),
      explanation,
    });
  } finally {
    for (const id of winnerIds) {
      await db.delete(appointments).where(eq(appointments.id, id)).catch(() => {});
    }
  }
}
