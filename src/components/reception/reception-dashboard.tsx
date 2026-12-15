"use client";

import { RaceTest } from "@/components/race/race-test";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { Highlight } from "@/components/ui/highlight";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/feedback/toaster";
import { addDays, toInstant, clinicParts, fmtClinicDate, fmtDayLong, fmtShort, fmtTime, isoWeekday, CLINIC_TODAY } from "@/lib/clinic/time";
import type { AppointmentDTO, ChangeLogDTO, DoctorDTO } from "@/lib/contracts";
import { AppointmentDialogs, type DialogMode } from "./appointment-dialog";
import { usePoll } from "./use-poll";
import { LiveDot, StatusPill } from "./ui-bits";

const WEEKDAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SPRING = { type: "spring", stiffness: 420, damping: 38 } as const;
const card = "rounded-[28px] bg-surface shadow-[0_8px_30px_rgba(15,34,51,0.06)]";
const selectCls =
  "h-10 cursor-pointer rounded-full border border-line bg-surface px-4 text-sm text-ink outline-none transition-colors hover:bg-surface-2 focus:border-primary";

type Tab = "appointments" | "schedule" | "history" | "proof";
const TABS: { value: Tab; label: string }[] = [
  { value: "appointments", label: "Appointments" },
  { value: "schedule", label: "Schedule" },
  { value: "history", label: "Change history" },
  { value: "proof", label: "Double-booking proof" },
];

function workingDays(from: string, n: number): string[] {
  const out: string[] = [];
  for (let i = 0; out.length < n && i < 30; i++) {
    const d = addDays(from, i);
    if (isoWeekday(d) <= 5) out.push(d);
  }
  return out;
}

function chipLabel(date: string) {
  return `${WEEKDAY_SHORT[isoWeekday(date) - 1]} ${Number(date.split("-")[2])}`;
}

