"use client";

import { LogOut } from "lucide-react";
import { motion, useMotionValueEvent, useScroll, useSpring } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { SessionUser } from "@/lib/contracts";
import { ClinicDate } from "./clinic-date";

const roleStyle: Record<string, string> = {
  PATIENT: "bg-primary/10 text-primary-deep",
  RECEPTION: "bg-mint/15 text-mint-deep",
  DOCTOR: "bg-amber/25 text-ink",
};

const roleLinks: Record<string, { label: string; id: string }[]> = {
  PATIENT: [{ label: "Assistant", id: "assistant" }, { label: "Appointments", id: "appointments" }],
  RECEPTION: [{ label: "Overview", id: "overview" }, { label: "Schedule", id: "schedule" }, { label: "History", id: "history" }],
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
      router.push("/login");
      router.refresh();
    }
  }

  function go(i: number, id: string) {
    setActive(i);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <motion.header
      animate={{ y: hidden ? "-120%" : 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="sticky top-0 z-40 px-3 pt-3 sm:px-6"
    >
      <motion.div
        layout
        animate={{ scale: condensed ? 0.97 : 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className={`relative mx-auto flex max-w-6xl items-center gap-3 py-2 overflow-hidden rounded-full border border-line bg-surface/[0.92] px-3 transition-shadow duration-300 sm:px-4 ${
          condensed ? "shadow-[0_10px_34px_rgba(14,34,51,0.12)]" : "shadow-[0_4px_18px_rgba(14,34,51,0.05)]"
        }`}
      >
        <div className="flex items-center gap-2.5 pl-1">
          <span className="relative grid size-9 place-items-center rounded-full bg-gradient-to-br from-primary to-mint text-white">
            <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2 border-surface bg-coral" />
          </span>
          <motion.span
            animate={{ width: condensed ? 0 : "auto", opacity: condensed ? 0 : 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="hidden overflow-hidden whitespace-nowrap text-[15px] font-extrabold tracking-tight text-ink md:block"
          >
            ShifaCare <span className="font-medium text-ink-muted">Family Clinic</span>
          </motion.span>
        </div>

        <nav className="relative ml-1 hidden items-center gap-0.5 lg:flex" aria-label="Sections">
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

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <ClinicDate className="hidden md:inline-flex" />
          <motion.span whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }} className={`hidden cursor-default rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider uppercase sm:inline ${roleStyle[user.role] ?? ""}`}>
            {user.role}
          </motion.span>
          <div className="flex items-center gap-2">
            <motion.span whileHover={{ scale: 1.1, rotate: -6 }} whileTap={{ scale: 0.92 }} transition={{ type: "spring", stiffness: 400, damping: 20 }} className="grid size-9 cursor-default place-items-center rounded-full bg-ink text-xs font-bold text-white" title={user.name}>
              {initials(user.name)}
            </motion.span>
            <span className="hidden text-sm font-semibold text-ink-soft xl:inline">{user.name}</span>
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
