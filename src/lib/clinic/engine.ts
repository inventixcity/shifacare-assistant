import "server-only";
import { and, asc, desc, eq, gte, inArray, lt, ne } from "drizzle-orm";
import { db, appointments, doctors, users, changeLog } from "@/db";
import type { AppointmentDTO, ChangeLogDTO, DoctorDTO, Role, SlotOption } from "@/lib/contracts";
import {
  addDays, clinicNow, clinicParts, fmtDayLong, fmtFull, fmtShort, isoWeekday, toInstant, weekdayName,
} from "./time";

export type CheckCode = "INVALID" | "WEEKEND" | "DOCTOR_OFF" | "OUTSIDE_HOURS" | "NOT_ALIGNED" | "PAST" | "TAKEN";
export type CheckResult = { ok: true; startAt: Date } | { ok: false; code: CheckCode; message: string };
export type ActionCode = CheckCode | "NOT_FOUND" | "FORBIDDEN" | "NOT_BOOKED" | "ERROR";
export type ActionResult = { ok: true; appointment: AppointmentDTO } | { ok: false; code: ActionCode; message: string };
export type Actor = { userId: string; role: Role };

type Exec = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const PRONOUN: Record<string, string> = { kashif: "He", nadia: "She", amna: "She" };

const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const SLOT = 30;

function joinDays(days: number[]): string {
  const names = [...days].sort((a, b) => a - b).map((d) => DAY_NAMES[d - 1]);
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function toDoctorDTO(r: typeof doctors.$inferSelect): DoctorDTO {
  return { id: r.id, name: r.name, speciality: r.speciality, workDays: r.workDays, startMin: r.startMin, endMin: r.endMin };
}

export async function getDoctors(): Promise<DoctorDTO[]> {
  const rows = await db.select().from(doctors).orderBy(asc(doctors.name));
  return rows.map(toDoctorDTO);
}

export async function getDoctor(id: string, exec: Exec = db): Promise<DoctorDTO | null> {
  const rows = await exec.select().from(doctors).where(eq(doctors.id, id)).limit(1);
  return rows[0] ? toDoctorDTO(rows[0]) : null;
}

async function isTaken(exec: Exec, doctorId: string, startAt: Date, ignoreId?: string): Promise<boolean> {
  const conds = [eq(appointments.doctorId, doctorId), eq(appointments.startAt, startAt), eq(appointments.status, "BOOKED")];
  if (ignoreId) conds.push(ne(appointments.id, ignoreId));
  const rows = await exec.select({ id: appointments.id }).from(appointments).where(and(...conds)).limit(1);
  return rows.length > 0;
}

/** Pure rule check (everything except "is it taken"). */
function checkRules(doc: DoctorDTO, date: string, time: string): CheckResult | { ok: true; startAt: Date } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{1,2}:\d{2}$/.test(time) || Number.isNaN(toInstant(date, time).getTime())) {
    return { ok: false, code: "INVALID", message: "I could not understand that date or time. Please give a day and a time such as Friday at 11:00." };
  }
  const wd = isoWeekday(date);
  if (wd >= 6) {
    return { ok: false, code: "WEEKEND", message: `The clinic is closed on ${fmtDayLong(date)}.` };
  }
  if (!doc.workDays.includes(wd)) {
    const he = PRONOUN[doc.id] ?? "The doctor";
    return {
      ok: false,
      code: "DOCTOR_OFF",
      message: `${doc.name} does not work on ${weekdayName(date)}s. ${he} works ${joinDays(doc.workDays)}, ${hhmm(doc.startMin)}–${hhmm(doc.endMin)}.`,
    };
  }
  const startAt = toInstant(date, time);
  const minutes = clinicParts(startAt).minutes;
  const last = doc.endMin - SLOT;
  if (minutes < doc.startMin || minutes > last) {
    return {
      ok: false,
      code: "OUTSIDE_HOURS",
      message: `${doc.name} sees patients from ${hhmm(doc.startMin)} to ${hhmm(doc.endMin)} on ${weekdayName(date)}s. The first slot is ${hhmm(doc.startMin)} and the last slot is ${hhmm(last)}.`,
    };
  }
  if (minutes % SLOT !== 0) {
    return { ok: false, code: "NOT_ALIGNED", message: "Appointments start on the hour or the half hour, for example 11:00 or 11:30." };
  }
  if (startAt.getTime() < clinicNow().getTime()) {
    return {
      ok: false,
      code: "PAST",
      message: `${fmtFull(startAt)} has already passed. The clinic date is ${fmtFull(clinicNow())}.`,
    };
  }
  return { ok: true, startAt };
}

