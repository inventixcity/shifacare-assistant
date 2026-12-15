"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import {
  motion,
  useMotionValueEvent,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import Lenis from "lenis";
import { WaveText } from "@/components/effects/wave-text";
import { Button } from "@/components/ui/button";

const Scene = dynamic(() => import("./scene"), { ssr: false });

const EASE = [0.22, 1, 0.36, 1] as const;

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

const NAV = [
  { id: "how", label: "How it works" },
  { id: "doctors", label: "Doctors" },
  { id: "safety", label: "Safety" },
];

const Coral = ({ children }: { children: React.ReactNode }) => <em className="not-italic text-[#FF7A59]">{children}</em>;
const Eyebrow = ({ children }: { children: React.ReactNode }) => (
  <p className="font-mono text-xs uppercase tracking-widest text-[#1F8F78]">{children}</p>
);
const cardCls = "h-full rounded-[28px] border border-[rgba(14,34,51,0.1)] bg-white p-7 shadow-[0_8px_30px_rgba(14,34,51,0.06)]";
const container = "mx-auto w-full max-w-7xl px-6";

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

function Photo({ src, alt, ratio, sizes, className = "" }: { src: string; alt: string; ratio: string; sizes: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-[28px] border border-[rgba(14,34,51,0.1)] bg-[#E8F1F3] ${ratio} ${className}`}>
      <Image src={`/images/${src}.webp`} alt={alt} fill sizes={sizes} className="object-cover" />
    </div>
  );
}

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
  const [hidden, setHidden] = useState(false);
  const { scrollY, scrollYProgress } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 140, damping: 24, mass: 0.3 });

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setSmall(y > 60);
    if (y > prev && y > 200) setHidden(true);
    else if (y < prev) setHidden(false);
  });

  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), {
      rootMargin: "-45% 0px -50% 0px",
    });
    ["top", ...NAV.map((n) => n.id), "cta"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  const spring = { type: "spring", stiffness: 320, damping: 32 } as const;
  return (
    <motion.header
      initial={{ y: -90 }}
      animate={{ y: hidden ? -110 : 0 }}
      transition={spring}
      className="pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center px-3"
    >
      <motion.nav
        layout
        transition={spring}
        style={{ borderRadius: 9999 }}
        className={`pointer-events-auto relative mt-3 flex w-full items-center justify-between gap-3 overflow-hidden border border-[rgba(14,34,51,0.1)] bg-white/95 shadow-[0_8px_30px_rgba(14,34,51,0.08)] ${
          small ? "max-w-3xl py-1.5 pl-4 pr-1.5" : "max-w-5xl py-2.5 pl-5 pr-2.5"
        }`}
      >
        <motion.div layout="position">
          <Link href="/" className="flex items-center gap-2 text-[17px] font-extrabold tracking-tight">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[#1D6FB8] text-white">
              <Plus size={16} strokeWidth={3} />
            </span>
            ShifaCare
          </Link>
        </motion.div>
        <motion.div layout="position" className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <a key={n.id} href={`#${n.id}`} className="group relative rounded-full px-4 py-2 text-sm font-semibold text-[#3B4E5E] transition-colors hover:text-[#0E2233]">
              {active === n.id && (
                <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-[#E8F1F3]" transition={{ type: "spring", stiffness: 380, damping: 30 }} />
              )}
              <span className="relative">
                {n.label}
                <span className="absolute inset-x-0 -bottom-0.5 h-[2px] origin-left scale-x-0 rounded-full bg-[#FF7A59] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100" />
              </span>
            </a>
          ))}
        </motion.div>
        <motion.div layout="position" className="flex items-center gap-2">
          <span className="hidden items-center gap-2 whitespace-nowrap font-mono text-[11px] text-[#3B4E5E] xl:flex">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF7A59] opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF7A59]" />
            </span>
            Clinic date: Tue 15 Dec 2026
          </span>
          <Button asChild variant="secondary" size="sm" className="hidden sm:inline-flex">
            <Link href="/login">Sign in</Link>
          </Button>
          <Magnetic>
            <Button asChild variant="primary" size="sm">
              <Link href="/login">Open the assistant</Link>
            </Button>
          </Magnetic>
        </motion.div>
        <motion.div style={{ scaleX: bar }} className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-[#FF7A59]" />
      </motion.nav>
    </motion.header>
  );
}

