import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AppHeader } from "@/components/shell/app-header";
import { getDoctorAppointments } from "@/lib/clinic/engine";
import { DoctorSchedule } from "@/components/reception/doctor-schedule";

export const dynamic = "force-dynamic";

export default async function DoctorPage() {
  const user = await getSession();
  if (!user || user.role !== "DOCTOR") redirect("/login");
  const initial = user.doctorId ? await getDoctorAppointments(user.doctorId) : [];
  return (
    <div className="min-h-screen bg-bg text-ink">
      <AppHeader user={user} />
      <DoctorSchedule doctorName={user.name} initial={initial} />
    </div>
  );
}
