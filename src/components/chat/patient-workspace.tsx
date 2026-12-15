"use client";
import { useState } from "react";
import type { AppointmentDTO, ChatMessageDTO } from "@/lib/contracts";
import { Chat } from "./chat";
import { AppointmentsPanel } from "./appointments-panel";
import { AvailabilityPeek } from "@/components/availability";

export function PatientWorkspace({
  firstName,
  initialAppointments,
  initialHistory,
}: {
  firstName: string;
  initialAppointments: AppointmentDTO[];
  initialHistory: ChatMessageDTO[];
}) {
  const [refreshKey, setRefreshKey] = useState(0);
  return (
    <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-[1fr_340px]">
      <div id="assistant" className="order-2 min-h-0 scroll-mt-28 lg:order-1">
        <Chat firstName={firstName} initialHistory={initialHistory} onAppointmentsChanged={() => setRefreshKey((k) => k + 1)} />
      </div>
      <aside id="appointments" className="scroll-mt-28 order-1 flex flex-col gap-4 lg:order-2 lg:sticky lg:top-4 lg:self-start">
        <AppointmentsPanel refreshKey={refreshKey} initial={initialAppointments} />
        <AvailabilityPeek
          className="hidden lg:block"
          refreshKey={refreshKey}
          onPick={(text) => window.dispatchEvent(new CustomEvent("sc:prompt", { detail: text }))}
        />
      </aside>
    </div>
  );
}