function Caption({ p, a, b, side, t, d }: { p: MotionValue<number>; a: number; b: number; side: "l" | "r"; t: string; d: string }) {
  // Keyframe offsets must stay inside [0, 1]; the first caption starts visible and the last one stays visible.
  const A = Math.max(0, a);
  const B = Math.min(1, b);
  const range = [A, A + 0.06, B - 0.06, B];
  const opacity = useTransform(p, range, [a <= 0 ? 1 : 0, 1, 1, b >= 1 ? 1 : 0]);
  const y = useTransform(p, range, [a <= 0 ? 0 : 28, 0, 0, b >= 1 ? 0 : -28]);
  return (
    <motion.div style={{ opacity, y }} className={`absolute inset-x-0 top-1/2 -translate-y-1/2 ${side === "l" ? "text-left lg:text-right" : "text-left"}`}>
      <div className="inline-block max-w-sm rounded-[28px] border border-[rgba(14,34,51,0.1)] bg-white p-6 text-left shadow-[0_8px_30px_rgba(14,34,51,0.06)]">
        <div className="h-1.5 w-10 rounded-full bg-[#FF7A59]" />
        <h3 className="mt-4 text-xl font-bold">{t}</h3>
        <p className="mt-2 text-[15px] leading-relaxed text-[#3B4E5E]">{d}</p>
      </div>
    </motion.div>
  );
}

function Showcase() {
  const ref = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    progress.current = v;
  });
  return (
    <section id="safety" ref={ref} className="relative h-[280vh]">
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
        <div className={`${container} mb-4 text-center`}>
          <Eyebrow>Safety promises</Eyebrow>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">The assistant decides. The system <Coral>enforces.</Coral></h2>
        </div>
        <div className={`${container} grid flex-1 grid-rows-[minmax(0,45%)_1fr] gap-4 lg:grid-cols-[1fr_minmax(320px,460px)_1fr] lg:grid-rows-1 lg:gap-8`}>
          <div className="relative order-2 hidden lg:order-1 lg:block">
            <Caption p={scrollYProgress} a={0.0} b={0.5} side="l" t={SAFETY[0].t} d={SAFETY[0].d} />
            <Caption p={scrollYProgress} a={0.5} b={1.01} side="l" t={SAFETY[2].t} d={SAFETY[2].d} />
          </div>
          <div className="order-1 min-h-0 lg:order-2">
            <Scene variant="show" progress={progress} />
          </div>
          <div className="relative order-3 min-h-0">
            <div className="lg:hidden">
              <MobileCaptions p={scrollYProgress} />
            </div>
            <div className="hidden lg:block">
              <Caption p={scrollYProgress} a={0.0} b={0.5} side="r" t={SAFETY[1].t} d={SAFETY[1].d} />
              <Caption p={scrollYProgress} a={0.5} b={1.01} side="r" t={SAFETY[3].t} d={SAFETY[3].d} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function MobileCaptions({ p }: { p: MotionValue<number> }) {
  return (
    <div className="relative h-40">
      {SAFETY.map((s, i) => (
        <Caption key={s.t} p={p} a={i * 0.25} b={(i + 1) * 0.25 + (i === 3 ? 0.01 : 0)} side="r" t={s.t} d={s.d} />
      ))}
    </div>
  );
}

function ParallaxBand() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-10%", "10%"]);
  return (
    <div ref={ref} className="relative h-[55vh] min-h-[320px] overflow-hidden">
      <motion.div style={{ y }} className="absolute inset-x-0 -inset-y-[12%]">
        <Image src="/images/care-hands.webp" alt="Caring hands" fill sizes="100vw" className="object-cover" />
      </motion.div>
    </div>
  );
}

