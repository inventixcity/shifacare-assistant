"use client";

import { CalendarDays } from "lucide-react";
import { clinicParts, fmtClinicDate, fmtDayLong, fmtTime } from "@/lib/clinic/time";
import type { AppointmentDTO } from "@/lib/contracts";
import { usePoll } from "./use-poll";
import { LiveDot, StatusPill } from "./ui-bits";

export function DoctorSchedule({ doctorName }: { doctorName: string }) {
  const { data, error, flash } = usePoll<AppointmentDTO>("/api/doctor/appointments", (a) => a.id);
  const list = (data ?? [])
    .map((a) => ({ a, p: clinicParts(new Date(a.startAt)) }))
    .sort((x, y) => +new Date(x.a.startAt) - +new Date(y.a.startAt));
  const groups = new Map<string, typeof list>();
  list.forEach((x) => groups.set(x.p.date, [...(groups.get(x.p.date) ?? []), x]));

  return (
    <main id="schedule" className="scroll-mt-28 mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-ink-muted">My schedule</p>
          <h1 className="text-3xl font-semibold tracking-tight">{doctorName}</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-ink-soft">
            <CalendarDays className="size-4 text-primary" /> Clinic date: {fmtClinicDate()}
          </span>
          <LiveDot error={error} />
        </div>
      </div>

      {data && groups.size === 0 && (
        <div className="rounded-[28px] border border-line bg-surface p-10 text-center text-ink-muted">No appointments yet.</div>
      )}
      {[...groups.entries()].map(([date, items]) => (
        <section key={date} className="rounded-[28px] border border-line bg-surface p-6 shadow-[0_8px_30px_rgba(15,34,51,0.06)]">
          <h2 className="mb-3 text-lg font-semibold">{fmtDayLong(date)}</h2>
          <ul className="divide-y divide-line/60">
            {items.map(({ a }) => (
              <li key={a.id} className={`flex items-center gap-4 py-3 transition-colors duration-700 ${flash.has(a.id) ? "bg-coral/10" : ""}`}>
                <span className="w-16 rounded-full bg-primary/10 py-1 text-center font-mono text-sm text-primary-deep">{fmtTime(new Date(a.startAt))}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{a.patientName}</p>
                  <p className="truncate text-sm text-ink-muted">{a.reason ?? "General visit"}</p>
                </div>
                <StatusPill status={a.status} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