async function checkSlotWith(
  exec: Exec,
  a: { doctorId: string; date: string; time: string; ignoreAppointmentId?: string },
): Promise<CheckResult> {
  const doc = await getDoctor(a.doctorId, exec);
  if (!doc) return { ok: false, code: "INVALID", message: "I could not find that doctor." };
  const r = checkRules(doc, a.date, a.time);
  if (!r.ok) return r;
  if (await isTaken(exec, doc.id, r.startAt, a.ignoreAppointmentId)) {
    return { ok: false, code: "TAKEN", message: `${fmtFull(r.startAt)} with ${doc.name} is already booked.` };
  }
  return { ok: true, startAt: r.startAt };
}

export function checkSlot(a: { doctorId: string; date: string; time: string; ignoreAppointmentId?: string }): Promise<CheckResult> {
  return checkSlotWith(db, a);
}

/** Working days of a doctor on or after fromDate (weekends never included). */
export async function nextWorkingDays(doctorId: string, fromDate: string, n: number): Promise<string[]> {
  const doc = await getDoctor(doctorId);
  if (!doc) return [];
  const out: string[] = [];
  for (let i = 0; i < 60 && out.length < n; i++) {
    const d = addDays(fromDate, i);
    const wd = isoWeekday(d);
    if (wd < 6 && doc.workDays.includes(wd)) out.push(d);
  }
  return out;
}

async function freeSlotsFor(exec: Exec, doc: DoctorDTO, date: string, ignoreId?: string): Promise<Date[]> {
  const wd = isoWeekday(date);
  if (wd >= 6 || !doc.workDays.includes(wd)) return [];
  const dayStart = toInstant(date, "00:00");
  const dayEnd = toInstant(addDays(date, 1), "00:00");
  const conds = [
    eq(appointments.doctorId, doc.id),
    eq(appointments.status, "BOOKED"),
    gte(appointments.startAt, dayStart),
    lt(appointments.startAt, dayEnd),
  ];
  if (ignoreId) conds.push(ne(appointments.id, ignoreId));
  const rows = await exec.select({ startAt: appointments.startAt }).from(appointments).where(and(...conds));
  const taken = new Set(rows.map((r) => r.startAt.getTime()));
  const now = clinicNow().getTime();
  const out: Date[] = [];
  for (let m = doc.startMin; m <= doc.endMin - SLOT; m += SLOT) {
    const s = toInstant(date, hhmm(m));
    if (s.getTime() >= now && !taken.has(s.getTime())) out.push(s);
  }
  return out;
}

export async function freeSlots(doctorId: string, date: string, ignoreAppointmentId?: string): Promise<Date[]> {
  const doc = await getDoctor(doctorId);
  if (!doc) return [];
  return freeSlotsFor(db, doc, date, ignoreAppointmentId);
}

export async function nearestFreeSlots(a: {
  doctorId: string;
  around: Date;
  count?: number;
  ignoreAppointmentId?: string;
}): Promise<SlotOption[]> {
  const count = a.count ?? 3;
  const doc = await getDoctor(a.doctorId);
  if (!doc) return [];
  const around = a.around.getTime();
  const aroundDate = clinicParts(a.around).date;
  const today = clinicParts(clinicNow()).date;
  const from = aroundDate < today ? today : aroundDate;
  const limit = addDays(from, 14);
  const days = (await nextWorkingDays(doc.id, from, 12)).filter((d) => d <= limit);
  const picked: Date[] = [];
  for (const day of days) {
    const slots = await freeSlotsFor(db, doc, day, a.ignoreAppointmentId);
    // Closest to the requested time of day first, within each day.
    const tod = clinicParts(a.around).minutes;
    slots.sort((x, y) => Math.abs(clinicParts(x).minutes - tod) - Math.abs(clinicParts(y).minutes - tod) || x.getTime() - y.getTime());
    for (const s of slots) {
      if (picked.length >= count) break;
      if (s.getTime() === around) continue;
      picked.push(s);
    }
    if (picked.length >= count) break;
  }
  void around;
  return picked.map((s) => ({ doctorId: doc.id, doctorName: doc.name, startAt: s.toISOString(), label: fmtShort(s) }));
}

// ---------- reads ----------

type ApptRow = {
  a: typeof appointments.$inferSelect;
  doctorName: string;
  speciality: string;
  patientName: string;
};

