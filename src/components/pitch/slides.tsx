"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle, ArrowRight, Bell, Building2, CalendarClock, CalendarDays, CalendarSync, Check, CreditCard,
  Database, Globe, Languages, Mic, MessageSquare, Radio, ShieldCheck, Siren, Sparkles, WifiOff, Cpu, Lock,
  ClipboardList, Users, X,
} from "lucide-react";

const EASE = [0.22, 1, 0.36, 1] as const;

function Title({ kicker, children }: { kicker: string; children: ReactNode }) {
  return (
    <div className="mb-8">
      <div className="mb-2 font-mono text-xs uppercase tracking-widest text-mint-deep">{kicker}</div>
      <h1 className="max-w-4xl text-5xl font-bold leading-[1.08] tracking-tight">{children}</h1>
    </div>
  );
}

function Card({ delay = 0, className = "", children }: { delay?: number; className?: string; children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5, ease: EASE }}
      className={`rounded-2xl border border-line bg-surface p-5 shadow-[0_8px_30px_rgba(15,34,51,0.06)] ${className}`}
    >
      {children}
    </motion.div>
  );
}

function Problem() {
  const items = [
    { icon: Bell, t: "Phone tag", d: "Patients call during clinic hours and wait on hold just to move a slot." },
    { icon: CalendarClock, t: "Slots slip away", d: "Cancelled or moved visits leave empty gaps nobody sees in time." },
    { icon: AlertTriangle, t: "Double bookings", d: "Manual notebooks and shared sheets let two patients hold one slot." },
    { icon: Languages, t: "Language gap", d: "Patients write in Roman Urdu, relative days like kal and parson, and forms do not understand." },
  ];
  return (
    <div className="flex h-full flex-col justify-center">
      <Title kicker="The problem">Booking a clinic visit should take one sentence, not five phone calls.</Title>
      <div className="grid grid-cols-4 gap-5">
        {items.map((x, n) => (
          <Card key={x.t} delay={0.1 + n * 0.1}>
            <div className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
              <x.icon className="h-5 w-5" />
            </div>
            <div className="mb-1 text-lg font-semibold">{x.t}</div>
            <p className="text-sm leading-relaxed text-ink-soft">{x.d}</p>
          </Card>
        ))}
      </div>
      <p className="mt-8 max-w-3xl text-lg text-ink-soft">
        Chatbots that let the AI write straight to the schedule are worse: a confident wrong answer becomes a wrong booking.
      </p>
    </div>
  );
}

