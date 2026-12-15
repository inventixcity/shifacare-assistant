"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { LogoMark } from "@/components/brand/logo";
import { Highlight } from "@/components/ui/highlight";

export type VerifyInfo = {
  name: string;
  doctor: string;
  speciality: string;
  date: string;
  time: string;
  ref: string;
};
type Props = { state: "ok" | "cancelled" | "invalid"; info: VerifyInfo | null; clinicDate: string };

const EASE = [0.22, 1, 0.36, 1] as const;

export function VerifyCard({ state, info, clinicDate }: Props) {
  const reduce = useReducedMotion();
  const [checking, setChecking] = useState(!reduce);
  useEffect(() => {
    if (!checking) return;
    const t = setTimeout(() => setChecking(false), 700);
    return () => clearTimeout(t);
  }, [checking]);

  const ok = state === "ok";
  const band = ok ? "bg-mint" : state === "cancelled" ? "bg-[#F2765A]" : "bg-[#5F7282]";
  const title = ok ? "Verified appointment" : state === "cancelled" ? "This appointment was cancelled" : "This pass could not be verified";
  const rows: [string, React.ReactNode][] = info
    ? [
        ["Patient", info.name],
        ["Doctor", `${info.doctor} · ${info.speciality}`],
        ["Date", info.date],
        ["Time", <Highlight key="t" tone={ok ? "mint" : "coral"}>{info.time}</Highlight>],
        ["Status", ok ? "Booked" : "Cancelled"],
        ["Booking ref", <span key="r" className="font-mono">{info.ref}</span>],
      ]
    : [];
  const d = reduce ? 0 : 1;

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-bg p-4">
      <div aria-hidden className="pointer-events-none absolute -left-40 -top-40 size-[34rem] rounded-full bg-mint/20 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-48 -right-40 size-[38rem] rounded-full bg-primary/15 blur-3xl" />

      <AnimatePresence mode="wait">
        {checking ? (
          <motion.div
            key="checking"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="relative flex flex-col items-center gap-5"
          >
            <div className="relative grid size-28 place-items-center overflow-hidden rounded-2xl border border-line bg-surface/70">
              <div
                aria-hidden
                className="absolute inset-3 opacity-20"
                style={{
                  backgroundImage:
                    "linear-gradient(90deg,#0F2233 50%,transparent 50%),linear-gradient(#0F2233 50%,transparent 50%)",
                  backgroundSize: "12px 12px",
                }}
              />
              <LogoMark className="relative size-12" />
              <motion.div
                aria-hidden
                className="absolute inset-x-0 h-0.5 bg-mint shadow-[0_0_12px_2px_rgba(47,184,155,0.7)]"
                initial={{ top: "6%" }}
                animate={{ top: ["6%", "94%", "6%"] }}
                transition={{ duration: 0.7, ease: "easeInOut" }}
              />
            </div>
            <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">Verifying pass…</p>
          </motion.div>
        ) : (
          <motion.div
            key="card"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: reduce ? 0 : 0.6, ease: EASE }}
            className="relative w-full max-w-md overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_8px_30px_rgba(15,34,51,0.08)]"
          >
            <div className={`${band} px-6 py-8 text-center text-white`}>
              <div className="relative mx-auto grid size-16 place-items-center">
                {!reduce && (
                  <motion.span
                    aria-hidden
                    className="absolute inset-0 rounded-full bg-white/40"
                    initial={{ scale: 1, opacity: 0.6 }}
                    animate={{ scale: 2.2, opacity: 0 }}
                    transition={{ duration: 1.1, delay: 0.55, ease: "easeOut" }}
                  />
                )}
                <svg viewBox="0 0 64 64" className="relative size-16" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <motion.circle
                    cx="32" cy="32" r="28"
                    initial={{ pathLength: reduce ? 1 : 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.6 * d, ease: EASE }}
                  />
                  {state === "invalid" || state === "cancelled" ? (
                    <motion.path
                      d="M22 22l20 20M42 22L22 42"
                      initial={{ pathLength: reduce ? 1 : 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.4 * d, delay: 0.45 * d, ease: EASE }}
                    />
                  ) : (
                    <motion.path
                      d="M20 33l9 9 16-18"
                      initial={{ pathLength: reduce ? 1 : 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.4 * d, delay: 0.45 * d, ease: EASE }}
                    />
                  )}
                </svg>
              </div>
              <motion.h1
                className="mt-4 text-2xl font-bold"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 * d, duration: 0.5 * d, ease: EASE }}
              >
                {title}
              </motion.h1>
            </div>

            {info ? (
              <dl className="space-y-4 px-6 py-6">
                {rows.map(([k, v], i) => (
                  <motion.div
                    key={k}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: (0.6 + i * 0.06) * d, duration: 0.45 * d, ease: EASE }}
                  >
                    <dt className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">{k}</dt>
                    <dd className="text-lg font-semibold text-ink">{v}</dd>
                  </motion.div>
                ))}
              </dl>
            ) : (
              <p className="px-6 py-6 text-center text-sm text-ink-muted">Please check with ShifaCare reception.</p>
            )}

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.1 * d, duration: 0.5 * d }}
              className="flex flex-col items-center gap-1 border-t border-line px-6 py-4 text-center text-xs text-ink-muted"
            >
              {ok && <span>Verified by ShifaCare · checked at {clinicDate}</span>}
              <Link href="/" className="font-semibold text-primary underline-offset-4 hover:underline">
                Back to ShifaCare
              </Link>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
