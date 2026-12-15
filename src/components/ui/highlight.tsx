"use client";

import { useId, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

type Tone = "amber" | "mint" | "coral" | "ocean";

const INK: Record<Tone, string> = {
  amber: "#FFD166",
  mint: "#7FE0C8",
  coral: "#FFA184",
  ocean: "#9CCBF5",
};

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Text marked the way a person marks it with a highlighter pen: a chisel-tip stroke that is a little uneven,
 * slightly tilted, darker where the pen started and stopped, with a faint second pass. The stroke is drawn
 * left to right when the words scroll into view, and drawn again when you hover them.
 */
export function Highlight({ children, tone = "amber", className }: { children: ReactNode; tone?: Tone; className?: string }) {
  const reduce = useReducedMotion();
  const [pass, setPass] = useState(0);
  const id = useId().replace(/:/g, "");
  const color = INK[tone];

  const draw = (delay: number, duration: number) =>
    reduce
      ? { initial: { pathLength: 1 }, animate: { pathLength: 1 } }
      : {
          initial: { pathLength: 0 },
          whileInView: { pathLength: 1 },
          viewport: { once: true, margin: "-10% 0px" },
          transition: { duration, delay, ease: EASE },
        };

  return (
    <span
      className={cn("relative isolate inline-block whitespace-nowrap px-[0.12em] leading-[1.15]", className)}
      onMouseEnter={() => !reduce && setPass((p) => p + 1)}
    >
      <svg
        key={pass}
        aria-hidden="true"
        className="pointer-events-none absolute overflow-visible mix-blend-multiply"
        style={{ left: "-0.16em", top: "0.12em", width: "calc(100% + 0.32em)", height: "1.02em" }}
        viewBox="0 0 100 24"
        preserveAspectRatio="none"
      >
        <defs>
          <filter id={`rough-${id}`} x="-5%" y="-30%" width="110%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9 0.08" numOctaves="2" seed="4" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" />
          </filter>
        </defs>
        {/* main chisel stroke */}
        <motion.path
          d="M1.5 14.5 C 18 12.2, 36 15.6, 55 13.4 S 86 12.6, 98.5 13.8"
          fill="none"
          stroke={color}
          strokeOpacity={0.78}
          strokeWidth={17}
          strokeLinecap="butt"
          filter={`url(#rough-${id})`}
          {...draw(0.05, 0.75)}
        />
        {/* faint second pass, where the pen went back over part of the words */}
        <motion.path
          d="M4 17.5 C 30 18.6, 62 15.8, 95 17.2"
          fill="none"
          stroke={color}
          strokeOpacity={0.45}
          strokeWidth={6}
          strokeLinecap="round"
          filter={`url(#rough-${id})`}
          {...draw(0.55, 0.5)}
        />
      </svg>
      <span className="relative z-[1]">{children}</span>
    </span>
  );
}
