import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AppHeader } from "@/components/shell/app-header";
import { PatientWorkspace } from "@/components/chat/patient-workspace";

export const dynamic = "force-dynamic";

export default async function PatientPage() {
  const user = await getSession();
  if (!user || user.role !== "PATIENT") redirect("/login");
  return (
    <div className="flex min-h-dvh flex-col bg-bg text-ink">
      <AppHeader user={user} />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-3 py-4 sm:px-6">
        <PatientWorkspace firstName={user.name.split(" ")[0]} />
      </main>
    </div>
  );
}
