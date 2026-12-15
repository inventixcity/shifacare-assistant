"use client";

export const DEMO_PASSWORD = "Demo123!";

export const DEMO_ACCOUNTS = [
  { email: "reception@shifacare.example", name: "Reception", role: "Reception" },
  { email: "bilal@shifacare.example", name: "Bilal Hassan", role: "Patient" },
  { email: "usama@shifacare.example", name: "Usama", role: "Patient" },
  { email: "rabia@shifacare.example", name: "Rabia", role: "Patient" },
  { email: "hira@shifacare.example", name: "Hira", role: "Patient" },
  { email: "nadia@shifacare.example", name: "Dr. Nadia Rehman", role: "Doctor" },
  { email: "kashif@shifacare.example", name: "Dr. Kashif Mir", role: "Doctor" },
  { email: "amna@shifacare.example", name: "Dr. Amna Farooq", role: "Doctor" },
] as const;

const chip: Record<string, string> = {
  Patient: "bg-primary/10 text-primary-deep",
  Reception: "bg-mint/15 text-mint-deep",
  Doctor: "bg-amber/20 text-ink",
};

export function DemoAccounts({ onPick, disabled }: { onPick: (a: (typeof DEMO_ACCOUNTS)[number]) => void; disabled?: boolean }) {
  return (
    <div className="mt-8 rounded-2xl border border-line bg-surface p-4 shadow-[0_8px_30px_rgba(15,34,51,0.06)]">
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-bold">Demo accounts</h3>
        <span className="font-mono text-[11px] text-ink-muted">password: {DEMO_PASSWORD}</span>
      </div>
      <p className="mt-0.5 text-xs text-ink-muted">Click one to sign in instantly.</p>
      <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
        {DEMO_ACCOUNTS.map((a) => (
          <li key={a.email}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPick(a)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-line px-3 py-2 text-left transition hover:border-primary/40 hover:bg-surface-2 disabled:opacity-50"
            >
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-semibold">{a.name}</span>
                <span className="block truncate font-mono text-[10px] text-ink-muted">{a.email.split("@")[0]}@</span>
              </span>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${chip[a.role]}`}>{a.role}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
