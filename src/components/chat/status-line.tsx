"use client";
import { motion } from "motion/react";
import { Check } from "lucide-react";

const spring = { duration: 0.4, ease: [0.22, 1, 0.36, 1] } as const;

/** Live checklist of progress steps; the last one is active (coral pulse), finished ones tick mint. */
export function StatusLine({ steps }: { steps: string[] }) {
  const list = steps.length ? steps : ["Thinking..."];
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={spring}
      className="relative w-full max-w-[92%] overflow-hidden rounded-[28px] border border-line bg-surface p-5 shadow-[0_8px_30px_rgba(15,34,51,0.06)] sm:max-w-[420px]"
      role="status"
      aria-live="polite"
    >
      <div className="absolute inset-x-0 top-0 h-1 overflow-hidden bg-surface-2">
        <div className="h-full w-1/3 animate-[sc-bar_1.5s_cubic-bezier(0.22,1,0.36,1)_infinite] rounded-full bg-coral will-change-transform" />
      </div>
      <ul className="relative space-y-3">
        <span className="absolute bottom-2 left-[9px] top-2 w-px bg-line" aria-hidden />
        {list.map((s, i) => {
          const active = i === list.length - 1;
          return (
            <motion.li
              key={`${i}-${s}`}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={spring}
              className="relative flex items-center gap-3 text-sm"
            >
              {active ? (
                <span className="relative grid size-5 shrink-0 place-items-center bg-surface">
                  <span className="absolute size-5 animate-[sc-fade_1.6s_ease-in-out_infinite] rounded-full bg-coral/30" />
                  <span className="size-2.5 rounded-full bg-coral" />
                </span>
              ) : (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={spring}
                  className="relative grid size-5 shrink-0 place-items-center rounded-full bg-mint text-white"
                >
                  <Check className="size-3" strokeWidth={3.5} />
                </motion.span>
              )}
              <span className={active ? "font-medium text-ink" : "text-ink-muted"}>
                {s}
                {active && <span className="sc-dots" aria-hidden />}
              </span>
            </motion.li>
          );
        })}
      </ul>
      <style>{`
        @keyframes sc-fade{0%,100%{opacity:.2}50%{opacity:.9}}@keyframes sc-bar{from{transform:translateX(-100%)}to{transform:translateX(300%)}}
        @keyframes sc-dots{0%{opacity:.2}50%{opacity:1}100%{opacity:.2}}
        .sc-dots::after{content:" ...";animation:sc-dots 1.2s infinite}
        @media (prefers-reduced-motion:reduce){.sc-dots::after{animation:none}}
      `}</style>
    </motion.div>
  );
}
