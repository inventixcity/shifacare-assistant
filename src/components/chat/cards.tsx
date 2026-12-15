"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, CalendarCheck, CalendarX, Phone, Siren, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fmtFull, fmtShort } from "@/lib/clinic/time";
import type { AppointmentDTO, Card, ChatMessageDTO } from "@/lib/contracts";

const wrap = "mt-2 w-full rounded-2xl border border-line bg-surface p-4 shadow-[0_8px_30px_rgba(15,34,51,0.06)]";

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
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.06 }}
                disabled={!isLatest}
                onClick={() => onSend(`Book ${o.label} with ${o.doctorName}`)}
                className="rounded-xl border border-primary/30 bg-primary/5 px-3 py-2 text-left text-sm font-medium text-primary transition hover:bg-primary hover:text-white disabled:opacity-50"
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
        <div className="mt-2 w-full rounded-2xl border-2 border-danger bg-danger/10 p-4">
          <div className="flex items-center gap-2 font-semibold text-danger">
            <Siren className="size-5 animate-pulse" /> This sounds like an emergency
          </div>
          <a
            href="tel:1122"
            className="mt-3 flex items-center justify-center gap-3 rounded-xl bg-danger px-4 py-4 text-2xl font-bold text-white shadow-lg transition hover:brightness-110"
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
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="mt-2 w-full rounded-2xl border border-mint/40 bg-mint/10 p-4"
        >
          <div className="flex items-center gap-2 font-semibold text-mint-deep">
            {card.kind === "CANCEL" ? <CalendarX className="size-5" /> : <CalendarCheck className="size-5" />}
            {card.kind === "BOOK" ? "Booked" : card.kind === "RESCHEDULE" ? "Rescheduled" : "Cancelled"}
          </div>
          {card.appointment && (
            <div className="mt-2 text-sm text-ink">
              {card.appointment.doctorName} ·{" "}
              {card.kind === "RESCHEDULE" && card.oldStart && (
                <span className="text-ink-muted line-through">{fmtShort(new Date(card.oldStart))} </span>
              )}
              {card.kind !== "CANCEL" && (
                <span className="font-semibold">{fmtFull(new Date(card.appointment.startAt))}</span>
              )}
            </div>
          )}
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
      <div className="mt-3 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
        {card.oldStart && (
          <div className="flex-1 rounded-xl bg-surface-2 px-3 py-2 text-sm text-ink-muted line-through decoration-danger/70">
            {fmtFull(new Date(card.oldStart))}
          </div>
        )}
        {card.oldStart && card.newStart && <ArrowRight className="size-5 shrink-0 self-center rotate-90 text-primary sm:rotate-0" />}
        {card.newStart && (
          <div className="flex-1 rounded-xl border border-mint bg-mint/15 px-3 py-2 text-sm font-semibold text-mint-deep">
            {fmtFull(new Date(card.newStart))}
          </div>
        )}
      </div>
      {status === "PENDING" ? (
        <div className="mt-4 flex gap-2">
          <Button variant="primary" size="md" disabled={!!busy} onClick={() => act("confirm")}>
            {busy === "confirm" ? "Confirming..." : "Confirm"}
          </Button>
          <Button variant="secondary" size="md" disabled={!!busy} onClick={() => act("discard")}>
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
