import { sql } from "drizzle-orm";
import { pgTable, text, timestamp, uuid, integer, jsonb, uniqueIndex, index } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: text("id").primaryKey(), // e.g. "bilal", "reception", "nadia"
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: text("role", { enum: ["PATIENT", "RECEPTION", "DOCTOR"] }).notNull(),
  doctorId: text("doctor_id"), // set for DOCTOR accounts
  note: text("note"), // e.g. "Books for her child"
});

export const doctors = pgTable("doctors", {
  id: text("id").primaryKey(), // "nadia" | "kashif" | "amna"
  name: text("name").notNull(), // "Dr. Nadia Rehman"
  speciality: text("speciality").notNull(),
  workDays: integer("work_days").array().notNull(), // ISO weekday 1=Mon..7=Sun
  startMin: integer("start_min").notNull(), // minutes from midnight, clinic local time
  endMin: integer("end_min").notNull(), // closing time; last slot starts endMin-30
});

export const appointments = pgTable(
  "appointments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    doctorId: text("doctor_id").notNull().references(() => doctors.id),
    patientId: text("patient_id").notNull().references(() => users.id),
    startAt: timestamp("start_at", { withTimezone: true }).notNull(),
    status: text("status", { enum: ["BOOKED", "CANCELLED"] }).notNull().default("BOOKED"),
    reason: text("reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // The hard guarantee: a doctor can never hold two BOOKED rows at the same start time.
    uniqueIndex("uniq_booked_slot").on(t.doctorId, t.startAt).where(sql`status = 'BOOKED'`),
    index("idx_appt_patient").on(t.patientId),
  ],
);

export const changeLog = pgTable("change_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  appointmentId: uuid("appointment_id").notNull(),
  action: text("action", { enum: ["BOOKED", "RESCHEDULED", "CANCELLED"] }).notNull(),
  oldStart: timestamp("old_start", { withTimezone: true }),
  newStart: timestamp("new_start", { withTimezone: true }),
  byUserId: text("by_user_id").notNull(),
  byRole: text("by_role").notNull(), // "patient" | "reception" | "system"
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
});

/** A change the assistant proposed. Nothing in `appointments` changes until it is CONFIRMED. */
export const proposals = pgTable("proposals", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  kind: text("kind", { enum: ["BOOK", "RESCHEDULE", "CANCEL"] }).notNull(),
  appointmentId: uuid("appointment_id"), // for RESCHEDULE / CANCEL
  doctorId: text("doctor_id").notNull(),
  oldStart: timestamp("old_start", { withTimezone: true }),
  newStart: timestamp("new_start", { withTimezone: true }),
  reason: text("reason"),
  status: text("status", { enum: ["PENDING", "CONFIRMED", "DISCARDED", "FAILED"] }).notNull().default("PENDING"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const chatMessages = pgTable(
  "chat_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    role: text("role", { enum: ["user", "assistant"] }).notNull(),
    content: text("content").notNull(),
    card: jsonb("card"), // Card (see src/lib/contracts.ts) or null
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_chat_user").on(t.userId, t.createdAt)],
);
