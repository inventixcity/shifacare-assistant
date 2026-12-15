"use client";
import { useEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "motion/react";
import type { AppointmentDTO } from "@/lib/contracts";

export function StatusPill({ status }: { status: AppointmentDTO["status"] }) {
  const booked = status === "BOOKED";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
        booked ? "bg-mint/15 text-mint-deep" : "bg-surface-2 text-ink-muted"
      }`}
    >
      <span className={`size-1.5 rounded-full ${booked ? "bg-mint" : "bg-ink-muted/60"}`} />
      {booked ? "Booked" : "Cancelled"}
    </span>
  );
}

export function LiveDot({ error }: { error?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 font-mono text-xs uppercase tracking-wider text-ink-soft">
      <span className="relative flex size-2.5">
        {!error && <span className="absolute inline-flex size-full animate-ping rounded-full bg-coral opacity-70" />}
        <span className={`relative inline-flex size-2.5 rounded-full ${error ? "bg-amber" : "bg-coral"}`} />
      </span>
      {error ? "Reconnecting" : "Live"}
    </span>
  );
}

export function Initials({ name, tone = "primary" }: { name: string; tone?: "primary" | "mint" | "coral" }) {
  const t = name.replace(/^Dr\.?\s+/i, "").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const cls = { primary: "bg-primary/12 text-primary-deep", mint: "bg-mint/18 text-mint-deep", coral: "bg-coral/15 text-coral-deep" }[tone];
  return <span className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${cls}`}>{t}</span>;
}

export function CountUp({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);
  const from = useRef(0);
  useEffect(() => {
    if (reduce) { setShown(value); return; }
    const c = animate(from.current, value, { duration: 0.9, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setShown(Math.round(v)) });
    from.current = value;
    return () => c.stop();
  }, [value, reduce]);
  return <>{shown}</>;
}
