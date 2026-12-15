"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays } from "lucide-react";
import { fmtClinicDate, fmtTime } from "@/lib/clinic/time";
import type { AppointmentDTO } from "@/lib/contracts";

const initials = (n: string) =>
  n.replace(/^Dr\.?\s*/i, "").split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

function dayParts(iso: string) {
  const d = new Date(iso);
  const tz = { timeZone: "Asia/Karachi" } as const;
  return {
    dow: d.toLocaleDateString("en-GB", { ...tz, weekday: "short" }),
    day: d.toLocaleDateString("en-GB", { ...tz, day: "numeric" }),
    mon: d.toLocaleDateString("en-GB", { ...tz, month: "short" }),
    time: fmtTime(d),
  };
}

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
          for (const a of list) if (prev.current.get(a.id) !== a.startAt + a.status) changed.add(a.id);
        }
        prev.current = new Map(list.map((a) => [a.id, a.startAt + a.status]));
        setItems(list);
        if (changed.size) {
          setFlash(changed);
          setTimeout(() => !off && setFlash(new Set()), 2800);
        }
      })
      .catch(() => !off && setItems((x) => x ?? []));
    return () => {
      off = true;
    };
  }, [refreshKey]);

  return (
    <section className="rounded-[28px] border border-line bg-surface p-4 shadow-[0_8px_30px_rgba(15,34,51,0.06)]">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <CalendarDays className="size-4 text-primary" /> My appointments
        </h2>
        <span className="flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 font-mono text-[10px] text-ink-soft">
          <span className="size-1.5 rounded-full bg-coral" /> {fmtClinicDate()}
        </span>
      </div>
      {items === null ? (
        <div className="space-y-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-[72px] animate-pulse rounded-2xl bg-surface-2" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="py-6 text-center text-sm text-ink-muted">No appointments yet. Ask the assistant to book one.</p>
      ) : (
        <ul className="-mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1 lg:mx-0 lg:block lg:space-y-2.5 lg:overflow-visible lg:px-0">
          <AnimatePresence initial={false}>
            {items.map((a) => {
              const p = dayParts(a.startAt);
              const hot = flash.has(a.id);
              const cancelled = a.status === "CANCELLED";
              return (
                <motion.li
                  key={a.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0, scale: hot ? [1, 1.03, 1] : 1 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="relative min-w-[250px] shrink-0 overflow-hidden rounded-2xl border border-line bg-bg p-3 lg:min-w-0"
                >
                  <AnimatePresence>
                    {hot && (
                      <motion.span
                        initial={{ opacity: 0.55 }}
                        animate={{ opacity: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 2.6, ease: "easeOut" }}
                        className="pointer-events-none absolute inset-0 bg-coral"
                      />
                    )}
                  </AnimatePresence>
                  <div className="relative flex items-center gap-3">
                    <div
                      className={`flex w-12 shrink-0 flex-col items-center rounded-xl py-1.5 ${
                        cancelled ? "bg-surface-2 text-ink-muted" : "bg-primary text-white"
                      }`}
                    >
                      <span className="text-[10px] uppercase tracking-wide opacity-80">{p.dow}</span>
                      <span className="text-lg font-bold leading-none">{p.day}</span>
                      <span className="text-[10px] opacity-80">{p.mon}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-mint/20 text-[10px] font-bold text-mint-deep">
                          {initials(a.doctorName)}
                        </span>
                        <span className="truncate text-sm font-semibold text-ink">{a.doctorName}</span>
                      </div>
                      <div className={`mt-1 text-xs ${cancelled ? "text-ink-muted line-through" : "text-ink-soft"}`}>
                        {p.time} · {a.speciality}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        cancelled ? "bg-danger/10 text-danger" : "bg-mint/20 text-mint-deep"
                      }`}
                    >
                      {cancelled ? "Cancelled" : "Booked"}
                    </span>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </section>
  );
}
