"use client";

import { motion } from "motion/react";
import Image from "next/image";
import { WaveText } from "@/components/effects/wave-text";
import { ClinicDate } from "@/components/shell/clinic-date";

export function LoginVisual() {
  return (
    <section className="relative hidden flex-col overflow-hidden bg-bg lg:flex">
      <div className="relative z-10 px-12 pt-12">
        <p className="font-mono text-[11px] font-semibold tracking-widest text-coral-deep uppercase">ShifaCare Family Clinic</p>
        <h1 className="mt-3 max-w-md text-4xl leading-tight font-extrabold tracking-tight text-ink">
          Book in <span className="text-coral-deep">plain words.</span>
        </h1>
        <p className="mt-2 max-w-md text-sm text-ink-soft">English or Roman Urdu. The clinic checks the real schedule, you confirm.</p>
      </div>

      <div className="relative z-10 flex flex-1 items-center justify-center px-12 py-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative aspect-[5/4] w-full max-w-lg overflow-hidden rounded-[28px] shadow-[0_20px_60px_rgba(14,34,51,0.2)]"
        >
          <Image src="/images/doctor-nadia.webp" alt="A doctor smiling with a patient at ShifaCare" fill priority sizes="512px" className="object-cover" />
          <motion.div
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            className="absolute right-4 bottom-4 rounded-[20px] bg-surface p-3 shadow-[0_10px_30px_rgba(14,34,51,0.2)]"
          >
            <ClinicDate className="border-0 bg-transparent p-0" />
            <p className="mt-1 pl-4 text-xs font-semibold text-ink">3 doctors · Mon–Fri</p>
          </motion.div>
        </motion.div>
      </div>

      <WaveText
        className="h-40 min-h-0! shrink-0"
        eyebrow=""
        edition=""
        headline=""
        description=""
        actionLabel=""
        caption=""
        waveHeight={0.55}
        amplitude={22}
        speed={0.9}
        headingAs="h2"
      />
    </section>
  );
}
