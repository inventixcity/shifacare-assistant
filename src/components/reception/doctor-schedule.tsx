"use client";

import { clinicParts, fmtClinicDate, fmtDayLong, fmtTime } from "@/lib/clinic/time";
import type { AppointmentDTO } from "@/lib/contracts";
import { usePoll } from "./use-poll";
import { LiveDot, StatusPill } from "./ui-bits";

export function DoctorSchedule({ doctorName, initial }: { doctorName: string; initial: AppointmentDTO[] }) {
  const { data, error, flash } = usePoll<AppointmentDTO>("/api/doctor/appointments", (a) => a.id, 4000, initial);
  const list = (data ?? [])
    .map((a) => ({ a, p: clinicParts(new Date(a.startAt)) }))
    .sort((x, y) => +new Date(x.a.startAt) - +new Date(y.a.startAt));
  const groups = new Map<string, typeof list>();
  list.forEach((x) => groups.set(x.p.date, [...(groups.get(x.p.date) ?? []), x]));

  return (
    <main className="mx-auto w-full max-w-3xl space-y-8 px-4 py-10 sm:px-6">
      <header className="flex flex-wrap items-center gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">{doctorName}</h1>
        <LiveDot error={error} />
        <span className="text-sm text-ink-muted">Clinic date: {fmtClinicDate()}</span>
      </header>

      {data && groups.size === 0 && (
        <div className="rounded-[28px] bg-surface p-12 text-center text-ink-muted shadow-[0_8px_30px_rgba(15,34,51,0.06)]">No appointments yet.</div>
      )}
      {[...groups.entries()].map(([date, items]) => (
        <section key={date} className="rounded-[28px] bg-surface p-6 shadow-[0_8px_30px_rgba(15,34,51,0.06)] sm:p-8">
          <h2 className="mb-2 text-lg font-semibold">{fmtDayLong(date)}</h2>
          <ul>
            {items.map(({ a }) => (
              <li key={a.id} className="relative flex items-center gap-5 border-t border-line/50 py-5 first:border-t-0">
                <span
                  className={`absolute inset-y-3 -left-3 w-1 rounded-full bg-coral transition-opacity duration-1000 ${flash.has(a.id) ? "opacity-100" : "opacity-0"}`}
                />
                <span className="w-14 font-mono text-sm text-primary">{fmtTime(new Date(a.startAt))}</span>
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
