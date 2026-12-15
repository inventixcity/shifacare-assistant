"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Lock, X } from "lucide-react";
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
  const [openSlot, setOpenSlot] = useState<string | null>(null);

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
  const todayStr = process.env.NEXT_PUBLIC_CLINIC_TODAY;
  const nowIndex = useMemo(() => {
    if (!day) return -1;
    const hasPast = day.slots.some((x) => x.state === "past");
    if (!hasPast && day.date !== todayStr) return -1;
    return day.slots.findIndex((x) => x.state !== "past");
  }, [day, todayStr]);
  const stepDay = (dir: number) => {
    if (!ready || !day) return;
    const i = ready.days.findIndex((d) => d.date === day.date) + dir;
    if (i >= 0 && i < ready.days.length) { setDayDate(ready.days[i].date); setOpenSlot(null); }
  };
  const freeCount = day?.slots.filter((s) => s.state === "free").length ?? 0;

  return (
    <section tabIndex={0} onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); stepDay(1); } else if (e.key === "ArrowLeft") { e.preventDefault(); stepDay(-1); } }} className={`outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-[28px] border border-line bg-surface p-6 shadow-[0_8px_30px_rgba(15,34,51,0.06)] ${className}`}>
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
                <button key={d.date} type="button" onClick={() => { setDayDate(d.date); setOpenSlot(null); }} className="relative flex-1 rounded-2xl py-2 text-center">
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
                <div className="flex h-2 gap-[3px]" aria-hidden>
                  {day.slots.map((s, i) => (
                    <motion.span
                      key={s.startAt}
                      initial={reduce ? false : { scaleY: 0, opacity: 0 }}
                      animate={{ scaleY: 1, opacity: s.state === "past" ? 0.35 : 1 }}
                      transition={{ duration: 0.35, delay: i * 0.03, ease: EASE }}
                      className={`h-full flex-1 origin-bottom rounded-full ${s.state === "free" ? "bg-mint" : s.state === "booked" ? "bg-primary" : "bg-line"}`}
                    />
                  ))}
                </div>
                <p className="mt-2 text-xs text-ink-soft">
                  <Highlight tone="mint">{freeCount}</Highlight> of {day.slots.length} free on {day.dayLabel}
                </p>

                <div className="mt-3 max-h-[420px] overflow-y-auto pr-0.5">
                  <ul className="space-y-1.5">
                    {day.slots.map((s, i) => {
                      const time = s.label.split(", ")[1];
                      const free = s.state === "free";
                      const open = openSlot === s.startAt;
                      const sentence = `Book ${doc.full} on ${day.dayLabel} at ${time}`;
                      return (
                        <li key={s.startAt}>
                          {i === nowIndex && (
                            <div className="relative -mt-0.5 mb-1.5 flex items-center gap-2" aria-label="Now">
                              <span className="size-1.5 rounded-full bg-danger" />
                              <span className="h-px flex-1 bg-danger/60" />
                              <span className="text-[10px] font-semibold text-danger">Now</span>
                            </div>
                          )}
                          <motion.button
                            type="button"
                            disabled={!free}
                            aria-label={`${s.label} — ${s.state}`}
                            onClick={() => setOpenSlot(open ? null : s.startAt)}
                            initial={reduce ? false : { opacity: 0, scaleX: 0.6 }}
                            animate={{ opacity: 1, scaleX: 1, height: free && open ? 60 : 44 }}
                            whileHover={free && !open && !reduce ? { height: 60 } : undefined}
                            transition={{ duration: 0.35, delay: Math.min(i, 12) * 0.025, ease: EASE }}
                            style={{ originX: 0 }}
                            className={`group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl px-3.5 text-left ${
                              free
                                ? "cursor-pointer bg-mint/15 text-mint-deep hover:bg-mint/25"
                                : s.state === "booked"
                                  ? "cursor-default bg-[repeating-linear-gradient(135deg,rgba(29,111,184,0.12)_0_6px,rgba(29,111,184,0.04)_6px_12px)] text-ink-soft"
                                  : "cursor-default bg-surface-2 text-ink-muted/50"
                            }`}
                          >
                            <span className="w-10 shrink-0 text-sm font-semibold tabular-nums text-ink">{time}</span>
                            {free ? (
                              <span className="relative min-w-0 flex-1">
                                <span className="block text-xs text-mint-deep/60 transition-opacity duration-200 group-hover:opacity-0">Free</span>
                                <span className="absolute inset-y-0 left-0 flex flex-col justify-center whitespace-nowrap leading-tight opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                                  <span className="text-xs font-semibold">Book this slot</span>
                                  <span className="text-[11px] text-ink-soft">{doc.full}</span>
                                </span>
                              </span>
                            ) : s.state === "booked" ? (
                              <span className="flex items-center gap-1.5 text-xs">
                                <Lock className="size-3.5" /> Booked
                              </span>
                            ) : (
                              <span className="text-xs">Passed</span>
                            )}
                          </motion.button>
                          <AnimatePresence initial={false}>
                            {free && open && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.3, ease: EASE }}
                                className="overflow-hidden"
                              >
                                <div className="mt-1.5 flex items-center gap-2 rounded-2xl border border-line bg-surface px-3 py-2.5">
                                  <p className="min-w-0 flex-1 text-xs leading-snug text-ink">
                                    Book {doc.full} · {s.label}?
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => { onPick?.(sentence); setOpenSlot(null); }}
                                    className="shrink-0 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-deep"
                                  >
                                    Ask assistant
                                  </button>
                                  <button type="button" aria-label="Close" onClick={() => setOpenSlot(null)} className="shrink-0 rounded-lg p-1 text-ink-muted hover:text-ink">
                                    <X className="size-4" />
                                  </button>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </>
      )}
    </section>
  );
}
