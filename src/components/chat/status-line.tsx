"use client";
import { AnimatePresence, motion } from "motion/react";
import { Check, Loader2 } from "lucide-react";

/** Live checklist of progress steps; the last one is active with a shimmer. */
export function StatusLine({ steps }: { steps: string[] }) {
  const list = steps.length ? steps : ["Thinking..."];
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="relative max-w-[92%] overflow-hidden rounded-2xl border border-primary/20 bg-surface p-4 shadow-[0_8px_30px_rgba(15,34,51,0.06)] sm:max-w-[80%]"
      role="status"
      aria-live="polite"
    >
      <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-surface-2">
        <motion.div
          className="h-full w-1/3 bg-gradient-to-r from-primary to-mint"
          animate={{ x: ["-100%", "320%"] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
      <ul className="space-y-2">
        <AnimatePresence initial={false}>
          {list.map((s, i) => {
            const active = i === list.length - 1;
            return (
              <motion.li
                key={`${i}-${s}`}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center gap-2.5 text-sm"
              >
                {active ? (
                  <Loader2 className="size-4 shrink-0 animate-spin text-primary" />
                ) : (
                  <span className="grid size-4 shrink-0 place-items-center rounded-full bg-mint text-white">
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                )}
                <span
                  className={
                    active
                      ? "bg-[linear-gradient(90deg,#0F2233_20%,#1D6FB8_50%,#0F2233_80%)] bg-[length:200%_100%] bg-clip-text font-medium text-transparent animate-[shimmer_1.6s_linear_infinite]"
                      : "text-ink-muted"
                  }
                >
                  {s}
                </span>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      <style>{`@keyframes shimmer{from{background-position:200% 0}to{background-position:-200% 0}}`}</style>
    </motion.div>
  );
}
