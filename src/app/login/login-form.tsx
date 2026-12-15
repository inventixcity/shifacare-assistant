"use client";

import { AlertCircle, ArrowRight, ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ClinicDate } from "@/components/shell/clinic-date";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, DemoAccounts } from "./demo-accounts";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showDemo, setShowDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn(e: string, p: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: e, password: p }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.redirect) {
        router.push(json.redirect);
        return;
      }
      setError(res.status === 401 ? "Wrong email or password. Please check and try again." : (json.error ?? "Something went wrong. Please try again."));
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setLoading(false);
  }

  function pick(a: (typeof DEMO_ACCOUNTS)[number]) {
    setEmail(a.email);
    setPassword(DEMO_PASSWORD);
    void signIn(a.email, DEMO_PASSWORD);
  }

  return (
    <section className="flex items-center justify-center px-5 py-10 sm:px-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md"
      >
        <ClinicDate />
        <h2 className="mt-5 text-4xl font-extrabold tracking-tight">Welcome <span className="text-coral-deep">back</span></h2>
        <p className="mt-1.5 text-sm text-ink-soft">Sign in to manage appointments at ShifaCare Family Clinic.</p>

        <form
          className="mt-7 space-y-4"
          onSubmit={(ev) => {
            ev.preventDefault();
            void signIn(email, password);
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@shifacare.example" aria-invalid={!!error} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" aria-invalid={!!error} />
          </div>
          {error ? (
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} role="alert" className="flex items-start gap-2 rounded-[20px] border border-danger/30 bg-danger/5 px-3 py-2.5 text-sm text-danger">
              <AlertCircle className="mt-0.5 size-4 shrink-0" /> {error}
            </motion.div>
          ) : null}
          <Button type="submit" size="lg" className="w-full" loading={loading}>
            Sign in <ArrowRight />
          </Button>
        </form>

        <Button type="button" variant="secondary" className="mt-5 w-full" onClick={() => setShowDemo((v) => !v)} aria-expanded={showDemo}>
          {showDemo ? "Hide demo accounts" : "Use a demo account"}
          <motion.span animate={{ rotate: showDemo ? 180 : 0 }} transition={{ type: "spring", stiffness: 300, damping: 24 }} className="flex">
            <ChevronDown />
          </motion.span>
        </Button>
        <AnimatePresence initial={false}>
          {showDemo ? (
            <motion.div
              key="demo"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 32 }}
              className="overflow-hidden"
            >
              <DemoAccounts onPick={pick} disabled={loading} />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
