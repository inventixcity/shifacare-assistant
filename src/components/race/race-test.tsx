"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { CheckCircle2, ShieldX, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DoctorDTO } from "@/lib/contracts";
import { CLINIC_TODAY, addDays, isoWeekday, toInstant } from "@/lib/clinic/time";

type Attempt = { patient: string; outcome: "accepted" | "blocked"; ms: number; error?: string };
type Result = { attempts: Attempt[]; rolledBack: boolean; explanation: string };

const WD = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n: number) => String(n).padStart(2, "0");
const EASE = [0.22, 1, 0.36, 1] as const;

export function RaceTest({ doctors }: { doctors: DoctorDTO[] }) {
  const [doctorId, setDoctorId] = useState(doctors[0]?.id ?? "");
  const doctor = doctors.find((d) => d.id === doctorId);
  const days = useMemo(() => {
    if (!doctor) return [];
    const out: string[] = [];
    for (let i = 1; out.length < 6 && i < 21; i++) {
      const d = addDays(CLINIC_TODAY, i);
      if (doctor.workDays.includes(isoWeekday(d))) out.push(d);
    }
    return out;
  }, [doctor]);
  const [day, setDay] = useState<string>("");
  const [time, setTime] = useState("");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [err, setErr] = useState("");

  const curDay = days.includes(day) ? day : (days[0] ?? "");
  const times = useMemo(() => {
    if (!doctor) return [];
    const out: string[] = [];
    for (let m = doctor.startMin; m <= doctor.endMin - 30; m += 30) out.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
    return out;
  }, [doctor]);
  const curTime = times.includes(time) ? time : (times[0] ?? "");

  async function run() {
    if (!doctor || !curDay || !curTime) return;
    setRunning(true);
    setResult(null);
    setErr("");
    try {
      const res = await fetch("/api/admin/race-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doctorId, startAt: toInstant(curDay, curTime).toISOString() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      setResult(data);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    } finally {
      setRunning(false);
    }
  }

  const fmtDay = (d: string) => `${WD[isoWeekday(d)]} ${Number(d.slice(8))} ${MON[Number(d.slice(5, 7)) - 1]}`;
  const sel = "h-10 rounded-xl border border-line bg-surface px-3 text-sm text-ink";

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-[0_8px_30px_rgba(15,34,51,0.06)]">
      <div className="flex items-start gap-3">
        <span className="grid size-9 place-items-center rounded-xl bg-surface-2 text-primary">
          <Swords className="size-5" />
        </span>
        <div>
          <h3 className="font-semibold text-ink">Double-booking proof</h3>
          <p className="text-sm text-ink-muted">Concurrency proof: two patients confirm the same slot at the same millisecond.</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <select className={sel} value={doctorId} onChange={(e) => setDoctorId(e.target.value)} aria-label="Doctor">
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
        <select className={sel} value={curDay} onChange={(e) => setDay(e.target.value)} aria-label="Day">
          {days.map((d) => (
            <option key={d} value={d}>{fmtDay(d)}</option>
          ))}
        </select>
        <select className={sel} value={curTime} onChange={(e) => setTime(e.target.value)} aria-label="Time">
          {times.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <Button onClick={run} loading={running} disabled={running || !curDay}>
          Run race
        </Button>
      </div>

      {err && <p className="mt-3 text-sm text-danger">{err}</p>}

      <div className="mt-4 space-y-2">
        {(running || result) &&
          [0, 1].map((i) => {
            const a = result?.attempts[i];
            const ok = a?.outcome === "accepted";
            const name = i === 0 ? "hira" : "usama";
            return (
              <div key={name} className="relative h-14 overflow-hidden rounded-xl border border-line bg-surface-2">
                <span className="absolute left-3 top-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  Patient {a?.patient ?? name}
                </span>
                {!a ? (
                  <motion.div
                    className="absolute bottom-0 left-0 h-1.5 w-1/3 rounded-full bg-primary"
                    animate={{ x: ["0%", "200%", "0%"] }}
                    transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut", delay: i * 0.08 }}
                  />
                ) : (
                  <motion.div
                    initial={{ width: "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: 0.7 + (ok ? 0 : 0.35), ease: EASE }}
                    className={`absolute inset-y-0 left-0 flex items-end justify-between gap-2 px-3 pb-1.5 text-sm font-semibold text-white ${ok ? "bg-mint" : "bg-danger"}`}
                  >
                    <span className="flex items-center gap-1.5 whitespace-nowrap pt-4">
                      {ok ? <CheckCircle2 className="size-4" /> : <ShieldX className="size-4" />}
                      {ok ? "Accepted (would be saved)" : "Blocked by database UNIQUE(doctor, start_time)"}
                    </span>
                    <span className="font-mono text-xs opacity-90">{a.ms} ms</span>
                  </motion.div>
                )}
              </div>
            );
          })}
      </div>

      {result && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, ease: EASE }} className="mt-3">
          <p className="text-sm text-ink-soft">{result.explanation}</p>
          <p className="mt-1 text-xs text-ink-muted">Test transactions were rolled back — no data changed.</p>
        </motion.div>
      )}
    </section>
  );
}
