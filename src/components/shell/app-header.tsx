"use client";

import { LogOut } from "lucide-react";
import { motion, useMotionValueEvent, useScroll, useSpring } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import type { SessionUser } from "@/lib/contracts";
import { ClinicDate } from "./clinic-date";

const roleLinks: Record<string, { label: string; id: string }[]> = {
  PATIENT: [],
  RECEPTION: [{ label: "Appointments", id: "appointments" }, { label: "Schedule", id: "schedule" }, { label: "History", id: "history" }, { label: "Proof", id: "proof" }],
  DOCTOR: [{ label: "My schedule", id: "schedule" }],
};

function initials(name: string) {
  return name.replace(/^Dr\.?\s+/i, "").split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
}

export function AppHeader({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [condensed, setCondensed] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [active, setActive] = useState(0);
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 24, mass: 0.4 });
  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setCondensed(y > 24);
    setHidden(y > 120 && y > prev);
  });

  const links = roleLinks[user.role] ?? [];

  async function logout() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
    }
  }

  function go(i: number, id: string) {
    setActive(i);
    history.replaceState(null, "", "#" + id);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <motion.header
      animate={{ y: hidden ? "-120%" : 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="sticky top-0 z-40 px-3 pt-3 sm:px-6"
    >
      <motion.div
        className={`relative mx-auto flex w-auto max-w-[min(72rem,calc(100vw-32px))] items-center gap-3 overflow-hidden rounded-full border border-line bg-surface/[0.92] px-3 transition-[padding,box-shadow] duration-300 sm:px-4 ${
          condensed ? "py-1" : "py-2"
        } ${
          condensed ? "shadow-[0_10px_34px_rgba(14,34,51,0.12)]" : "shadow-[0_4px_18px_rgba(14,34,51,0.05)]"
        }`}
      >
        <div className="logo-hover flex items-center gap-2.5 pl-1">
          <LogoMark className="size-9 shrink-0" />
          <motion.span
            animate={{ width: condensed ? 0 : "auto", opacity: condensed ? 0 : 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="hidden overflow-hidden whitespace-nowrap text-[15px] font-extrabold tracking-tight text-ink md:block"
          >
            ShifaCare <span className="font-medium text-ink-muted">Family Clinic</span>
          </motion.span>
        </div>

        <nav className="relative ml-1 hidden min-w-0 items-center gap-0.5 lg:flex" aria-label="Sections">
          {links.map((l, i) => (
            <button
              key={l.id}
              type="button"
              onClick={() => go(i, l.id)}
              className="relative rounded-full px-3.5 py-1.5 text-sm font-semibold text-ink-soft transition-colors hover:text-ink"
            >
              {active === i ? (
                <motion.span
                  layoutId="nav-pill"
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  className="absolute inset-0 rounded-full bg-surface-2"
                />
              ) : null}
              <span className="relative">{l.label}</span>
            </button>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
          {condensed ? null : <ClinicDate className="hidden md:inline-flex" />}
          <span className={`${condensed ? "hidden" : "hidden sm:inline"} text-xs font-medium text-ink-muted`}>{user.role.charAt(0) + user.role.slice(1).toLowerCase()}</span>
          <div className="flex items-center gap-2">
            <span className="grid size-9 cursor-default place-items-center rounded-full bg-ink text-xs font-bold text-white" title={user.name}>
              {initials(user.name)}
            </span>
            <span className="hidden whitespace-nowrap text-sm font-semibold text-ink-soft xl:inline">{user.name}</span>
          </div>
          <Button variant="secondary" size="sm" onClick={logout} loading={busy}>
            <LogOut /> <span className="hidden sm:inline">Logout</span>
          </Button>
        </div>

        <motion.div
          aria-hidden
          style={{ scaleX: progress }}
          className="absolute inset-x-5 bottom-0 h-[3px] origin-left rounded-full bg-coral"
        />
      </motion.div>
      <div className="mt-2 flex justify-center md:hidden">
        <ClinicDate />
      </div>
    </motion.header>
  );
}
