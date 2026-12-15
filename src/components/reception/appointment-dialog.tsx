"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Dialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import { clinicParts, fmtDayLong, fmtShort } from "@/lib/clinic/time";
import type { AppointmentDTO, DoctorDTO, SlotOption } from "@/lib/contracts";

const SPRING = { type: "spring", stiffness: 420, damping: 38 } as const;
const field =
  "h-11 w-full cursor-pointer rounded-full border border-line bg-surface px-4 text-sm text-ink outline-none transition-colors hover:bg-surface-2 focus:border-primary disabled:cursor-not-allowed disabled:text-ink-muted";

type Day = { date: string; dayLabel: string; slots: { startAt: string; label: string; state: "free" | "booked" | "past" }[] };
type Patient = { id: string; name: string; email: string };

export type DialogMode = { type: "new" } | { type: "reschedule"; appt: AppointmentDTO } | { type: "cancel"; appt: AppointmentDTO } | null;

function Shell({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-50 bg-ink/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            </Dialog.Overlay>
            <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
              <Dialog.Content asChild forceMount aria-describedby={undefined}>
                <motion.div
                  className="pointer-events-auto w-full max-w-md rounded-[28px] bg-surface p-7 shadow-[0_8px_30px_rgba(15,34,51,0.12)]"
                  initial={{ opacity: 0, y: 14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={SPRING}
                >
                  <Dialog.Title className="text-xl font-semibold">{title}</Dialog.Title>
                  {children}
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}

export function AppointmentDialogs({
  mode, doctors, onClose, onChanged,
}: {
  mode: DialogMode;
  doctors: DoctorDTO[];
  onClose: () => void;
  onChanged: (appointmentId?: string) => void;
}) {
  const isForm = mode?.type === "new" || mode?.type === "reschedule";
  return (
    <>
      <Shell open={isForm} onClose={onClose} title={mode?.type === "reschedule" ? "Reschedule appointment" : "New appointment"}>
        {isForm && <Form key={mode.type === "reschedule" ? mode.appt.id : "new"} mode={mode} doctors={doctors} onClose={onClose} onChanged={onChanged} />}
      </Shell>
      <Shell open={mode?.type === "cancel"} onClose={onClose} title="Cancel this appointment?">
        {mode?.type === "cancel" && <CancelBody appt={mode.appt} onClose={onClose} onChanged={onChanged} />}
      </Shell>
    </>
  );
}

function Form({
  mode, doctors, onClose, onChanged,
}: {
  mode: Exclude<DialogMode, null | { type: "cancel"; appt: AppointmentDTO }>;
  doctors: DoctorDTO[];
  onClose: () => void;
  onChanged: (id?: string) => void;
}) {
  const resched = mode.type === "reschedule" ? mode.appt : null;
  const [patients, setPatients] = useState<Patient[]>([]);
  const [patientId, setPatientId] = useState("");
  const [doctorId, setDoctorId] = useState(resched?.doctorId ?? doctors[0]?.id ?? "");
  const [days, setDays] = useState<Day[]>([]);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string; options?: SlotOption[] } | null>(null);

  useEffect(() => {
    if (resched) return;
    fetch("/api/admin/patients").then((r) => r.json()).then((p: Patient[]) => {
      setPatients(p);
      setPatientId((cur) => cur || p[0]?.id || "");
    }).catch(() => {});
  }, [resched]);

  async function loadDays(keepSelection = false) {
    if (!doctorId) return;
    try {
      const r = await fetch(`/api/availability?doctorId=${doctorId}&days=6`, { cache: "no-store" });
      const j = (await r.json()) as { days: Day[] };
      setDays(j.days);
      if (!keepSelection) {
        setDate(j.days[0]?.date ?? "");
        setTime("");
      }
    } catch {
      setDays([]);
    }
  }
  useEffect(() => {
    setDays([]);
    void loadDays();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctorId]);

  const free = days.find((d) => d.date === date)?.slots.filter((s) => s.state === "free") ?? [];

  async function submit(overrideDate?: string, overrideTime?: string) {
    const d = overrideDate ?? date;
    const t = overrideTime ?? time;
    if (!d || !t || (!resched && !patientId)) {
      setMsg({ ok: false, text: "Please choose a patient, date and time." });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = resched
        ? await fetch(`/api/admin/appointments/${resched.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: d, time: t }) })
        : await fetch("/api/admin/appointments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ patientId, doctorId, date: d, time: t, reason }) });
      const j = await res.json();
      if (!res.ok) {
        setMsg({ ok: false, text: j.error ?? "Something went wrong.", options: j.options });
        void loadDays(true);
        return;
      }
      setMsg({ ok: true, text: resched ? "Appointment rescheduled." : "Appointment booked." });
      onChanged((j as AppointmentDTO).id);
      setTimeout(onClose, 900);
    } catch {
      setMsg({ ok: false, text: "Network error. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  const label = (t: string) => <span className="mb-1.5 block px-1 text-xs text-ink-muted">{t}</span>;

  return (
    <div className="mt-5 space-y-4">
      {resched ? (
        <p className="text-sm text-ink-soft">
          {resched.patientName} with {resched.doctorName}, currently {fmtShort(new Date(resched.startAt))}.
        </p>
      ) : (
        <label className="block">
          {label("Patient")}
          <select className={field} value={patientId} onChange={(e) => setPatientId(e.target.value)}>
            {patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
      )}
      {!resched && (
        <label className="block">
          {label("Doctor")}
          <select className={field} value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
            {doctors.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.speciality}</option>)}
          </select>
        </label>
      )}
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          {label("Date")}
          <select className={field} value={date} onChange={(e) => { setDate(e.target.value); setTime(""); }}>
            {days.map((d) => <option key={d.date} value={d.date}>{fmtDayLong(d.date)}</option>)}
          </select>
        </label>
        <label className="block">
          {label("Time")}
          <select className={field} value={time} onChange={(e) => setTime(e.target.value)}>
            <option value="">{free.length ? "Choose a time" : "No free slots"}</option>
            {free.map((s) => {
              const t = clinicParts(new Date(s.startAt)).time;
              return <option key={s.startAt} value={t}>{t}</option>;
            })}
          </select>
        </label>
      </div>
      {!resched && (
        <label className="block">
          {label("Reason (optional)")}
          <input className={field} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Check-up" />
        </label>
      )}

      {msg && (
        <div className={`rounded-2xl px-4 py-3 text-sm ${msg.ok ? "bg-mint/12 text-mint-deep" : "bg-danger/10 text-danger"}`}>
          <p>{msg.text}</p>
          {msg.options && msg.options.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {msg.options.map((o) => {
                const p = clinicParts(new Date(o.startAt));
                return (
                  <button key={o.startAt} type="button" className="font-medium underline underline-offset-4 hover:text-ink" onClick={() => void submit(p.date, p.time)}>
                    {o.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <Button variant="secondary" size="sm" onClick={onClose} disabled={busy}>Close</Button>
        <Button size="sm" onClick={() => void submit()} loading={busy}>{resched ? "Reschedule" : "Book appointment"}</Button>
      </div>
    </div>
  );
}

function CancelBody({ appt, onClose, onChanged }: { appt: AppointmentDTO; onClose: () => void; onChanged: (id?: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function go() {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/appointments/${appt.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error);
      onChanged(appt.id);
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not cancel.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <p className="mt-2 text-sm text-ink-soft">
        {appt.patientName} with {appt.doctorName}, {fmtShort(new Date(appt.startAt))}. The slot becomes free and the change stays in the history.
      </p>
      {err && <p className="mt-3 text-sm text-danger">{err}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" size="sm" onClick={onClose} disabled={busy}>Keep it</Button>
        <Button size="sm" onClick={go} loading={busy} className="bg-coral text-white hover:bg-coral-deep">Cancel appointment</Button>
      </div>
    </>
  );
}
