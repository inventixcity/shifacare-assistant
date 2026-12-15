"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Highlight } from "@/components/ui/highlight";

const EASE = [0.22, 1, 0.36, 1] as const;

const DOCTORS = [
  { name: "Dr. Nadia Rehman", role: "General Physician", days: "Mon–Fri", hours: "10:00–13:00", img: "/images/doctor-nadia.webp" },
  { name: "Dr. Kashif Mir", role: "Dentist", days: "Mon, Wed, Fri", hours: "15:00–18:00", img: "/images/doctor-kashif.webp" },
  { name: "Dr. Amna Farooq", role: "Paediatrician", days: "Tue, Thu", hours: "11:00–14:00", img: "/images/doctor-amna.webp" },
];

export function Doctors() {
  const [active, setActive] = useState(0);

  return (
    <section id="doctors" className="mx-auto max-w-7xl px-6 py-24 md:py-32">
      <h2 className="mb-12 text-4xl font-bold leading-tight tracking-tight text-ink md:text-5xl">
        Three specialists, <Highlight tone="amber">clear hours</Highlight>
      </h2>

      <div className="flex flex-col gap-4 md:h-[520px] md:flex-row">
        {DOCTORS.map((d, i) => {
          const isOpen = active === i;
          return (
            <motion.div
              key={d.name}
              layout
              transition={{ type: "spring", stiffness: 260, damping: 32 }}
              tabIndex={0}
              role="button"
              aria-expanded={isOpen}
              aria-label={`${d.name}, ${d.role}`}
              onMouseEnter={() => setActive(i)}
              onClick={() => setActive(i)}
              onFocus={() => setActive(i)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActive(i);
                }
              }}
              style={{ flexGrow: isOpen ? 3 : 1, flexBasis: 0 }}
              className="relative flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-[28px] bg-surface outline-none focus-visible:ring-2 focus-visible:ring-primary md:block md:h-full md:bg-surface-2"
            >
              {/* image */}
              <div className="relative h-[340px] w-full md:absolute md:inset-0 md:h-full">
                <Image
                  src={d.img}
                  alt={d.name}
                  fill
                  sizes="(min-width: 768px) 700px, 90vw"
                  className="object-cover object-[30%_center]"
                />
                {/* collapsed: soft gradient + label (desktop only) */}
                <motion.div
                  initial={false}
                  animate={{ opacity: isOpen ? 0 : 1 }}
                  transition={{ duration: 0.3, ease: EASE }}
                  className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[35%] bg-gradient-to-t from-ink/55 to-transparent md:block"
                />
                <motion.div
                  initial={false}
                  animate={{ opacity: isOpen ? 0 : 1, y: isOpen ? 8 : 0 }}
                  transition={{ duration: 0.3, ease: EASE }}
                  className="pointer-events-none absolute inset-x-5 bottom-5 hidden text-white md:block"
                >
                  <div className="truncate text-lg font-semibold">{d.name}</div>
                  <div className="truncate text-sm text-white/85">{d.role}</div>
                  <div className="mt-1 text-xs text-white/70">Tap to view</div>
                </motion.div>
              </div>

              {/* mobile: details always visible below the image */}
              <div className="p-5 md:hidden">
                <Details d={d} />
              </div>

              {/* desktop: sheet slides up only when expanded */}
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key="sheet"
                    initial={{ y: 40, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 40, opacity: 0 }}
                    transition={{ duration: 0.45, ease: EASE }}
                    className="absolute inset-x-4 bottom-4 hidden rounded-[22px] bg-surface p-5 shadow-[0_8px_30px_rgba(15,34,51,0.12)] md:block"
                  >
                    <Details d={d} />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}

function Details({ d }: { d: (typeof DOCTORS)[number] }) {
  return (
    <>
      <div className="font-mono text-xs uppercase tracking-widest text-mint-deep">{d.role}</div>
      <div className="mt-1 text-xl font-semibold text-ink">{d.name}</div>
      <div className="mt-2 text-ink-soft">
        {d.days} · <span className="font-medium text-ink">{d.hours}</span>
      </div>
      <Link
        href="/login"
        onClick={(e) => e.stopPropagation()}
        className="mt-3 inline-block text-sm font-medium text-primary hover:text-primary-deep"
      >
        Book with {d.name} →
      </Link>
    </>
  );
}
