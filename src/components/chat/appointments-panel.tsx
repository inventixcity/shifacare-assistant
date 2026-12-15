"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, ChevronDown } from "lucide-react";
import { fmtClinicDate, fmtTime } from "@/lib/clinic/time";
import { PassButton } from "./pass-button";
import { Highlight } from "@/components/ui/highlight";
import type { AppointmentDTO } from "@/lib/contracts";

const EASE = [0.22, 1, 0.36, 1] as const;
const TZ = { timeZone: "Asia/Karachi" } as const;
const prompt = (text: string) => window.dispatchEvent(new CustomEvent("sc:prompt", { detail: text }));
const initials = (n: string) =>
  n.replace(/^Dr\.?\s*/i, "").split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

function parts(iso: string) {
  const d = new Date(iso);
  return {
    dow: d.toLocaleDateString("en-GB", { ...TZ, weekday: "short" }),
    longDow: d.toLocaleDateString("en-GB", { ...TZ, weekday: "long" }),
    day: d.toLocaleDateString("en-GB", { ...TZ, day: "numeric" }),
    mon: d.toLocaleDateString("en-GB", { ...TZ, month: "short" }),
    full: d.toLocaleDateString("en-GB", { ...TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    time: fmtTime(d),
  };
}

export function AppointmentsPanel({ refreshKey, initial }: { refreshKey: number; initial?: AppointmentDTO[] }) {
  const [items, setItems] = useState<AppointmentDTO[] | null>(initial ?? null);
  const [changed, setChanged] = useState<Map<string, string>>(new Map()); // id -> old startAt
  const [showPast, setShowPast] = useState(false);
  const prev = useRef<Map<string, { start: string; status: string }>>(
    new Map((initial ?? []).map((a) => [a.id, { start: a.startAt, status: a.status }])),
  );
  const first = useRef(true);

  const [tick, setTick] = useState(0);
  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    window.addEventListener("sc:appointments-refresh", bump);
    window.addEventListener("focus", bump);
    return () => {
      window.removeEventListener("sc:appointments-refresh", bump);
      window.removeEventListener("focus", bump);
    };
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      if (initial) return;
    }
    let off = false;
    fetch("/api/me/appointments")
      .then((r) => (r.ok ? r.json() : []))
      .then((list: AppointmentDTO[]) => {
        if (off) return;
        const ch = new Map<string, string>();
        for (const a of list) {
          const p = prev.current.get(a.id);
          if (p && (p.start !== a.startAt || p.status !== a.status)) ch.set(a.id, p.start);
        }
        prev.current = new Map(list.map((a) => [a.id, { start: a.startAt, status: a.status }]));
        setItems(list);
        if (ch.size) {
          setChanged(ch);
          setTimeout(() => !off && setChanged(new Map()), 4500);
        }
      })
      .catch(() => !off && setItems((x) => x ?? []));
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey, tick]);

  const now = Date.now();
  const booked = (items ?? []).filter((a) => a.status === "BOOKED");
  const upcoming = booked.filter((a) => new Date(a.startAt).getTime() >= now - 3600_000).sort((a, b) => a.startAt.localeCompare(b.startAt));
  const past = (items ?? []).filter((a) => !upcoming.includes(a)).sort((a, b) => b.startAt.localeCompare(a.startAt));
  const [next, ...others] = upcoming;

  return (
    <section className="rounded-[28px] border border-line bg-surface p-5 shadow-[0_8px_30px_rgba(15,34,51,0.06)]">
      <div className="mb-4 flex items-baseline justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <CalendarDays className="size-4 text-primary" /> My appointments
          {items && <span className="font-normal text-ink-muted">({upcoming.length})</span>}
        </h2>
        <span className="font-mono text-[10px] text-ink-muted">{fmtClinicDate()}</span>
      </div>

      {items === null ? (
        <div className="h-40 animate-pulse rounded-2xl bg-surface-2" />
      ) : upcoming.length === 0 ? (
        <div className="rounded-2xl bg-bg px-4 py-8 text-center">
          <p className="text-sm text-ink-soft">You have no upcoming appointments.</p>
          <button
            onClick={() => prompt("I want to book an appointment")}
            className="mt-2 text-sm font-semibold text-primary underline-offset-4 transition-colors hover:text-coral-deep hover:underline"
          >
            Book an appointment
          </button>
        </div>
      ) : (
        <>
          {next && <Hero a={next} oldStart={changed.get(next.id)} />}
          {others.length > 0 && (
            <ul className="mt-3 space-y-1">
              <AnimatePresence initial={false}>
                {others.map((a) => (
                  <Row key={a.id} a={a} oldStart={changed.get(a.id)} />
                ))}
              </AnimatePresence>
            </ul>
          )}
        </>
      )}

      {past.length > 0 && (
        <div className="mt-4 border-t border-line pt-3">
          <button
            onClick={() => setShowPast((v) => !v)}
            className="flex w-full items-center justify-between text-xs font-medium text-ink-muted transition-colors hover:text-ink"
          >
            Past &amp; cancelled ({past.length})
            <ChevronDown className={`size-4 transition-transform duration-300 ${showPast ? "rotate-180" : ""}`} />
          </button>
          <AnimatePresence initial={false}>
            {showPast && (
              <motion.ul
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.35, ease: EASE }}
                className="mt-2 space-y-1.5 overflow-hidden"
              >
                {past.map((a) => {
                  const p = parts(a.startAt);
                  return (
                    <li key={a.id} className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                      <span className="line-through">
                        {a.doctorName} · {p.dow} {p.day} {p.mon}, {p.time}
                      </span>
                      <span className={a.status === "CANCELLED" ? "text-danger" : ""}>
                        {a.status === "CANCELLED" ? "Cancelled" : "Past"}
                      </span>
                    </li>
                  );
                })}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}

function When({ a, oldStart, big }: { a: AppointmentDTO; oldStart?: string; big?: boolean }) {
  const p = parts(a.startAt);
  const old = oldStart && oldStart !== a.startAt ? parts(oldStart) : null;
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.div
        key={a.startAt}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.5, ease: EASE }}
      >
        {old && (
          <div className="text-xs text-ink-muted line-through">
            {old.dow} {old.day} {old.mon}, {old.time}
          </div>
        )}
        {big ? (
          <div className={`text-3xl font-bold leading-tight text-ink`}>
            {old ? <Highlight tone="mint">{p.time}</Highlight> : p.time}
          </div>
        ) : (
          <div className="text-sm font-semibold text-ink">
            {old ? (
              <Highlight tone="mint">
                {p.dow} {p.day} {p.mon}, {p.time}
              </Highlight>
            ) : (
              <>
                {p.dow} {p.day} {p.mon}, {p.time}
              </>
            )}
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

function Hero({ a, oldStart }: { a: AppointmentDTO; oldStart?: string }) {
  const p = parts(a.startAt);
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="rounded-2xl bg-bg p-4"
    >
      <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">Next appointment</div>
      <div className="mt-2 flex gap-4">
        <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-primary py-2 text-white">
          <span className="text-[11px] uppercase tracking-wide opacity-80">{p.dow}</span>
          <span className="text-3xl font-bold leading-none">{p.day}</span>
          <span className="text-[11px] opacity-80">{p.mon}</span>
        </div>
        <div className="min-w-0 flex-1">
          <When a={a} oldStart={oldStart} big />
          <div className="mt-0.5 text-xs text-ink-soft">{p.full}</div>
          <div className="mt-2 flex items-center gap-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-mint/20 text-[10px] font-bold text-mint-deep">
              {initials(a.doctorName)}
            </span>
            <div className="min-w-0 leading-tight">
              <div className="truncate text-sm font-semibold text-ink">{a.doctorName}</div>
              <div className="text-xs text-ink-muted">{a.speciality}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-3 flex gap-5 border-t border-line pt-3 text-xs font-semibold">
        <button
          onClick={() => prompt(`Move my appointment with ${a.doctorName}`)}
          className="text-primary underline-offset-4 transition-colors hover:text-coral-deep hover:underline"
        >
          Reschedule
        </button>
        <button
          onClick={() => prompt(`Cancel my appointment with ${a.doctorName}`)}
          className="text-ink-muted underline-offset-4 transition-colors hover:text-danger hover:underline"
        >
          Cancel
        </button>
        <PassButton id={a.id} className="ml-auto text-ink-muted" />
      </div>
    </motion.div>
  );
}

function Row({ a, oldStart }: { a: AppointmentDTO; oldStart?: string }) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45, ease: EASE }}
      className="flex items-center gap-3 rounded-xl px-2 py-2.5"
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-mint/20 text-[11px] font-bold text-mint-deep">
        {initials(a.doctorName)}
      </span>
      <div className="min-w-0 flex-1">
        <When a={a} oldStart={oldStart} />
        <div className="truncate text-xs text-ink-muted">
          {a.doctorName} · {a.speciality}
        </div>
      </div>
      <button
        onClick={() => prompt(`Move my appointment with ${a.doctorName}`)}
        className="shrink-0 text-xs font-semibold text-primary transition-colors hover:text-coral-deep"
      >
        Move
      </button>
    </motion.li>
  );
}
