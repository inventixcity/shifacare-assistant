"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import Lenis from "lenis";
import { WaveText } from "@/components/effects/wave-text";
import { Button } from "@/components/ui/button";
import { Highlight } from "@/components/ui/highlight";
import { Steps } from "./steps";
import { Doctors } from "./doctors";
import { Logo } from "@/components/brand/logo";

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

const CHANGES = [
  { k: "Rescheduled", t: "Bilal H. · Thu 17 → Fri 18, 11:00", at: "10:42", c: "#1D6FB8" },
  { k: "Booked", t: "Rabia A. · Dr. Amna · Thu 17, 11:00", at: "10:31", c: "#2FB89B" },
  { k: "Cancelled", t: "Usama T. · Wed 16, 16:00", at: "10:12", c: "#FF7A59" },
];

const DOC_HOURS = [
  "Dr. Nadia Rehman: Mon-Fri 10:00-13:00",
  "Dr. Kashif Mir: Mon, Wed, Fri 15:00-18:00",
  "Dr. Amna Farooq: Tue, Thu 11:00-14:00",
];

const NAV = [
  { id: "how", label: "How it works" },
  { id: "doctors", label: "Doctors" },
  { id: "safety", label: "Safety" },
];

const Coral = ({ children }: { children: React.ReactNode }) => <Highlight tone="coral">{children}</Highlight>;
const Eyebrow = ({ children }: { children: React.ReactNode }) => (
  <p className="text-sm font-semibold text-[#1F8F78]">{children}</p>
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
    <div className={`splash ${ratio} ${className}`}>
      <div className="splash-shape relative h-full w-full bg-[#E8F1F3]">
        <Image src={`/images/${src}.webp`} alt={alt} fill sizes={sizes} className="splash-img object-cover" />
      </div>
    </div>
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
        className={`pointer-events-auto relative mt-3 flex w-auto max-w-[calc(100vw-32px)] items-center justify-between gap-4 overflow-hidden rounded-full border border-[rgba(14,34,51,0.1)] bg-[#FFFFFF] shadow-[0_8px_30px_rgba(14,34,51,0.08)] transition-[height,padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          small ? "h-[50px] pl-4 pr-1.5" : "h-14 pl-5 pr-2"
        }`}
      >
        <div className="shrink-0">
          <Link href="/"><Logo /></Link>
        </div>
        <div className="hidden min-w-0 items-center gap-1 md:flex">
          {NAV.map((n) => (
            <a key={n.id} href={`#${n.id}`} className="group relative whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold text-[#3B4E5E] transition-colors hover:text-[#0E2233]">
              {active === n.id && (
                <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-[#E8F1F3]" transition={{ type: "spring", stiffness: 380, damping: 30 }} />
              )}
              <span className="relative">
                {n.label}
                <span className="absolute inset-x-0 -bottom-0.5 h-[2px] origin-left scale-x-0 rounded-full bg-[#FF7A59] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100" />
              </span>
            </a>
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <AnimatePresence initial={false}>
            {!small && (
              <motion.span
                key="date"
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.25, ease: EASE }}
                className="hidden overflow-hidden whitespace-nowrap text-xs font-medium text-[#3B4E5E] min-[1200px]:block"
              >
                Clinic date <Highlight tone="amber">Tue 15 Dec 2026</Highlight>
              </motion.span>
            )}
          </AnimatePresence>
          <Button asChild variant="secondary" size="sm" className="hidden sm:inline-flex">
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild variant="primary" size="sm">
            <Link href="/login">Open the assistant</Link>
          </Button>
        </div>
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
        <div className={`${container} grid flex-1 grid-rows-[minmax(0,45%)_1fr] gap-4 lg:grid-cols-[1fr_minmax(340px,540px)_1fr] lg:grid-rows-1 lg:gap-8`}>
          <div className="relative order-2 hidden lg:order-1 lg:block">
            <Caption p={scrollYProgress} a={0.0} b={0.5} side="l" t={SAFETY[0].t} d={SAFETY[0].d} />
            <Caption p={scrollYProgress} a={0.5} b={1.01} side="l" t={SAFETY[2].t} d={SAFETY[2].d} />
          </div>
          <div className="order-1 min-h-0 lg:order-2">
            <div data-model-slot="heart" className="h-full max-h-[560px] min-h-[260px] w-full" aria-hidden />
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

function CtaSection() {
  const ref = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    progress.current = v;
  });
  return (
    <section id="cta" ref={ref} className={`${container} py-28`}>
      <div className="grid items-center gap-8 md:grid-cols-2">
        <Reveal>
          <h2 className="text-4xl font-extrabold tracking-tight sm:text-6xl">Ready when <Coral>you</Coral> are.</h2>
          <p className="mt-5 max-w-md text-lg text-[#3B4E5E]">Say what you need. We will check the schedule and ask you to confirm.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="coral" size="lg"><Link href="/login">Open the assistant</Link></Button>
            <Button asChild variant="secondary" size="lg"><a href="#top">Back to top</a></Button>
          </div>
        </Reveal>
        <div className="h-[420px] sm:h-[560px]">
          <div data-model-slot="clinic" className="h-full w-full" aria-hidden />
        </div>
      </div>
    </section>
  );
}

const linkCls =
  "relative inline-block after:absolute after:-bottom-0.5 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-white after:transition-transform after:duration-300 after:ease-[cubic-bezier(0.22,1,0.36,1)] hover:after:scale-x-100";

function SiteFooter() {
  const cols = [
    { h: "Clinic", items: DOC_HOURS.map((d) => ({ t: d })) },
    { h: "Product", items: [{ t: "Assistant", href: "/login" }, { t: "Reception", href: "/login" }, { t: "How it works", href: "#how" }] },
    { h: "Contact", items: [{ t: "Islamabad, Pakistan" }, { t: "Emergency: call 1122" }] },
  ];
  return (
    <footer className="foot relative">
      <style>{`.foot-wave .wave-text-root{min-height:0;height:140px;background:transparent}
.foot-wave .wave-text-content{min-height:0;padding:0}
.foot-wave .wave-text-masthead,.foot-wave .wave-text-body,.foot-wave .wave-text-support,.foot-wave .wave-text-caption,.foot-wave .wave-text-action,.foot-wave .wave-text-headline,.foot-wave h1,.foot-wave h2{display:none}
.foot-wave .wave-text-water{background:#1D6FB8}`}</style>
      <div className="foot-wave">
        <WaveText headingAs="h2" eyebrow="" edition="" headline="" description="" actionLabel="" caption="" waveHeight={0.7} speed={0.8} amplitude={50} direction="right" className="h-[140px]" />
      </div>
      <div className="-mt-px bg-[#1D6FB8] text-white">
        <div className={`${container} pt-6`}>
          <div className="overflow-hidden" aria-label="ShifaCare">
            {/* The observer sits on the row (always on screen), not on letters that start clipped below it. */}
            <motion.div
              className="flex text-[clamp(64px,19vw,300px)] font-extrabold leading-[0.95] tracking-tighter"
              aria-hidden
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.2 }}
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}
            >
              {"ShifaCare".split("").map((ch, i) => (
                <motion.span
                  key={i}
                  variants={{ hidden: { y: "105%", opacity: 0 }, show: { y: 0, opacity: 1, transition: { duration: 0.9, ease: EASE } } }}
                  className="inline-block"
                >
                  {ch}
                </motion.span>
              ))}
            </motion.div>
          </div>
          <div className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7, ease: EASE }}>
              <p className="max-w-xs text-sm leading-relaxed text-white/85">Booking a clinic visit should take one sentence, in the language you think in.</p>
              <p className="mt-5 text-sm font-semibold">Clinic time Tue 15 Dec 2026 &middot; 09:00 PKT</p>
            </motion.div>
            {cols.map((c, i) => (
              <motion.div key={c.h} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7, delay: 0.1 * (i + 1), ease: EASE }}>
                <p className="text-sm font-bold">{c.h}</p>
                <ul className="mt-3 space-y-2 text-sm text-white/85">
                  {c.items.map((it) => (
                    <li key={it.t}>
                      {"href" in it && it.href ? (
                        it.href.startsWith("#") ? <a href={it.href} className={linkCls}>{it.t}</a> : <Link href={it.href} className={linkCls}>{it.t}</Link>
                      ) : (
                        <span className={c.h === "Contact" ? linkCls : ""}>{it.t}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
          <div className="mt-12 border-t border-white/25 py-6">
            <p className="text-xs text-white/80">&copy; 2026 ShifaCare Family Clinic &middot; Photography: Unsplash &middot; fictional clinic for a hackathon demo</p>
          </div>
        </div>
      </div>
    </footer>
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
    const lenis = reduced ? null : new Lenis({ lerp: 0.1, autoRaf: true });
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as HTMLElement).closest("a");
      const href = a?.getAttribute("href");
      if (!a || !href || !href.startsWith("#") || href.length < 2) return;
      const el = document.getElementById(href.slice(1));
      if (!el) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(el, { offset: -70 });
      else el.scrollIntoView({ behavior: "auto" });
      history.replaceState(null, "", href);
    };
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      lenis?.destroy();
    };
  }, []);

  return (
    <div className="relative bg-[#F3F7F8] text-[#0E2233]">
      <style>{`@keyframes sc-marquee{from{transform:translate3d(0,0,0)}to{transform:translate3d(-50%,0,0)}}
.sc-marquee{animation:sc-marquee 40s linear infinite;will-change:transform}
@media (prefers-reduced-motion:reduce){.sc-marquee{animation:none}}
.landing-hero .wave-text-root{min-height:max(840px,100svh)}
.landing-hero .wave-text-content{padding-top:104px}
.landing-hero .wave-text-headline{font-size:clamp(44px,6.4cqw,120px);line-height:0.95;max-width:56%}
.landing-hero .wave-text-support{width:min(50%,520px);margin-left:0}
@container (max-width: 1050px){.landing-hero .wave-text-support{width:min(56%,520px)}}
@container (max-width: 600px){.landing-hero .wave-text-headline{font-size:clamp(44px,13cqw,80px);max-width:100%}.landing-hero .wave-text-support{width:100%}}
`}</style>

      <Nav />
      <Scene />

      <main>
        <section id="top" className="landing-hero relative">
          <WaveText
            eyebrow="ShifaCare Family Clinic"
            edition="Clinic date: Tue 15 Dec 2026"
            headline={"Book your\nclinic visit in\nplain words."}
            description="English or Roman Urdu. The assistant checks the real schedule, you confirm, reception sees it instantly."
            actionLabel=""
            caption="Move the pointer through the water to make a ripple."
            waveHeight={0.5}
            speed={0.9}
            amplitude={120}
            direction="left"
            
          />
          <div className="pointer-events-none absolute right-[3vw] top-[90px] z-[1] hidden h-[min(62vh,560px)] w-[36vw] lg:block">
            <div data-model-slot="stethoscope" className="h-full w-full" aria-hidden />
          </div>
          <div className="pointer-events-none absolute bottom-[110px] left-[clamp(24px,4.5vw,80px)] z-10 flex flex-col items-start gap-4">
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3, ease: EASE }}
              className="pointer-events-auto text-sm font-semibold text-white"
            >
              Clinic date <Highlight tone="amber" className="text-[#0E2233]">Tue 15 Dec 2026</Highlight>
            </motion.p>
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

        <Steps />

        <Doctors />

        <section id="reception" className={`${container} py-20`}>
          <div className="grid items-center gap-x-16 gap-y-8 lg:grid-cols-12">
            <Reveal className="lg:col-span-6">
              <Photo src="reception-desk" alt="Bright clinic reception desk" ratio="aspect-[4/3]" sizes="(min-width:1024px) 45vw, 100vw" />
            </Reveal>
            <Reveal className="lg:col-span-5 lg:col-start-8">
              <Eyebrow>Reception</Eyebrow>
              <h2 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">Reception sees it <Coral>instantly</Coral></h2>
              <p className="mt-5 max-w-md text-[17px] leading-relaxed text-[#3B4E5E]">The moment you confirm, the schedule board updates. Freed slots open up and the change history records who changed what, and when.</p>
              <ul className="mt-7 divide-y divide-[rgba(14,34,51,0.08)] rounded-[22px] border border-[rgba(14,34,51,0.1)] bg-white">
                {CHANGES.map((c, i) => (
                  <motion.li
                    key={c.t}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, delay: 0.2 + i * 0.12, ease: EASE }}
                    className="flex items-center gap-3 px-4 py-3 text-sm"
                  >
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c.c }} />
                    <span className="font-semibold">{c.k}</span>
                    <span className="min-w-0 flex-1 truncate text-[#3B4E5E]">{c.t}</span>
                    <span className="shrink-0 text-xs text-[#5F7282]">{c.at}</span>
                  </motion.li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>

        <ParallaxBand />

        <Showcase />

        <div className="overflow-hidden border-y border-[rgba(14,34,51,0.1)] bg-white py-5">
          <div className="sc-marquee flex w-max gap-4">
            {[...EXAMPLES, ...EXAMPLES].map((e, i) => (
              <span key={i} className="whitespace-nowrap px-4 text-lg font-medium text-[#145392]">
                &ldquo;{e}&rdquo;
              </span>
            ))}
          </div>
        </div>

        <CtaSection />

        <SiteFooter />
      </main>
    </div>
  );
}
