import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { db, chatMessages } from "@/db";
import { getPatientAppointments } from "@/lib/clinic/engine";
import { AppHeader } from "@/components/shell/app-header";
import { PatientWorkspace } from "@/components/chat/patient-workspace";
import type { Card, ChatMessageDTO } from "@/lib/contracts";

export const dynamic = "force-dynamic";

export default async function PatientPage() {
  const user = await getSession();
  if (!user || user.role !== "PATIENT") redirect("/login");

  const [appointments, rows] = await Promise.all([
    getPatientAppointments(user.id).catch(() => []),
    db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.userId, user.id))
      .orderBy(desc(chatMessages.createdAt))
      .limit(40)
      .catch(() => []),
  ]);
  const history: ChatMessageDTO[] = rows.reverse().map((r) => ({
    id: r.id,
    role: r.role,
    content: r.content,
    card: (r.card as Card | null) ?? null,
    createdAt: r.createdAt.toISOString(),
  }));

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-ink">
      <AppHeader user={user} />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-3 py-4 sm:px-6">
        <PatientWorkspace
          firstName={user.name.split(" ")[0]}
          initialAppointments={appointments}
          initialHistory={history}
        />
      </main>
    </div>
  );
}
