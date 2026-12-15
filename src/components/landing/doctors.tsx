"use client";

import { useState } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { Highlight } from "@/components/ui/highlight";

const EASE = [0.22, 1, 0.36, 1] as const;

const DOCTORS = [
  { name: "Dr. Nadia Rehman", role: "General Physician", days: "Mon–Fri", hours: "10:00–13:00", img: "/images/doctor-nadia.webp" },
  { name: "Dr. Kashif Mir", role: "Dentist", days: "Mon, Wed, Fri", hours: "15:00–18:00", img: "/images/doctor-kashif.webp" },
  { name: "Dr. Amna Farooq", role: "Paediatrician", days: "Tue, Thu", hours: "11:00–14:00", img: "/images/doctor-amna.webp" },
];

export function Doctors() {
  const [open, setOpen] = useState(0);

  return (
    <section id="doctors" className="mx-auto max-w-6xl px-6 py-24 md:py-32">
      <h2 className="mb-12 text-4xl font-bold leading-tight tracking-tight text-ink md:text-5xl">
        Three specialists, <Highlight tone="amber">clear hours</Highlight>
      </h2>

      <div className="flex flex-col gap-4 md:h-[520px] md:flex-row">
        {DOCTORS.map((d, i) => {
          const isOpen = open === i;
          return (
            <motion.div
              key={d.name}
              layout
              transition={{ type: "spring", stiffness: 220, damping: 30 }}
              tabIndex={0}
              onMouseEnter={() => setOpen(i)}
              onFocus={() => setOpen(i)}
              onClick={() => setOpen(i)}
              style={{ flexGrow: isOpen ? 3.2 : 1, flexBasis: 0 }}
              className="relative h-[420px] min-w-0 cursor-pointer overflow-hidden rounded-[28px] bg-surface-2 outline-none focus-visible:ring-2 focus-visible:ring-primary md:h-full"
            >
              <Image
                src={d.img}
                alt={d.name}
                fill
                sizes="(min-width: 768px) 600px, 90vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />

              <motion.div
                initial={false}
                animate={{ opacity: isOpen ? 0 : 1 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="absolute bottom-5 left-5 whitespace-nowrap text-lg font-semibold text-white"
              >
                {d.name}
              </motion.div>

              <motion.div
                initial={false}
                animate={{ y: isOpen ? "0%" : "105%" }}
                transition={{ duration: 0.55, ease: EASE }}
                className="absolute inset-x-3 bottom-3 rounded-[22px] bg-surface p-5 shadow-[0_8px_30px_rgba(15,34,51,0.12)]"
                aria-hidden={!isOpen}
              >
                <div className="font-mono text-xs uppercase tracking-widest text-mint-deep">{d.role}</div>
                <div className="mt-1 text-xl font-semibold text-ink">{d.name}</div>
                <div className="mt-2 text-ink-soft">
                  {d.days} · <span className="font-medium text-ink">{d.hours}</span>
                </div>
              </motion.div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
