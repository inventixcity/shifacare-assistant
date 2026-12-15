import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AppHeader } from "@/components/shell/app-header";
import { DoctorSchedule } from "@/components/reception/doctor-schedule";

export const dynamic = "force-dynamic";

export default async function DoctorPage() {
  const user = await getSession();
  if (!user || user.role !== "DOCTOR") redirect("/login");
  return (
    <div className="min-h-screen bg-bg text-ink">
      <AppHeader user={user} />
      <DoctorSchedule doctorName={user.name} />
    </div>
  );
}
