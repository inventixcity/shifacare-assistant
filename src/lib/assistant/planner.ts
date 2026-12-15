import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db, chatMessages, proposals } from "@/db";
import type { AppointmentDTO, Card, ChatEvent, ChatMessageDTO, DoctorDTO, Intent, Lang, SessionUser, SlotOption } from "@/lib/contracts";
import { clinicNow, clinicParts, fmtDayLong, fmtShort, toInstant } from "@/lib/clinic/time";
import {
  bookAppointment,
  cancelAppointment,
  checkSlot,
  freeSlots,
  getDoctors,
  getPatientAppointments,
  nearestFreeSlots,
  nextWorkingDays,
  rescheduleAppointment,
} from "@/lib/clinic/engine";
import { understand } from "@/lib/assistant/understand";
import { parseWithRules } from "@/lib/assistant/rules-parser";
import { R } from "@/lib/assistant/replies";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Ctx = { purpose: "BOOK" | "RESCHEDULE"; appointmentId: string | null };
const MK_BOOK: Ctx = { purpose: "BOOK", appointmentId: null };
const resch = (id: string): Ctx => ({ purpose: "RESCHEDULE", appointmentId: id });

type Emit = (e: ChatEvent) => void;
type ProposalRow = typeof proposals.$inferSelect;

function toDTO(r: typeof chatMessages.$inferSelect): ChatMessageDTO {
  return { id: r.id, role: r.role, content: r.content, card: (r.card as Card | null) ?? null, createdAt: r.createdAt.toISOString() };
}

async function saveMessage(userId: string, role: "user" | "assistant", content: string, card: Card | null = null) {
  const [row] = await db.insert(chatMessages).values({ userId, role, content, card }).returning();
  return toDTO(row);
}

function opt(doc: DoctorDTO | { id: string; name: string }, d: Date): SlotOption {
  return { doctorId: doc.id, doctorName: doc.name, startAt: d.toISOString(), label: fmtShort(d) };
}

/** Keep stored confirm cards in sync with the proposal status. */
async function setCardStatus(userId: string, proposalId: string, status: "PENDING" | "CONFIRMED" | "DISCARDED" | "FAILED") {
  const rows = await db.select().from(chatMessages).where(and(eq(chatMessages.userId, userId), eq(chatMessages.role, "assistant"))).orderBy(desc(chatMessages.createdAt)).limit(30);
  for (const r of rows) {
    const c = r.card as Card | null;
    if (c && c.type === "confirm" && c.proposalId === proposalId) {
      await db.update(chatMessages).set({ card: { ...c, status } }).where(eq(chatMessages.id, r.id));
      return;
    }
  }
}

async function discardPending(userId: string) {
  const olds = await db.select().from(proposals).where(and(eq(proposals.userId, userId), eq(proposals.status, "PENDING")));
  for (const p of olds) {
    await db.update(proposals).set({ status: "DISCARDED" }).where(eq(proposals.id, p.id));
    await setCardStatus(userId, p.id, "DISCARDED");
  }
  return olds.length;
}

async function latestPending(userId: string) {
  const [p] = await db.select().from(proposals).where(and(eq(proposals.userId, userId), eq(proposals.status, "PENDING"))).orderBy(desc(proposals.createdAt)).limit(1);
  return p ?? null;
}

type Reply = { content: string; card: Card | null; changed?: boolean; existing?: ChatMessageDTO };

async function optionsFor(doctor: DoctorDTO, date: string, time: string | null, code: string, mark: Ctx): Promise<SlotOption[]> {
  const around = toInstant(code === "PAST" || code === "INVALID" ? clinicParts(clinicNow()).date : date, time ?? "09:00");
  if (code === "WEEKEND" || code === "DOCTOR_OFF") {
    const days = await nextWorkingDays(doctor.id, date, 3);
    const out: SlotOption[] = [];
    for (const day of days) {
      const slots = await freeSlots(doctor.id, day);
      const target = toInstant(day, time ?? "09:00").getTime();
      slots.sort((a, b) => Math.abs(a.getTime() - target) - Math.abs(b.getTime() - target));
      const take = out.length === 0 ? 2 : 1;
      out.push(...slots.slice(0, take).map((s) => opt(doctor, s)));
    }
    return out.slice(0, 4);
  }
  return nearestFreeSlots({ doctorId: doctor.id, around, count: 3 });
}

function optionsCard(reason: string, mark: Ctx, options: SlotOption[]): Card {
  return { type: "options", reason, options, purpose: mark.purpose, appointmentId: mark.appointmentId };
}

