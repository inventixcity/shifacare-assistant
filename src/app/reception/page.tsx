import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AppHeader } from "@/components/shell/app-header";
import { getDoctors } from "@/lib/clinic/engine";
import { ReceptionDashboard } from "@/components/reception/reception-dashboard";

export const dynamic = "force-dynamic";

export default async function ReceptionPage() {
  const user = await getSession();
  if (!user || user.role !== "RECEPTION") redirect("/login");
  const doctors = await getDoctors();
  return (
    <div className="min-h-screen bg-bg text-ink">
      <AppHeader user={user} />
      <ReceptionDashboard doctors={doctors} />
    </div>
  );
}