function Segmented<T extends string>({
  id, options, value, onChange,
}: {
  id: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-full bg-surface-2 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`relative rounded-full px-4 py-2 text-sm transition-colors ${value === o.value ? "text-white" : "text-ink-soft hover:text-ink"}`}
        >
          {value === o.value && (
            <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-full bg-primary" transition={SPRING} />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

function sentence(c: ChangeLogDTO): string {
  const f = (s: string | null) => (s ? fmtShort(new Date(s)) : "");
  const who = `${c.byName} (${c.byRole === "PATIENT" ? "patient" : c.byRole.toLowerCase()})`;
  if (c.action === "BOOKED") return `Booked ${f(c.newStart)} with ${c.doctorName} by ${who}`;
  if (c.action === "CANCELLED") return `Cancelled ${f(c.oldStart)} with ${c.doctorName} by ${who}`;
  return `Rescheduled from ${f(c.oldStart)} to ${f(c.newStart)} by ${who}`;
}

function LatestLine({ c }: { c: ChangeLogDTO }) {
  const t = (s: string | null) => (s ? fmtShort(new Date(s)) : "");
  const who = `${c.byName} (${c.byRole === "PATIENT" ? "patient" : c.byRole.toLowerCase()})`;
  if (c.action === "RESCHEDULED")
    return (
      <span>
        Rescheduled from {t(c.oldStart)} to <Highlight tone="amber">{t(c.newStart)}</Highlight> by {who}
      </span>
    );
  return <span>{sentence(c)}</span>;
}

export function ReceptionDashboard({
  doctors,
  initialAppointments,
  initialChanges,
}: {
  doctors: DoctorDTO[];
  initialAppointments: AppointmentDTO[];
  initialChanges: ChangeLogDTO[];
}) {
  const appts = usePoll<AppointmentDTO>("/api/admin/appointments", (a) => a.id, 4000, initialAppointments);
  const changes = usePoll<ChangeLogDTO>("/api/admin/changes", (c) => c.id, 4000, initialChanges);

  const [tab, setTab] = useState<Tab>("appointments");
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState("");
  const [status, setStatus] = useState("");
  const [boardDoc, setBoardDoc] = useState(doctors[0]?.id ?? "");
  const [emails, setEmails] = useState<Record<string, string>>({});
  const { toast } = useToast();
  const [detail, setDetail] = useState<AppointmentDTO | null>(null);
  const [dlg, setDlg] = useState<DialogMode>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/admin/patients", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((p: { id: string; email: string }[]) => setEmails(Object.fromEntries(p.map((x) => [x.id, x.email]))))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const read = () => {
      const h = window.location.hash.replace("#", "") as Tab;
      if (TABS.some((t) => t.value === h)) setTab(h);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  function pickTab(t: Tab) {
    setTab(t);
    history.replaceState(null, "", `#${t}`);
  }

  const days = useMemo(() => workingDays(CLINIC_TODAY, 6), []);
  const all = appts.data ?? [];
  const withDate = useMemo(() => all.map((a) => ({ a, p: clinicParts(new Date(a.startAt)) })), [all]);
  const booked = withDate.filter((x) => x.a.status === "BOOKED");
  const changesToday = (changes.data ?? []).filter((c) => clinicParts(new Date(c.at)).date === CLINIC_TODAY).length;

  const stats = [
    { label: "Booked upcoming", value: booked.length },
    { label: "Today", value: booked.filter((x) => x.p.date === CLINIC_TODAY).length },
    { label: "This week", value: booked.filter((x) => days.includes(x.p.date)).length },
    { label: "Changes today", value: changesToday },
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
      toast({ title: "Demo data reset", description: "Back to the three starting appointments.", variant: "success" });
      await Promise.all([appts.refetch(), changes.refetch()]);
    } catch {
      setBanner({ ok: false, text: "Could not reset demo data. Please try again." });
      toast({ title: "Reset failed", description: "Please try again.", variant: "error" });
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
  const latest = changes.data?.[0];

  return (
    <main className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <h1 className="text-3xl font-semibold tracking-tight">Reception</h1>
          <LiveDot error={appts.error} />
          <span className="text-sm text-ink-muted">Clinic date: {fmtClinicDate()}</span>
        </div>
        <Button size="md" onClick={() => setConfirmOpen(true)} className="bg-coral text-white hover:bg-coral-deep">
          <RotateCcw /> Reset demo data
        </Button>
      </header>

      <AnimatePresence>
        {banner && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`rounded-full px-5 py-3 text-sm ${banner.ok ? "bg-mint/12 text-mint-deep" : "bg-danger/10 text-danger"}`}
          >
            {banner.text}
          </motion.div>
        )}
      </AnimatePresence>

      <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className={`${card} px-6 py-5`}>
            <div className="text-3xl font-semibold tabular-nums text-ink">{appts.data ? s.value : "–"}</div>
            <div className="mt-1 text-sm text-ink-muted">{s.label}</div>
          </div>
        ))}
      </section>

      <div>
        <Segmented id="tabs" value={tab} onChange={pickTab} options={TABS} />
      </div>

      <motion.div layout transition={SPRING} className="overflow-hidden rounded-[28px]">
        <AnimatePresence mode="wait" initial={false}>
        <motion.section
          key={tab}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={SPRING}
          className={`${card} p-6 sm:p-8`}
        >
          {tab === "appointments" && (
            <div className="space-y-6">
              {latest && (
                <p className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                  <span className="font-medium text-ink">Latest change</span>
                  <LatestLine c={latest} />
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <select aria-label="Doctor" className={selectCls} value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
                  <option value="">All doctors</option>
                  {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                <select aria-label="Date" className={selectCls} value={date} onChange={(e) => setDate(e.target.value)}>
                  <option value="">All dates</option>
                  {days.map((d) => <option key={d} value={d}>{fmtDayLong(d)}</option>)}
                </select>
                <select aria-label="Status" className={selectCls} value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="">All statuses</option>
                  <option value="BOOKED">Booked</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
                <Button size="md" className="ml-auto" onClick={() => setDlg({ type: "new" })}>New appointment</Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead>
                    <tr className="text-xs uppercase tracking-wider text-ink-muted">
                      {["Patient", "Doctor", "Date", "Time", "Status", "Reason", ""].map((h) => (
                        <th key={h} className="px-4 py-3 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(({ a, p }) => (
                      <tr key={a.id} className="border-t border-line/50">
                        <td className="relative px-4 py-5 font-medium">
                          <span
                            className={`absolute inset-y-3 left-0 w-1 rounded-full bg-coral transition-opacity duration-1000 ${appts.flash.has(a.id) ? "opacity-100" : "opacity-0"}`}
                          />
                          {a.patientName}
                          {emails[a.patientId] && <span className="block text-xs font-normal text-ink-muted">{emails[a.patientId]}</span>}
                        </td>
                        <td className="px-4 py-5">{a.doctorName}</td>
                        <td className="px-4 py-5">{fmtDayLong(p.date)}</td>
                        <td className="px-4 py-5 font-mono">{fmtTime(new Date(a.startAt))}</td>
                        <td className="px-4 py-5"><StatusPill status={a.status} /></td>
                        <td className="px-4 py-5 text-ink-soft">{a.reason?.trim() ? a.reason : <span className="text-ink-muted">General consultation</span>}</td>
                        <td className="whitespace-nowrap px-4 py-5 text-right text-sm">
                          {a.status === "BOOKED" && (
                            <>
                              <button className="text-primary transition-colors hover:text-primary-deep hover:underline underline-offset-4" onClick={() => setDlg({ type: "reschedule", appt: a })}>Reschedule</button>
                              <button className="ml-4 text-ink-muted transition-colors hover:text-coral-deep hover:underline underline-offset-4" onClick={() => setDlg({ type: "cancel", appt: a })}>Cancel</button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                    {appts.data && rows.length === 0 && (
                      <tr><td colSpan={7} className="px-4 py-14 text-center text-ink-muted">No appointments match these filters.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "schedule" && bd && (
            <div className="space-y-6">
              <p className="text-sm text-ink-soft">Click a free slot to book it, or a booked slot to see details.</p>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-ink-muted">
                <span className="flex items-center gap-2"><span className="size-3 rounded bg-primary" /> Booked</span>
                <span className="flex items-center gap-2"><span className="size-3 rounded border border-dashed border-ink-muted" /> Free</span>
                <span className="flex items-center gap-2"><span className="size-3 rounded bg-surface-2" /> Past or closed</span>
              </div>
              <Segmented id="board" value={bd.id} onChange={setBoardDoc} options={doctors.map((d) => ({ value: d.id, label: d.name }))} />
              <div className="overflow-x-auto">
                <div className="grid min-w-[560px] gap-2" style={{ gridTemplateColumns: `56px repeat(${days.length}, minmax(0,1fr))` }}>
                  <div />
                  {days.map((d) => (
                    <div key={d} className="pb-1 text-center text-xs text-ink-muted">{chipLabel(d)}</div>
                  ))}
                  {slots.map((m) => (
                    <Row key={m} time={hhmm(m)} days={days} bd={bd} cellMap={cellMap} flash={appts.flash} onFree={(d, t) => setDlg({ type: "new", prefill: { doctorId: bd.id, date: d, time: t, startAt: toInstant(d, t).toISOString() } })} onBooked={setDetail} />
                  ))}
                </div>
              </div>
              <AnimatePresence>
                {detail && (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={SPRING} className="rounded-3xl bg-surface-2/70 p-5">
                    <p className="font-semibold">{detail.patientName}</p>
                    <p className="text-sm text-ink-soft">{detail.doctorName} · {fmtShort(new Date(detail.startAt))}</p>
                    <p className="mt-1 text-sm text-ink-muted">{detail.reason?.trim() ? detail.reason : "General consultation"}</p>
                    <div className="mt-3 flex items-center gap-5 text-sm">
                      <button className="text-primary hover:text-primary-deep hover:underline underline-offset-4" onClick={() => { setDlg({ type: "reschedule", appt: detail }); setDetail(null); }}>Reschedule</button>
                      <button className="text-ink-muted hover:text-coral-deep hover:underline underline-offset-4" onClick={() => { setDlg({ type: "cancel", appt: detail }); setDetail(null); }}>Cancel</button>
                      <button className="ml-auto text-ink-muted hover:text-ink" onClick={() => setDetail(null)}>Close</button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {tab === "history" && (
            <ol className="divide-y divide-line/50">
              {(changes.data ?? []).map((c, i) => {
                const col = c.action === "RESCHEDULED" ? "text-coral-deep" : c.action === "BOOKED" ? "text-mint-deep" : "text-ink-muted";
                const label = c.action === "RESCHEDULED" ? "Rescheduled" : c.action === "BOOKED" ? "Booked" : "Cancelled";
                const t = (x: string | null) => (x ? fmtShort(new Date(x)).replace(",", "") : "");
                return (
                  <li key={c.id} className={`py-3 ${changes.flash.has(c.id) ? "bg-coral/8" : ""}`}>
                    <p className="text-sm">
                      <span className={`font-semibold ${col}`}>{label}</span>
                      <span className="text-ink-muted"> · </span>
                      <span className="font-semibold">{c.patientName}</span>
                      <span className="text-ink-muted"> with </span>
                      <span className="font-semibold">{c.doctorName}</span>
                    </p>
                    <p className="mt-0.5 text-sm text-ink-soft">
                      {c.action === "RESCHEDULED" && (<>{t(c.oldStart)} → <Highlight tone="amber">{t(c.newStart)}</Highlight></>)}
                      {c.action === "BOOKED" && <Highlight tone="mint">{t(c.newStart)}</Highlight>}
                      {c.action === "CANCELLED" && <span className="line-through">{t(c.oldStart)}</span>}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      by {c.byName} ({c.byRole === "PATIENT" ? "patient" : c.byRole.toLowerCase()}) · {fmtTime(new Date(c.at))}{i === 0 ? " · latest" : ""}
                    </p>
                  </li>
                );
              })}
              {changes.data && changes.data.length === 0 && <li className="py-3 text-sm text-ink-muted">No changes yet.</li>}
            </ol>
          )}

          {tab === "proof" && <RaceTest doctors={doctors} />}
        </motion.section>
        </AnimatePresence>
      </motion.div>

      <AppointmentDialogs
        mode={dlg}
        doctors={doctors}
        onClose={() => setDlg(null)}
        onChanged={() => void Promise.all([appts.refetch(), changes.refetch()])}
      />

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
              initial={{ y: 14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 14, opacity: 0 }}
              transition={SPRING}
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
  time, days, bd, cellMap, flash, onFree, onBooked,
}: {
  time: string;
  days: string[];
  bd: DoctorDTO;
  cellMap: Map<string, AppointmentDTO>;
  flash: Set<string>;
  onFree: (date: string, time: string) => void;
  onBooked: (a: AppointmentDTO) => void;
}) {
  return (
    <>
      <div className="pr-2 pt-2 text-right font-mono text-xs text-ink-muted">{time}</div>
      {days.map((d) => {
        if (!bd.workDays.includes(isoWeekday(d)) || d < CLINIC_TODAY) return <div key={d} className="h-10 rounded-xl bg-surface-2/50" />;
        const a = cellMap.get(`${bd.id}|${d}|${time}`);
        return a ? (
          <button
            key={d}
            type="button"
            title={`${a.patientName} · ${a.reason ?? ""}`}
            onClick={() => onBooked(a)}
            className={`flex h-10 items-center justify-center truncate rounded-xl px-1 text-sm font-medium text-white transition-colors duration-700 ${flash.has(a.id) ? "bg-coral" : "bg-primary hover:bg-primary-deep"}`}
          >
            {a.patientName.split(" ")[0]}
          </button>
        ) : (
          <button key={d} type="button" aria-label={`Book ${time}`} onClick={() => onFree(d, time)} className="h-10 rounded-xl border border-dashed border-line/70 transition-colors hover:border-primary hover:bg-primary/5" />
        );
      })}
    </>
  );
}
