"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { slides } from "./slides";

const EASE = [0.22, 1, 0.36, 1] as const;

export function PitchDeck() {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const last = slides.length - 1;

  const go = useCallback(
    (n: number) => {
      const t = Math.max(0, Math.min(last, n));
      setI((cur) => {
        setDir(t >= cur ? 1 : -1);
        return t;
      });
    },
    [last],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") {
        e.preventDefault();
        go(i + 1);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        go(i - 1);
      } else if (e.key === "Home") go(0);
      else if (e.key === "End") go(last);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [i, go, last]);

  const Slide = slides[i].Component;

  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden bg-bg text-ink">
      <div className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-40 h-[460px] w-[460px] rounded-full bg-mint/15 blur-3xl" />

      <div className="relative z-10 h-1.5 w-full bg-surface-2">
        <motion.div
          className="h-full bg-gradient-to-r from-primary to-mint"
          animate={{ width: `${((i + 1) / slides.length) * 100}%` }}
          transition={{ duration: 0.5, ease: EASE }}
        />
      </div>

      <header className="relative z-10 flex items-center justify-between px-12 pt-6">
        <div className="flex items-center gap-2 font-semibold">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-sm text-white">+</span>
          ShifaCare Assistant
        </div>
        <div className="font-mono text-xs uppercase tracking-widest text-ink-muted">
          {slides[i].label}
        </div>
      </header>

      <main className="relative z-10 flex-1 px-12 py-4">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key={i}
            custom={dir}
            initial={{ opacity: 0, x: 60 * dir }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -60 * dir }}
            transition={{ duration: 0.4, ease: EASE }}
            className="h-full"
          >
            <Slide />
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="relative z-10 flex items-center justify-between px-12 pb-6">
        <div className="font-mono text-sm text-ink-muted">
          {String(i + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
        </div>
        <div className="flex items-center gap-2">
          {slides.map((s, n) => (
            <button
              key={s.label}
              aria-label={`Go to slide ${n + 1}`}
              onClick={() => go(n)}
              className={`h-2 rounded-full transition-all ${n === i ? "w-8 bg-primary" : "w-2 bg-ink/20 hover:bg-ink/40"}`}
            />
          ))}
        </div>
        <div className="flex gap-2">
          <button
            aria-label="Previous slide"
            onClick={() => go(i - 1)}
            disabled={i === 0}
            className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-surface disabled:opacity-40"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            aria-label="Next slide"
            onClick={() => go(i + 1)}
            disabled={i === last}
            className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-white disabled:opacity-40"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </footer>
    </div>
  );
}
