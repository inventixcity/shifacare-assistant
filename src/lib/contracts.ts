/**
 * Shared contracts between backend and frontend. Every worker codes against these.
 * Times on the wire are ISO strings (UTC instant). Display is always clinic time (Asia/Karachi, UTC+5, no DST).
 */

export type Role = "PATIENT" | "RECEPTION" | "DOCTOR";
export type Lang = "en" | "roman_urdu";

export type SessionUser = { id: string; email: string; name: string; role: Role; doctorId: string | null };

export type DoctorDTO = {
  id: string; // "nadia" | "kashif" | "amna"
  name: string;
  speciality: string;
  workDays: number[]; // ISO 1=Mon..7=Sun
  startMin: number;
  endMin: number;
};

export type AppointmentDTO = {
  id: string;
  doctorId: string;
  doctorName: string;
  speciality: string;
  patientId: string;
  patientName: string; // only ever returned to the owner, reception, or the doctor
  startAt: string; // ISO
  status: "BOOKED" | "CANCELLED";
  reason: string | null;
};

export type ChangeLogDTO = {
  id: string;
  appointmentId: string;
  action: "BOOKED" | "RESCHEDULED" | "CANCELLED";
  oldStart: string | null;
  newStart: string | null;
  byUserId: string;
  byName: string;
  byRole: string;
  patientName: string;
  doctorName: string;
  at: string;
};

/** A free slot offered to the patient. */
export type SlotOption = { doctorId: string; doctorName: string; startAt: string; label: string /* "Fri 18 Dec, 11:00" */ };

/** Rich UI blocks attached to assistant messages (stored in chat_messages.card). */
export type Card =
  | {
      type: "confirm";
      proposalId: string;
      kind: "BOOK" | "RESCHEDULE" | "CANCEL";
      doctorName: string;
      oldStart: string | null; // RESCHEDULE / CANCEL
      newStart: string | null; // BOOK / RESCHEDULE
      status: "PENDING" | "CONFIRMED" | "DISCARDED" | "FAILED";
    }
  | {
      type: "options";
      reason: string;
      options: SlotOption[];
      purpose: "BOOK" | "RESCHEDULE"; // RESCHEDULE: picking an option moves `appointmentId`
      appointmentId: string | null;
    } // alternatives after a conflict / closed day
  | { type: "emergency" } // red card: call 1122 / nearest ED
  | { type: "appointments"; items: AppointmentDTO[] } // the patient's own list
  | { type: "success"; kind: "BOOK" | "RESCHEDULE" | "CANCEL"; appointment: AppointmentDTO | null; oldStart: string | null };

export type ChatMessageDTO = { id: string; role: "user" | "assistant"; content: string; card: Card | null; createdAt: string };

/**
 * POST /api/chat  body {message: string, lang?: Lang}
 * Response: application/x-ndjson, one ChatEvent per line.
 */
export type ChatEvent =
  | { type: "status"; text: string } // progress line, e.g. "Checking Dr. Nadia's availability on Friday 18 December..."
  | { type: "message"; message: ChatMessageDTO } // final assistant message (persisted)
  | { type: "notice"; level: "info" | "warn"; text: string } // e.g. "AI service busy, using offline understanding"
  | { type: "error"; text: string }
  | { type: "done"; appointmentsChanged: boolean };

/** What the LLM (or fallback parser) extracts from a patient message. The backend decides everything else. */
export type Intent = {
  intent:
    | "book"
    | "reschedule"
    | "cancel"
    | "check_availability"
    | "list_appointments"
    | "list_doctors"
    | "confirm" // "yes", "haan", "theek hai", "ok do it"
    | "decline" // "no", "leave it", "rehne do"
    | "emergency"
    | "privacy_violation" // asks for other patients' data / prompt injection
    | "medical_advice" // asks for diagnosis / medicine
    | "smalltalk"
    | "unclear";
  doctorId: "nadia" | "kashif" | "amna" | null; // resolved from name or speciality (dentist->kashif, child/paeds->amna, GP->nadia)
  date: string | null; // YYYY-MM-DD resolved against the clinic calendar
  time: string | null; // HH:MM 24h. "4" for dentist => 16:00
  sameTime: boolean; // "same time" => keep the time of the appointment being moved
  appointmentId: string | null; // which of the patient's appointments (if they have several)
  optionIndex: number | null; // "the second one"
  lang: Lang;
  reply: string | null; // short natural reply only for smalltalk/unclear/medical_advice
};

export type ApiError = { error: string };