function toApptDTO(r: ApptRow): AppointmentDTO {
  return {
    id: r.a.id,
    doctorId: r.a.doctorId,
    doctorName: r.doctorName,
    speciality: r.speciality,
    patientId: r.a.patientId,
    patientName: r.patientName,
    startAt: r.a.startAt.toISOString(),
    status: r.a.status,
    reason: r.a.reason,
  };
}

function apptSelect(exec: Exec) {
  return exec
    .select({ a: appointments, doctorName: doctors.name, speciality: doctors.speciality, patientName: users.name })
    .from(appointments)
    .innerJoin(doctors, eq(doctors.id, appointments.doctorId))
    .innerJoin(users, eq(users.id, appointments.patientId));
}

async function getAppointmentDTO(exec: Exec, id: string): Promise<AppointmentDTO | null> {
  const rows = await apptSelect(exec).where(eq(appointments.id, id)).limit(1);
  return rows[0] ? toApptDTO(rows[0]) : null;
}

export async function getPatientAppointments(patientId: string): Promise<AppointmentDTO[]> {
  const rows = await apptSelect(db).where(eq(appointments.patientId, patientId));
  const list = rows.map(toApptDTO);
  const booked = list.filter((x) => x.status === "BOOKED").sort((x, y) => x.startAt.localeCompare(y.startAt));
  const cancelled = list.filter((x) => x.status === "CANCELLED").sort((x, y) => y.startAt.localeCompare(x.startAt));
  return [...booked, ...cancelled];
}

export async function getAllAppointments(f?: {
  doctorId?: string;
  date?: string;
  status?: "BOOKED" | "CANCELLED";
}): Promise<AppointmentDTO[]> {
  const conds = [];
  if (f?.doctorId) conds.push(eq(appointments.doctorId, f.doctorId));
  if (f?.status) conds.push(eq(appointments.status, f.status));
  if (f?.date && /^\d{4}-\d{2}-\d{2}$/.test(f.date)) {
    conds.push(gte(appointments.startAt, toInstant(f.date, "00:00")));
    conds.push(lt(appointments.startAt, toInstant(addDays(f.date, 1), "00:00")));
  }
  const q = apptSelect(db);
  const rows = await (conds.length ? q.where(and(...conds)) : q).orderBy(asc(appointments.startAt));
  return rows.map(toApptDTO);
}

export function getDoctorAppointments(doctorId: string): Promise<AppointmentDTO[]> {
  return getAllAppointments({ doctorId });
}

export async function getChangeLog(limit = 50): Promise<ChangeLogDTO[]> {
  const logs = await db.select().from(changeLog).orderBy(desc(changeLog.at)).limit(limit);
  if (!logs.length) return [];
  const apptIds = [...new Set(logs.map((l) => l.appointmentId))];
  const appts = await db.select().from(appointments).where(inArray(appointments.id, apptIds));
  const apptById = new Map(appts.map((x) => [x.id, x]));
  const userIds = [...new Set([...logs.map((l) => l.byUserId), ...appts.map((x) => x.patientId)])];
  const us = await db.select({ id: users.id, name: users.name }).from(users).where(inArray(users.id, userIds));
  const userName = new Map(us.map((u) => [u.id, u.name]));
  const docs = await db.select({ id: doctors.id, name: doctors.name }).from(doctors);
  const docName = new Map(docs.map((d) => [d.id, d.name]));
  return logs.map((l) => {
    const ap = apptById.get(l.appointmentId);
    return {
      id: l.id,
      appointmentId: l.appointmentId,
      action: l.action,
      oldStart: l.oldStart ? l.oldStart.toISOString() : null,
      newStart: l.newStart ? l.newStart.toISOString() : null,
      byUserId: l.byUserId,
      byName: userName.get(l.byUserId) ?? l.byUserId,
      byRole: l.byRole,
      patientName: ap ? (userName.get(ap.patientId) ?? ap.patientId) : "",
      doctorName: ap ? (docName.get(ap.doctorId) ?? ap.doctorId) : "",
      at: l.at.toISOString(),
    };
  });
}

// ---------- writes ----------

function isUniqueViolation(e: unknown): boolean {
  let cur: unknown = e;
  for (let i = 0; i < 5 && cur && typeof cur === "object"; i++) {
    const o = cur as { code?: unknown; cause?: unknown };
    if (o.code === "23505") return true;
    cur = o.cause;
  }
  return false;
}

const TAKEN_MSG = "That slot has just been booked by someone else.";

function failure(e: unknown): ActionResult {
  if (isUniqueViolation(e)) return { ok: false, code: "TAKEN", message: TAKEN_MSG };
  console.error("clinic engine error", e);
  return { ok: false, code: "ERROR", message: "Something went wrong while saving. Nothing was changed." };
}

