"use client";

import { RaceTest } from "@/components/race/race-test";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RotateCcw, CalendarDays, CalendarPlus, CalendarClock, CalendarX2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addDays, clinicParts, fmtClinicDate, fmtDayLong, fmtShort, fmtTime, isoWeekday, CLINIC_TODAY } from "@/lib/clinic/time";
import type { AppointmentDTO, ChangeLogDTO, DoctorDTO } from "@/lib/contracts";
import { usePoll } from "./use-poll";
import { CountUp, Initials, LiveDot, StatusPill } from "./ui-bits";

const WEEKDAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const EASE = [0.22, 1, 0.36, 1] as const;
const card = "rounded-[28px] border border-line bg-surface shadow-[0_8px_30px_rgba(15,34,51,0.06)]";
const selectCls =
  "h-10 cursor-pointer rounded-full border border-line bg-surface px-4 text-sm text-ink outline-none transition-colors hover:bg-surface-2 focus:border-primary";
const TONES = ["primary", "mint", "coral"] as const;

function workingDays(from: string, n: number): string[] {
  const out: string[] = [];
  for (let i = 0; out.length < n && i < 30; i++) {
    const d = addDays(from, i);
    if (isoWeekday(d) <= 5) out.push(d);
  }
  return out;
}

function chipLabel(date: string) {
  const d = Number(date.split("-")[2]);
  return `${WEEKDAY_SHORT[isoWeekday(date) - 1]} ${d}`;
}

