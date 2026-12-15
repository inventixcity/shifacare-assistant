"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "amber" | "mint" | "coral" | "ocean";

/**
 * Text marked the way a person marks it with a highlighter pen: a chisel-tip band, uneven and a little tilted,
 * with ink pooled where the pen started and lifted. It is drawn left to right when the words scroll into view,
 * and drawn again when you hover them. Styles live in globals.css (.marker).
 */
export function Highlight({ children, tone = "amber", className }: { children: ReactNode; tone?: Tone; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setDrawn(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setDrawn(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  function redraw() {
    setDrawn(false);
    requestAnimationFrame(() => requestAnimationFrame(() => setDrawn(true)));
  }

  return (
    <mark ref={ref} onMouseEnter={redraw} data-drawn={drawn ? "" : undefined} className={cn("marker", `marker-${tone}`, className)}>
      {children}
    </mark>
  );
}
