"use client";

import Image from "next/image";
import { WaveText } from "@/components/effects/wave-text";

export function LoginVisual() {
  return (
    <section className="relative hidden p-4 lg:block">
      <div className="relative h-full min-h-[calc(100svh-2rem)] overflow-hidden rounded-[32px]">
        <Image
          src="/images/doctor-portrait.webp"
          alt="A ShifaCare doctor"
          fill
          priority
          sizes="50vw"
          className="object-cover object-[center_30%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/35 via-transparent to-transparent" />

        <div className="absolute top-7 left-8 z-10 flex items-center gap-2.5 text-white">
          <span className="grid size-10 place-items-center rounded-full bg-white/95 text-primary">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          <span className="text-lg font-extrabold tracking-tight">ShifaCare</span>
        </div>

        <div className="pointer-events-auto absolute inset-x-0 bottom-0 h-[34%] overflow-hidden">
        <WaveText
          className="login-wave !h-full !min-h-0"
          eyebrow=""
          edition=""
          headline=""
          description=""
          actionLabel=""
          caption=""
          waveHeight={0.8}
          amplitude={26}
          speed={0.9}
          headingAs="h2"
        />
        </div>
        <div className="pointer-events-none absolute bottom-7 left-8 z-10 text-white">
          <p className="text-xs font-medium text-white/85">ShifaCare Family Clinic · Islamabad</p>
          <p className="mt-1 text-lg font-bold">Book, move or cancel in plain words.</p>
        </div>
      </div>
    </section>
  );
}
