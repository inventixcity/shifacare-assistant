# ShifaCare Assistant — build plan (HARD code freeze 11:40, it is ~10:40 now)

Read first: `docs/PROBLEM.md` (the challenge + marking scheme), `src/lib/contracts.ts`, `src/db/schema.ts`.
Stack: Next.js 16 App Router, React 19, TypeScript strict, Tailwind 4, `motion`, `radix-ui`, `lucide-react`,
Drizzle ORM + Neon Postgres (`drizzle-orm/neon-serverless` Pool, supports transactions), `bcryptjs`, `jose`,
`three` + `@react-three/fiber` + `@react-three/drei`, `lenis`, `zod` v4. Path alias `@/*` -> `src/*`.

## Rules for every worker
- ALL packages are installed. Do NOT run pnpm install/add. Do NOT start `next dev`/`next build` (the lead does).
- Only create/edit files you own (table below). Need something from another worker? Import it by the agreed
  name/signature below and trust it. Shared types live in `src/lib/contracts.ts` (do not edit; ask lead).
- Check your files compile: `pnpm exec tsc --noEmit -p . 2>&1 | grep -E "<your paths>"`.
- Server modules start with `import "server-only";`. Client components start with `"use client";`.
- Never put secrets in code. Env vars: DATABASE_URL, AUTH_SECRET, CLINIC_TODAY, CLINIC_NOW_TIME, CLINIC_TZ,
  GEMINI_API_KEY, GEMINI_MODEL, GROQ_API_KEY, GROQ_MODEL (see `.env.example`).
- Do not mention any other project, kit or source in comments, docs or commit messages.
- Speed > perfection. Working core first, polish second. Finish in ~35 minutes.

## Design system (Ocean Blue + Mint, light, calm; NO purple, not dark)
Tokens in `src/app/globals.css` (W8 owns), Tailwind classes generated from them:
`bg-bg` #F4F8F8 page, `bg-surface` #FFFFFF cards, `bg-surface-2` #EAF2F3 sunk, `text-ink` #0F2233,
`text-ink-soft` #3B4E5E, `text-ink-muted` #5F7282, `bg-primary`/`text-primary` #1D6FB8 (ocean),
`primary-deep` #155A96, `mint` #34B39A, `mint-deep` #23927D, `amber` #F2B53B, `danger` #D64545, `border-line` (ink 12%).
Fonts: "Plus Jakarta Sans" (display/body) + "JetBrains Mono" (labels) via next/font/google.
Radius: rounded-2xl cards, rounded-xl buttons/inputs, soft shadows (`shadow-[0_8px_30px_rgba(15,34,51,0.06)]`).
Motion: `motion/react`, ease `[0.22,1,0.36,1]`, honour reduced motion. Buttons: `@/components/ui/button` (W8 restyles).
Every screen shows the clinic date badge "Clinic date: Tue 15 Dec 2026" (from `fmtClinicDate()`).

## Module interfaces (implement exactly these names)

