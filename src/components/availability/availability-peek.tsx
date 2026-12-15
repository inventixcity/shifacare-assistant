"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { CalendarClock } from "lucide-react";

type State = "free" | "booked" | "past";
type Slot = { startAt: string; label: string; state: State };
type Day = { date: string; dayLabel: string; slots: Slot[] };
type Data = { doctor: { id: string; name: string; speciality: string }; days: Day[] };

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
  const [doctorId, setDoctorId] = useState("nadia");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  const [changed, setChanged] = useState<Set<string>>(new Set());
  const prev = useRef<Map<string, State>>(new Map());
  const reduce = useReducedMotion();

  const load = useCallback(async () => {
    try {
      const from = process.env.NEXT_PUBLIC_CLINIC_TODAY ?? "";
      const q = new URLSearchParams({ doctorId, days: "6" });
      if (/^\d{4}-\d{2}-\d{2}$/.test(from)) q.set("from", from);
      const res = await fetch(`/api/availability?${q}`, { cache: "no-store" });
      if (!res.ok) throw new Error();
      const d = (await res.json()) as Data;
      const ch = new Set<string>();
      const next = new Map<string, State>();
      for (const day of d.days)
        for (const s of day.slots) {
          const k = `${d.doctor.id}|${s.startAt}`;
          next.set(k, s.state);
          const old = prev.current.get(k);
          if (old && old !== s.state) ch.add(k);
        }
      prev.current = next;
      setChanged(ch);
      setData(d);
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

  const doc = DOCTORS.find((d) => d.id === doctorId)!;

  return (
    <section className={`rounded-2xl border border-line bg-surface p-4 shadow-[0_8px_30px_rgba(15,34,51,0.06)] ${className}`}>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <CalendarClock className="size-4 text-primary" /> Live clinic schedule
        </h3>
        <span className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
          <span className="size-1.5 animate-pulse rounded-full bg-mint" /> Live
        </span>
      </div>

      <div className="mb-3 flex gap-1 rounded-xl bg-surface-2 p-1">
        {DOCTORS.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setDoctorId(d.id)}
            className={`flex-1 rounded-lg px-1.5 py-1.5 text-[11px] font-medium leading-tight transition ${
              d.id === doctorId ? "bg-surface text-ink shadow-sm" : "text-ink-muted hover:text-ink"
            }`}
          >
            {d.short}
            <span className="block text-[10px] font-normal text-ink-muted">{d.role}</span>
          </button>
        ))}
      </div>

      {error && !data ? (
        <p className="py-6 text-center text-xs text-ink-muted">Schedule unavailable right now.</p>
      ) : !data || data.doctor.id !== doctorId ? (
        <div className="grid animate-pulse grid-cols-3 gap-2 py-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-surface-2" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-x-2 gap-y-3">
          {data.days.map((day) => {
            const [wd, dd, mon] = day.dayLabel.split(" ");
            return (
              <div key={day.date}>
                <p className="mb-1 text-center text-[10px] font-medium text-ink-soft">
                  {wd.slice(0, 3)} {dd} {mon.slice(0, 3)}
                </p>
                <div className="flex flex-wrap justify-center gap-1">
                  {day.slots.map((s) => {
                    const k = `${data.doctor.id}|${s.startAt}`;
                    const time = s.label.split(", ")[1];
                    const cls =
                      s.state === "free"
                        ? "bg-mint text-white hover:bg-mint-deep cursor-pointer"
                        : s.state === "booked"
                          ? "bg-line text-ink-muted/70 cursor-not-allowed"
                          : "bg-surface-2 text-ink-muted/40 cursor-not-allowed opacity-50";
                    return (
                      <motion.button
                        key={s.startAt}
                        type="button"
                        title={`${s.label} — ${s.state}`}
                        aria-label={`${s.label} — ${s.state}`}
                        disabled={s.state !== "free"}
                        onClick={() => {
                          if (s.state !== "free") return;
                          const [, dnum, mn] = day.dayLabel.split(" ");
                          onPick?.(`Book ${doc.full} on ${day.dayLabel.split(" ")[0]} ${dnum} ${mn} at ${time}`);
                        }}
                        initial={false}
                        animate={changed.has(k) && !reduce ? { scale: [1, 1.35, 1] } : { scale: 1 }}
                        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                        className={`rounded-md px-1 py-0.5 font-mono text-[9px] leading-none transition-colors ${cls}`}
                      >
                        {time}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-3 flex items-center gap-3 border-t border-line pt-2 text-[10px] text-ink-muted">
        <span className="flex items-center gap-1"><i className="size-2 rounded-sm bg-mint" /> Free</span>
        <span className="flex items-center gap-1"><i className="size-2 rounded-sm bg-line" /> Booked</span>
        <span className="flex items-center gap-1"><i className="size-2 rounded-sm bg-surface-2 opacity-60 ring-1 ring-line" /> Past</span>
      </div>
    </section>
  );
}