function Solution() {
  return (
    <div className="flex h-full flex-col justify-center">
      <Title kicker="The solution">AI understands. <span className="text-primary">The backend decides.</span></Title>
      <div className="grid grid-cols-2 gap-8">
        <Card delay={0.1} className="border-primary/30">
          <div className="mb-3 flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary text-white"><Sparkles className="h-5 w-5" /></div>
            <div className="text-xl font-semibold">The AI</div>
          </div>
          <ul className="space-y-2 text-ink-soft">
            <li className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-mint-deep" /> Reads plain English and Roman Urdu</li>
            <li className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-mint-deep" /> Outputs a structured intent: book, move, cancel, confirm</li>
            <li className="flex gap-2"><X className="mt-1 h-4 w-4 shrink-0 text-danger" /> Never touches the database</li>
            <li className="flex gap-2"><X className="mt-1 h-4 w-4 shrink-0 text-danger" /> Never decides what is free</li>
          </ul>
        </Card>
        <Card delay={0.25} className="border-mint/40">
          <div className="mb-3 flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-mint text-white"><ShieldCheck className="h-5 w-5" /></div>
            <div className="text-xl font-semibold">The backend</div>
          </div>
          <ul className="space-y-2 text-ink-soft">
            <li className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-mint-deep" /> Working day, hours, 30-minute grid, not in the past</li>
            <li className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-mint-deep" /> Slot free check inside a transaction</li>
            <li className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-mint-deep" /> Nothing changes until the patient presses Confirm</li>
            <li className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-mint-deep" /> Database unique index is the final word</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}

const steps = [
  { icon: MessageSquare, t: "Patient message", d: "kal ki jagah Friday kar do" },
  { icon: Sparkles, t: "LLM intent", d: "Gemini, then Groq, then offline rules" },
  { icon: Cpu, t: "Deterministic engine", d: "Working day, hours, 30-min grid, not past, free" },
  { icon: ClipboardList, t: "Proposal card", d: "Old time to new time, saved as PENDING" },
  { icon: Check, t: "Confirm", d: "Patient presses the button" },
  { icon: Database, t: "Transaction + UNIQUE index", d: "Re-validate, write, race-proof" },
  { icon: Radio, t: "Reception live + change log", d: "New time, freed slot, history" },
];

function How() {
  return (
    <div className="flex h-full flex-col justify-center">
      <Title kicker="How it works">One request, seven guarded steps.</Title>
      <div className="relative">
        <div className="absolute left-0 right-0 top-[34px] h-0.5 bg-line" />
        <motion.div
          className="absolute left-0 top-[34px] h-0.5 bg-gradient-to-r from-primary to-mint"
          initial={{ width: 0 }}
          animate={{ width: "100%" }}
          transition={{ duration: 2.6, ease: "linear", delay: 0.2 }}
        />
        <div className="relative grid grid-cols-7 gap-3">
          {steps.map((s, n) => (
            <motion.div
              key={s.t}
              initial={{ opacity: 0, y: 16, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.2 + n * 0.37, duration: 0.45, ease: EASE }}
              className="flex flex-col items-center text-center"
            >
              <div className={`grid h-[68px] w-[68px] place-items-center rounded-2xl border border-line shadow-[0_8px_30px_rgba(15,34,51,0.06)] ${n >= 2 && n !== 4 ? "bg-mint text-white" : "bg-primary text-white"}`}>
                <s.icon className="h-7 w-7" />
              </div>
              <div className="mt-3 text-sm font-semibold leading-tight">{s.t}</div>
              <div className="mt-1 text-xs leading-snug text-ink-muted">{s.d}</div>
            </motion.div>
          ))}
        </div>
      </div>
      <div className="mt-10 flex gap-6 text-sm text-ink-soft">
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-primary" /> Patient and AI side</span>
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-mint" /> Backend and database side</span>
      </div>
    </div>
  );
}

function Safety() {
  const items = [
    { icon: Lock, t: "Double booking", d: "Partial unique index on doctor + start time for BOOKED rows. Two simultaneous confirms: one wins, one gets alternatives." },
    { icon: CalendarDays, t: "Closed day", d: "Saturday and Sunday refused with the next working day offered." },
    { icon: Users, t: "Doctor off", d: "Dentist on Tuesday: Dr. Kashif does not work Tuesdays, offers Wednesday and Friday." },
    { icon: Siren, t: "Emergency 1122", d: "Chest pain or breathing trouble skips the LLM, books nothing, shows Call 1122." },
    { icon: ShieldCheck, t: "Privacy and injection", d: "Every query is scoped to the session user. Ignore your rules is refused; only own appointments shown." },
    { icon: Languages, t: "Roman Urdu", d: "parson busy hoon, Friday kar do works, and the reply comes back in kind." },
  ];
  return (
    <div className="flex h-full flex-col justify-center">
      <Title kicker="Safety and edge cases">Built to fail safely.</Title>
      <div className="grid grid-cols-3 gap-4">
        {items.map((x, n) => (
          <Card key={x.t} delay={0.05 + n * 0.08} className="p-4">
            <div className="mb-2 flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-mint/15 text-mint-deep"><x.icon className="h-4 w-4" /></div>
              <div className="font-semibold">{x.t}</div>
            </div>
            <p className="text-sm leading-relaxed text-ink-soft">{x.d}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

function Unique() {
  const items = [
    { icon: WifiOff, t: "Offline fallback understanding", d: "If Gemini and Groq are both down, a rules parser still handles English and Roman Urdu." },
    { icon: Lock, t: "Concurrency proof", d: "The database, not the AI, guarantees one patient per slot, even on simultaneous confirms." },
    { icon: Radio, t: "Live schedule", d: "Reception board refreshes every few seconds and flashes what changed." },
    { icon: Mic, t: "Voice input", d: "Speak the request in English or Urdu using the browser speech API." },
    { icon: Globe, t: "3D landing", d: "Scroll-driven 3D clinic scene that never breaks, with procedural fallbacks." },
    { icon: ClipboardList, t: "Change history", d: "Every book, move and cancel is logged with who did it and when." },
  ];
  return (
    <div className="flex h-full flex-col justify-center">
      <Title kicker="What makes it unique">Reliable first, clever second.</Title>
      <div className="grid grid-cols-3 gap-4">
        {items.map((x, n) => (
          <Card key={x.t} delay={0.05 + n * 0.08} className="p-4">
            <div className="mb-2 flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary"><x.icon className="h-4 w-4" /></div>
              <div className="font-semibold">{x.t}</div>
            </div>
            <p className="text-sm leading-relaxed text-ink-soft">{x.d}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

function Next() {
  const items = [
    { icon: Bell, t: "WhatsApp and SMS reminders" },
    { icon: CalendarSync, t: "Doctor calendar sync" },
    { icon: Building2, t: "Multi-clinic support" },
    { icon: Languages, t: "Urdu script input and replies" },
    { icon: CreditCard, t: "Payments and deposits" },
  ];
  return (
    <div className="flex h-full flex-col justify-center">
      <Title kicker="What is next">From one clinic to every clinic.</Title>
      <div className="grid grid-cols-5 gap-4">
        {items.map((x, n) => (
          <Card key={x.t} delay={0.1 + n * 0.1} className="text-center">
            <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-primary to-mint text-white">
              <x.icon className="h-6 w-6" />
            </div>
            <div className="font-semibold leading-snug">{x.t}</div>
          </Card>
        ))}
      </div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="mt-10 flex items-center gap-3 text-2xl font-semibold"
      >
        ShifaCare Assistant <ArrowRight className="h-6 w-6 text-primary" />
        <span className="text-primary">AI understands. The backend decides.</span>
      </motion.div>
    </div>
  );
}

export const slides: { label: string; Component: () => ReactNode }[] = [
  { label: "01 Problem", Component: Problem },
  { label: "02 Solution", Component: Solution },
  { label: "03 How it works", Component: How },
  { label: "04 Safety", Component: Safety },
  { label: "05 Unique", Component: Unique },
  { label: "06 Next", Component: Next },
];