export function Landing() {
  const heroProgress = useRef(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = reduced ? null : new Lenis({ anchors: true, lerp: 0.1, autoRaf: true });
    return () => lenis?.destroy();
  }, []);

  return (
    <div className="relative bg-[#F3F7F8] text-[#0E2233]">
      <style>{`@keyframes sc-marquee{from{transform:translate3d(0,0,0)}to{transform:translate3d(-50%,0,0)}}
.sc-marquee{animation:sc-marquee 40s linear infinite;will-change:transform}
@media (prefers-reduced-motion:reduce){.sc-marquee{animation:none}}
.landing-band .wave-text-root{min-height:0;height:300px}
.landing-band .wave-text-content{min-height:0;padding:0}
.landing-band .wave-text-masthead,.landing-band .wave-text-body,.landing-band .wave-text-support,.landing-band .wave-text-caption,.landing-band .wave-text-headline{display:none}`}</style>

      <Nav />

      <main>
        <section id="top" className="pt-28">
          <div className={`${container} grid items-center gap-8 pb-10 lg:grid-cols-2`}>
            <div>
              <motion.span
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: EASE }}
                className="inline-flex items-center gap-2 rounded-full border border-[rgba(14,34,51,0.12)] bg-white px-4 py-1.5 font-mono text-xs font-medium text-[#1F8F78]"
              >
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF7A59] opacity-70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF7A59]" />
                </span>
                Clinic date: Tue 15 Dec 2026
              </motion.span>
              <motion.h1
                initial={{ opacity: 0, y: 36 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.1, ease: EASE }}
                className="mt-6 text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl xl:text-7xl"
              >
                Book your clinic visit in <Coral>plain words</Coral>
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.25, ease: EASE }}
                className="mt-6 max-w-md text-lg leading-relaxed text-[#3B4E5E]"
              >
                English or Roman Urdu. The assistant checks the real schedule, you confirm, reception sees it instantly.
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.4, ease: EASE }}
                className="mt-8 flex flex-wrap gap-3"
              >
                <Button asChild variant="primary" size="lg"><Link href="/login">Open the assistant</Link></Button>
                <Button asChild variant="secondary" size="lg"><a href="#how">See how it works</a></Button>
              </motion.div>
            </div>
            <div className="h-[340px] sm:h-[460px] lg:h-[540px]">
              <Scene variant="hero" progress={heroProgress} />
            </div>
          </div>
          <div className="landing-band">
            <WaveText
              headingAs="h2"
              eyebrow=""
              edition=""
              headline=""
              description=""
              actionLabel=""
              caption=""
              waveHeight={0.5}
              speed={0.9}
              amplitude={70}
              direction="left"
              className="h-[300px]"
            />
          </div>
        </section>

        <section id="how" className={`${container} py-24`}>
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div>
              <Reveal>
                <Eyebrow>How it works</Eyebrow>
                <h2 className="mt-3 max-w-lg text-4xl font-extrabold tracking-tight sm:text-5xl">Four steps, <Coral>one</Coral> sentence</h2>
              </Reveal>
              <div className="mt-8 grid gap-6 sm:grid-cols-2">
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
            <Reveal>
              <Photo src="hero-phone" alt="A doctor in a white coat using a phone" ratio="aspect-[4/3]" sizes="(min-width:1024px) 45vw, 100vw" />
            </Reveal>
          </div>
        </section>

        <section id="doctors" className={`${container} py-24`}>
          <Reveal>
            <Eyebrow>Our doctors</Eyebrow>
            <h2 className="mt-3 max-w-lg text-4xl font-extrabold tracking-tight sm:text-5xl">Three specialists, <Coral>clear</Coral> hours</h2>
          </Reveal>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {DOCTORS.map((d, i) => (
              <Reveal key={d.n} delay={i * 0.08}>
                <div className="group h-full overflow-hidden rounded-[28px] border border-[rgba(14,34,51,0.1)] bg-white shadow-[0_8px_30px_rgba(14,34,51,0.06)]">
                  <div className="relative aspect-[4/5] overflow-hidden">
                    <Image src={`/images/${d.img}.webp`} alt={d.n} fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover transition-transform duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]" />
                  </div>
                  <div className="p-6">
                    <h3 className="text-lg font-bold">{d.n}</h3>
                    <p className="text-sm font-semibold text-[#1D6FB8]">{d.r}</p>
                    <p className="mt-3 font-mono text-xs text-[#3B4E5E]">{d.d} <span className="text-[#1F8F78]">{d.h}</span></p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="reception" className={`${container} py-24`}>
          <div className="grid items-center gap-8 md:grid-cols-2">
            <Reveal>
              <Photo src="reception-desk" alt="Bright clinic reception desk" ratio="aspect-[4/3]" sizes="(min-width:768px) 45vw, 100vw" />
            </Reveal>
            <Reveal>
              <Eyebrow>Reception</Eyebrow>
              <h2 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">Reception sees it <Coral>instantly</Coral></h2>
              <p className="mt-5 max-w-md text-[17px] leading-relaxed text-[#3B4E5E]">The moment you confirm, the schedule board updates. Freed slots open up and the change history records who changed what, and when.</p>
            </Reveal>
          </div>
        </section>

        <ParallaxBand />

        <Showcase />

        <div className="overflow-hidden border-y border-[rgba(14,34,51,0.1)] bg-white py-5">
          <div className="sc-marquee flex w-max gap-4">
            {[...EXAMPLES, ...EXAMPLES].map((e, i) => (
              <span key={i} className="whitespace-nowrap rounded-full border border-[rgba(29,111,184,0.25)] bg-[#F3F7F8] px-5 py-2 font-mono text-sm text-[#145392]">
                &ldquo;{e}&rdquo;
              </span>
            ))}
          </div>
        </div>

        <section id="cta" className={`${container} py-32`}>
          <Reveal className="max-w-xl">
            <h2 className="text-4xl font-extrabold tracking-tight sm:text-6xl">Ready when <Coral>you</Coral> are.</h2>
            <p className="mt-5 max-w-md text-lg text-[#3B4E5E]">Say what you need. We will check the schedule and ask you to confirm.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="primary" size="lg"><Link href="/login">Open the assistant</Link></Button>
              <Button asChild variant="secondary" size="lg"><a href="#top">Back to top</a></Button>
            </div>
          </Reveal>
        </section>

        <footer className="border-t border-[rgba(14,34,51,0.1)] bg-white px-6 py-8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 text-sm text-[#5F7282]">
            <span className="font-bold text-[#0E2233]">ShifaCare</span>
            <span>In an emergency call 1122. The assistant never gives medical advice.</span>
            <span className="font-mono text-xs">Photography: Unsplash</span>
          </div>
        </footer>
      </main>
    </div>
  );
}
