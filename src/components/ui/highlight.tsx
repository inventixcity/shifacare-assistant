import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "amber" | "mint" | "coral" | "ocean";

/**
 * Text marked the way a person would with a highlighter pen: an uneven, slightly tilted stroke with soft
 * ends that sits behind the words, drawn in from the left when it first appears.
 */
export function Highlight({ children, tone = "amber", className }: { children: ReactNode; tone?: Tone; className?: string }) {
  return <mark className={cn("hl", `hl-${tone}`, className)}>{children}</mark>;
}
