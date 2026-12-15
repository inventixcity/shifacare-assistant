import { eq } from "drizzle-orm";
import { db, appointments, doctors, users } from "@/db";
import { verifyPass } from "@/lib/pass";
import { VerifyCard, type VerifyInfo } from "./verify-card";
import { clinicParts, fmtClinicDate, fmtDayLong } from "@/lib/clinic/time";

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
  let info: VerifyInfo | null = null;

  if (/^[0-9a-f-]{36}$/i.test(id) && verifyPass(id, t)) {
    const [r] = await db
      .select({
        id: appointments.id,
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
      const p = clinicParts(r.startAt);
      const end = clinicParts(new Date(r.startAt.getTime() + 30 * 60000));
      const parts = r.patient.split(" ");
      const name = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
      info = { name, doctor: r.doctor, speciality: r.speciality, date: `${fmtDayLong(p.date)} ${p.date.slice(0, 4)}`, time: `${p.time} - ${end.time}`, ref: r.id.slice(0, 8).toUpperCase() };
      state = r.status === "BOOKED" ? "ok" : "cancelled";
    }
  }

  return <VerifyCard state={state} info={info} clinicDate={fmtClinicDate()} />;
}
