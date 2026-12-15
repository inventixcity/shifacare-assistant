import { eq } from "drizzle-orm";
import { db, appointments, doctors, users } from "@/db";
import { verifyPass } from "@/lib/pass";
import { clinicParts, fmtDayLong } from "@/lib/clinic/time";

export const dynamic = "force-dynamic";
export const metadata = { title: "Verify appointment - ShifaCare" };

export default async function VerifyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { id } = await params;
  const { t } = await searchParams;
  let state: "invalid" | "cancelled" | "ok" = "invalid";
  let info: { name: string; doctor: string; speciality: string; date: string; time: string } | null = null;

  if (/^[0-9a-f-]{36}$/i.test(id) && verifyPass(id, t)) {
    const [r] = await db
      .select({
        status: appointments.status,
        startAt: appointments.startAt,
        doctor: doctors.name,
        speciality: doctors.speciality,
        patient: users.name,
      })
      .from(appointments)
      .innerJoin(doctors, eq(doctors.id, appointments.doctorId))
      .innerJoin(users, eq(users.id, appointments.patientId))
      .where(eq(appointments.id, id))
      .limit(1);
    if (r) {
      if (r.status === "BOOKED") {
        state = "ok";
        const p = clinicParts(r.startAt);
        const end = clinicParts(new Date(r.startAt.getTime() + 30 * 60000));
        const parts = r.patient.split(" ");
        const name = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
        info = { name, doctor: r.doctor, speciality: r.speciality, date: `${fmtDayLong(p.date)} ${p.date.slice(0, 4)}`, time: `${p.time} - ${end.time}` };
      } else state = "cancelled";
    }
  }

  const ok = state === "ok";
  return (
    <main className="grid min-h-screen place-items-center bg-bg p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_8px_30px_rgba(15,34,51,0.06)]">
        <div className={`px-6 py-8 text-center text-white ${ok ? "bg-mint" : state === "cancelled" ? "bg-amber" : "bg-danger"}`}>
          <div className="mx-auto grid size-14 place-items-center rounded-full bg-white/25 text-3xl font-bold">
            {ok ? "✓" : state === "cancelled" ? "!" : "✕"}
          </div>
          <h1 className="mt-3 text-2xl font-bold">
            {ok ? "Verified appointment" : state === "cancelled" ? "This appointment was cancelled" : "This pass could not be verified"}
          </h1>
        </div>
        {info ? (
          <dl className="space-y-4 px-6 py-6">
            {[
              ["Patient", info.name],
              ["Doctor", `${info.doctor} · ${info.speciality}`],
              ["Date", info.date],
              ["Time", info.time],
              ["Status", "Booked"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">{k}</dt>
                <dd className="text-lg font-semibold text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="px-6 py-6 text-center text-sm text-ink-muted">Please check with ShifaCare reception.</p>
        )}
        <p className="border-t border-line px-6 py-3 text-center text-xs text-ink-muted">ShifaCare Family Clinic · Islamabad</p>
      </div>
    </main>
  );
}
