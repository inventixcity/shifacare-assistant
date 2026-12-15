"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { SessionUser } from "@/lib/contracts";
import { ClinicDate } from "./clinic-date";

const roleStyle: Record<string, string> = {
  PATIENT: "bg-primary/10 text-primary-deep",
  RECEPTION: "bg-mint/15 text-mint-deep",
  DOCTOR: "bg-amber/20 text-ink",
};

export function AppHeader({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-mint text-white shadow-sm">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          <span className="text-[15px] font-bold tracking-tight text-ink">ShifaCare Family Clinic</span>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider uppercase ${roleStyle[user.role] ?? ""}`}
        >
          {user.role}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          <ClinicDate className="hidden sm:inline-flex" />
          <span className="text-sm font-medium text-ink-soft">{user.name}</span>
          <Button variant="secondary" size="sm" onClick={logout} loading={busy}>
            <LogOut /> Logout
          </Button>
        </div>
      </div>
      <div className="px-4 pb-2 sm:hidden">
        <ClinicDate />
      </div>
    </header>
  );
}
