export function LogoMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden>
      <rect width="32" height="32" rx="10" fill="#1D6FB8" />
      <path d="M11 7.5v17M5.5 16H11" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path
        className="logo-pulse"
        pathLength={1}
        d="M11 16h4l2.4-5.5 3 11 2.4-5.5H27"
        stroke="#2FB89B"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="25.5" cy="7" r="2.2" fill="#FF7A59" />
    </svg>
  );
}

export function Logo({
  className = "",
  tone = "ink",
  showFamily = false,
}: {
  className?: string;
  tone?: "ink" | "white";
  showFamily?: boolean;
}) {
  const color = tone === "white" ? "text-white" : "text-[#0E2233]";
  return (
    <span className={`logo-hover inline-flex items-center gap-2.5 ${color} ${className}`}>
      <LogoMark className="size-9 shrink-0" />
      <span className="text-[17px] leading-none font-bold tracking-[-0.02em]">
        ShifaCare
        {showFamily ? <span className="ml-1.5 text-[13px] font-medium tracking-normal opacity-60">Family Clinic</span> : null}
      </span>
    </span>
  );
}