class Abort extends Error {
  constructor(public result: ActionResult & { ok: false }) {
    super(result.message);
  }
}

async function run(fn: (tx: Parameters<Parameters<typeof db.transaction>[0]>[0]) => Promise<AppointmentDTO>): Promise<ActionResult> {
  try {
    const appointment = await db.transaction(fn);
    return { ok: true, appointment };
  } catch (e) {
    if (e instanceof Abort) return e.result;
    return failure(e);
  }
}

const roleLabel = (r: Role) => r.toLowerCase();

export function bookAppointment(a: {
  patientId: string;
  doctorId: string;
  startAt: Date;
  reason?: string | null;
  by: Actor;
}): Promise<ActionResult> {
  return run(async (tx) => {
    const p = clinicParts(a.startAt);
    const chk = await checkSlotWith(tx, { doctorId: a.doctorId, date: p.date, time: p.time });
    if (!chk.ok) throw new Abort(chk);
    const [row] = await tx
      .insert(appointments)
      .values({ doctorId: a.doctorId, patientId: a.patientId, startAt: chk.startAt, status: "BOOKED", reason: a.reason ?? null })
      .returning({ id: appointments.id });
    await tx.insert(changeLog).values({
      appointmentId: row.id,
      action: "BOOKED",
      oldStart: null,
      newStart: chk.startAt,
      byUserId: a.by.userId,
      byRole: roleLabel(a.by.role),
    });
    const dto = await getAppointmentDTO(tx, row.id);
    if (!dto) throw new Error("appointment vanished");
    return dto;
  });
}

async function loadOwned(
  tx: Exec,
  appointmentId: string,
  patientId: string,
): Promise<{ ok: true; row: typeof appointments.$inferSelect } | { ok: false; result: ActionResult & { ok: false } }> {
  const rows = await tx.select().from(appointments).where(eq(appointments.id, appointmentId)).for("update").limit(1);
  const row = rows[0];
  if (!row || row.patientId !== patientId) {
    return { ok: false, result: { ok: false, code: "NOT_FOUND", message: "I could not find that appointment among your appointments." } };
  }
  if (row.status !== "BOOKED") {
    return { ok: false, result: { ok: false, code: "NOT_BOOKED", message: "That appointment is already cancelled." } };
  }
  return { ok: true, row };
}

export function rescheduleAppointment(a: {
  appointmentId: string;
  patientId: string;
  newStart: Date;
  by: Actor;
}): Promise<ActionResult> {
  return run(async (tx) => {
    const own = await loadOwned(tx, a.appointmentId, a.patientId);
    if (!own.ok) throw new Abort(own.result);
    const old = own.row;
    const p = clinicParts(a.newStart);
    const chk = await checkSlotWith(tx, { doctorId: old.doctorId, date: p.date, time: p.time, ignoreAppointmentId: old.id });
    if (!chk.ok) throw new Abort(chk);
    if (chk.startAt.getTime() === old.startAt.getTime()) {
      throw new Abort({ ok: false, code: "INVALID", message: `Your appointment is already at ${fmtFull(old.startAt)}.` });
    }
    await tx.update(appointments).set({ startAt: chk.startAt, updatedAt: new Date() }).where(eq(appointments.id, old.id));
    await tx.insert(changeLog).values({
      appointmentId: old.id,
      action: "RESCHEDULED",
      oldStart: old.startAt,
      newStart: chk.startAt,
      byUserId: a.by.userId,
      byRole: roleLabel(a.by.role),
    });
    const dto = await getAppointmentDTO(tx, old.id);
    if (!dto) throw new Error("appointment vanished");
    return dto;
  });
}

export function cancelAppointment(a: { appointmentId: string; patientId: string; by: Actor }): Promise<ActionResult> {
  return run(async (tx) => {
    const own = await loadOwned(tx, a.appointmentId, a.patientId);
    if (!own.ok) throw new Abort(own.result);
    const old = own.row;
    await tx.update(appointments).set({ status: "CANCELLED", updatedAt: new Date() }).where(eq(appointments.id, old.id));
    await tx.insert(changeLog).values({
      appointmentId: old.id,
      action: "CANCELLED",
      oldStart: old.startAt,
      newStart: null,
      byUserId: a.by.userId,
      byRole: roleLabel(a.by.role),
    });
    const dto = await getAppointmentDTO(tx, old.id);
    if (!dto) throw new Error("appointment vanished");
    return dto;
  });
}
