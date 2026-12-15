import { CalendarDays } from "lucide-react";
import { fmtClinicDate } from "@/lib/clinic/time";

export function ClinicDate({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3 py-1 font-mono text-[11px] font-medium text-ink-soft ${className}`}
    >
      <CalendarDays className="size-3.5 text-primary" />
      Clinic date: {fmtClinicDate()}
    </span>
  );
}
