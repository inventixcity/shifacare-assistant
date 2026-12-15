"use client";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, Download, CalendarCheck, CalendarX, Phone, Siren, CheckCircle2, XCircle } from "lucide-react";
import { Highlight } from "@/components/ui/highlight";
import { Button } from "@/components/ui/button";
import { fmtFull, fmtShort } from "@/lib/clinic/time";
import type { AppointmentDTO, Card, ChatMessageDTO } from "@/lib/contracts";

const wrap = "mt-2 w-full rounded-[28px] border border-line bg-surface p-4 shadow-[0_8px_30px_rgba(15,34,51,0.06)]";

export function MessageCard({
  card,
  isLatest,
  onSend,
  onResolved,
}: {
  card: Card;
  isLatest: boolean;
  onSend: (text: string) => void;
  onResolved: (m: ChatMessageDTO, changed: boolean) => void;
}) {
  switch (card.type) {
    case "confirm":
      return <ConfirmCard card={card} onResolved={onResolved} />;
    case "options":
      return (
        <div className={wrap}>
          <p className="mb-3 text-sm text-ink-soft">{card.reason}</p>
          <div className="flex flex-wrap gap-2">
            {card.options.map((o, i) => (
              <motion.button
                key={o.startAt + i}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                disabled={!isLatest}
                onClick={() => onSend(`Book ${o.label} with ${o.doctorName}`)}
                 className="rounded-full border border-primary/30 bg-surface px-4 py-2 text-left text-sm font-medium text-primary transition-colors duration-300 hover:bg-primary hover:text-white disabled:opacity-50"
              >
                <span className="block">{o.label}</span>
                <span className="block text-[11px] font-normal opacity-70">{o.doctorName}</span>
              </motion.button>
            ))}
          </div>
        </div>
      );
    case "emergency":
      return (
        <div className="mt-2 w-full rounded-[28px] border-2 border-danger bg-danger/10 p-5">
          <div className="flex items-center gap-2 font-semibold text-danger">
            <Siren className="size-5 animate-pulse" /> This sounds like an emergency
          </div>
          <a
            href="tel:1122"
            className="mt-3 flex items-center justify-center gap-3 rounded-full bg-danger px-4 py-4 text-2xl font-bold text-white shadow-lg transition hover:brightness-110"
          >
            <Phone className="size-6" /> Call 1122
          </a>
          <p className="mt-2 text-center text-xs text-ink-soft">Or go to the nearest emergency department.</p>
        </div>
      );
    case "appointments":
      return (
        <div className={wrap}>
          {card.items.length === 0 && <p className="text-sm text-ink-muted">No appointments.</p>}
          <ul className="space-y-2">
            {card.items.map((a) => (
              <ApptRow key={a.id} a={a} />
            ))}
          </ul>
        </div>
      );
    case "success":
      return (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mt-2 flex w-full items-center gap-4 rounded-[28px] border border-mint/40 bg-mint/10 p-4"
        >
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="grid size-12 shrink-0 place-items-center rounded-full bg-mint text-white"
          >
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
              <motion.path
                d={card.kind === "CANCEL" ? "M6 6l12 12M18 6L6 18" : "M5 12.5l4.5 4.5L19 7.5"}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.5, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
          </motion.span>
          <div className="min-w-0">
            <div className="font-semibold text-mint-deep">
              {card.kind === "BOOK" ? "Booked" : card.kind === "RESCHEDULE" ? "Rescheduled" : "Cancelled"}
            </div>
            {card.appointment && (
              <div className="mt-0.5 text-sm text-ink">
                {card.appointment.doctorName}
                {card.kind === "RESCHEDULE" && card.oldStart && (
                  <span className="ml-1 text-ink-muted line-through">{fmtShort(new Date(card.oldStart))}</span>
                )}
                {card.kind !== "CANCEL" && (
                  <span className="block font-semibold">{fmtFull(new Date(card.appointment.startAt))}</span>
                )}
                {card.kind !== "CANCEL" && (
                  <a
                    href={`/api/me/appointments/${card.appointment.id}/pass`}
                    download
                    className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-primary underline-offset-4 transition-colors hover:text-coral-deep hover:underline"
                  >
                    <Download className="size-3.5" /> Download pass (PDF)
                  </a>
                )}
              </div>
            )}
          </div>
        </motion.div>
      );
  }
}

function ApptRow({ a }: { a: AppointmentDTO }) {
  return (
    <li className="flex items-center justify-between gap-2 rounded-xl bg-surface-2 px-3 py-2 text-sm">
      <span>
        <b>{a.doctorName}</b> · {fmtFull(new Date(a.startAt))}
      </span>
      <span className={a.status === "BOOKED" ? "text-mint-deep" : "text-ink-muted"}>{a.status}</span>
    </li>
  );
}

