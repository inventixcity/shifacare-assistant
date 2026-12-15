import bcrypt from "bcryptjs";
import { notInArray } from "drizzle-orm";
import { db, users, doctors, appointments, changeLog, proposals, chatMessages } from "@/db";

const DOCTORS = [
  { id: "nadia", name: "Dr. Nadia Rehman", speciality: "General Physician", workDays: [1, 2, 3, 4, 5], startMin: 600, endMin: 780 },
  { id: "kashif", name: "Dr. Kashif Mir", speciality: "Dentist", workDays: [1, 3, 5], startMin: 900, endMin: 1080 },
  { id: "amna", name: "Dr. Amna Farooq", speciality: "Paediatrician", workDays: [2, 4], startMin: 660, endMin: 840 },
];

const USERS: { id: string; name: string; role: "PATIENT" | "RECEPTION" | "DOCTOR"; doctorId?: string; note?: string }[] = [
  { id: "reception", name: "Reception Desk", role: "RECEPTION" },
  { id: "bilal", name: "Bilal Hassan", role: "PATIENT" },
  { id: "usama", name: "Usama Tariq", role: "PATIENT" },
  { id: "rabia", name: "Rabia Anwar", role: "PATIENT", note: "Books for her child" },
  { id: "hira", name: "Hira Siddiqui", role: "PATIENT" },
  { id: "nadia", name: "Dr. Nadia Rehman", role: "DOCTOR", doctorId: "nadia" },
  { id: "kashif", name: "Dr. Kashif Mir", role: "DOCTOR", doctorId: "kashif" },
  { id: "amna", name: "Dr. Amna Farooq", role: "DOCTOR", doctorId: "amna" },
];

const SEED_APPTS = [
  { patientId: "bilal", doctorId: "nadia", startAt: new Date("2026-12-17T11:00:00+05:00"), reason: "Fever and dry cough for three days" as string | null },
  { patientId: "usama", doctorId: "kashif", startAt: new Date("2026-12-16T16:00:00+05:00"), reason: "Tooth sensitivity, routine dental check-up" },
  { patientId: "rabia", doctorId: "amna", startAt: new Date("2026-12-17T11:00:00+05:00"), reason: "For her child Ayaan (4): vaccination review" },
];

let hash: string | null = null;

export async function resetDemoData(): Promise<void> {
  hash ??= bcrypt.hashSync("Demo123!", 8);
  const passwordHash = hash;
  await db.transaction(async (tx) => {
    await tx.delete(chatMessages);
    await tx.delete(proposals);
    await tx.delete(changeLog);
    await tx.delete(appointments);
    // Patients added at reception are not part of the seed: remove them so reset restores exactly the demo data.
    await tx.delete(users).where(notInArray(users.id, USERS.map((u) => u.id)));

    for (const d of DOCTORS) {
      await tx.insert(doctors).values(d).onConflictDoUpdate({ target: doctors.id, set: d });
    }
    for (const u of USERS) {
      const row = {
        id: u.id,
        email: `${u.id}@shifacare.example`,
        passwordHash,
        name: u.name,
        role: u.role,
        doctorId: u.doctorId ?? null,
        note: u.note ?? null,
      };
      await tx.insert(users).values(row).onConflictDoUpdate({ target: users.id, set: row });
    }
    await tx.insert(appointments).values(SEED_APPTS.map((a) => ({ ...a, status: "BOOKED" as const })));
  });
}
