"use client";
import { useEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "motion/react";
import { Highlight } from "@/components/ui/highlight";
import type { AppointmentDTO } from "@/lib/contracts";

export function StatusPill({ status }: { status: AppointmentDTO["status"] }) {
  return status === "BOOKED" ? (
    <span className="font-semibold text-mint-deep">Booked</span>
  ) : (
    <span className="text-ink-muted line-through">Cancelled</span>
  );
}

export function LiveDot({ error }: { error?: boolean }) {
  return error ? (
    <span className="text-sm text-ink-muted">Reconnecting</span>
  ) : (
    <Highlight tone="mint">Live</Highlight>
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
