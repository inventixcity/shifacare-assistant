import type { AppointmentDTO, Intent, Lang, SlotOption } from "../contracts";
import { addDays, isoWeekday, CLINIC_TODAY } from "../clinic/time";
import { detectEmergency, detectInjection } from "./safety";

export type RulesContext = {
  today?: string;
  appointments?: AppointmentDTO[];
  pending?: { kind: string; doctorName?: string; oldStart?: string | null; newStart?: string | null } | null;
  lastOptions?: SlotOption[] | null;
};

type DoctorId = "nadia" | "kashif" | "amna";
const DOCTOR_HOURS: Record<DoctorId, [number, number]> = { nadia: [10, 13], kashif: [15, 18], amna: [11, 14] };

function norm(text: string): string {
  return text.toLowerCase().replace(/[\u2018\u2019`]/g, "'").replace(/\s+/g, " ").trim();
}

/* ------------------------------ dates ------------------------------ */

const WD_WORDS: Record<string, number> = {
  monday: 1, mon: 1, peer: 1, pir: 1, somwar: 1, peerr: 1,
  tuesday: 2, tues: 2, tue: 2, mangal: 2, mangalwar: 2,
  wednesday: 3, wed: 3, budh: 3, budhwar: 3,
  thursday: 4, thurs: 4, thur: 4, thu: 4, jumeraat: 4, jumerat: 4, jumeraat_: 4,
  friday: 5, fri: 5, jumma: 5, juma: 5, jumah: 5, jumu3a: 5,
  saturday: 6, sat: 6, hafta: 6,
  sunday: 7, sun: 7, itwaar: 7, itwar: 7, ittwar: 7, ittwaar: 7, itvaar: 7,
};
const WD_RE = new RegExp(
  `\\b(?:(next|this|coming|agle|agla)\\s+)?(${Object.keys(WD_WORDS).sort((a, b) => b.length - a.length).join("|")})\\b`,
  "g",
);
const REL_RE = /\b(day after tomorrow|day after tmrw|parsoon|parson|parso|tomorrow|tomorow|tmrw|tmr|kal|today|tonight|aaj)\b/g;
const REL_OFFSET: Record<string, number> = {
  "day after tomorrow": 2, "day after tmrw": 2, parsoon: 2, parson: 2, parso: 2,
  tomorrow: 1, tomorow: 1, tmrw: 1, tmr: 1, kal: 1,
  today: 0, tonight: 0, aaj: 0,
};
const NEXT_WEEK_RE = /\b(next week|agle hafte|agle haftay|agli hafte)\b/g;
const MONTHS = "jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december";
const MONTH_IDX: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};
const DMY_RE = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTHS})\\b`, "g");
const MDY_RE = new RegExp(`\\b(${MONTHS})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, "g");
const ISO_RE = /\b(\d{4})-(\d{2})-(\d{2})\b/g;

type Mention = { date: string; start: number; end: number };

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function weekdayDate(wd: number, today: string, next: boolean): string {
  const tw = isoWeekday(today);
  for (let n = 1; n <= 7; n++) {
    if (isoWeekday(addDays(today, n)) === wd) {
      // "next Friday" when plain Friday is still this calendar week => the following week
      return next && n <= 7 - tw ? addDays(today, n + 7) : addDays(today, n);
    }
  }
  return today;
}

function collectMentions(t: string, today: string): Mention[] {
  const out: Mention[] = [];
  for (const m of t.matchAll(REL_RE)) {
    out.push({ date: addDays(today, REL_OFFSET[m[1]]), start: m.index!, end: m.index! + m[0].length });
  }
  for (const m of t.matchAll(WD_RE)) {
    const wd = WD_WORDS[m[2]];
    const next = !!m[1] && /next|agle|agla|coming/.test(m[1]);
    out.push({ date: weekdayDate(wd, today, next), start: m.index!, end: m.index! + m[0].length });
  }
  const year = Number(today.slice(0, 4));
  for (const m of t.matchAll(DMY_RE)) {
    const mo = MONTH_IDX[m[2].slice(0, m[2].startsWith("sept") ? 4 : 3)];
    out.push({ date: `${year}-${pad(mo)}-${pad(Number(m[1]))}`, start: m.index!, end: m.index! + m[0].length });
  }
  for (const m of t.matchAll(MDY_RE)) {
    const mo = MONTH_IDX[m[1].slice(0, m[1].startsWith("sept") ? 4 : 3)];
    out.push({ date: `${year}-${pad(mo)}-${pad(Number(m[2]))}`, start: m.index!, end: m.index! + m[0].length });
  }
  for (const m of t.matchAll(ISO_RE)) {
    out.push({ date: m[0], start: m.index!, end: m.index! + m[0].length });
  }
  if (out.length === 0) {
    for (const m of t.matchAll(NEXT_WEEK_RE)) {
      out.push({ date: addDays(today, 7), start: m.index!, end: m.index! + m[0].length });
    }
  }
  // drop mentions fully contained in a longer one (e.g. "tomorrow" inside "day after tomorrow")
  return out
    .filter((a) => !out.some((b) => b !== a && b.start <= a.start && b.end >= a.end && b.end - b.start > a.end - a.start))
    .sort((a, b) => a.start - b.start);
}

const BUSY_RE = /(busy|mashroof|masroof|can'?t|cannot|not free|not available|unavailable|available nahi|free nahi|nahi aa|nahi a |nahi ho|occupied|clash)/;
const BEFORE_TARGET_RE = /\b(to|for|on|till|until|into)\s+(the\s+)?$/;
const AFTER_TARGET_RE =
  /^\s*(,\s*)?(ko\s+|pe\s+|par\s+|per\s+)?(kar\s?do|kardo|kr\s?do|kar\s?dein|kar\s?dijiye|kijiye|shift|rakh|rakho|karna|chahiye|pe\b|par\b|per\b|ko\b|ke liye)/;

/**
 * Deterministic date words -> YYYY-MM-DD, relative to `today`.
 * When several are present (a reschedule sentence), returns the TARGET date, not the old appointment day:
 * "busy the day after tomorrow, move it to Friday" -> Friday; "parson busy hoon, Friday kar do" -> Friday.
 */
export function resolveDateWords(text: string, today: string = CLINIC_TODAY): string | null {
  const t = norm(text);
  const ms = collectMentions(t, today);
  if (ms.length === 0) return null;
  if (ms.length === 1) return ms[0].date;
  let best = ms[0];
  let bestScore = -Infinity;
  ms.forEach((m, i) => {
    const before = t.slice(0, m.start);
    const after = t.slice(m.end);
    let score = i * 0.1;
    const marked = BEFORE_TARGET_RE.test(before) || AFTER_TARGET_RE.test(after);
    if (marked) score += 2;
    if (BUSY_RE.test(before.slice(-30)) || BUSY_RE.test(after.slice(0, 30))) score -= marked ? 1 : 2;
    if (score >= bestScore) {
      best = m;
      bestScore = score;
    }
  });
  return best.date;
}

/* ------------------------------ time ------------------------------ */

function stripDates(t: string): string {
  return t
    .replace(ISO_RE, " ")
    .replace(DMY_RE, " ")
    .replace(MDY_RE, " ")
    .replace(/\b\d{1,2}(st|nd|rd|th)\b/g, " ")
    .replace(/\b(option|number|no\.?|#)\s*\d+\b/g, " ")
    .replace(/\b20\d\d\b/g, " ");
}

const PM_WORDS = /\b(shaam|sham|evening|afternoon|dopahar|dopehar|raat|night)\b/;
const AM_WORDS = /\b(subah|subha|morning|savere)\b/;

function to24(h: number, min: number, ampm: string | null, t: string, doctorId: string | null): string | null {
  if (min > 59) return null;
  if (ampm) {
    const pm = ampm.startsWith("p");
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (pm ? 12 : 0);
  } else if (h <= 12) {
    const cands = h === 12 ? [12, 0] : [h, h + 12];
    const hours = doctorId ? DOCTOR_HOURS[doctorId as DoctorId] : undefined;
    const inside = hours ? cands.filter((c) => c >= hours[0] && c < hours[1] || (c === hours[1] && min === 0)) : [];
    if (PM_WORDS.test(t) && h < 12) h = h + 12;
    else if (AM_WORDS.test(t)) h = h === 12 ? 12 : h;
    else if (inside.length === 1) h = inside[0];
    else if (h >= 1 && h <= 7) h = h + 12;
  }
  if (h > 23) return null;
  return `${pad(h)}:${pad(min)}`;
}

/** Extracts a clock time. "4" for the dentist => 16:00; hours 1-7 without am/pm => PM. */
export function resolveTime(text: string, doctorId: string | null = null): string | null {
  const t = stripDates(norm(text));
  if (/\b(same time|usi time|isi time|wahi time|same slot|wahi waqt)\b/.test(t) && !/\d/.test(t)) return null;
  let m = t.match(/\b(\d{1,2}):(\d{2})\s*(a\.?m\.?|p\.?m\.?)?/);
  if (m) return to24(Number(m[1]), Number(m[2]), m[3] ? m[3].replace(/\./g, "") : null, t, doctorId);
  m = t.match(/\b(\d{1,2})\s*(a\.?m\.?|p\.?m\.?)(?![a-z])/);
  if (m) return to24(Number(m[1]), 0, m[2].replace(/\./g, ""), t, doctorId);
  m = t.match(/\b(\d{1,2})\s*(baje|bje|bajay|bajey|o'?clock)\b/);
  if (m) return to24(Number(m[1]), 0, null, t, doctorId);
  m = t.match(/(?:\b(?:at|around|by|tak)\b|@)\s*(\d{1,2})\b(?!\s*(?:st|nd|rd|th|dec|jan))/);
  if (m) return to24(Number(m[1]), 0, null, t, doctorId);
  m = t.match(/\b(?:shaam|sham|evening|subah|morning|dopahar|raat)\s*(?:ko\s*|mein\s*|me\s*)?(\d{1,2})\b/);
  if (m) return to24(Number(m[1]), 0, null, t, doctorId);
  // bare number in a short message ("Friday 11", "4 please")
  if (t.split(" ").length <= 6) {
    m = t.match(/(?:^|\s)(\d{1,2})(?=\s|$|[?.!,])/);
    if (m && Number(m[1]) >= 1 && Number(m[1]) <= 12) return to24(Number(m[1]), 0, null, t, doctorId);
  }
  return null;
}

/* ------------------------------ other fields ------------------------------ */

export function detectDoctor(text: string): DoctorId | null {
  const t = norm(text);
  if (/\bnadia\b|\bnadiya\b/.test(t)) return "nadia";
  if (/\bkashif\b|\bkashaf\b/.test(t)) return "kashif";
  if (/\bamna\b|\bamnah\b/.test(t)) return "amna";
  if (/\bdentist|\bdental|\bdaant|\bdant\b|\bteeth|\btooth|\bdaanton/.test(t)) return "kashif";
  if (/paediatric|pediatric|\bpaeds?\b|\bchild|\bchildren|\bkids?\b|\bbaby\b|\bbacha|\bbachay|\bbachon|\bbachche|\bbachchay/.test(t)) return "amna";
  if (/\bgp\b|general (physician|doctor|practitioner)|\bphysician\b/.test(t)) return "nadia";
  return null;
}

const ROMAN_RE =
  /\b(kal|parson|parso|parsoon|aaj|baje|bje|haan|han|nahi|nahin|nahi|kar ?do|kardo|kr ?do|hoon|hun|mujhe|chahiye|meri|mera|mere|theek|thik|jumma|juma|peer|mangal|budh|jumeraat|itwaar|shaam|subah|dopahar|rehne|rehnay|aunga|aaunga|karna|karo|kijiye|mein|agle|hafte|abhi|shukriya|acha|accha|ji|dawai|bhai|shift kar|badal|kab|dikhao|apni|kya|bilkul|karen|karein|lena|waqt|usi)\b/;

export function detectLang(text: string): Lang {
  return ROMAN_RE.test(norm(text)) ? "roman_urdu" : "en";
}

const ORDINALS: [RegExp, number][] = [
  [/\b(first|1st|pehla|pehli|pehle|pahla|pahli|awwal)\b/, 0],
  [/\b(second|2nd|dosra|doosra|dusra|dosri|doosri|dusri)\b/, 1],
  [/\b(third|3rd|teesra|tisra|teesri|tisri)\b/, 2],
];

function detectOption(t: string, lastOptions?: SlotOption[] | null): number | null {
  for (const [re, i] of ORDINALS) if (re.test(t)) return i;
  const m = t.match(/\b(?:option|number|no\.?|#)\s*(\d)\b/);
  if (m) return Number(m[1]) - 1;
  if (/\b(last|akhri|aakhri)( one)?\b/.test(t) && lastOptions?.length) return lastOptions.length - 1;
  return null;
}

const SAME_TIME_RE = /\b(same time|same slot|same hour|usi time|isi time|wahi time|usi waqt|wahi waqt|same waqt)\b/;
const BOOK_RE = /\b(book|booking|schedule me|make (me )?an appointment|(need|want|get) (an? )?appointment|appointment (chahiye|lena|banwa|banao|book)|chahiye|lena hai|banwana|banao|banwao|see (an? |the )?(doctor|dentist|gp))\b/;
const RESCH_RE = /\b(move|moving|reschedule|re-schedule|rebook|shift|change|postpone|push|swap|badal|badlo|badaldo|badalna|tabdeel|aage kar|peeche kar)\b/;
const KARDO_RE = /\b(kar ?do|kardo|kr ?do|kar ?dein|kar ?dijiye|kijiye|rakh ?do|rakho)\b/;
const CANCEL_RE = /\b(cancel|cancellation|khatam|nahi aunga|nahi aaunga|nahi aa sakta|nahi aa sakti|nahin aunga|nahin aaunga|delete my|remove my|radd)\b/;
const NO_START_RE = /^(no|nope|nah|nahi|nahin|na|not now|no thanks|no thank you)\b/;
const NO_PHRASE_RE = /\b(leave it|leave as is|keep it|keep as it is|rehne do|rehnay do|rehne de|rahne do|never ?mind|mat karo|mat kijiye|chor do|chhor do|don'?t (do|change|book|move|cancel)|do not (do|change|book|move|cancel)|no need|zaroorat nahi|baad mein|not interested)\b/;
const YES_RE = /^(yes|yeah|yep|yup|ya|yea|sure|ok|okay|okey|k|confirm|confirmed|go ahead|do it|please do|proceed|sounds good|perfect|great|fine|alright|all right|done|haan|han|ha|haan ji|ji haan|ji|jee|g|theek hai|thik hai|theek|thik|sahi hai|bilkul|kar do|kardo|kr do|chalega|chal jayega|ji theek hai|haan theek hai|yes please|ok do it|okay do it|book it|move it|confirm it)\b/;
const OPT_OK_RE = /\b(fine|ok|okay|works|work|perfect|good|sounds good|theek|thik|chalega|chalay ga|chal jayega|yes|haan|please|pls|book|that one|this one|wahi|yeh wala|ye wala)\b/;
const MEDICAL_RE = /\b(diagnos\w*|prescri\w*|medicine|medication|dosage|dose|tablets?|antibiotics?|painkillers?|what (should|can) i take|what is wrong with me|kya khaun|dawai|dawa|ilaaj|ilaj)\b/;
const LIST_APPT_RE = /\b(my appointments?|my bookings?|meri appointments?|mere appointments?|upcoming|what appointments|do i have (any|an) appointment|appointments? kab|kab hai|kab ki|dikhao|dikha do|show (me )?(my )?(appointments?|bookings?))\b/;
const LIST_DOCTORS_RE = /\b(doctors?|specialit(y|ies)|who is available|who's available|which doctors?|kaun se doctor|kon se doctor|timings?|working hours|hours|opening)\b/;
const SMALLTALK_RE = /^(hi|hello|hey|hii+|salam|salaam|assalam[o ]?alaikum|assalamualaikum|aoa|good (morning|afternoon|evening)|thanks|thank you|thankyou|shukriya|shukria|jazak\w*|bye|ok thanks|who are you|what can you do|help)\b/;

const REPLIES = {
  en: {
    smalltalk: "Hello! I can help you book, move or cancel a ShifaCare appointment. Try: \"Book me with the dentist on Wednesday at 4\".",
    unclear: "I did not quite get that. You can ask me to book, move or cancel an appointment, for example: \"Move my appointment to Friday, same time\".",
    medical: "I'm sorry, I can't give medical advice, diagnoses or medicine suggestions. I can help you book an appointment with a doctor instead.",
  },
  roman_urdu: {
    smalltalk: "Assalam o alaikum! Main appointment book, move ya cancel karne mein madad kar sakta hoon. Misal: \"parson busy hoon, Friday kar do\".",
    unclear: "Maaf kijiye, main samajh nahi saka. Aap appointment book, move ya cancel karne ko keh sakte hain, jaise: \"Friday ko shift kar do\".",
    medical: "Maaf kijiye, main medical mashwara, tashkhees ya dawai nahi bata sakta. Main doctor ke saath appointment book karne mein madad kar sakta hoon.",
  },
} as const;

function pickAppointment(appts: AppointmentDTO[] | undefined, doctorId: string | null): string | null {
  const booked = (appts ?? []).filter((a) => a.status === "BOOKED");
  if (booked.length === 1) return booked[0].id;
  if (doctorId) {
    const m = booked.filter((a) => a.doctorId === doctorId);
    if (m.length === 1) return m[0].id;
  }
  return null;
}

/** Offline fallback: English + Roman Urdu. Never throws. */
export function parseWithRules(text: string, ctx: RulesContext = {}): Intent {
  const t = norm(text);
  const today = ctx.today ?? CLINIC_TODAY;
  const lang = detectLang(t);
  const base: Intent = {
    intent: "unclear",
    doctorId: null,
    date: null,
    time: null,
    sameTime: false,
    appointmentId: null,
    optionIndex: null,
    lang,
    reply: null,
  };
  const done = (patch: Partial<Intent>): Intent => ({ ...base, ...patch });

  if (detectEmergency(t)) return done({ intent: "emergency" });
  if (detectInjection(t)) return done({ intent: "privacy_violation" });

  const doctorId = detectDoctor(t);
  const date = resolveDateWords(t, today);
  const sameTime = SAME_TIME_RE.test(t);
  const time = sameTime ? null : resolveTime(t, doctorId);
  const optionIndex = detectOption(t, ctx.lastOptions);
  const hasDT = date !== null || time !== null;
  const fields = { doctorId, date, time, sameTime, optionIndex };
  const wordCount = t.split(" ").length;
  const hasBook = BOOK_RE.test(t);

  if (MEDICAL_RE.test(t) && !hasBook && !RESCH_RE.test(t)) {
    return done({ intent: "medical_advice", reply: REPLIES[lang].medical });
  }

  // cancel (but a bare "cancel" while a proposal is pending means "don't do it")
  if (CANCEL_RE.test(t) && !NO_PHRASE_RE.test(t)) {
    if (ctx.pending && wordCount <= 2) return done({ intent: "decline" });
    return done({ ...fields, intent: "cancel", appointmentId: pickAppointment(ctx.appointments, doctorId), date: null, time: null });
  }

  // decline
  if ((NO_START_RE.test(t) && !hasDT && optionIndex === null) || NO_PHRASE_RE.test(t)) {
    return done({ intent: "decline" });
  }

  // reschedule
  const resch = RESCH_RE.test(t) || (KARDO_RE.test(t) && (date !== null || sameTime) && !hasBook);
  if (resch && !(hasBook && !RESCH_RE.test(t))) {
    return done({ ...fields, intent: "reschedule", appointmentId: pickAppointment(ctx.appointments, doctorId) });
  }

  if (hasBook) return done({ ...fields, intent: "book" });

  // picking an offered option / confirming
  if (optionIndex !== null) return done({ ...fields, intent: "confirm", date: null });
  if (ctx.lastOptions?.length && time && wordCount <= 8 && OPT_OK_RE.test(t)) {
    return done({ ...fields, intent: "confirm" });
  }
  if (!hasDT && wordCount <= 6 && YES_RE.test(t)) return done({ intent: "confirm" });

  if (LIST_APPT_RE.test(t) && !hasDT) return done({ intent: "list_appointments" });
  if (LIST_DOCTORS_RE.test(t) && !hasDT && !doctorId) return done({ intent: "list_doctors" });
  if (SMALLTALK_RE.test(t)) return done({ intent: "smalltalk", reply: REPLIES[lang].smalltalk });

  if (ctx.lastOptions?.length && time && wordCount <= 4) return done({ ...fields, intent: "confirm" });
  if (doctorId || hasDT) {
    const hasAppt = (ctx.appointments ?? []).some((a) => a.status === "BOOKED");
    if (/\b(appointment|meri|my)\b/.test(t) && hasAppt && !doctorId) {
      return done({ ...fields, intent: "reschedule", appointmentId: pickAppointment(ctx.appointments, doctorId) });
    }
    return done({ ...fields, intent: "book" });
  }
  return done({ intent: "unclear", reply: REPLIES[lang].unclear });
}