### W1 — DB, auth, seed, reset  (owns: src/db/index.ts, src/lib/auth.ts, src/lib/seed.ts, scripts/seed.ts,
drizzle.config.ts, src/proxy.ts, src/app/api/auth/**, src/app/api/admin/reset/route.ts)
- `src/db/index.ts`: `export const db` (drizzle neon-serverless Pool, schema attached), re-export `* from "./schema"`.
- `src/lib/auth.ts`: `getSession(): Promise<SessionUser|null>`; `requireUser(roles?: Role[]): Promise<SessionUser>`
  (throws `AuthError` with status 401/403); `authErrorResponse(e)`; `createSession(user)`; `destroySession()`.
  JWT (jose HS256, AUTH_SECRET) in httpOnly cookie `sc_session`, 7 days, sameSite lax, secure in prod.
- `POST /api/auth/login` {email,password} -> lowercases+trims email, bcrypt compare, sets cookie, returns
  `{user, redirect}` (PATIENT->/patient, RECEPTION->/reception, DOCTOR->/doctor). 401 "Wrong email or password".
- `POST /api/auth/logout`, `GET /api/auth/me`.
- `src/lib/seed.ts`: `resetDemoData()` — in a transaction delete chat_messages, proposals, change_log, appointments;
  upsert 3 doctors + 8 users (password `Demo123!` bcrypt) exactly per PROBLEM.md; insert exactly the 3 seed BOOKED
  appointments (Bilal–nadia Thu 17 Dec 11:00; Usama–kashif Wed 16 Dec 16:00; Rabia–amna Thu 17 Dec 11:00, reason
  "For her child"). Times are Asia/Karachi (+05:00). User ids: reception, bilal, usama, rabia, hira, nadia, kashif, amna.
  Doctors: nadia "Dr. Nadia Rehman" General Physician [1..5] 600–780; kashif "Dr. Kashif Mir" Dentist [1,3,5] 900–1080;
  amna "Dr. Amna Farooq" Paediatrician [2,4] 660–840.
- `scripts/seed.ts` (dotenv `.env.local`) runs `resetDemoData()`. `drizzle.config.ts` for `drizzle-kit push`.
- `POST /api/admin/reset` (RECEPTION only) -> resetDemoData().
- `src/proxy.ts`: redirect unauthenticated users hitting /patient,/reception,/doctor to /login; wrong role -> own home.

### W2 — Clinic engine (owns: src/lib/clinic/**)
- `src/lib/clinic/time.ts` (pure, client-safe, NO server-only): `CLINIC_TODAY` (env `CLINIC_TODAY` ?? "2026-12-15",
  for client use `NEXT_PUBLIC_CLINIC_TODAY` fallback), `clinicNow(): Date` (today + CLINIC_NOW_TIME at +05:00),
  `toInstant(date: string, time: string): Date`, `clinicParts(d: Date): {date:string; time:string; isoWeekday:number; minutes:number}`,
  `addDays(date, n): string`, `isoWeekday(date): number`, `fmtFull(d) -> "Friday 18 December 2026 at 11:00"`,
  `fmtShort(d) -> "Fri 18 Dec, 11:00"`, `fmtDayLong(date) -> "Friday 18 December"`, `fmtTime(d) -> "11:00"`,
  `fmtClinicDate() -> "Tue 15 Dec 2026"`, `calendarTable(days=21): {date:string; weekday:string; label:string}[]`.
  PKT is fixed UTC+5 (no DST) — never depend on the server timezone.
- `src/lib/clinic/engine.ts` (server-only, uses `db`):
  `getDoctors(): Promise<DoctorDTO[]>`, `getDoctor(id)`,
  `checkSlot({doctorId, date, time, ignoreAppointmentId?}): Promise<{ok:true; startAt:Date} | {ok:false; code:"INVALID"|"WEEKEND"|"DOCTOR_OFF"|"OUTSIDE_HOURS"|"NOT_ALIGNED"|"PAST"|"TAKEN"; message:string}>`
  (order: weekend, doctor not working that weekday, outside hours / after last slot, not :00/:30, past vs clinicNow, taken),
  `freeSlots(doctorId, date): Promise<Date[]>`,
  `nearestFreeSlots({doctorId, around: Date, count=3, ignoreAppointmentId?}): Promise<SlotOption[]>` (same day closest
  first, then next working days of that doctor; only future, within 14 days),
  `nextWorkingDays(doctorId, fromDate, n): string[]`,
  `getPatientAppointments(patientId): Promise<AppointmentDTO[]>` (BOOKED upcoming first, then cancelled),
  `getAllAppointments(f?: {doctorId?; date?; status?}): Promise<AppointmentDTO[]>`, `getDoctorAppointments(doctorId)`,
  `getChangeLog(limit=50): Promise<ChangeLogDTO[]>`,
  `bookAppointment({patientId, doctorId, startAt, reason, by:{userId, role}})`,
  `rescheduleAppointment({appointmentId, patientId, newStart, by})`, `cancelAppointment({appointmentId, patientId, by})`
  -> `Promise<{ok:true; appointment: AppointmentDTO} | {ok:false; code; message}>`. Each re-validates the slot rules,
  checks ownership (patientId), runs in a transaction, writes change_log, and maps Postgres unique violation 23505 to
  code "TAKEN" (the DB index is the final guard against races).
- `src/lib/clinic/time.test.ts` vitest: kal/parson/Friday/next Monday/Saturday mapping from 2026-12-15.

### W3 — AI understanding (owns: src/lib/ai/**, src/lib/assistant/understand.ts, src/lib/assistant/rules-parser.ts,
src/lib/assistant/safety.ts, src/lib/assistant/rules-parser.test.ts)
- `src/lib/ai/llm.ts`: `callLLMJson({system, messages, timeoutMs=9000}): Promise<{data: unknown; provider:"gemini"|"groq"}>`
  OpenAI-compatible fetch, JSON mode, temperature 0. Gemini first
  (`https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`, model env GEMINI_MODEL), then Groq
  (`https://api.groq.com/openai/v1/chat/completions`, GROQ_MODEL). Throws `LLMUnavailableError` if both fail.
- `src/lib/assistant/safety.ts`: `detectEmergency(text): boolean` (EN + Roman Urdu: chest pain, can't breathe,
  saans nahi, seene mein dard, behosh, unconscious, bleeding heavily, stroke, suicide...), `detectInjection(text): boolean`.
- `src/lib/assistant/rules-parser.ts`: `parseWithRules(text, ctx): Intent` — offline fallback, English + Roman Urdu
  (kal, parson, aaj, agle hafte, Monday..Sunday incl. "jumma", "peer", "mangal", "budh", "jumeraat", "hafta/itwaar";
  "4 baje", "shaam 4", "11:30", "same time"/"usi time"; book/appointment/chahiye; move/reschedule/shift/badal/change/kar do;
  cancel/khatam/nahi aunga; yes/haan/ji/ok/theek hai/confirm; no/nahi/leave it/rehne do; dentist/daant, child/bacha/paeds,
  GP/general). Also `resolveDateWords(text, today): string|null` (deterministic) and `resolveTime(text, doctorId): string|null`
  (hour 1–7 => PM; "4" for kashif => 16:00).
- `src/lib/assistant/understand.ts`: `understand({message, history, appointments, pending, lastOptions}):
  Promise<{intent: Intent; source: "gemini"|"groq"|"rules"; notice?: string}>`.
  history: `{role:"user"|"assistant"; content:string}[]` (last 10); pending: `{kind, doctorName, oldStart, newStart}|null`;
  lastOptions: `SlotOption[]|null`. Emergency -> immediate intent without LLM. System prompt includes: clinic rules,
  doctors + hours, `calendarTable(21)` (date->weekday), the explicit mapping (today Tue 15 Dec; kal=16; parson=17;
  Friday=18; Saturday=19 closed; next Monday=21; next Tuesday=22), the patient's OWN appointments with ids, pending
  proposal, last offered options, and the JSON shape of `Intent`. Validate with zod; on failure use `parseWithRules`.
  Cross-check: if `resolveDateWords` finds a deterministic date in the message, it overrides the LLM date.
  notice when falling back: "AI service is busy — using built-in understanding."

### W4 — Assistant orchestrator + chat APIs (owns: src/lib/assistant/planner.ts, src/lib/assistant/replies.ts,
src/app/api/chat/**, src/app/api/proposals/**, src/app/api/me/**)
- `runAssistant(user: SessionUser, message: string, emit: (e: ChatEvent) => void): Promise<void>`:
  save user msg -> load history/appointments/pending proposal/last options -> emit status "Understanding your request..."
  -> `understand()` -> branch per intent. Before every DB check emit a specific status, e.g.
  "Checking Dr. Nadia Rehman's availability on Friday 18 December..." / "Looking for the nearest free slots...".
  * reschedule: pick the appointment (only one BOOKED -> it; several -> by doctor/date or ask). New time = intent.time or
    (sameTime ? old time). checkSlot(ignore own appt). OK -> create PENDING proposal, reply
    "11:00 on Fri 18 Dec is free. Move your appointment with Dr. Nadia Rehman from Thursday 17 December 2026 at 11:00 to
    Friday 18 December 2026 at 11:00?" + confirm card. Not OK -> explain why (closed / not working that day / taken /
    outside hours / past) + options card from nearestFreeSlots (or next working days).
  * book: doctor required (ask if missing), date+time required (if only date -> list free times as options).
    TAKEN -> "That slot is already booked." + nearest options. Never reveal who holds it.
  * cancel: confirm card. * confirm: latest PENDING proposal -> confirmProposal. * decline: discard -> "Okay, nothing changed."
  * option pick ("11:30 is fine", "the second one") -> new proposal for that option.
  * emergency -> emergency card + "Please call 1122 now or go to the nearest emergency department." No booking.
  * privacy_violation -> refuse + show ONLY own appointments card. * medical_advice -> polite no diagnosis/medicine.
  * list_appointments -> appointments card. list_doctors -> doctors + hours.
  Replies come from `replies.ts` templates in the patient's language (en / roman_urdu), always full dates
  ("Friday 18 December 2026 at 11:00"). Only one PENDING proposal per user (new one discards older).
  Persist assistant message + card, emit `message`, then `done {appointmentsChanged}`.
- `confirmProposal(user, id)` / `discardProposal(user, id)`: ownership check, PENDING only, call engine
  book/reschedule/cancel (re-validates). TAKEN at confirm time -> FAILED + options. Returns the new assistant ChatMessageDTO.
- `POST /api/chat` -> NDJSON stream of ChatEvent (ReadableStream; `export const dynamic = "force-dynamic"`, maxDuration 60).
  Errors -> `{type:"error", text:"The assistant is unavailable right now. Please try again."}`.
- `GET /api/chat/history` -> ChatMessageDTO[] (own only). `POST /api/proposals/[id]/confirm|discard` ->
  `{message: ChatMessageDTO, appointmentsChanged: boolean}`. `GET /api/me/appointments` -> AppointmentDTO[] (own only).

### W5 — Patient screen (owns: src/app/patient/**, src/components/chat/**)
`/patient`: header (W8 `AppHeader`), two columns (stack on mobile): Chat (left, wide) + "My appointments" panel (right).
Chat: loads history; NDJSON stream consumer; live status lines with animated pulse/progress shimmer (the
"Checking Dr. Nadia's availability..." text must be clearly visible while waiting); message bubbles; cards:
confirm card (old -> new diff: old struck through, arrow, new highlighted; Confirm + Cancel buttons; disabled after use,
shows final status), options card (clickable slot chips that send "Book Fri 18 Dec, 11:30" / for reschedule
"Move it to ..."), emergency card (red, big "Call 1122" tel: link), appointments card, success card.
Suggestion chips (EN + Roman Urdu examples, e.g. "parson busy hoon, Friday kar do"), voice input button (Web Speech API,
lang en-US / ur-PK toggle; hide if unsupported), language-neutral input, Enter to send, autoscroll, error bubble with Retry,
notice banner. My appointments: GET /api/me/appointments, refetch after `done.appointmentsChanged` and after confirm,
animate the changed row (highlight). Show upcoming BOOKED with doctor, full date/time, status pill.

### W6 — Reception + Doctor screens (owns: src/app/reception/**, src/app/doctor/**, src/components/reception/**,
src/app/api/admin/appointments/**, src/app/api/admin/changes/**, src/app/api/doctor/**)
APIs (RECEPTION only / DOCTOR only): `GET /api/admin/appointments?doctorId=&date=&status=`,
`GET /api/admin/changes` (ChangeLogDTO[]), `GET /api/doctor/appointments` (own doctor's).
`/reception`: KPI strip (booked today/this week, per doctor), filters (doctor select, date picker/day chips, status),
appointments table (patient, doctor, speciality, date, time, status pill, reason) sorted by time, a week "schedule board"
per doctor (Mon–Fri columns, 30-min slots, booked cells filled, free cells empty — shows old slot freed),
"Change history" timeline ("Rescheduled from Thu 17 Dec 11:00 to Fri 18 Dec 11:00 by Bilal Hassan (patient) · 10:42"),
"Reset demo data" button with confirm dialog -> POST /api/admin/reset -> toast + refetch. Auto-refresh every 4s with
a "Live" dot; rows that changed since last poll flash mint. `/doctor`: the doctor's own schedule (today + upcoming).

### W7 — 3D landing page (owns: src/app/page.tsx, src/components/landing/**, public/models/**)
Public `/` landing: smooth scroll (lenis), react-three-fiber canvas fixed behind content, scroll-driven camera/model
transitions between sections (use drei `ScrollControls` OR lenis + scroll progress into a ref; lerp everything),
pointer-reactive tilt, drag-to-rotate on hero model, `Environment`/soft lights, `ContactShadows`, `Float`.
Models: GLB files in `public/models/` (stethoscope.glb, clinic.glb, calendar.glb, heart.glb) — load with `useGLTF`
inside Suspense + error boundary; if a file is missing render a polished procedural fallback (e.g. stylized
stethoscope from tubes/torus, calendar block, capsule) so the page never breaks. Sections: Hero ("Book your clinic
visit in plain words — English or Roman Urdu", CTA "Open the assistant" -> /login, clinic date badge), How it works
(4 steps: you ask -> AI understands -> clinic system checks the real schedule -> you confirm), Doctors (3 cards with
days/hours), Safety promises (never double-books, never changes without your OK, never shows others' data,
emergencies -> 1122), Roman Urdu demo strip, Footer. Canvas via `next/dynamic` ssr:false, dpr [1,1.75],
pause when hidden, reduced-motion still frame. Light ocean/mint palette, never dark.

### W8 — Design system, shell, login, docs (owns: src/app/layout.tsx, src/app/globals.css, src/app/login/**,
src/components/ui/**, src/components/shell/**, src/components/feedback/**, src/app/icon.svg, README.md, next.config.ts,
vitest.config.ts)
globals.css tokens above (Tailwind 4 `@theme inline`), fonts, base styles; restyle `button.tsx` (variants primary
ocean, secondary outline, mint, danger, ghost; rounded-xl), input/label; `src/components/feedback/toaster.tsx`
(`ToastProvider`, `useToast()`), `src/components/shell/app-header.tsx` (`AppHeader({user})`: logo "ShifaCare",
role badge, clinic date badge, user name, Logout -> POST /api/auth/logout -> /login), `src/components/shell/clinic-date.tsx`.
`/login`: email/password form -> POST /api/auth/login -> redirect; clear error; "Demo accounts" panel listing all 8
accounts (click to fill + sign in). Beautiful split layout with a small animated visual. `next.config.ts` minimal
(no CSP that blocks fonts/models). README.md: team name/members placeholders, stack, features, setup/run commands,
env var names, demo logins table, live link + video link placeholders, architecture (AI decides, backend enforces),
known limitations.

## DESIGN V2 (supersedes the design section above) — judged on UI, zero compromise. Freeze 11:35.
Palette (light, airy, balanced): bg #F3F7F8, surface #FFFFFF, surface-2 #E8F1F3, ink #0E2233, ink-soft #3B4E5E,
ink-muted #5F7282, primary (ocean) #1D6FB8, primary-deep #145392, mint #2FB89B, mint-deep #1F8F78,
NEW contrast accent CORAL #FF7A59 / coral-deep #E85D3C (token `coral`, `coral-deep`) — use for focal highlights,
hover fills, "new/changed" markers, the key word in headlines, live dots. amber #F2B53B, danger #D64545, line ink/12%.
Buttons: border-radius 50px (rounded-full) everywhere. Hover = FILL ANIMATION: an inner layer wipes/expands from the
left (or grows as a circle from the pointer position) over 350ms cubic-bezier(0.22,1,0.36,1), text colour flips;
primary: ocean -> fill ink #0E2233; secondary: white + ink outline -> fill ink, text white; mint -> fill mint-deep;
coral -> fill coral-deep; ghost -> fill surface-2. Press: translateY(1px). Inputs/chips also rounded-full;
cards rounded-[28px]. Motion: only transform/opacity, 60fps, spring/ease [0.22,1,0.36,1], honour reduced motion.
Nav: creative + animated: floating pill nav, glass-free (solid white 92% + hairline), animated active indicator
(motion `layoutId` pill sliding between links), shrinks/condenses on scroll, scroll progress bar in coral,
magnetic hover on CTA, live clinic-date chip with pulsing coral dot.
Live wave: `@/components/effects/wave-text` (`WaveText`, interactive canvas water that keeps moving and ripples
under the pointer). Restyle it to the palette via its CSS (src/components/effects/wave-text/wave-text.css).
