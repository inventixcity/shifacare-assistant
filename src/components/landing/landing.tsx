"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import Lenis from "lenis";

const Scene = dynamic(() => import("./scene"), { ssr: false });

const EASE = [0.22, 1, 0.36, 1] as const;
const IDS = ["top", "how", "doctors", "safety", "cta"];

const STEPS = [
  { t: "You ask", d: "Type or speak naturally, in English or Roman Urdu. No forms, no menus." },
  { t: "The assistant understands", d: "It works out the doctor, the day and the time, even from \"parson busy hoon\"." },
  { t: "The real schedule is checked", d: "Every request is validated against the clinic system, never guessed." },
  { t: "You confirm", d: "Nothing changes until you say yes. Reception sees the update instantly." },
];

const DOCTORS = [
  { n: "Dr. Nadia Rehman", r: "General Physician", d: "Mon-Fri", h: "10:00 - 13:00" },
  { n: "Dr. Kashif Mir", r: "Dentist", d: "Mon, Wed, Fri", h: "15:00 - 18:00" },
  { n: "Dr. Amna Farooq", r: "Paediatrician", d: "Tue, Thu", h: "11:00 - 14:00" },
];

const SAFETY = [
  { t: "Never double-booked", d: "The database itself refuses two patients in one slot." },
  { t: "Nothing without your OK", d: "Every booking, move or cancellation waits for your confirmation." },
  { t: "Your data stays yours", d: "You only ever see your own appointments. Never anyone else's." },
  { t: "Emergencies go to 1122", d: "Chest pain or trouble breathing? The assistant sends you to call 1122 right away." },
];

const EXAMPLES = [
  "parson busy hoon, Friday kar do",
  "Book me with the dentist on Wednesday at 4",
  "kal ka appointment cancel kar do",
  "Move my visit to the same time next Monday",
  "bacche ke liye Dr. Amna ka time chahiye",
  "What time is Dr. Nadia free on Thursday?",
];

