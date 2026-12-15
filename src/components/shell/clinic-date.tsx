import { fmtClinicDate } from "@/lib/clinic/time";

export function ClinicDate({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 font-mono text-[11px] font-medium text-ink-soft ${className}`}
    >
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-coral opacity-60" />
        <span className="relative inline-flex size-2 rounded-full bg-coral" />
      </span>
      Clinic date: {fmtClinicDate()}
    </span>
  );
}
