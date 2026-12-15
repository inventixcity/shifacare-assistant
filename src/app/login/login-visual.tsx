"use client";

import { motion } from "motion/react";
import { CalendarCheck, ShieldCheck, Sparkles } from "lucide-react";

const bubbles = [
  { text: "parson busy hoon, Friday kar do", me: true },
  { text: "Friday 18 December, 11:00 is free with Dr. Nadia. Confirm?", me: false },
  { text: "Haan, confirm", me: true },
];

export function LoginVisual() {
  return (
    <section className="relative hidden overflow-hidden bg-gradient-to-br from-[#dcecf7] via-[#e6f4f1] to-[#d3efe8] p-12 lg:flex lg:flex-col lg:justify-between">
      <motion.div
        aria-hidden
        className="absolute -top-24 -left-24 size-96 rounded-full bg-primary/15 blur-3xl"
        animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className="absolute -right-20 -bottom-24 size-[28rem] rounded-full bg-mint/25 blur-3xl"
        animate={{ x: [0, -30, 0], y: [0, -40, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
      />
      <svg aria-hidden className="absolute inset-x-0 bottom-0 w-full opacity-60" viewBox="0 0 800 120" preserveAspectRatio="none">
        <motion.path
          d="M0 60 Q100 20 200 60 T400 60 T600 60 T800 60 V120 H0Z"
          fill="#34B39A"
          fillOpacity="0.15"
          animate={{ d: [
            "M0 60 Q100 20 200 60 T400 60 T600 60 T800 60 V120 H0Z",
            "M0 60 Q100 100 200 60 T400 60 T600 60 T800 60 V120 H0Z",
            "M0 60 Q100 20 200 60 T400 60 T600 60 T800 60 V120 H0Z",
          ] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
      </svg>

      <div className="relative flex items-center gap-2.5">
        <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-primary to-mint text-white shadow">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </span>
        <span className="text-lg font-bold tracking-tight text-ink">ShifaCare</span>
      </div>

      <div className="relative max-w-md">
        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="text-4xl leading-tight font-extrabold tracking-tight text-ink"
        >
          Book your clinic visit in plain words.
        </motion.h1>
        <p className="mt-3 text-ink-soft">English or Roman Urdu. The assistant understands, the clinic system checks the real schedule, and you confirm.</p>

        <div className="mt-8 space-y-3">
          {bubbles.map((b, i) => (
            <motion.div
              key={b.text}
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.5 + i * 0.7, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className={`w-fit max-w-[88%] rounded-2xl px-4 py-2.5 text-sm shadow-[0_8px_30px_rgba(15,34,51,0.07)] ${
                b.me ? "ml-auto rounded-br-md bg-primary text-white" : "rounded-bl-md bg-surface text-ink"
              }`}
            >
              {b.text}
            </motion.div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-2 text-xs font-medium text-ink-soft">
          {[
            [Sparkles, "AI understands"],
            [ShieldCheck, "Backend enforces"],
            [CalendarCheck, "Never double-booked"],
          ].map(([Icon, label]) => {
            const I = Icon as typeof Sparkles;
            return (
              <span key={label as string} className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5 backdrop-blur">
                <I className="size-3.5 text-mint-deep" /> {label as string}
              </span>
            );
          })}
        </div>
      </div>
      <div className="relative text-xs text-ink-muted">Asia/Karachi · ShifaCare Family Clinic</div>
    </section>
  );
}
