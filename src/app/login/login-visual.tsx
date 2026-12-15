"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { WaveText } from "@/components/effects/wave-text";

const LoginScene = dynamic(() => import("./login-scene"), { ssr: false });

export function LoginVisual() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setReady(true), 150);
    return () => clearTimeout(id);
  }, []);
  return (
    <section className="relative hidden p-4 lg:block">
      <div className="relative h-full min-h-[calc(100svh-2rem)] overflow-hidden rounded-[32px] bg-gradient-to-b from-[#EAF4F8] to-[#F3F7F8]">
        {ready ? <LoginScene /> : null}

        <Logo className="absolute top-7 left-8 z-10" />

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
