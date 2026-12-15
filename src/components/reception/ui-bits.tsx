"use client";
import type { AppointmentDTO } from "@/lib/contracts";

export function StatusPill({ status }: { status: AppointmentDTO["status"] }) {
  const booked = status === "BOOKED";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
        booked ? "bg-mint/15 text-mint-deep" : "bg-danger/10 text-danger"
      }`}
    >
      <span className={`size-1.5 rounded-full ${booked ? "bg-mint" : "bg-danger"}`} />
      {booked ? "Booked" : "Cancelled"}
    </span>
  );
}

export function LiveDot({ error }: { error?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-ink-muted">
      <span className="relative flex size-2.5">
        {!error && <span className="absolute inline-flex size-full animate-ping rounded-full bg-mint opacity-70" />}
        <span className={`relative inline-flex size-2.5 rounded-full ${error ? "bg-amber" : "bg-mint"}`} />
      </span>
      {error ? "Reconnecting" : "Live"}
    </span>
  );
}
