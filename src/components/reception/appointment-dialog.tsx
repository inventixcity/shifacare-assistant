"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Dialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/feedback/toaster";
import { Highlight } from "@/components/ui/highlight";
import { clinicParts, fmtShort } from "@/lib/clinic/time";
import type { AppointmentDTO, DoctorDTO, SlotOption } from "@/lib/contracts";

const SPRING = { type: "spring", stiffness: 420, damping: 38 } as const;
const field =
  "h-11 w-full rounded-full border border-line bg-surface px-4 text-sm text-ink outline-none transition-colors focus:border-primary";

type Day = { date: string; dayLabel: string; slots: { startAt: string; label: string; state: "free" | "booked" | "past" }[] };
type Patient = { id: string; name: string; email: string };

export type Prefill = { doctorId: string; date: string; time: string; startAt: string };
export type DialogMode = { type: "new"; prefill?: Prefill } | { type: "reschedule"; appt: AppointmentDTO } | { type: "cancel"; appt: AppointmentDTO } | null;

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
  const form = mode?.type === "new" || mode?.type === "reschedule" ? mode : null;
  return (
    <>
      <Sheet open={!!form} onClose={onClose}>
        {form && <Form key={form.type === "reschedule" ? form.appt.id : `new-${form.prefill?.startAt ?? ""}`} mode={form} doctors={doctors} onClose={onClose} onChanged={onChanged} />}
      </Sheet>
      <Shell open={mode?.type === "cancel"} onClose={onClose} title="Cancel this appointment?">
        {mode?.type === "cancel" && <CancelBody appt={mode.appt} onClose={onClose} onChanged={onChanged} />}
      </Shell>
    </>
  );
}

function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-50 bg-ink/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.div
                className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col rounded-l-[56px] bg-surface shadow-[-12px_0_40px_rgba(15,34,51,0.12)]"
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", stiffness: 300, damping: 40 }}
              >
                {children}
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}

const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
const hatch = { backgroundImage: "repeating-linear-gradient(135deg, rgba(15,34,51,0.07) 0 5px, transparent 5px 10px)" };

