import { NextResponse } from "next/server";
import { authErrorResponse, requireUser } from "@/lib/auth";
import { bookAppointment, checkSlot, getAllAppointments, nearestFreeSlots } from "@/lib/clinic/engine";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await requireUser(["RECEPTION"]);
    const sp = new URL(req.url).searchParams;
    const status = sp.get("status");
    const items = await getAllAppointments({
      doctorId: sp.get("doctorId") || undefined,
      date: sp.get("date") || undefined,
      status: status === "BOOKED" || status === "CANCELLED" ? status : undefined,
    });
    return NextResponse.json(items, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return authErrorResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser(["RECEPTION"]);
    const b = (await req.json().catch(() => null)) as {
      patientId?: string; doctorId?: string; date?: string; time?: string; reason?: string;
    } | null;
    if (!b?.patientId || !b.doctorId || !b.date || !b.time)
      return NextResponse.json({ error: "Patient, doctor, date and time are required." }, { status: 400 });
    const around = new Date(`${b.date}T${b.time}:00+05:00`);
    const taken = async () =>
      NextResponse.json(
        {
          error: "That slot is already booked.",
          options: await nearestFreeSlots({ doctorId: b.doctorId!, around, count: 3 }).catch(() => []),
        },
        { status: 409 },
      );
    const chk = await checkSlot({ doctorId: b.doctorId, date: b.date, time: b.time });
    if (!chk.ok) return chk.code === "TAKEN" ? taken() : NextResponse.json({ error: chk.message }, { status: 400 });
    const res = await bookAppointment({
      patientId: b.patientId,
      doctorId: b.doctorId,
      startAt: chk.startAt,
      reason: b.reason?.trim() || null,
      by: { userId: user.id, role: user.role },
    });
    if (!res.ok) return res.code === "TAKEN" ? taken() : NextResponse.json({ error: res.message }, { status: 400 });
    return NextResponse.json(res.appointment, { status: 201 });
  } catch (e) {
    return authErrorResponse(e);
  }
}
