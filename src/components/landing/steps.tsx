"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { motion, useMotionValueEvent, useScroll, useSpring } from "motion/react";
import { Highlight } from "@/components/ui/highlight";

const EASE = [0.22, 1, 0.36, 1] as const;

const STEPS = [
  { n: "01", t: "You ask", d: "Type or speak naturally, in English or Roman Urdu. No forms, no menus.", img: "/images/hero-phone.webp", alt: "Patient typing a request on a phone" },
  { n: "02", t: "The assistant understands", d: "It works out the doctor, the day and the time, even from \"parson busy hoon\".", img: "/images/care-hands.webp", alt: "Caring hands" },
  { n: "03", t: "The real schedule is checked", d: "Every request is validated against the clinic system, never guessed.", img: "/images/clinic-room.webp", alt: "Clinic room" },
  { n: "04", t: "You confirm", d: "Nothing changes until you say yes. Reception sees the update instantly.", img: "/images/reception-desk.webp", alt: "Reception desk" },
];

export function Steps() {
  const listRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start 65%", "end 60%"] });
  const line = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    const i = Math.min(STEPS.length - 1, Math.max(0, Math.floor(p * STEPS.length)));
    setActive((cur) => (cur === i ? cur : i));
  });

  return (
    <section id="how" className="relative mx-auto max-w-6xl px-6 py-24 md:py-32">
      <div className="grid gap-12 md:grid-cols-2 md:gap-16">
        <div className="md:sticky md:top-24 md:self-start">
          <h2 className="text-4xl font-bold leading-tight tracking-tight text-ink md:text-5xl">
            Four steps, <Highlight tone="mint">one sentence</Highlight>
          </h2>
          <div className="splash splash-alt mt-8 aspect-[4/5] w-full max-w-md">
          <div className="splash-shape relative h-full w-full bg-surface-2">
            {STEPS.map((s, i) => (
              <motion.div
                key={s.img}
                className="absolute inset-0"
                initial={false}
                animate={{ opacity: i === active ? 1 : 0, scale: i === active ? 1 : 1.04 }}
                transition={{ duration: 0.7, ease: EASE }}
              >
                <Image src={s.img} alt={s.alt} fill sizes="(min-width: 768px) 440px, 90vw" className="object-cover" priority={i === 0} />
              </motion.div>
            ))}
          </div>
          </div>
        </div>

        <div ref={listRef} className="relative pl-10 md:pl-12">
          <div className="absolute bottom-0 left-[7px] top-0 w-px bg-ink/10" />
          <motion.div
            className="absolute bottom-0 left-[6px] top-0 w-[3px] origin-top rounded-full bg-coral"
            style={{ scaleY: line }}
          />
          <div className="space-y-24 py-6 md:space-y-40 md:py-24">
            {STEPS.map((s, i) => (
              <motion.div
                key={s.n}
                initial={false}
                animate={{ opacity: i === active ? 1 : 0.35, x: i === active ? 0 : -6 }}
                transition={{ duration: 0.5, ease: EASE }}
              >
                <div className={`font-mono text-sm tracking-widest transition-colors duration-500 ${i === active ? "text-coral" : "text-ink-muted"}`}>
                  {s.n}
                </div>
                <h3 className="mt-2 text-2xl font-semibold text-ink md:text-3xl">{s.t}</h3>
                <p className="mt-3 max-w-md text-lg leading-relaxed text-ink-soft">{s.d}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
