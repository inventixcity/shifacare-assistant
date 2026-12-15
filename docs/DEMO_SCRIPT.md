# Demo script (video 2:45, max 3:00)

Setup before recording: 1280x720 browser, two windows (patient / reception) signed in as nobody. Clinic date shows Tue 15 Dec 2026.

## Video timeline

| Time | Screen | Do / say |
|---|---|---|
| 0:00-0:15 | `/` landing (3D) | "ShifaCare Assistant: book a clinic visit in plain words, English or Roman Urdu. The AI understands, the backend decides." Click Open the assistant. |
| 0:15-0:25 | `/login` reception | Sign in `reception@shifacare.example` / `Demo123!`. Click **Reset demo data**, confirm. "Every judge starts from the same seed." |
| 0:25-0:35 | `/login` | Sign out, sign in `bilal@shifacare.example`. Point at "My appointments": Dr. Nadia Rehman, Thu 17 Dec 11:00, and the clinic date badge. |
| 0:35-1:05 | Patient chat | Type: `I'm busy the day after tomorrow, can we move my appointment to Friday, same time?` Pause on the live progress lines ("Checking Dr. Nadia Rehman's availability on Friday 18 December..."). Confirm card appears: Thu 17 Dec 11:00 to Fri 18 Dec 11:00. "Nothing changed yet" - glance at My appointments (still Thu). |
| 1:05-1:20 | Patient chat | Click **Confirm**. Success message; My appointments row flashes and now shows Fri 18 Dec 11:00. |
| 1:20-1:35 | My appointments | Say "My appointments" or hit the chip: shows the new time. |
| 1:35-2:00 | Reception window | Sign in as reception. Table shows Bilal at Fri 18 Dec 11:00. Schedule board: Thu 11:00 now free, Fri 11:00 filled. Change history: "Rescheduled from Thu 17 Dec 11:00 to Fri 18 Dec 11:00 by Bilal Hassan (patient)". |
| 2:00-2:25 | Patient chat as Hira | Sign in `hira@shifacare.example`. Type: `Book Dr. Nadia on Friday at 11`. Reply: slot already booked, no booking made, nearest free slots offered (10:30, 11:30, ...). Click **11:30**, then **Confirm**. Booked. |
| 2:25-2:37 | Patient chat | Edge case: `Dentist on Tuesday at 4`. "Dr. Kashif does not work Tuesdays", offers Wed/Fri. (Alternative: `I have severe chest pain` shows the red Call 1122 card.) |
| 2:37-2:45 | Patient chat | Roman Urdu: `kal Dr. Nadia ke saath 11 baje appointment chahiye`. Reply in Roman Urdu with a confirm card. Close: "AI understands. The backend decides." (Do not confirm, or say No.) |

Tips: keep each reply on screen about 2 seconds; do one take of the chat messages ahead of time to check wording; if the LLM is slow, the offline rules parser still answers.

## 60-second live pitch (answers the 6 rulebook demo questions)

1. **What problem?** "Clinic bookings are phone calls and notebooks: slow, error-prone, and language-limited. Patients think in sentences like 'parson busy hoon, Friday kar do'." (10s)
2. **What did you build?** "ShifaCare Assistant: a chat where a patient asks in English or Roman Urdu, sees a confirmation card, and reception sees the change live." (10s)
3. **How does the AI work?** "The AI only turns the message into a structured intent. Gemini first, then Groq, then an offline rules parser, so it never goes fully down." (10s)
4. **How do you guarantee correctness?** "The backend engine checks working day, hours, the 30-minute grid, not-in-the-past and free. Nothing is saved until the patient confirms, and a database partial unique index on doctor and start time makes double booking impossible, even on a race." (12s)
5. **What is unique or hard?** "Offline fallback understanding, concurrency-safe booking, a live reception board with change history, voice input, and emergency detection that never reaches the LLM." (10s)
6. **What next?** "WhatsApp and SMS reminders, doctor calendar sync, multi-clinic support, Urdu script, and payments." (8s)