function ConfirmCard({
  card,
  onResolved,
}: {
  card: Extract<Card, { type: "confirm" }>;
  onResolved: (m: ChatMessageDTO, changed: boolean) => void;
}) {
  const [busy, setBusy] = useState<"confirm" | "discard" | null>(null);
  const [err, setErr] = useState("");
  const [local, setLocal] = useState<null | "CONFIRMED" | "DISCARDED" | "FAILED">(null);
  const status = local ?? card.status;
  const [stepIdx, setStepIdx] = useState(0);
  const steps =
    busy === "discard"
      ? ["Leaving everything as it is..."]
      : ["Re-checking the slot...", "Saving your appointment...", "Updating reception..."];
  useEffect(() => {
    if (!busy) return;
    setStepIdx(0);
    const t = setInterval(() => setStepIdx((i) => i + 1), 600);
    return () => clearInterval(t);
  }, [busy]);
  const act = async (a: "confirm" | "discard") => {
    setBusy(a);
    setErr("");
    try {
      const r = await fetch(`/api/proposals/${card.proposalId}/${a}`, { method: "POST" });
      if (!r.ok) throw new Error();
      const j = (await r.json()) as { message: ChatMessageDTO; appointmentsChanged: boolean };
      setLocal(a === "confirm" ? (j.message.card?.type === "success" ? "CONFIRMED" : "FAILED") : "DISCARDED");
      onResolved(j.message, j.appointmentsChanged);
    } catch {
      setErr("Something went wrong. Please try again.");
    } finally {
      setBusy(null);
    }
  };
  const title = card.kind === "BOOK" ? "Book appointment" : card.kind === "CANCEL" ? "Cancel appointment" : "Reschedule appointment";
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ease: [0.22, 1, 0.36, 1] }}
      className={`${wrap} border-primary/30`}
    >
      <div className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">{title}</div>
      <div className="mt-1 text-sm font-semibold text-ink">{card.doctorName}</div>
      <div className="mt-4 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
        {card.oldStart && (
          <div className="flex-1 rounded-2xl bg-surface-2 px-4 py-3">
            <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">Current</div>
            <div className="text-sm text-ink-muted line-through decoration-danger/70">{fmtFull(new Date(card.oldStart))}</div>
          </div>
        )}
        {card.oldStart && card.newStart && (
          <motion.span
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="grid shrink-0 place-items-center self-center text-coral"
          >
            <ArrowRight className="size-6 rotate-90 sm:rotate-0" />
          </motion.span>
        )}
        {card.newStart && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex-1 rounded-2xl border-2 border-mint bg-mint/15 px-4 py-3"
          >
            <div className="font-mono text-[10px] uppercase tracking-wider text-mint-deep">{card.oldStart ? "Moves to" : "Booking"}</div>
            <div className="text-sm font-semibold text-ink no-underline"><Highlight tone="mint">{fmtFull(new Date(card.newStart))}</Highlight></div>
          </motion.div>
        )}
      </div>
      {status === "PENDING" && busy ? (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="mt-4"
          role="status"
          aria-live="polite"
        >
          <div className="relative h-2.5 overflow-hidden rounded-full bg-surface-2">
            <div className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-primary/80 transition-transform duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)]" style={{ transform: `scaleX(${Math.min(0.92, (Math.min(stepIdx, steps.length - 1) + 1) / steps.length * 0.9)})` }} />
            <div className="absolute inset-y-0 left-0 w-1/3 animate-[sc-bar_1.2s_cubic-bezier(0.22,1,0.36,1)_infinite] bg-gradient-to-r from-transparent via-white/70 to-transparent" />
          </div>
          <ul className="mt-3 space-y-1.5">
            {steps.map((st, i) => {
              const cur = Math.min(stepIdx, steps.length - 1);
              if (i > cur) return null;
              const done = i < cur;
              return (
                <motion.li
                  key={st}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className={`flex items-center gap-2 text-sm ${done ? "text-ink-muted" : "font-medium text-ink"}`}
                >
                  {done ? <CheckCircle2 className="size-4 text-mint" /> : <span className="size-2.5 animate-pulse rounded-full bg-coral" />}
                  {st}
                </motion.li>
              );
            })}
          </ul>
          <style>{`@keyframes sc-bar{from{transform:translateX(-100%)}to{transform:translateX(300%)}}`}</style>
        </motion.div>
      ) : status === "PENDING" ? (
        <div className="mt-4 flex gap-2">
          <Button variant="primary" size="md" onClick={() => act("confirm")}>
            Confirm
          </Button>
          <Button variant="secondary" size="md" onClick={() => act("discard")}>
            Cancel
          </Button>
        </div>
      ) : (
        <div
          className={`mt-4 flex items-center gap-2 text-sm font-medium ${
            status === "CONFIRMED" ? "text-mint-deep" : status === "FAILED" ? "text-danger" : "text-ink-muted"
          }`}
        >
          {status === "CONFIRMED" ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
          {status === "CONFIRMED" ? "Confirmed" : status === "FAILED" ? "Could not be completed" : "Discarded, nothing changed"}
        </div>
      )}
      {err && <p className="mt-2 text-xs text-danger">{err}</p>}
    </motion.div>
  );
}