function Form({
  mode, doctors, onClose, onChanged,
}: {
  mode: { type: "new"; prefill?: Prefill } | { type: "reschedule"; appt: AppointmentDTO };
  doctors: DoctorDTO[];
  onClose: () => void;
  onChanged: (id?: string) => void;
}) {
  const resched = mode.type === "reschedule" ? mode.appt : null;
  const prefill = mode.type === "new" ? mode.prefill : undefined;
  const { toast } = useToast();
  const [adding, setAdding] = useState(false);
  const [np, setNp] = useState({ name: "", phone: "", email: "" });
  const [npBusy, setNpBusy] = useState(false);
  const [npErr, setNpErr] = useState("");
  const [patients, setPatients] = useState<Patient[]>([]);
  const [q, setQ] = useState("");
  const [patientId, setPatientId] = useState("");
  const [doctorId, setDoctorId] = useState(resched?.doctorId ?? prefill?.doctorId ?? doctors[0]?.id ?? "");
  const [days, setDays] = useState<Day[] | null>(null);
  const [loadErr, setLoadErr] = useState("");
  const [date, setDate] = useState(prefill?.date ?? "");
  const [sel, setSel] = useState<{ startAt: string; time: string } | null>(prefill ? { startAt: prefill.startAt, time: prefill.time } : null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string; options?: SlotOption[] } | null>(null);
  const didPrefill = useRef(false);
  const doctor = doctors.find((d) => d.id === doctorId);
  const currentMs = resched ? new Date(resched.startAt).getTime() : null;

  useEffect(() => {
    if (resched) return;
    fetch("/api/admin/patients", { credentials: "same-origin", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((p: Patient[]) => {
        setPatients(Array.isArray(p) ? p : []);
        setPatientId((cur) => cur || (Array.isArray(p) ? p[0]?.id : "") || "");
      })
      .catch(() => {});
  }, [resched]);

  async function loadDays(keep = false) {
    if (!doctorId) return;
    try {
      const r = await fetch(`/api/availability?doctorId=${encodeURIComponent(doctorId)}&days=6`, { credentials: "same-origin", cache: "no-store" });
      if (!r.ok) throw new Error();
      const j = (await r.json()) as { days?: Day[] };
      const list = Array.isArray(j.days) ? j.days : [];
      setDays(list);
      setLoadErr("");
      if (!keep && prefill && !didPrefill.current) {
        didPrefill.current = true;
        setDate(prefill.date);
      } else if (!keep) {
        const first = resched ? list.find((d) => d.date === clinicParts(new Date(resched.startAt)).date) ?? list[0] : list.find((d) => d.slots.some((x) => x.state === "free")) ?? list[0];
        setDate(first?.date ?? "");
        setSel(null);
      }
    } catch {
      setDays([]);
      setLoadErr("Could not load availability. Please try again.");
    }
  }
  useEffect(() => {
    setDays(null);
    void loadDays();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctorId]);

  const day = days?.find((d) => d.date === date);
  const shownPatients = patients.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));

  async function createPatient() {
    setNpBusy(true);
    setNpErr("");
    try {
      const r = await fetch("/api/admin/patients", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(np) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        setNpErr(j.error ?? "Could not create patient.");
        toast({ title: "Could not add patient", description: j.error, variant: "error" });
        return;
      }
      setPatients((p) => [...p, j as Patient]);
      setPatientId((j as Patient).id);
      setAdding(false);
      setNp({ name: "", phone: "", email: "" });
      toast({ title: `Added patient ${(j as Patient).name}`, description: (j as Patient).email, variant: "success" });
    } finally {
      setNpBusy(false);
    }
  }

  async function submit(o?: { date: string; time: string }) {
    const d = o?.date ?? date;
    const t = o?.time ?? sel?.time;
    if (!d || !t || (!resched && !patientId)) {
      setMsg({ ok: false, text: "Please choose a patient and a time slot." });
      toast({ title: "Missing details", description: "Choose a patient and a time slot.", variant: "error" });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = resched
        ? await fetch(`/api/admin/appointments/${resched.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: d, time: t }) })
        : await fetch("/api/admin/appointments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ patientId, doctorId, date: d, time: t, reason }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        const em = j.error ?? "Something went wrong.";
        setMsg({ ok: false, text: em, options: j.options });
        toast({ title: resched ? "Could not reschedule" : "Could not book", description: em, variant: "error" });
        setSel(null);
        void loadDays(true);
        return;
      }
      const who = resched?.patientName ?? patients.find((p) => p.id === patientId)?.name ?? "Patient";
      const dn = resched?.doctorName ?? doctor?.name ?? "";
      const when = fmtShort(new Date((j as AppointmentDTO).startAt));
      toast({ title: `${resched ? "Rescheduled" : "Booked"} ${who} with ${dn} · ${when}`, variant: "success" });
      setMsg({ ok: true, text: resched ? "Appointment rescheduled." : "Appointment booked." });
      onChanged((j as AppointmentDTO).id);
      setTimeout(onClose, 900);
    } catch {
      setMsg({ ok: false, text: "Network error. Please try again." });
      toast({ title: "Network error", description: "Please try again.", variant: "error" });
    } finally {
      setBusy(false);
    }
  }

  const action = sel ? `${resched ? "Move to" : "Book"} ${fmtShort(new Date(sel.startAt))}` : resched ? "Choose a new time" : "Choose a time";

  return (
    <>
      <div className="px-8 pb-4 pt-9">
        <Dialog.Title className="text-xl font-semibold">{resched ? "Reschedule appointment" : "New appointment"}</Dialog.Title>
        <p className="mt-1 text-sm text-ink-soft">
          {resched ? (
            <>
              {resched.patientName} with {resched.doctorName}, now <Highlight tone="amber">{fmtShort(new Date(resched.startAt))}</Highlight>
            </>
          ) : (
            <>{doctor ? `${doctor.name} · ${doctor.speciality}` : "Pick a patient, doctor and time"}</>
          )}
        </p>
      </div>

      <div className="flex-1 space-y-7 overflow-y-auto px-8 pb-6">
        {!resched && (
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs uppercase tracking-wider text-ink-muted">Patient</h3>
              <button type="button" onClick={() => setAdding((v) => !v)} className="text-sm text-primary transition-colors hover:text-primary-deep">
                {adding ? "Cancel" : "+ New patient"}
              </button>
            </div>
            <AnimatePresence initial={false}>
              {adding && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={SPRING} className="overflow-hidden">
                  <div className="mb-3 space-y-2 rounded-3xl bg-surface-2/60 p-4">
                    <input className={field} placeholder="Full name (required)" value={np.name} onChange={(e) => setNp({ ...np, name: e.target.value })} />
                    <input className={field} placeholder="Phone, e.g. 0300-1234567" value={np.phone} onChange={(e) => setNp({ ...np, phone: e.target.value })} />
                    <input className={field} placeholder="Email (optional)" value={np.email} onChange={(e) => setNp({ ...np, email: e.target.value })} />
                    {npErr && <p className="px-1 text-sm text-danger">{npErr}</p>}
                    <div className="flex justify-end pt-1">
                      <Button size="sm" onClick={() => void createPatient()} loading={npBusy} disabled={!np.name.trim()}>Add patient</Button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <input className={field} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search patients" />
            <ul className="mt-2 space-y-1">
              {shownPatients.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => setPatientId(p.id)}
                    className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-sm transition-colors ${patientId === p.id ? "bg-primary text-white" : "hover:bg-surface-2"}`}
                  >
                    <span className={`flex size-8 items-center justify-center rounded-full text-xs font-semibold ${patientId === p.id ? "bg-white/20" : "bg-primary/10 text-primary-deep"}`}>{initials(p.name)}</span>
                    <span className="flex-1">{p.name}</span>
                  </button>
                </li>
              ))}
              {patients.length > 0 && shownPatients.length === 0 && <li className="px-3 py-2 text-sm text-ink-muted">No match.</li>}
            </ul>
          </section>
        )}

        {!resched && (
          <section>
            <h3 className="mb-2 text-xs uppercase tracking-wider text-ink-muted">Doctor</h3>
            <div className="flex flex-wrap gap-1 rounded-full bg-surface-2 p-1">
              {doctors.map((d) => (
                <button key={d.id} type="button" onClick={() => setDoctorId(d.id)} className={`relative rounded-full px-3.5 py-2 text-sm transition-colors ${doctorId === d.id ? "text-white" : "text-ink-soft hover:text-ink"}`}>
                  {doctorId === d.id && <motion.span layoutId="dlg-doc" className="absolute inset-0 rounded-full bg-primary" transition={SPRING} />}
                  <span className="relative">{d.name.replace("Dr. ", "")}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        <section>
          <h3 className="mb-2 text-xs uppercase tracking-wider text-ink-muted">Day</h3>
          {days === null && <p className="text-sm text-ink-muted">Checking availability…</p>}
          {loadErr && <p className="text-sm text-danger">{loadErr}</p>}
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {(days ?? []).map((d) => {
              const n = d.slots.filter((x) => x.state === "free").length;
              const active = d.date === date;
              const [wd, dn] = [d.dayLabel.split(" ")[0].slice(0, 3), Number(d.date.split("-")[2])];
              return (
                <button key={d.date} type="button" onClick={() => { setDate(d.date); setSel(null); }} className={`relative flex min-w-[68px] flex-col items-center rounded-3xl px-3 py-3 transition-colors ${active ? "text-white" : "bg-surface-2/70 text-ink hover:bg-surface-2"}`}>
                  {active && <motion.span layoutId="dlg-day" className="absolute inset-0 rounded-3xl bg-primary" transition={SPRING} />}
                  <span className="relative text-xs opacity-80">{wd}</span>
                  <span className="relative text-xl font-semibold">{dn}</span>
                  <span className={`relative text-[11px] ${active ? "text-white/85" : "text-mint-deep"}`}>{n} free</span>
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <h3 className="mb-2 text-xs uppercase tracking-wider text-ink-muted">Time</h3>
          {day && day.slots.length > 0 ? (
            <div className="grid grid-cols-3 gap-2">
              {day.slots.map((sl) => {
                const t = clinicParts(new Date(sl.startAt)).time;
                const isCurrent = currentMs !== null && new Date(sl.startAt).getTime() === currentMs;
                const chosen = sel?.startAt === sl.startAt;
                if (isCurrent)
                  return (
                    <div key={sl.startAt} className="rounded-2xl border border-coral px-2 py-2 text-center text-sm text-coral-deep">
                      {t}<span className="block text-[11px]">Current</span>
                    </div>
                  );
                if (sl.state === "free")
                  return (
                    <button
                      key={sl.startAt}
                      type="button"
                      onClick={() => setSel({ startAt: sl.startAt, time: t })}
                      className={`rounded-2xl border px-2 py-2 text-center text-sm transition-colors ${chosen ? "border-primary bg-primary text-white" : "border-mint text-mint-deep hover:bg-mint/10"}`}
                    >
                      {t}<span className="block text-[11px] opacity-0">.</span>
                    </button>
                  );
                if (sl.state === "booked")
                  return (
                    <div key={sl.startAt} style={hatch} className="rounded-2xl border border-line/60 px-2 py-2 text-center text-sm text-ink-muted">
                      {t}<span className="block text-[11px]">Booked</span>
                    </div>
                  );
                return (
                  <div key={sl.startAt} className="rounded-2xl border border-line/40 px-2 py-2 text-center text-sm text-ink-muted/50">
                    {t}<span className="block text-[11px] opacity-0">.</span>
                  </div>
                );
              })}
            </div>
          ) : (
            days && !loadErr && <p className="text-sm text-ink-muted">No slots on this day.</p>
          )}
        </section>

        {!resched && (
          <section>
            <h3 className="mb-2 text-xs uppercase tracking-wider text-ink-muted">Reason (optional)</h3>
            <input className={field} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Check-up" />
          </section>
        )}

        {msg && (
          <div className={`rounded-3xl px-4 py-3 text-sm ${msg.ok ? "bg-mint/12 text-mint-deep" : "bg-danger/10 text-danger"}`}>
            <p>{msg.text}</p>
            {msg.options && msg.options.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {msg.options.map((o) => {
                  const p = clinicParts(new Date(o.startAt));
                  return (
                    <button key={o.startAt} type="button" onClick={() => void submit({ date: p.date, time: p.time })} className="rounded-2xl border border-mint bg-surface px-2 py-2 text-sm text-mint-deep transition-colors hover:bg-mint/10">
                      {o.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line/50 bg-surface px-8 py-5">
        <Button variant="ghost" size="sm" onClick={onClose} disabled={busy}>Close</Button>
        <Button size="md" onClick={() => void submit()} loading={busy} disabled={!sel}>{action}</Button>
      </div>
    </>
  );
}

function CancelBody({ appt, onClose, onChanged }: { appt: AppointmentDTO; onClose: () => void; onChanged: (id?: string) => void }) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function go() {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/appointments/${appt.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error);
      toast({ title: `Cancelled ${appt.patientName} with ${appt.doctorName} · ${fmtShort(new Date(appt.startAt))}`, variant: "success" });
      onChanged(appt.id);
      onClose();
    } catch (e) {
      const m = e instanceof Error ? e.message : "Could not cancel.";
      setErr(m);
      toast({ title: "Could not cancel", description: m, variant: "error" });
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
