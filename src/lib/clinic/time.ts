/**
 * Clinic time helpers. Pure and client-safe. The clinic runs on Asia/Karachi (fixed UTC+5, no DST);
 * nothing here depends on the host timezone.
 */

const OFFSET_MIN = 5 * 60;
const OFFSET_MS = OFFSET_MIN * 60_000;

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function readToday(): string {
  // Literal property access so the bundler can inline NEXT_PUBLIC_* on the client.
  const server = typeof process !== "undefined" ? process.env.CLINIC_TODAY : undefined;
  const pub = typeof process !== "undefined" ? process.env.NEXT_PUBLIC_CLINIC_TODAY : undefined;
  return server || pub || "2026-12-15";
}

function readNowTime(): string {
  const v = typeof process !== "undefined" ? process.env.CLINIC_NOW_TIME : undefined;
  return v && /^\d{1,2}:\d{2}$/.test(v) ? v : "09:00";
}

export const CLINIC_TODAY: string = readToday();

const pad = (n: number) => String(n).padStart(2, "0");

/** The instant a clinic-local date (YYYY-MM-DD) and time (HH:MM) refer to. */
export function toInstant(date: string, time: string): Date {
  const [h, m] = time.split(":");
  return new Date(`${date}T${pad(Number(h))}:${pad(Number(m))}:00+05:00`);
}

/** "Now" as far as the clinic is concerned: the fixed demo date plus CLINIC_NOW_TIME. */
export function clinicNow(): Date {
  return toInstant(CLINIC_TODAY, readNowTime());
}

export function clinicParts(d: Date): { date: string; time: string; isoWeekday: number; minutes: number } {
  const s = new Date(d.getTime() + OFFSET_MS);
  const date = `${s.getUTCFullYear()}-${pad(s.getUTCMonth() + 1)}-${pad(s.getUTCDate())}`;
  const minutes = s.getUTCHours() * 60 + s.getUTCMinutes();
  const dow = s.getUTCDay();
  return { date, time: `${pad(s.getUTCHours())}:${pad(s.getUTCMinutes())}`, isoWeekday: dow === 0 ? 7 : dow, minutes };
}

export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** ISO weekday of a calendar date: 1=Mon .. 7=Sun. */
export function isoWeekday(date: string): number {
  const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
  return dow === 0 ? 7 : dow;
}

export function weekdayName(date: string): string {
  return WEEKDAYS[isoWeekday(date) - 1];
}

function ymd(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return { y, m, d };
}

export function fmtDayLong(date: string): string {
  const { m, d } = ymd(date);
  return `${weekdayName(date)} ${d} ${MONTHS[m - 1]}`;
}

export function fmtTime(d: Date): string {
  return clinicParts(d).time;
}

export function fmtFull(d: Date): string {
  const p = clinicParts(d);
  const { y } = ymd(p.date);
  return `${fmtDayLong(p.date)} ${y} at ${p.time}`;
}

export function fmtShort(d: Date): string {
  const p = clinicParts(d);
  const { m, d: day } = ymd(p.date);
  return `${weekdayName(p.date).slice(0, 3)} ${day} ${MONTHS[m - 1].slice(0, 3)}, ${p.time}`;
}

export function fmtClinicDate(): string {
  const { y, m, d } = ymd(CLINIC_TODAY);
  return `${weekdayName(CLINIC_TODAY).slice(0, 3)} ${d} ${MONTHS[m - 1].slice(0, 3)} ${y}`;
}

export function calendarTable(days = 21): { date: string; weekday: string; label: string }[] {
  const out: { date: string; weekday: string; label: string }[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(CLINIC_TODAY, i);
    out.push({ date, weekday: weekdayName(date), label: fmtDayLong(date) });
  }
  return out;
}
