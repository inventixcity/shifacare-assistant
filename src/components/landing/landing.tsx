"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Plus } from "lucide-react";
import { motion, useMotionValue, useScroll, useSpring, useTransform } from "motion/react";
import { WaveText } from "@/components/effects/wave-text";
import { Button } from "@/components/ui/button";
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
  { img: "doctor-nadia", n: "Dr. Nadia Rehman", r: "General Physician", d: "Mon-Fri", h: "10:00 - 13:00" },
  { img: "doctor-kashif", n: "Dr. Kashif Mir", r: "Dentist", d: "Mon, Wed, Fri", h: "15:00 - 18:00" },
  { img: "doctor-amna", n: "Dr. Amna Farooq", r: "Paediatrician", d: "Tue, Thu", h: "11:00 - 14:00" },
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
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: 0.8, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

const Coral = ({ children }: { children: React.ReactNode }) => (
  <em className="not-italic text-[#FF7A59]">{children}</em>
);

function ParallaxBand() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-12%", "12%"]);
  return (
    <div ref={ref} className="relative h-[60vh] min-h-[360px] overflow-hidden">
      <motion.div style={{ y }} className="absolute inset-x-0 -inset-y-[15%]">
        <Image src="/images/care-hands.webp" alt="Caring hands" fill sizes="100vw" className="object-cover" />
      </motion.div>
      <div className="absolute inset-0 grid place-items-center px-6">
        <p className="max-w-2xl rounded-[28px] bg-white/95 px-8 py-6 text-center text-2xl font-extrabold tracking-tight sm:text-4xl">Care that starts with a <Coral>simple message.</Coral></p>
      </div>
    </div>
  );
}

const cardCls =
  "pointer-events-auto h-full rounded-[28px] border border-[rgba(14,34,51,0.1)] bg-white p-7 shadow-[0_8px_30px_rgba(14,34,51,0.06)]";

const NAV = [
  { id: "how", label: "How it works" },
  { id: "doctors", label: "Doctors" },
  { id: "safety", label: "Safety" },
];

function Magnetic({ children }: { children: React.ReactNode }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 16 });
  const sy = useSpring(y, { stiffness: 220, damping: 16 });
  return (
    <motion.div
      style={{ x: sx, y: sy }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * 0.3);
        y.set((e.clientY - (r.top + r.height / 2)) * 0.3);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

function Nav() {
  const [active, setActive] = useState("");
  const [small, setSmall] = useState(false);
  const { scrollYProgress } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 140, damping: 24, mass: 0.3 });

  useEffect(() => {
    const onScroll = () => setSmall(window.scrollY > 60);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    ["top", ...NAV.map((n) => n.id), "cta"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => {
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
    };
  }, []);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center px-3">
      <motion.nav
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1, scale: small ? 0.94 : 1 }}
        transition={{ duration: 0.7, ease: EASE }}
        className="pointer-events-auto relative mt-3 flex w-full max-w-4xl items-center justify-between gap-3 overflow-hidden rounded-full border border-[rgba(14,34,51,0.1)] bg-white/95 py-2 pl-5 pr-2 shadow-[0_8px_30px_rgba(14,34,51,0.08)]"
      >
        <Link href="/" className="flex items-center gap-2 text-[17px] font-extrabold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#1D6FB8] text-white">
            <Plus size={16} strokeWidth={3} />
          </span>
          ShifaCare
        </Link>
        <div className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <a key={n.id} href={`#${n.id}`} className="relative whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold text-[#3B4E5E] transition-colors hover:text-[#0E2233]">
              {active === n.id && (
                <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-[#E8F1F3]" transition={{ type: "spring", stiffness: 380, damping: 32 }} />
              )}
              <span className="relative">{n.label}</span>
            </a>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <motion.span
            animate={{ width: small ? 0 : "auto", opacity: small ? 0 : 1 }}
            className="hidden items-center gap-2 overflow-hidden whitespace-nowrap font-mono text-[11px] text-[#3B4E5E] lg:flex"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF7A59] opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF7A59]" />
            </span>
            Clinic date: Tue 15 Dec 2026
          </motion.span>
          <Button asChild variant="secondary" size="sm" className="hidden sm:inline-flex">
            <Link href="/login">Sign in</Link>
          </Button>
          <Magnetic>
            <Button asChild variant="primary" size="sm">
              <Link href="/login">Open the assistant</Link>
            </Button>
          </Magnetic>
        </div>
        <motion.div style={{ scaleX: bar }} className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-[#FF7A59]" />
      </motion.nav>
    </header>
  );
}

