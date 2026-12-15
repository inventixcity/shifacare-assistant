"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Highlight } from "@/components/ui/highlight";

type State = "free" | "booked" | "past";
type Slot = { startAt: string; label: string; state: State };
type Day = { date: string; dayLabel: string; slots: Slot[] };
type Data = { doctor: { id: string; name: string; speciality: string }; days: Day[] };

const EASE = [0.22, 1, 0.36, 1] as const;
const DOCTORS = [
  { id: "nadia", short: "Dr. Nadia", role: "GP", full: "Dr. Nadia Rehman" },
  { id: "kashif", short: "Dr. Kashif", role: "Dentist", full: "Dr. Kashif Mir" },
  { id: "amna", short: "Dr. Amna", role: "Paediatrics", full: "Dr. Amna Farooq" },
];

export function AvailabilityPeek({
  onPick,
  refreshKey = 0,
  className = "",
}: {
  onPick?: (text: string) => void;
  refreshKey?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [doctorId, setDoctorId] = useState("nadia");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  const [dayDate, setDayDate] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const from = process.env.NEXT_PUBLIC_CLINIC_TODAY ?? "";
      const q = new URLSearchParams({ doctorId, days: "6" });
      if (/^\d{4}-\d{2}-\d{2}$/.test(from)) q.set("from", from);
      const res = await fetch(`/api/availability?${q}`, { cache: "no-store" });
      if (!res.ok) throw new Error();
      setData((await res.json()) as Data);
      setError(false);
    } catch {
      setError(true);
    }
  }, [doctorId]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);
  useEffect(() => {
    const t = setInterval(() => void load(), 15000);
    return () => clearInterval(t);
  }, [load]);

  const ready = data && data.doctor.id === doctorId ? data : null;
  const day = useMemo(() => {
    if (!ready) return null;
    return ready.days.find((d) => d.date === dayDate) ?? ready.days.find((d) => d.slots.some((s) => s.state === "free")) ?? ready.days[0] ?? null;
  }, [ready, dayDate]);
  const doc = DOCTORS.find((d) => d.id === doctorId)!;
  const freeCount = day?.slots.filter((s) => s.state === "free").length ?? 0;

  return (
    <section className={`rounded-[28px] border border-line bg-surface p-6 shadow-[0_8px_30px_rgba(15,34,51,0.06)] ${className}`}>
      <div className="flex items-baseline justify-between">
        <h3 className="text-base font-semibold text-ink">Live schedule</h3>
        <span className="flex items-center gap-1.5 text-[11px] text-ink-muted">
          <motion.span
            className="size-1.5 rounded-full bg-mint"
            animate={reduce ? undefined : { opacity: [0.35, 1, 0.35], scale: [0.85, 1.15, 0.85] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          />
          updating live
        </span>
      </div>

      <div className="relative mt-4 flex border-b border-line">
        {DOCTORS.map((d) => {
          const on = d.id === doctorId;
          return (
            <button key={d.id} type="button" onClick={() => { setDoctorId(d.id); setDayDate(null); }} className="relative flex-1 pb-2.5 text-left">
              <span className={`block text-[13px] font-semibold transition-colors ${on ? "text-ink" : "text-ink-muted"}`}>{d.short}</span>
              <span className="block text-[11px] text-ink-muted">{d.role}</span>
              {on && (
                <motion.span
                  layoutId="avail-doc-underline"
                  className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-primary"
                  transition={{ type: "spring", stiffness: 380, damping: 36 }}
                />
              )}
            </button>
          );
        })}
      </div>

      {error && !ready ? (
        <p className="py-10 text-center text-xs text-ink-muted">Schedule unavailable right now.</p>
      ) : !ready || !day ? (
        <div className="mt-4 space-y-2 animate-pulse">
          <div className="h-12 rounded-2xl bg-surface-2" />
          {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-5 rounded-full bg-surface-2" />)}
        </div>
      ) : (
        <>
          <div className="mt-4 flex gap-1">
            {ready.days.map((d) => {
              const on = d.date === day.date;
              const [wd, dn] = d.dayLabel.split(" ");
              return (
                <button key={d.date} type="button" onClick={() => setDayDate(d.date)} className="relative flex-1 rounded-2xl py-2 text-center">
                  {on && (
                    <motion.span
                      layoutId="avail-day-hl"
                      className="absolute inset-0 rounded-2xl bg-primary"
                      transition={{ type: "spring", stiffness: 380, damping: 36 }}
                    />
                  )}
                  <span className={`relative block text-[10px] font-medium uppercase tracking-wide ${on ? "text-white/80" : "text-ink-muted"}`}>{wd.slice(0, 3)}</span>
                  <span className={`relative block text-sm font-semibold ${on ? "text-white" : "text-ink"}`}>{dn}</span>
                </button>
              );
            })}
          </div>

          <div className="relative mt-4 min-h-[120px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${doctorId}-${day.date}`}
                initial={reduce ? false : { opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? undefined : { opacity: 0, x: -14 }}
                transition={{ duration: 0.28, ease: EASE }}
              >
                <div className="relative max-h-[300px] overflow-y-auto pr-1">
                  <span className="absolute bottom-2 left-[42px] top-2 w-px bg-line" />
                  <ul className="space-y-1">
                    {day.slots.map((s, i) => {
                      const time = s.label.split(", ")[1];
                      const free = s.state === "free";
                      const [wd, dn, mn] = day.dayLabel.split(" ");
                      return (
                        <li key={s.startAt} className="flex h-7 items-center gap-3">
                          <span className={`w-9 shrink-0 text-right text-xs tabular-nums ${s.state === "past" ? "text-ink-muted/50" : "text-ink-soft"}`}>{time}</span>
                          <motion.button
                            type="button"
                            disabled={!free}
                            aria-label={`${s.label} — ${s.state}`}
                            title={`${s.label} — ${s.state}`}
                            onClick={() => onPick?.(`Book ${doc.full} on ${wd} ${dn} ${mn} at ${time}`)}
                            initial={reduce ? false : { width: "0%", opacity: 0 }}
                            animate={{ width: free ? "58%" : s.state === "booked" ? "78%" : "40%", opacity: 1 }}
                            whileHover={free && !reduce ? { width: "100%" } : undefined}
                            transition={{ duration: 0.45, delay: i * 0.025, ease: EASE }}
                            className={`group relative h-5 overflow-hidden rounded-full text-left text-[11px] font-medium ${
                              free
                                ? "cursor-pointer bg-mint/25 text-mint-deep hover:bg-mint hover:text-white"
                                : s.state === "booked"
                                  ? "cursor-default bg-[repeating-linear-gradient(135deg,rgba(15,34,51,0.07)_0_4px,transparent_4px_8px)] text-ink-muted"
                                  : "cursor-default bg-surface-2 text-ink-muted/50"
                            }`}
                          >
                            <span className="absolute inset-y-0 left-3 flex items-center whitespace-nowrap">
                              {free ? <span className="opacity-0 transition-opacity duration-200 group-hover:opacity-100">Book {time} →</span> : s.state === "booked" ? "Booked" : ""}
                            </span>
                          </motion.button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
                <p className="mt-3 text-xs text-ink-soft">
                  <Highlight tone="mint">{freeCount}</Highlight> of {day.slots.length} free on {day.dayLabel}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </>
      )}
    </section>
  );
}
