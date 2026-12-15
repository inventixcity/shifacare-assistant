import { authErrorResponse, requireUser } from "@/lib/auth";
import { freeSlots, getDoctor, nextWorkingDays } from "@/lib/clinic/engine";
import { CLINIC_TODAY, clinicNow, fmtDayLong, fmtShort, toInstant } from "@/lib/clinic/time";

export const dynamic = "force-dynamic";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(req: Request) {
  try {
    await requireUser();
    const url = new URL(req.url);
    const doctorId = url.searchParams.get("doctorId") ?? "";
    const fromParam = url.searchParams.get("from");
    const from = fromParam && DATE_RE.test(fromParam) ? fromParam : CLINIC_TODAY;
    const days = Math.min(10, Math.max(1, Number(url.searchParams.get("days")) || 6));

    const doc = await getDoctor(doctorId);
    if (!doc) return Response.json({ error: "Unknown doctor" }, { status: 404 });

    const dates = await nextWorkingDays(doctorId, from, days);
    const now = clinicNow().getTime();
    const result = await Promise.all(
      dates.map(async (date) => {
        const free = new Set((await freeSlots(doctorId, date)).map((d) => d.getTime()));
        const slots: { startAt: string; label: string; state: "free" | "booked" | "past" }[] = [];
        for (let m = doc.startMin; m <= doc.endMin - 30; m += 30) {
          const hh = String(Math.floor(m / 60)).padStart(2, "0");
          const mm = String(m % 60).padStart(2, "0");
          const s = toInstant(date, `${hh}:${mm}`);
          const t = s.getTime();
          const state = free.has(t) ? "free" : t < now ? "past" : "booked";
          slots.push({ startAt: s.toISOString(), label: fmtShort(s), state });
        }
        return { date, dayLabel: fmtDayLong(date), slots };
      }),
    );
    return Response.json({
      doctor: { id: doc.id, name: doc.name, speciality: doc.speciality },
      days: result,
    });
  } catch (e) {
    return authErrorResponse(e);
  }
}