function Reveal({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: 0.8, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

const btnPrimary =
  "pointer-events-auto inline-flex items-center justify-center rounded-xl bg-primary px-6 py-3.5 text-[15px] font-semibold text-white shadow-[0_8px_24px_rgba(29,111,184,0.35)] transition hover:-translate-y-0.5 hover:bg-[#155A96]";
const btnGhost =
  "pointer-events-auto inline-flex items-center justify-center rounded-xl border border-[rgba(15,34,51,0.15)] bg-white/80 px-6 py-3.5 text-[15px] font-semibold text-[#0F2233] backdrop-blur transition hover:-translate-y-0.5 hover:bg-white";

export function Landing() {
  const stage = useRef(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lenis: Lenis | null = null;
    let raf = 0;
    if (!reduced) {
      lenis = new Lenis({ anchors: true, lerp: 0.09 });
      const loop = (t: number) => {
        lenis?.raf(t);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }
    const update = () => {
      const els = IDS.map((id) => document.getElementById(id));
      const y = window.scrollY + window.innerHeight * 0.55;
      let st = 0;
      for (let i = 0; i < els.length - 1; i++) {
        const a = els[i];
        const b = els[i + 1];
        if (!a || !b) continue;
        const top = a.offsetTop;
        const next = b.offsetTop;
        if (y >= next) st = i + 1;
        else if (y >= top) {
          st = i + (y - top) / Math.max(1, next - top);
          break;
        }
      }
      stage.current = st;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(raf);
      lenis?.destroy();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div className="relative bg-[#F4F8F8] text-[#0F2233]">
      <style>{`@keyframes sc-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}
.sc-marquee{animation:sc-marquee 38s linear infinite}
@media (prefers-reduced-motion:reduce){.sc-marquee{animation:none}}`}</style>

      {/* fixed 3D layer */}
      <div className="fixed inset-0 z-0" aria-hidden>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_20%,#E3F3F5_0%,#F4F8F8_60%)]" />
        <Scene stage={stage} />
      </div>

      {/* header */}
      <header className="fixed inset-x-0 top-0 z-30">
        <div className="mx-auto mt-3 flex max-w-6xl items-center justify-between rounded-2xl border border-[rgba(15,34,51,0.08)] bg-white/75 px-5 py-3 backdrop-blur-md">
          <Link href="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-white">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
            </span>
            ShifaCare
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-[#3B4E5E] md:flex">
            <a href="#how" className="hover:text-primary">How it works</a>
            <a href="#doctors" className="hover:text-primary">Doctors</a>
            <a href="#safety" className="hover:text-primary">Safety</a>
          </nav>
          <Link href="/login" className="rounded-xl bg-[#0F2233] px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary">
            Sign in
          </Link>
        </div>
      </header>

      <main className="pointer-events-none relative z-10">
        {/* hero */}
        <section id="top" className="mx-auto flex min-h-screen max-w-6xl items-center px-6 pt-24">
          <div className="max-w-xl">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EASE }}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-[rgba(52,179,154,0.4)] bg-white/80 px-4 py-1.5 font-mono text-xs font-medium text-[#23927D] backdrop-blur"
            >
              <span className="h-2 w-2 rounded-full bg-[#34B39A]" /> Clinic date: Tue 15 Dec 2026
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.1, ease: EASE }}
              className="mt-6 text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl"
            >
              Book your clinic visit in <span className="text-primary">plain words</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.25, ease: EASE }}
              className="mt-6 max-w-md text-lg leading-relaxed text-[#3B4E5E]"
            >
              English or Roman Urdu. The assistant checks the real schedule, you confirm, reception sees it instantly.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.4, ease: EASE }}
              className="mt-9 flex flex-wrap gap-3"
            >
              <Link href="/login" className={btnPrimary}>Open the assistant</Link>
              <a href="#how" className={btnGhost}>See how it works</a>
            </motion.div>
            <p className="mt-6 font-mono text-xs text-[#5F7282]">Drag the stethoscope to turn it</p>
          </div>
        </section>

        {/* how */}
        <section id="how" className="mx-auto min-h-screen max-w-6xl px-6 py-28">
          <Reveal>
            <p className="font-mono text-xs uppercase tracking-widest text-[#23927D]">How it works</p>
            <h2 className="mt-3 max-w-lg text-4xl font-extrabold tracking-tight sm:text-5xl">Four steps, one sentence</h2>
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:max-w-3xl">
            {STEPS.map((s, i) => (
              <Reveal key={s.t} delay={i * 0.08}>
                <div className="pointer-events-auto h-full rounded-2xl border border-[rgba(15,34,51,0.1)] bg-white/90 p-6 shadow-[0_8px_30px_rgba(15,34,51,0.06)] backdrop-blur">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#E1F4EF] font-mono text-sm font-bold text-[#23927D]">
                    {i + 1}
                  </span>
                  <h3 className="mt-4 text-lg font-bold">{s.t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#3B4E5E]">{s.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* doctors */}
        <section id="doctors" className="mx-auto min-h-screen max-w-6xl px-6 py-28">
          <Reveal>
            <p className="font-mono text-xs uppercase tracking-widest text-[#23927D]">Our doctors</p>
            <h2 className="mt-3 max-w-lg text-4xl font-extrabold tracking-tight sm:text-5xl">Three specialists, clear hours</h2>
          </Reveal>
          <div className="mt-12 grid gap-4 md:grid-cols-3 lg:max-w-4xl">
            {DOCTORS.map((d, i) => (
              <Reveal key={d.n} delay={i * 0.1}>
                <div className="pointer-events-auto h-full rounded-2xl border border-[rgba(15,34,51,0.1)] bg-white/90 p-6 shadow-[0_8px_30px_rgba(15,34,51,0.06)] backdrop-blur transition hover:-translate-y-1">
                  <div className="grid h-12 w-12 place-items-center rounded-full bg-primary text-lg font-bold text-white">
                    {d.n.split(" ")[1][0]}
                  </div>
                  <h3 className="mt-4 text-lg font-bold">{d.n}</h3>
                  <p className="text-sm font-medium text-primary">{d.r}</p>
                  <div className="mt-4 space-y-1 font-mono text-xs text-[#3B4E5E]">
                    <p>{d.d}</p>
                    <p className="text-[#23927D]">{d.h}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* safety */}
        <section id="safety" className="mx-auto min-h-screen max-w-6xl px-6 py-28">
          <Reveal>
            <p className="font-mono text-xs uppercase tracking-widest text-[#23927D]">Safety promises</p>
            <h2 className="mt-3 max-w-lg text-4xl font-extrabold tracking-tight sm:text-5xl">The assistant decides. The system enforces.</h2>
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:max-w-3xl">
            {SAFETY.map((s, i) => (
              <Reveal key={s.t} delay={i * 0.08}>
                <div className="pointer-events-auto h-full rounded-2xl border border-[rgba(15,34,51,0.1)] bg-white/90 p-6 shadow-[0_8px_30px_rgba(15,34,51,0.06)] backdrop-blur">
                  <div className="h-1 w-10 rounded-full bg-[#34B39A]" />
                  <h3 className="mt-4 text-lg font-bold">{s.t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#3B4E5E]">{s.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* marquee */}
        <div className="overflow-hidden border-y border-[rgba(15,34,51,0.1)] bg-white/90 py-5 backdrop-blur">
          <div className="sc-marquee flex w-max gap-4">
            {[...EXAMPLES, ...EXAMPLES].map((e, i) => (
              <span key={i} className="whitespace-nowrap rounded-full border border-[rgba(29,111,184,0.25)] bg-[#F4F8F8] px-5 py-2 font-mono text-sm text-[#155A96]">
                &ldquo;{e}&rdquo;
              </span>
            ))}
          </div>
        </div>

        {/* cta */}
        <section id="cta" className="mx-auto flex min-h-screen max-w-6xl items-center px-6 py-28">
          <Reveal className="max-w-xl">
            <h2 className="text-4xl font-extrabold tracking-tight sm:text-6xl">Ready when you are.</h2>
            <p className="mt-5 max-w-md text-lg text-[#3B4E5E]">Say what you need. We will check the schedule and ask you to confirm.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/login" className={btnPrimary}>Open the assistant</Link>
              <a href="#top" className={btnGhost}>Back to top</a>
            </div>
          </Reveal>
        </section>

        <footer className="pointer-events-auto border-t border-[rgba(15,34,51,0.1)] bg-white/90 px-6 py-8 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 text-sm text-[#5F7282]">
            <span className="font-bold text-[#0F2233]">ShifaCare</span>
            <span>In an emergency call 1122. The assistant never gives medical advice.</span>
            <span className="font-mono text-xs">Clinic date: Tue 15 Dec 2026</span>
          </div>
        </footer>
      </main>
    </div>
  );
}
