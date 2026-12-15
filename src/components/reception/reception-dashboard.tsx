"use client";

import { RaceTest } from "@/components/race/race-test";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RotateCcw, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addDays, clinicParts, fmtClinicDate, fmtDayLong, fmtShort, fmtTime, isoWeekday, CLINIC_TODAY } from "@/lib/clinic/time";
import type { AppointmentDTO, ChangeLogDTO, DoctorDTO } from "@/lib/contracts";
import { usePoll } from "./use-poll";
import { LiveDot, StatusPill } from "./ui-bits";

const WEEKDAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const card = "rounded-2xl border border-line bg-surface shadow-[0_8px_30px_rgba(15,34,51,0.06)]";
const selectCls =
  "h-10 rounded-xl border border-line bg-surface px-3 text-sm text-ink outline-none focus:border-primary";

function workingDays(from: string, n: number): string[] {
  const out: string[] = [];
  for (let i = 0; out.length < n && i < 30; i++) {
    const d = addDays(from, i);
    if (isoWeekday(d) <= 5) out.push(d);
  }
  return out;
}

function chipLabel(date: string) {
  const [, m, d] = date.split("-").map(Number);
  return `${WEEKDAY_SHORT[isoWeekday(date) - 1]} ${d}`;
}

function describe(c: ChangeLogDTO): string {
  const who = `${c.byName} (${c.byRole === "PATIENT" ? "patient" : c.byRole.toLowerCase()})`;
  const f = (s: string | null) => (s ? fmtShort(new Date(s)) : "");
  if (c.action === "BOOKED") return `Booked ${f(c.newStart)} with ${c.doctorName} by ${who}`;
  if (c.action === "CANCELLED") return `Cancelled ${f(c.oldStart)} with ${c.doctorName} by ${who}`;
  return `Rescheduled from ${f(c.oldStart)} to ${f(c.newStart)} by ${who}`;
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

  const withDate = useMemo(
    () => all.map((a) => ({ a, p: clinicParts(new Date(a.startAt)) })),
    [all],
  );
  const booked = withDate.filter((x) => x.a.status === "BOOKED");

  const kpis = [
    { label: "Booked today", value: booked.filter((x) => x.p.date === CLINIC_TODAY).length },
    { label: "Booked this week", value: booked.filter((x) => days.includes(x.p.date)).length },
    ...doctors.map((d) => ({ label: d.name, value: booked.filter((x) => x.a.doctorId === d.id).length })),
    { label: "Cancelled", value: withDate.length - booked.length },
  ];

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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-ink-muted">Reception desk</p>
          <h1 className="text-3xl font-semibold tracking-tight">Clinic overview</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-ink-soft">
            <CalendarDays className="size-4 text-primary" /> Clinic date: {fmtClinicDate()}
          </span>
          <LiveDot error={appts.error} />
          <Button variant="secondary" size="sm" onClick={() => setConfirmOpen(true)}>
            <RotateCcw /> Reset demo data
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {banner && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`rounded-xl border px-4 py-3 text-sm ${banner.ok ? "border-mint/40 bg-mint/10 text-mint-deep" : "border-danger/40 bg-danger/10 text-danger"}`}
          >
            {banner.text}
          </motion.div>
        )}
      </AnimatePresence>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {kpis.map((k) => (
          <div key={k.label} className={`${card} p-4`}>
            <div className="text-3xl font-semibold text-primary">{appts.data ? k.value : "–"}</div>
            <div className="mt-1 truncate text-xs text-ink-muted">{k.label}</div>
          </div>
        ))}
      </section>

      <section className={`${card} p-5`}>
        <div className="flex flex-wrap items-center gap-3">
          <select aria-label="Doctor" className={selectCls} value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
            <option value="">All doctors</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <select aria-label="Status" className={selectCls} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="BOOKED">Booked</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <div className="flex flex-wrap gap-1.5">
            {["", ...days].map((d) => (
              <button
                key={d || "all"}
                onClick={() => setDate(d)}
                className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                  date === d ? "border-primary bg-primary text-white" : "border-line bg-surface text-ink-soft hover:bg-surface-2"
                }`}
              >
                {d ? chipLabel(d) : "All dates"}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-line font-mono text-xs uppercase tracking-wider text-ink-muted">
                {["Patient", "Doctor", "Speciality", "Date", "Time", "Status", "Reason"].map((h) => (
                  <th key={h} className="px-3 py-2 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ a, p }) => (
                <tr
                  key={a.id}
                  className={`border-b border-line/60 transition-colors duration-700 ${appts.flash.has(a.id) ? "bg-mint/25" : ""}`}
                >
                  <td className="px-3 py-2.5 font-medium">{a.patientName}</td>
                  <td className="px-3 py-2.5">{a.doctorName}</td>
                  <td className="px-3 py-2.5 text-ink-soft">{a.speciality}</td>
                  <td className="px-3 py-2.5">{fmtDayLong(p.date)}</td>
                  <td className="px-3 py-2.5 font-mono">{fmtTime(new Date(a.startAt))}</td>
                  <td className="px-3 py-2.5"><StatusPill status={a.status} /></td>
                  <td className="px-3 py-2.5 text-ink-soft">{a.reason ?? "—"}</td>
                </tr>
              ))}
              {appts.data && rows.length === 0 && (
                <tr><td colSpan={7} className="px-3 py-10 text-center text-ink-muted">No appointments match these filters.</td></tr>
              )}
              {!appts.data && (
                <tr><td colSpan={7} className="px-3 py-10 text-center text-ink-muted">Loading…</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className={`${card} p-5`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Schedule board</h2>
            <div className="flex gap-1.5">
              {doctors.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setBoardDoc(d.id)}
                  className={`rounded-full border px-3 py-1.5 text-sm ${
                    bd?.id === d.id ? "border-primary bg-primary text-white" : "border-line text-ink-soft hover:bg-surface-2"
                  }`}
                >
                  {d.name.replace("Dr. ", "")}
                </button>
              ))}
            </div>
          </div>
          {bd && (
            <div className="overflow-x-auto">
              <div className="grid min-w-[520px] gap-1" style={{ gridTemplateColumns: `56px repeat(${days.length}, minmax(0,1fr))` }}>
                <div />
                {days.map((d) => (
                  <div key={d} className="pb-1 text-center font-mono text-xs uppercase tracking-wider text-ink-muted">{chipLabel(d)}</div>
                ))}
                {slots.map((m) => (
                  <Row key={m} time={hhmm(m)} days={days} bd={bd} cellMap={cellMap} flash={appts.flash} />
                ))}
              </div>
            </div>
          )}
          <p className="mt-3 text-xs text-ink-muted">Filled cells are booked; light cells are free. Greyed days are non-working for this doctor.</p>
        </section>

        <RaceTest doctors={doctors} />

        <section className={`${card} p-5`}>
          <h2 className="mb-4 text-lg font-semibold">Change history</h2>
          <ol className="relative max-h-[560px] space-y-4 overflow-y-auto border-l border-line pl-5">
            {(changes.data ?? []).map((c) => (
              <li key={c.id} className={`relative rounded-lg transition-colors duration-700 ${changes.flash.has(c.id) ? "bg-mint/25" : ""}`}>
                <span
                  className={`absolute -left-[26px] top-1.5 size-2.5 rounded-full ring-4 ring-surface ${
                    c.action === "CANCELLED" ? "bg-danger" : c.action === "RESCHEDULED" ? "bg-amber" : "bg-mint"
                  }`}
                />
                <p className="text-sm text-ink">{describe(c)}</p>
                <p className="text-xs text-ink-muted">
                  {c.patientName} · {c.doctorName} · {fmtShort(new Date(c.at))}
                </p>
              </li>
            ))}
            {changes.data && changes.data.length === 0 && <li className="text-sm text-ink-muted">No changes yet.</li>}
          </ol>
        </section>
      </div>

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
              className={`${card} w-full max-w-md p-6`}
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 12, opacity: 0 }}
              transition={{ ease: [0.22, 1, 0.36, 1], duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold">Reset demo data?</h3>
              <p className="mt-2 text-sm text-ink-soft">
                This deletes every appointment and change record and restores the three starting appointments.
              </p>
              <div className="mt-6 flex justify-end gap-2">
                <Button variant="secondary" size="sm" onClick={() => setConfirmOpen(false)} disabled={resetting}>Cancel</Button>
                <Button variant="danger" size="sm" onClick={reset} loading={resetting}>Reset</Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

function Row({
  time, days, bd, cellMap, flash,
}: {
  time: string;
  days: string[];
  bd: DoctorDTO;
  cellMap: Map<string, AppointmentDTO>;
  flash: Set<string>;
}) {
  return (
    <>
      <div className="pr-2 pt-1.5 text-right font-mono text-xs text-ink-muted">{time}</div>
      {days.map((d) => {
        if (!bd.workDays.includes(isoWeekday(d))) return <div key={d} className="h-8 rounded-md bg-surface-2/50" />;
        const a = cellMap.get(`${bd.id}|${d}|${time}`);
        return a ? (
          <div
            key={d}
            title={`${a.patientName} · ${a.reason ?? ""}`}
            className={`flex h-8 items-center justify-center truncate rounded-md px-1 text-xs font-medium text-white transition-colors duration-700 ${
              flash.has(a.id) ? "bg-mint" : "bg-primary"
            }`}
          >
            {a.patientName.split(" ")[0]}
          </div>
        ) : (
          <div key={d} className="h-8 rounded-md border border-line/70 bg-bg" />
        );
      })}
    </>
  );
}
