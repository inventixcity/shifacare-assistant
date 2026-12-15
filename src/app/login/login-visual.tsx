"use client";

import { motion } from "motion/react";
import Image from "next/image";
import { WaveText } from "@/components/effects/wave-text";
import { ClinicDate } from "@/components/shell/clinic-date";

export function LoginVisual() {
  return (
    <section className="relative hidden overflow-hidden lg:block">
      <WaveText
        className="h-full min-h-0! lg:min-h-dvh!"
        eyebrow="ShifaCare Family Clinic"
        edition="EN · اردو"
        headline={"Book in\nplain words."}
        description="English or Roman Urdu. The assistant understands, the clinic checks the real schedule, you confirm."
        actionLabel=""
        caption="Move gently. Make a ripple."
        waveHeight={0.5}
        amplitude={70}
        speed={0.9}
        headingAs="h1"
      />
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute right-8 bottom-24 z-20 w-72 xl:w-80"
      >
        <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] shadow-[0_20px_60px_rgba(14,34,51,0.25)]">
          <Image src="/images/doctor-nadia.webp" alt="A doctor smiling with a patient at ShifaCare" fill priority sizes="320px" className="object-cover" />
        </div>
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -bottom-5 -left-10 rounded-[22px] bg-surface p-3.5 shadow-[0_12px_40px_rgba(14,34,51,0.2)]"
        >
          <ClinicDate className="border-0 bg-transparent p-0" />
          <p className="mt-1 pl-4 text-xs font-semibold text-ink">3 doctors · Mon–Fri</p>
        </motion.div>
      </motion.div>
    </section>
  );
}
