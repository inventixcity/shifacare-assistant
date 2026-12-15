import { fmtClinicDate } from "@/lib/clinic/time";
import { Highlight } from "@/components/ui/highlight";

/** The fixed clinic date, always visible: plain text with a highlighter stroke on the date. */
export function ClinicDate({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-baseline gap-1.5 whitespace-nowrap text-sm text-ink-soft ${className}`}>
      Clinic date <Highlight className="font-semibold text-ink">{fmtClinicDate()}</Highlight>
    </span>
  );
}