async function reasonReply(l: Lang, doctor: DoctorDTO, date: string, time: string | null, code: string, mark: Ctx, emit: Emit): Promise<Reply> {
  await step(emit, "Looking for the nearest free slots...");
  const options = await optionsFor(doctor, date, time, code, mark);
  let text: string;
  switch (code) {
    case "TAKEN": text = R.taken(l); break;
    case "WEEKEND": text = R.closedWeekend(l, date); break;
    case "DOCTOR_OFF": text = R.doctorOff(l, doctor.name, date); break;
    case "OUTSIDE_HOURS": text = R.outside(l, doctor.name, date); break;
    case "NOT_ALIGNED": text = R.notAligned(l); break;
    case "PAST": text = R.past(l); break;
    default: text = R.outside(l, doctor.name, date);
  }
  if (options.length === 0) return { content: text.split(".")[0] + ". " + R.noSlots(l), card: null };
  return { content: text, card: optionsCard(text, mark, options) };
}

async function step(emit: Emit, text: string) {
  emit({ type: "status", text });
  await sleep(120);
}

async function makeProposal(user: SessionUser, p: { kind: "BOOK" | "RESCHEDULE" | "CANCEL"; appointmentId: string | null; doctor: DoctorDTO; oldStart: Date | null; newStart: Date | null }, l: Lang): Promise<Reply> {
  await discardPending(user.id);
  const [row] = await db
    .insert(proposals)
    .values({ userId: user.id, kind: p.kind, appointmentId: p.appointmentId, doctorId: p.doctor.id, oldStart: p.oldStart, newStart: p.newStart, status: "PENDING" })
    .returning();
  const content = p.kind === "BOOK" ? R.confirmBook(l, p.doctor.name, p.newStart!) : p.kind === "CANCEL" ? R.confirmCancel(l, p.doctor.name, p.oldStart!) : R.confirmReschedule(l, p.doctor.name, p.oldStart!, p.newStart!);
  return {
    content,
    card: { type: "confirm", proposalId: row.id, kind: p.kind, doctorName: p.doctor.name, oldStart: p.oldStart?.toISOString() ?? null, newStart: p.newStart?.toISOString() ?? null, status: "PENDING" },
  };
}

const fmtErr = (m: string) => m;

export async function confirmProposal(user: SessionUser, id: string): Promise<{ message: ChatMessageDTO; appointmentsChanged: boolean }> {
  const [p] = await db.select().from(proposals).where(and(eq(proposals.id, id), eq(proposals.userId, user.id))).limit(1);
  const l: Lang = "en";
  if (!p) {
    return { message: await saveMessage(user.id, "assistant", "I couldn't find that request."), appointmentsChanged: false };
  }
  if (p.status !== "PENDING") {
    return { message: await saveMessage(user.id, "assistant", R.noLongerValid(l)), appointmentsChanged: false };
  }
  const doctors = await getDoctors();
  const doctor = doctors.find((d) => d.id === p.doctorId)!;
  const by = { userId: user.id, role: user.role };
  let res:
    | { ok: true; appointment: AppointmentDTO }
    | { ok: false; code: string; message: string };
  if (p.kind === "BOOK") res = await bookAppointment({ patientId: user.id, doctorId: p.doctorId, startAt: p.newStart!, reason: p.reason, by });
  else if (p.kind === "RESCHEDULE") res = await rescheduleAppointment({ appointmentId: p.appointmentId!, patientId: user.id, newStart: p.newStart!, by });
  else res = await cancelAppointment({ appointmentId: p.appointmentId!, patientId: user.id, by });

  if (res.ok) {
    await db.update(proposals).set({ status: "CONFIRMED" }).where(eq(proposals.id, p.id));
    await setCardStatus(user.id, p.id, "CONFIRMED");
    const d = p.kind === "CANCEL" ? null : p.newStart;
    const message = await saveMessage(user.id, "assistant", R.success(l, p.kind, doctor.name, d), {
      type: "success",
      kind: p.kind,
      appointment: res.appointment,
      oldStart: p.oldStart?.toISOString() ?? null,
    });
    return { message, appointmentsChanged: true };
  }
  await db.update(proposals).set({ status: "FAILED" }).where(eq(proposals.id, p.id));
  await setCardStatus(user.id, p.id, "FAILED");
  const mark = p.kind === "RESCHEDULE" && p.appointmentId ? resch(p.appointmentId) : MK_BOOK;
  if (res.code === "TAKEN" && p.newStart) {
    const options = await nearestFreeSlots({ doctorId: p.doctorId, around: p.newStart, count: 3 });
    const text = R.taken(l);
    const message = await saveMessage(user.id, "assistant", text, options.length ? optionsCard(text, mark, options) : null);
    return { message, appointmentsChanged: false };
  }
  return { message: await saveMessage(user.id, "assistant", R.failed(l, fmtErr(res.message))), appointmentsChanged: false };
}

