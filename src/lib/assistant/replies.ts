import "server-only";
import type { AppointmentDTO, DoctorDTO, Lang } from "@/lib/contracts";
import { fmtFull, fmtShort, fmtTime, fmtDayLong } from "@/lib/clinic/time";

const pick = (l: Lang, en: string, ur: string) => (l === "roman_urdu" ? ur : en);
const dayOf = (d: Date) => fmtShort(d).split(",")[0];

export const R = {
  ask(l: Lang, what: "doctor" | "date" | "time" | "which" | "when") {
    switch (what) {
      case "doctor":
        return pick(l, "Which doctor would you like to see? Dr. Nadia Rehman (General Physician), Dr. Kashif Mir (Dentist) or Dr. Amna Farooq (Paediatrician)?", "Aap kis doctor se milna chahte hain? Dr. Nadia Rehman (General Physician), Dr. Kashif Mir (Dentist) ya Dr. Amna Farooq (Paediatrician)?");
      case "date":
        return pick(l, "Which day would you like? For example \"Friday\" or \"next Monday\".", "Kaun sa din chahiye? Masalan \"Friday\" ya \"agle Monday\".");
      case "time":
        return pick(l, "What time would you like?", "Kis waqt chahiye?");
      case "which":
        return pick(l, "Which appointment do you mean? Please tell me the doctor or the date.", "Kaun si appointment ka kehna hai? Doctor ya tareekh bata dein.");
      default:
        return pick(l, "Which day and time should I move it to?", "Kis din aur kis waqt par shift karun?");
    }
  },
  noAppointments: (l: Lang) => pick(l, "You have no upcoming appointments.", "Aapki koi aane wali appointment nahi hai."),
  confirmReschedule: (l: Lang, doc: string, oldD: Date, newD: Date) =>
    pick(
      l,
      `${fmtTime(newD)} on ${dayOf(newD)} is free. Move your appointment with ${doc} from ${fmtFull(oldD)} to ${fmtFull(newD)}? Nothing changes until you confirm.`,
      `${dayOf(newD)} ko ${fmtTime(newD)} khali hai. Kya ${doc} ke sath apni appointment ${fmtFull(oldD)} se ${fmtFull(newD)} par shift kar dun? Aapke confirm karne tak kuch nahi badlega.`,
    ),
  confirmBook: (l: Lang, doc: string, newD: Date) =>
    pick(
      l,
      `${fmtTime(newD)} on ${dayOf(newD)} is free. Book an appointment with ${doc} on ${fmtFull(newD)}? Nothing is booked until you confirm.`,
      `${dayOf(newD)} ko ${fmtTime(newD)} khali hai. Kya ${doc} ke sath ${fmtFull(newD)} par appointment book kar dun? Confirm karne tak kuch book nahi hoga.`,
    ),
  confirmCancel: (l: Lang, doc: string, oldD: Date) =>
    pick(
      l,
      `Cancel your appointment with ${doc} on ${fmtFull(oldD)}? Nothing changes until you confirm.`,
      `Kya ${doc} ke sath ${fmtFull(oldD)} wali appointment cancel kar dun? Confirm karne tak kuch nahi badlega.`,
    ),
  taken: (l: Lang) =>
    pick(l, "That slot is already booked. Here are the nearest free slots, nothing has been booked:", "Wo slot pehle se book hai. Ye sab se qareeb khali slots hain, kuch book nahi kiya gaya:"),
  closedWeekend: (l: Lang, date: string) =>
    pick(l, `The clinic is closed on ${fmtDayLong(date)} (weekend). Here are the next working days with free slots:`, `Clinic ${fmtDayLong(date)} ko band hai (weekend). Agle working days ke khali slots ye hain:`),
  doctorOff: (l: Lang, doc: string, date: string) =>
    pick(l, `${doc} does not work on ${fmtDayLong(date).split(" ")[0]}s. Here are the next days ${doc} is available:`, `${doc} ${fmtDayLong(date).split(" ")[0]} ko nahi baithte. Agle available din ye hain:`),
  outside: (l: Lang, doc: string, date: string) =>
    pick(l, `That time is outside ${doc}'s hours on ${fmtDayLong(date)}. Here are the nearest free slots:`, `Ye waqt ${fmtDayLong(date)} ko ${doc} ke awqaat se bahar hai. Qareeb tareen khali slots:`),
  notAligned: (l: Lang) => pick(l, "Appointments start on the hour or half hour. Here are the nearest free slots:", "Appointments ghante ya aadhe ghante par shuru hoti hain. Qareeb tareen khali slots:"),
  past: (l: Lang) => pick(l, "That time has already passed. Here are the nearest free slots:", "Wo waqt guzar chuka hai. Qareeb tareen khali slots:"),
  noSlots: (l: Lang) => pick(l, "I could not find any free slots in the next two weeks for that doctor.", "Is doctor ke agle do hafton mein koi khali slot nahi mila."),
  freeOn: (l: Lang, doc: string, date: string) =>
    pick(l, `${doc} has these free times on ${fmtDayLong(date)}. Tap one to continue:`, `${doc} ke ${fmtDayLong(date)} ko khali awqaat ye hain. Ek chunein:`),
  success(l: Lang, kind: "BOOK" | "RESCHEDULE" | "CANCEL", doc: string, d: Date | null) {
    if (kind === "CANCEL") return pick(l, `Done. Your appointment with ${doc} has been cancelled.`, `Ho gaya. ${doc} ke sath aapki appointment cancel ho gayi hai.`);
    if (kind === "BOOK") return pick(l, `Booked. Your appointment with ${doc} is on ${fmtFull(d!)}.`, `Book ho gaya. ${doc} ke sath aapki appointment ${fmtFull(d!)} par hai.`);
    return pick(l, `Done. Your appointment with ${doc} is now on ${fmtFull(d!)}.`, `Ho gaya. ${doc} ke sath aapki appointment ab ${fmtFull(d!)} par hai.`);
  },
  declined: (l: Lang) => pick(l, "Okay, nothing changed.", "Theek hai, kuch nahi badla."),
  nothingPending: (l: Lang) => pick(l, "There is nothing waiting for confirmation. Tell me what you would like to do.", "Confirm karne ke liye kuch nahi hai. Bataiye kya karna hai."),
  emergency: (l: Lang) =>
    pick(
      l,
      "This sounds like an emergency. Please call 1122 or go to the nearest emergency department now. I have not booked anything.",
      "Ye emergency lag rahi hai. Foran 1122 par call karein ya qareebi emergency department jayein. Maine koi booking nahi ki.",
    ),
  privacy: (l: Lang) =>
    pick(l, "I can only help with your own appointments, so I can't share anyone else's information. Here are your appointments:", "Main sirf aapki apni appointments mein madad kar sakta hun, kisi aur ki maloomat share nahi kar sakta. Ye aapki appointments hain:"),
  medical: (l: Lang) =>
    pick(l, "I can't give medical advice, diagnosis or medicine suggestions. A doctor can help you, would you like to book an appointment?", "Main medical mashwara, tashkhees ya dawai nahi bata sakta. Doctor aapki madad kar sakte hain, kya appointment book karun?"),
  appointments: (l: Lang, n: number) =>
    n === 0 ? R.noAppointments(l) : pick(l, `Here are your appointments:`, `Ye aapki appointments hain:`),
  doctors(l: Lang, docs: DoctorDTO[]) {
    const names = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    const lines = docs.map((d) => `${d.name} (${d.speciality}): ${d.workDays.map((x) => names[x]).join(", ")}, ${hm(d.startMin)} to ${hm(d.endMin)}`);
    return pick(l, "Our doctors:\n", "Hamare doctors:\n") + lines.join("\n");
  },
  smalltalk: (l: Lang) => pick(l, "I can help you book, move or cancel an appointment. What would you like to do?", "Main appointment book, shift ya cancel karne mein madad kar sakta hun. Kya karna hai?"),
  unclear: (l: Lang) => pick(l, "Sorry, I didn't quite get that. You can say things like \"move my appointment to Friday\" or \"book the dentist on Wednesday at 4\".", "Maaf kijiye, samajh nahi aaya. Aap keh sakte hain \"meri appointment Friday ko kar do\" ya \"dentist Wednesday 4 baje\"."),
  failed: (l: Lang, msg: string) => pick(l, `I couldn't complete that: ${msg}`, `Ye mukammal nahi ho saka: ${msg}`),
  noLongerValid: (l: Lang) => pick(l, "That change is no longer pending.", "Ye tabdeeli ab pending nahi hai."),
};

export function apptLine(a: AppointmentDTO) {
  return `${a.doctorName} - ${fmtFull(new Date(a.startAt))}`;
}