export function Landing() {
  const stage = useRef(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = reduced ? null : new Lenis({ anchors: true, lerp: 0.1, autoRaf: true });
    let tops: number[] = [];
    const measure = () => {
      tops = IDS.map((id) => document.getElementById(id)?.offsetTop ?? 0);
    };
    const update = () => {
      const y = window.scrollY + window.innerHeight * 0.55;
      let st = 0;
      for (let i = 0; i < tops.length - 1; i++) {
        if (y >= tops[i + 1]) st = i + 1;
        else {
          st = i + Math.max(0, (y - tops[i]) / Math.max(1, tops[i + 1] - tops[i]));
          break;
        }
      }
      stage.current = st;
    };
    measure();
    update();
    const onResize = () => {
      measure();
      update();
    };
    const t = window.setTimeout(onResize, 1200);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(t);
      lenis?.destroy();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div className="relative bg-[#F3F7F8] text-[#0E2233]">
      <style>{`@keyframes sc-marquee{from{transform:translate3d(0,0,0)}to{transform:translate3d(-50%,0,0)}}
.sc-marquee{animation:sc-marquee 40s linear infinite;will-change:transform}
@media (prefers-reduced-motion:reduce){.sc-marquee{animation:none}}
.landing-hero .wave-text-content{padding-top:104px}
.landing-hero .wave-text-headline{font-size:clamp(56px,9.2cqw,150px);line-height:0.95}
.landing-hero .wave-text-support{width:46%}
@container (max-width: 600px){.landing-hero .wave-text-headline{font-size:clamp(48px,15cqw,90px)}}`}</style>

      <Nav />

      <div className="pointer-events-none fixed inset-0 z-[15]" aria-hidden>
        <Scene stage={stage} />
      </div>

      <main className="relative z-10">
        <section id="top" className="landing-hero relative">
          <WaveText
            eyebrow="ShifaCare Assistant"
            edition="Tue 15 Dec 2026"
            headline={"Book your clinic\nvisit in plain\nwords."}
            description="English or Roman Urdu. The assistant checks the real schedule, you confirm, reception sees it instantly."
            actionLabel=""
            caption="Move the pointer through the water to make a ripple."
            waveHeight={0.46}
            speed={0.9}
            amplitude={120}
            direction="left"
          />
          <div className="pointer-events-none absolute bottom-[120px] left-[clamp(24px,4.5vw,80px)] z-10 flex flex-col items-start gap-4 sm:bottom-[110px]">
            <motion.span
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3, ease: EASE }}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-[rgba(14,34,51,0.12)] bg-white px-4 py-1.5 font-mono text-xs font-medium text-[#1F8F78]"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF7A59] opacity-70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF7A59]" />
              </span>
              Clinic date: Tue 15 Dec 2026
            </motion.span>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.45, ease: EASE }}
              className="pointer-events-auto flex flex-wrap gap-3"
            >
              <Button asChild variant="coral" size="lg"><Link href="/login">Open the assistant</Link></Button>
              <Button asChild variant="secondary" size="lg"><a href="#how">See how it works</a></Button>
            </motion.div>
          </div>
        </section>

        <section id="how" className="mx-auto min-h-screen max-w-6xl px-6 py-28">
          <div className="grid items-start gap-12 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <Reveal>
                <p className="font-mono text-xs uppercase tracking-widest text-[#1F8F78]">How it works</p>
                <h2 className="mt-3 max-w-lg text-4xl font-extrabold tracking-tight sm:text-5xl">Four steps, <Coral>one</Coral> sentence</h2>
              </Reveal>
              <div className="mt-10 grid gap-5 sm:grid-cols-2">
                {STEPS.map((s, i) => (
                  <Reveal key={s.t} delay={i * 0.07}>
                    <div className={cardCls}>
                      <span className="font-mono text-3xl font-bold text-[#FF7A59]">0{i + 1}</span>
                      <h3 className="mt-3 text-lg font-bold">{s.t}</h3>
                      <p className="mt-2 text-[15px] leading-relaxed text-[#3B4E5E]">{s.d}</p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
            <Reveal className="lg:sticky lg:top-28">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] border border-[rgba(14,34,51,0.1)] bg-white">
                <Image src="/images/hero-phone.webp" alt="A doctor in a white coat using a phone" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
                <div className="absolute inset-x-3 bottom-3 rounded-[20px] bg-white/95 px-5 py-3 text-sm font-semibold">Book from your phone, in your words.</div>
              </div>
            </Reveal>
          </div>
        </section>

        <section id="doctors" className="mx-auto min-h-screen max-w-6xl px-6 py-28">
          <Reveal>
            <p className="font-mono text-xs uppercase tracking-widest text-[#1F8F78]">Our doctors</p>
            <h2 className="mt-3 max-w-lg text-4xl font-extrabold tracking-tight sm:text-5xl">Three specialists, <Coral>clear</Coral> hours</h2>
          </Reveal>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {DOCTORS.map((d, i) => (
              <Reveal key={d.n} delay={i * 0.08}>
                <div className="group pointer-events-auto relative aspect-[3/4] overflow-hidden rounded-[28px] border border-[rgba(14,34,51,0.1)] bg-white">
                  <Image src={`/images/${d.img}.webp`} alt={d.n} fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover transition-transform duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]" />
                  <div className="absolute inset-x-3 bottom-3 rounded-[22px] bg-white/95 p-4">
                    <h3 className="text-lg font-bold">{d.n}</h3>
                    <p className="text-sm font-semibold text-[#1D6FB8]">{d.r}</p>
                    <p className="mt-2 font-mono text-xs text-[#3B4E5E]">{d.d} <span className="text-[#1F8F78]">{d.h}</span></p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="reception" className="mx-auto max-w-6xl px-6 py-20">
          <div className="grid items-center gap-10 overflow-hidden rounded-[28px] border border-[rgba(14,34,51,0.1)] bg-white p-4 md:grid-cols-2">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[22px]">
              <Image src="/images/reception-desk.webp" alt="Bright clinic reception desk" fill sizes="(min-width:768px) 45vw, 100vw" className="object-cover" />
            </div>
            <Reveal className="p-4 md:p-8">
              <p className="font-mono text-xs uppercase tracking-widest text-[#1F8F78]">Reception</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Reception sees it <Coral>instantly</Coral></h2>
              <p className="mt-4 text-[15px] leading-relaxed text-[#3B4E5E]">The moment you confirm, the schedule board updates. Freed slots open up and the change history records who changed what, and when.</p>
            </Reveal>
          </div>
        </section>

        <section id="safety" className="mx-auto min-h-screen max-w-6xl px-6 py-28">
          <Reveal>
            <p className="font-mono text-xs uppercase tracking-widest text-[#1F8F78]">Safety promises</p>
            <h2 className="mt-3 max-w-xl text-4xl font-extrabold tracking-tight sm:text-5xl">The assistant decides. The system <Coral>enforces.</Coral></h2>
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:max-w-3xl">
            {SAFETY.map((s, i) => (
              <Reveal key={s.t} delay={i * 0.07}>
                <div className={cardCls}>
                  <div className="h-1.5 w-10 rounded-full bg-[#2FB89B]" />
                  <h3 className="mt-4 text-lg font-bold">{s.t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#3B4E5E]">{s.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <ParallaxBand />

        <div className="overflow-hidden border-y border-[rgba(14,34,51,0.1)] bg-white py-5">
          <div className="sc-marquee flex w-max gap-4">
            {[...EXAMPLES, ...EXAMPLES].map((e, i) => (
              <span key={i} className="whitespace-nowrap rounded-full border border-[rgba(29,111,184,0.25)] bg-[#F3F7F8] px-5 py-2 font-mono text-sm text-[#145392]">
                &ldquo;{e}&rdquo;
              </span>
            ))}
          </div>
        </div>

        <section id="cta" className="mx-auto flex min-h-screen max-w-6xl items-center px-6 py-28">
          <Reveal className="max-w-xl">
            <h2 className="text-4xl font-extrabold tracking-tight sm:text-6xl">Ready when <Coral>you</Coral> are.</h2>
            <p className="mt-5 max-w-md text-lg text-[#3B4E5E]">Say what you need. We will check the schedule and ask you to confirm.</p>
            <div className="pointer-events-auto mt-8 flex flex-wrap gap-3">
              <Button asChild variant="primary" size="lg"><Link href="/login">Open the assistant</Link></Button>
              <Button asChild variant="secondary" size="lg"><a href="#top">Back to top</a></Button>
            </div>
          </Reveal>
        </section>

        <footer className="border-t border-[rgba(14,34,51,0.1)] bg-white px-6 py-8">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 text-sm text-[#5F7282]">
            <span className="font-bold text-[#0E2233]">ShifaCare</span>
            <span>In an emergency call 1122. The assistant never gives medical advice.</span>
            <span className="font-mono text-xs">Photography: Unsplash</span>
          </div>
        </footer>
      </main>
    </div>
  );
}
