"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, Stethoscope } from "lucide-react";
import { fmtClinicDate, fmtFull } from "@/lib/clinic/time";
import type { AppointmentDTO } from "@/lib/contracts";

export function AppointmentsPanel({ refreshKey }: { refreshKey: number }) {
  const [items, setItems] = useState<AppointmentDTO[] | null>(null);
  const [flash, setFlash] = useState<Set<string>>(new Set());
  const prev = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    let off = false;
    fetch("/api/me/appointments")
      .then((r) => (r.ok ? r.json() : []))
      .then((list: AppointmentDTO[]) => {
        if (off) return;
        const changed = new Set<string>();
        if (prev.current.size) {
          for (const a of list) {
            const sig = a.startAt + a.status;
            if (prev.current.get(a.id) !== sig) changed.add(a.id);
          }
        }
        prev.current = new Map(list.map((a) => [a.id, a.startAt + a.status]));
        setItems(list);
        if (changed.size) {
          setFlash(changed);
          setTimeout(() => !off && setFlash(new Set()), 2600);
        }
      })
      .catch(() => !off && setItems((x) => x ?? []));
    return () => {
      off = true;
    };
  }, [refreshKey]);

  return (
    <section className="rounded-2xl border border-line bg-surface p-4 shadow-[0_8px_30px_rgba(15,34,51,0.06)]">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <CalendarDays className="size-4 text-primary" /> My appointments
        </h2>
        <span className="rounded-full bg-surface-2 px-2 py-0.5 font-mono text-[10px] text-ink-muted">
          Clinic date: {fmtClinicDate()}
        </span>
      </div>
      {items === null ? (
        <div className="space-y-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl bg-surface-2" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="py-6 text-center text-sm text-ink-muted">No appointments yet. Ask the assistant to book one.</p>
      ) : (
        <ul className="flex gap-2 overflow-x-auto pb-1 lg:block lg:space-y-2 lg:overflow-visible">
          <AnimatePresence initial={false}>
            {items.map((a) => (
              <motion.li
                key={a.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  backgroundColor: flash.has(a.id) ? "rgba(52,179,154,0.35)" : "rgba(234,242,243,1)",
                }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="min-w-[230px] shrink-0 rounded-xl p-3 lg:min-w-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <Stethoscope className="size-3.5 text-primary" /> {a.doctorName}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      a.status === "BOOKED" ? "bg-mint/20 text-mint-deep" : "bg-danger/10 text-danger"
                    }`}
                  >
                    {a.status === "BOOKED" ? "Booked" : "Cancelled"}
                  </span>
                </div>
                <div className={`mt-1 text-xs ${a.status === "CANCELLED" ? "text-ink-muted line-through" : "text-ink-soft"}`}>
                  {fmtFull(new Date(a.startAt))}
                </div>
                <div className="text-[11px] text-ink-muted">{a.speciality}</div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </section>
  );
}