function greeting() {
  const h = Number(clinicParts(new Date()).time.slice(0, 2));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/** Segmented chip group with a sliding indicator. */
function Segmented<T extends string>({
  id, options, value, onChange,
}: {
  id: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-full border border-line bg-surface-2/60 p-1">
      {options.map((o) => (
        <button
          key={o.value || "all"}
          onClick={() => onChange(o.value)}
          className={`relative rounded-full px-3.5 py-1.5 text-sm transition-colors ${value === o.value ? "text-white" : "text-ink-soft hover:text-ink"}`}
        >
          {value === o.value && (
            <motion.span
              layoutId={`seg-${id}`}
              className="absolute inset-0 rounded-full bg-primary shadow-[0_4px_14px_rgba(29,111,184,0.28)]"
              transition={{ type: "spring", stiffness: 420, damping: 36 }}
            />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

function ActionIcon({ action }: { action: ChangeLogDTO["action"] }) {
  const map = {
    BOOKED: { Icon: CalendarPlus, cls: "bg-mint/15 text-mint-deep" },
    RESCHEDULED: { Icon: CalendarClock, cls: "bg-coral/15 text-coral-deep" },
    CANCELLED: { Icon: CalendarX2, cls: "bg-surface-2 text-ink-muted" },
  }[action];
  return (
    <span className={`absolute -left-[38px] top-0 flex size-7 items-center justify-center rounded-full ring-4 ring-surface ${map.cls}`}>
      <map.Icon className="size-3.5" />
    </span>
  );
}

function Chip({ children, tone }: { children: React.ReactNode; tone: "old" | "new" }) {
  return (
    <span
      className={`rounded-full px-2.5 py-0.5 font-mono text-xs ${tone === "old" ? "bg-surface-2 text-ink-muted line-through decoration-ink-muted/40" : "bg-coral/12 text-coral-deep"}`}
    >
      {children}
    </span>
  );
}

function ChangeItem({ c, flash }: { c: ChangeLogDTO; flash: boolean }) {
  const f = (s: string | null) => (s ? fmtShort(new Date(s)) : "");
  const who = `${c.byName} (${c.byRole === "PATIENT" ? "patient" : c.byRole.toLowerCase()})`;
  const verb = c.action === "BOOKED" ? "Booked" : c.action === "CANCELLED" ? "Cancelled" : "Rescheduled";
  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: EASE }}
      className={`relative rounded-2xl py-1 pr-2 transition-colors duration-700 ${flash ? "bg-coral/10" : ""}`}
    >
      <ActionIcon action={c.action} />
      <p className="text-sm text-ink">
        <span className="font-semibold">{verb}</span>
        {c.action === "RESCHEDULED" ? ` from ${f(c.oldStart)} to ${f(c.newStart)}` : ` ${f(c.newStart ?? c.oldStart)}`} by {who}
      </p>
      {c.action === "RESCHEDULED" && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <Chip tone="old">{f(c.oldStart)}</Chip>
          <ArrowRight className="size-3.5 text-ink-muted" />
          <Chip tone="new">{f(c.newStart)}</Chip>
        </div>
      )}
      <p className="mt-1 text-xs text-ink-muted">
        {c.patientName} · {c.doctorName} · logged {fmtTime(new Date(c.at))}
      </p>
    </motion.li>
  );
}

export function ReceptionDashboard({ doctors }: { doctors: DoctorDTO[] }) {
  const appts = usePoll<AppointmentDTO>("/api/admin/appointments", (a) => a.id);
  const changes = usePoll<ChangeLogDTO>("/api/admin/changes", (c) => c.id);

  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState("");
  const [status, setStatus] = useState("");
  const [boardDoc, setBoardDoc] = useState(doctors[0]?.id ?? "");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null);

  const days = useMemo(() => workingDays(CLINIC_TODAY, 6), []);
  const all = appts.data ?? [];
  const withDate = useMemo(() => all.map((a) => ({ a, p: clinicParts(new Date(a.startAt)) })), [all]);
  const booked = withDate.filter((x) => x.a.status === "BOOKED");

  const kpis = [
    { label: "Booked today", value: booked.filter((x) => x.p.date === CLINIC_TODAY).length, tone: "bg-coral" },
    { label: "Booked this week", value: booked.filter((x) => days.includes(x.p.date)).length, tone: "bg-primary" },
    ...doctors.map((d, i) => ({ label: d.name, value: booked.filter((x) => x.a.doctorId === d.id).length, tone: i % 2 ? "bg-primary" : "bg-mint" })),
    { label: "Cancelled", value: withDate.length - booked.length, tone: "bg-ink-muted" },
  ];
  const maxK = Math.max(1, ...kpis.map((k) => k.value));
  const docIdx = (id: string) => Math.max(0, doctors.findIndex((d) => d.id === id));

  const rows = withDate
    .filter((x) => (!doctorId || x.a.doctorId === doctorId) && (!date || x.p.date === date) && (!status || x.a.status === status))
    .sort((x, y) => +new Date(x.a.startAt) - +new Date(y.a.startAt));

  async function reset() {
    setResetting(true);
    try {
      const res = await fetch("/api/admin/reset", { method: "POST" });
      if (!res.ok) throw new Error();
      setBanner({ ok: true, text: "Demo data reset to the starting state." });
      await Promise.all([appts.refetch(), changes.refetch()]);
    } catch {
      setBanner({ ok: false, text: "Could not reset demo data. Please try again." });
    } finally {
      setResetting(false);
      setConfirmOpen(false);
      setTimeout(() => setBanner(null), 4000);
    }
  }

  const bd = doctors.find((d) => d.id === boardDoc) ?? doctors[0];
  const slots: number[] = [];
  if (bd) for (let m = bd.startMin; m < bd.endMin; m += 30) slots.push(m);
  const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const cellMap = new Map<string, AppointmentDTO>();
  booked.forEach((x) => cellMap.set(`${x.a.doctorId}|${x.p.date}|${x.p.time}`, x.a));

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <motion.header
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE }}
        className={`${card} flex flex-wrap items-center justify-between gap-5 p-6 sm:p-8`}
      >
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <LiveDot error={appts.error} />
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-ink-soft">
              <CalendarDays className="size-4 text-primary" /> Clinic date: {fmtClinicDate()}
            </span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {greeting()}, <span className="text-coral">reception</span>
          </h1>
          <p className="mt-1 text-ink-muted">Every booking, move and cancellation, the moment it happens.</p>
        </div>
        <Button
          size="lg"
          onClick={() => setConfirmOpen(true)}
          className="bg-coral text-white shadow-[0_6px_20px_rgba(255,122,89,0.35)] hover:bg-coral-deep"
        >
          <RotateCcw /> Reset demo data
        </Button>
      </motion.header>

      <AnimatePresence>
        {banner && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`rounded-full border px-5 py-3 text-sm ${banner.ok ? "border-mint/40 bg-mint/10 text-mint-deep" : "border-danger/40 bg-danger/10 text-danger"}`}
          >
            {banner.text}
          </motion.div>
        )}
      </AnimatePresence>

      <section id="overview" className="scroll-mt-28 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {kpis.map((k, i) => (
          <motion.div
            key={k.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE, delay: 0.05 * i }}
            className={`${card} p-5`}
          >
            <div className="text-4xl font-semibold tabular-nums text-ink">{appts.data ? <CountUp value={k.value} /> : "–"}</div>
            <div className="mt-1 truncate text-xs text-ink-muted">{k.label}</div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <motion.div
                className={`h-full origin-left rounded-full ${k.tone}`}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: appts.data ? k.value / maxK : 0 }}
                transition={{ duration: 0.8, ease: EASE }}
                style={{ width: "100%" }}
              />
            </div>
          </motion.div>
        ))}
      </section>

      <section className={`${card} p-6`}>
        <div className="flex flex-wrap items-center gap-3">
          <select aria-label="Doctor" className={selectCls} value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
            <option value="">All doctors</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <Segmented
            id="status"
            value={status}
            onChange={setStatus}
            options={[{ value: "", label: "All" }, { value: "BOOKED", label: "Booked" }, { value: "CANCELLED", label: "Cancelled" }]}
          />
          <Segmented
            id="date"
            value={date}
            onChange={setDate}
            options={[{ value: "", label: "All dates" }, ...days.map((d) => ({ value: d, label: chipLabel(d) }))]}
          />
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left text-sm">
            <thead>
              <tr className="font-mono text-xs uppercase tracking-wider text-ink-muted">
                {["Patient", "Doctor", "Date", "Time", "Status", "Reason"].map((h) => (
                  <th key={h} className="border-b border-line px-3 py-2.5 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ a, p }) => {
                const fl = appts.flash.has(a.id);
                return (
                  <tr key={a.id} className={`group transition-colors duration-700 hover:bg-surface-2/50 ${fl ? "bg-coral/8" : ""}`}>
                    <td className={`border-b border-l-4 border-line/60 px-3 py-3 transition-colors duration-700 ${fl ? "border-l-coral" : "border-l-transparent"}`}>
                      <div className="flex items-center gap-3">
                        <Initials name={a.patientName} tone="primary" />
                        <span className="font-medium">{a.patientName}</span>
                      </div>
                    </td>
                    <td className="border-b border-line/60 px-3 py-3">
                      <div className="flex items-center gap-3">
                        <Initials name={a.doctorName} tone={TONES[docIdx(a.doctorId) % 3]} />
                        <div className="leading-tight">
                          <div>{a.doctorName}</div>
                          <div className="text-xs text-ink-muted">{a.speciality}</div>
                        </div>
                      </div>
                    </td>
                    <td className="border-b border-line/60 px-3 py-3">{fmtDayLong(p.date)}</td>
                    <td className="border-b border-line/60 px-3 py-3 font-mono">{fmtTime(new Date(a.startAt))}</td>
                    <td className="border-b border-line/60 px-3 py-3"><StatusPill status={a.status} /></td>
                    <td className="border-b border-line/60 px-3 py-3 text-ink-soft">{a.reason ?? "—"}</td>
                  </tr>
                );
              })}
              {appts.data && rows.length === 0 && (
                <tr><td colSpan={6} className="px-3 py-12 text-center text-ink-muted">No appointments match these filters.</td></tr>
              )}
              {!appts.data && (
                <tr><td colSpan={6} className="px-3 py-12 text-center text-ink-muted">Loading…</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section id="schedule" className={`${card} scroll-mt-28 p-6`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Schedule board</h2>
            <Segmented
              id="board"
              value={bd?.id ?? ""}
              onChange={setBoardDoc}
              options={doctors.map((d) => ({ value: d.id, label: d.name.replace("Dr. ", "") }))}
            />
          </div>
          {bd && (
            <div className="overflow-x-auto">
              <div className="grid min-w-[520px] gap-1.5" style={{ gridTemplateColumns: `52px repeat(${days.length}, minmax(0,1fr))` }}>
                <div />
                {days.map((d) => (
                  <div key={d} className="pb-1 text-center font-mono text-xs uppercase tracking-wider text-ink-muted">{chipLabel(d)}</div>
                ))}
                {slots.map((m) => (
                  <Row key={m} time={hhmm(m)} days={days} bd={bd} tone={docIdx(bd.id) % 2 ? "bg-mint" : "bg-primary"} cellMap={cellMap} flash={appts.flash} />
                ))}
              </div>
            </div>
          )}
          <p className="mt-4 text-xs text-ink-muted">Filled cells are booked; dashed cells are free, so a moved appointment frees its old slot here.</p>
        </section>

        <section id="history" className={`${card} scroll-mt-28 p-6`}>
          <h2 className="mb-5 text-lg font-semibold">Change history</h2>
          <ol className="relative ml-3 max-h-[560px] space-y-5 overflow-y-auto border-l border-line pl-8 pt-1">
            {(changes.data ?? []).map((c) => (
              <ChangeItem key={c.id} c={c} flash={changes.flash.has(c.id)} />
            ))}
            {changes.data && changes.data.length === 0 && <li className="text-sm text-ink-muted">No changes yet.</li>}
          </ol>
        </section>
      </div>

      <RaceTest doctors={doctors} />

      <AnimatePresence>
        {confirmOpen && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !resetting && setConfirmOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              className={`${card} w-full max-w-md p-7`}
              initial={{ y: 14, opacity: 0, scale: 0.97 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 14, opacity: 0 }}
              transition={{ ease: EASE, duration: 0.3 }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-xl font-semibold">Reset demo data?</h3>
              <p className="mt-2 text-sm text-ink-soft">
                This deletes every appointment and change record and restores the three starting appointments.
              </p>
              <div className="mt-6 flex justify-end gap-2">
                <Button variant="secondary" size="sm" onClick={() => setConfirmOpen(false)} disabled={resetting}>Cancel</Button>
                <Button size="sm" onClick={reset} loading={resetting} className="bg-coral text-white hover:bg-coral-deep">Reset</Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

function Row({
  time, days, bd, tone, cellMap, flash,
}: {
  time: string;
  days: string[];
  bd: DoctorDTO;
  tone: string;
  cellMap: Map<string, AppointmentDTO>;
  flash: Set<string>;
}) {
  return (
    <>
      <div className="pr-2 pt-2 text-right font-mono text-xs text-ink-muted">{time}</div>
      {days.map((d) => {
        if (!bd.workDays.includes(isoWeekday(d))) return <div key={d} className="h-9 rounded-xl bg-surface-2/50" />;
        const a = cellMap.get(`${bd.id}|${d}|${time}`);
        return a ? (
          <div
            key={d}
            title={`${a.patientName} · ${a.reason ?? ""}`}
            className={`flex h-9 items-center justify-center truncate rounded-xl px-1 text-xs font-medium text-white transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_6px_16px_rgba(15,34,51,0.18)] ${
              flash.has(a.id) ? "bg-coral" : tone
            }`}
          >
            {a.patientName.split(" ")[0]}
          </div>
        ) : (
          <div key={d} className="h-9 rounded-xl border border-dashed border-line transition-transform duration-300 hover:-translate-y-0.5 hover:border-primary/50" />
        );
      })}
    </>
  );
}