export async function discardProposal(user: SessionUser, id: string): Promise<{ message: ChatMessageDTO; appointmentsChanged: boolean }> {
  const [p] = await db.select().from(proposals).where(and(eq(proposals.id, id), eq(proposals.userId, user.id))).limit(1);
  if (p && p.status === "PENDING") {
    await db.update(proposals).set({ status: "DISCARDED" }).where(eq(proposals.id, p.id));
    await setCardStatus(user.id, p.id, "DISCARDED");
    return { message: await saveMessage(user.id, "assistant", R.declined("en")), appointmentsChanged: false };
  }
  return { message: await saveMessage(user.id, "assistant", R.noLongerValid("en")), appointmentsChanged: false };
}

export async function runAssistant(user: SessionUser, message: string, emit: Emit, langHint?: Lang): Promise<void> {
  // load context BEFORE saving the new message so history excludes it
  const prev = await db.select().from(chatMessages).where(eq(chatMessages.userId, user.id)).orderBy(desc(chatMessages.createdAt)).limit(10);
  prev.reverse();
  await saveMessage(user.id, "user", message);
  await step(emit, "Understanding your request...");

  const [all, doctors, pendingRow] = await Promise.all([getPatientAppointments(user.id), getDoctors(), latestPending(user.id)]);
  const now = clinicNow();
  const booked = all.filter((a) => a.status === "BOOKED" && new Date(a.startAt) >= now).sort((a, b) => a.startAt.localeCompare(b.startAt));
  const lastAssistant = [...prev].reverse().find((m) => m.role === "assistant");
  const lastCard = (lastAssistant?.card as Card | null) ?? null;
  const lastOptions: SlotOption[] | null = lastCard && lastCard.type === "options" ? lastCard.options : null;
  const lastCtx: Ctx | null = lastCard && lastCard.type === "options" ? { purpose: lastCard.purpose, appointmentId: lastCard.appointmentId } : null;
  const docById = (id: string) => doctors.find((d) => d.id === id) ?? null;

  const u = await understand({
    message,
    history: prev.map((m) => ({ role: m.role, content: m.content })),
    appointments: all,
    pending: pendingRow
      ? { kind: pendingRow.kind, doctorName: docById(pendingRow.doctorId)?.name ?? "", oldStart: pendingRow.oldStart?.toISOString() ?? null, newStart: pendingRow.newStart?.toISOString() ?? null }
      : null,
    lastOptions,
  } as Parameters<typeof understand>[0]);
  if (u.notice) emit({ type: "notice", level: "warn", text: u.notice });
  let intent: Intent = u.intent;
  const l: Lang = intent.lang ?? langHint ?? "en";

  // Follow-ups: if the assistant just asked for a missing doctor / day / time, merge this answer ("tuesday",
  // "dr nadia", "4 baje") with what the patient said in the previous turns, so the conversation continues.
  {
    const askTexts = new Set(
      (["en", "roman_urdu"] as Lang[]).flatMap((lg) => (["doctor", "date", "time", "when", "which"] as const).map((w) => R.ask(lg, w))),
    );
    // also continue when the last turn offered slots (the patient may switch doctor or day mid-booking)
    const askedQuestion = !!lastAssistant && askTexts.has(lastAssistant.content);
    const asked = askedQuestion || lastCard?.type === "options";
    // after a direct question any answer continues; after offered slots only a bare answer does (a new request starts fresh)
    const continuable = askedQuestion
      ? ["unclear", "smalltalk", "book", "check_availability", "reschedule", "cancel"].includes(intent.intent)
      : ["unclear", "smalltalk"].includes(intent.intent);
    if (asked && continuable) {
      // prev is newest-first and includes the message just sent; walk the earlier user turns oldest -> newest.
      const earlier = prev.filter((m) => m.role === "user").slice(1, 4).reverse();
      type Carry = Pick<Intent, "intent" | "doctorId" | "date" | "time" | "sameTime" | "appointmentId">;
      let carry = null as Carry | null;
      for (const m of earlier) {
        const p = parseWithRules(m.content, { appointments: all });
        const actionable = ["book", "check_availability", "reschedule", "cancel"].includes(p.intent);
        carry = {
          intent: actionable ? p.intent : carry?.intent ?? p.intent,
          doctorId: p.doctorId ?? carry?.doctorId ?? null,
          date: p.date ?? carry?.date ?? null,
          time: p.time ?? carry?.time ?? null,
          sameTime: p.sameTime || !!carry?.sameTime,
          appointmentId: p.appointmentId ?? carry?.appointmentId ?? null,
        };
      }
      const c = carry as Carry | null;
      if (c) {
        const base = ["unclear", "smalltalk"].includes(intent.intent)
          ? (["book", "check_availability", "reschedule", "cancel"].includes(c.intent) ? c.intent : "book")
          : intent.intent;
        intent = {
          ...intent,
          intent: base as Intent["intent"],
          doctorId: intent.doctorId ?? c.doctorId,
          date: intent.date ?? c.date,
          time: intent.time ?? c.time,
          sameTime: intent.sameTime || c.sameTime,
          appointmentId: intent.appointmentId ?? c.appointmentId,
        };
      }
    }
  }

  const reply = await branch();
  const saved = reply.existing ?? (await saveMessage(user.id, "assistant", reply.content, reply.card));
  emit({ type: "message", message: saved });
  emit({ type: "done", appointmentsChanged: !!reply.changed });

  async function branch(): Promise<Reply> {
    if (intent.optionIndex != null && lastOptions?.length && !["confirm", "decline", "emergency", "privacy_violation"].includes(intent.intent)) {
      const picked = await maybePick();
      if (picked) return picked;
    }
    switch (intent.intent) {
      case "emergency":
        return { content: R.emergency(l), card: { type: "emergency" } };
      case "privacy_violation":
        return { content: R.privacy(l), card: { type: "appointments", items: all } };
      case "medical_advice":
        return { content: intent.reply ?? R.medical(l), card: null };
      case "smalltalk":
        return { content: intent.reply ?? R.smalltalk(l), card: null };
      case "list_appointments":
        await step(emit, "Loading your appointments...");
        return { content: R.appointments(l, all.length), card: all.length ? { type: "appointments", items: all } : null };
      case "list_doctors":
        return { content: R.doctors(l, doctors), card: null };
      case "decline": {
        if (!pendingRow) return { content: R.declined(l), card: null };
        await discardPending(user.id);
        return { content: R.declined(l), card: null };
      }
      case "confirm": {
        // "the second one" / "11:30 is fine" right after an options card picks a slot (makes a new proposal).
        if (lastOptions?.length && (intent.optionIndex != null || intent.time)) {
          const picked = await maybePick();
          if (picked) return picked;
        }
        if (!pendingRow) return { content: R.nothingPending(l), card: null };
        await step(emit, "Re-checking the slot before confirming...");
        const r = await confirmProposal(user, pendingRow.id);
        return { content: r.message.content, card: r.message.card, changed: r.appointmentsChanged, existing: r.message };
      }
      case "cancel":
        return doCancel();
      case "reschedule":
        return doReschedule();
      case "book":
      case "check_availability":
        return doBook();
      default: {
        const picked = await maybePick();
        if (picked) return picked;
        return { content: intent.reply ?? R.unclear(l), card: null };
      }
    }
  }

  /** "the second one" / "11:30 is fine" after an options card. */
  async function maybePick(): Promise<Reply | null> {
    if (!lastOptions || lastOptions.length === 0) return null;
    let chosen: SlotOption | undefined;
    // optionIndex is 0-based (contract with the understanding layer).
    if (intent.optionIndex != null) chosen = lastOptions[intent.optionIndex];
    if (!chosen && intent.time) {
      chosen = lastOptions.find((o) => {
        const p = clinicParts(new Date(o.startAt));
        return p.time === intent.time && (!intent.date || p.date === intent.date);
      });
    }
    if (!chosen) return null;
    return proposeFromOption(chosen, lastCtx);
  }

  async function proposeFromOption(o: SlotOption, ctx: Ctx | null): Promise<Reply> {
    const doc = docById(o.doctorId)!;
    const start = new Date(o.startAt);
    const parts = clinicParts(start);
    await step(emit, `Checking ${doc.name}'s availability on ${fmtDayLong(parts.date)}...`);
    if (ctx?.purpose === "RESCHEDULE" && booked.length) {
      const appt = booked.find((a) => a.id === ctx.appointmentId) ?? pickAppt(doc.id) ?? booked[0];
      const c = await checkSlot({ doctorId: doc.id, date: parts.date, time: parts.time, ignoreAppointmentId: appt.id });
      if (!c.ok) return reasonReply(l, doc, parts.date, parts.time, c.code, resch(appt.id), emit);
      return makeProposal(user, { kind: "RESCHEDULE", appointmentId: appt.id, doctor: doc, oldStart: new Date(appt.startAt), newStart: c.startAt }, l);
    }
    const c = await checkSlot({ doctorId: doc.id, date: parts.date, time: parts.time });
    if (!c.ok) return reasonReply(l, doc, parts.date, parts.time, c.code, MK_BOOK, emit);
    return makeProposal(user, { kind: "BOOK", appointmentId: null, doctor: doc, oldStart: null, newStart: c.startAt }, l);
  }


  function pickAppt(doctorId?: string | null): AppointmentDTO | null {
    if (intent.appointmentId) {
      const a = booked.find((x) => x.id === intent.appointmentId);
      if (a) return a;
    }
    if (booked.length === 1) return booked[0];
    const pool = doctorId ? booked.filter((x) => x.doctorId === doctorId) : booked;
    if (pool.length === 1) return pool[0];
    return null;
  }

  async function doReschedule(): Promise<Reply> {
    if (booked.length === 0) return { content: R.noAppointments(l), card: null };
    const appt = pickAppt(intent.doctorId);
    if (!appt) return { content: R.ask(l, "which"), card: { type: "appointments", items: booked } };
    const doc = docById(appt.doctorId)!;
    const old = new Date(appt.startAt);
    const op = clinicParts(old);
    if (!intent.date && !intent.time && lastOptions == null) return { content: R.ask(l, "when"), card: null };
    const date = intent.date ?? op.date;
    const time = intent.time && !intent.sameTime ? intent.time : intent.time ?? op.time;
    await step(emit, `Checking ${doc.name}'s availability on ${fmtDayLong(date)}...`);
    const c = await checkSlot({ doctorId: doc.id, date, time, ignoreAppointmentId: appt.id });
    if (!c.ok) return reasonReply(l, doc, date, time, c.code, resch(appt.id), emit);
    return makeProposal(user, { kind: "RESCHEDULE", appointmentId: appt.id, doctor: doc, oldStart: old, newStart: c.startAt }, l);
  }

  async function doCancel(): Promise<Reply> {
    if (booked.length === 0) return { content: R.noAppointments(l), card: null };
    let pool = booked;
    if (!intent.appointmentId && intent.date) {
      const m = booked.filter((a) => clinicParts(new Date(a.startAt)).date === intent.date);
      if (m.length) pool = m;
    }
    const appt = (intent.appointmentId && booked.find((a) => a.id === intent.appointmentId)) || (pool.length === 1 ? pool[0] : pickAppt(intent.doctorId));
    if (!appt) return { content: R.ask(l, "which"), card: { type: "appointments", items: booked } };
    const doc = docById(appt.doctorId)!;
    await step(emit, `Preparing to cancel your appointment with ${doc.name}...`);
    return makeProposal(user, { kind: "CANCEL", appointmentId: appt.id, doctor: doc, oldStart: new Date(appt.startAt), newStart: null }, l);
  }

  async function doBook(): Promise<Reply> {
    let doc = intent.doctorId ? docById(intent.doctorId) : null;
    if (!doc && lastOptions?.length) {
      const m = lastOptions.find((o) => {
        const p = clinicParts(new Date(o.startAt));
        return (!intent.date || p.date === intent.date) && (!intent.time || p.time === intent.time);
      });
      doc = docById((m ?? lastOptions[0]).doctorId);
    }
    if (!doc) return { content: R.ask(l, "doctor"), card: null };
    if (!intent.date) return { content: R.ask(l, "date"), card: null };
    const date = intent.date;
    await step(emit, `Checking ${doc.name}'s availability on ${fmtDayLong(date)}...`);
    if (!intent.time) {
      const slots = await freeSlots(doc.id, date);
      const future = slots.filter((s) => s >= now);
      if (future.length === 0) {
        const probe = `${String(Math.floor(doc.startMin / 60)).padStart(2, "0")}:${String(doc.startMin % 60).padStart(2, "0")}`;
        const c = await checkSlot({ doctorId: doc.id, date, time: probe });
        const code = c.ok ? "TAKEN" : c.code === "TAKEN" || c.code === "OUTSIDE_HOURS" ? "TAKEN" : c.code;
        return reasonReply(l, doc, date, null, code, MK_BOOK, emit);
      }
      const options = future.slice(0, 8).map((s) => opt(doc!, s));
      const text = R.freeOn(l, doc.name, date);
      return { content: text, card: optionsCard(text, MK_BOOK, options) };
    }
    const c = await checkSlot({ doctorId: doc.id, date, time: intent.time });
    if (!c.ok) return reasonReply(l, doc, date, intent.time, c.code, MK_BOOK, emit);
    return makeProposal(user, { kind: "BOOK", appointmentId: null, doctor: doc, oldStart: null, newStart: c.startAt }, l);
  }
}
