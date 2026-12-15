# Judge Q&A prep (25 questions)

Paths relative to repo root.

## Architecture
1. **What is the core design rule?** The AI only understands and picks an intent. Availability, validation and saving are backend code and the database. Flow: `src/lib/assistant/understand.ts` -> `planner.ts` -> `src/lib/clinic/engine.ts`.
2. **Stack?** Next.js 16 App Router, React 19, TypeScript, Tailwind 4, Drizzle ORM on Neon Postgres, jose JWT, zod, motion, react-three-fiber.
3. **How does the chat stream progress messages?** `POST /api/chat` returns NDJSON `ChatEvent`s (status, message, done); `runAssistant` in `src/lib/assistant/planner.ts` emits a specific status before each DB check; the client reads the stream in `src/components/chat/`.
4. **Where do shared types live?** `src/lib/contracts.ts` (Intent, DTOs, ChatEvent) used by both client and server.
5. **Why Next route handlers and not a separate server?** One deploy, shared types, session cookie on the same origin, simple for a 3-hour build.

## Double booking and database
6. **Where is double booking prevented?** Two layers: `engine.ts` re-checks the slot (`checkSlot`) inside a transaction, and `src/db/schema.ts` defines partial unique index `uniq_booked_slot` on (doctorId, startAt) where status = 'BOOKED'.
7. **What if two patients confirm at the same instant?** Both pass the re-check; the second insert hits Postgres error 23505, which the engine maps to code TAKEN. That proposal becomes FAILED and the patient gets nearby free slots.
8. **Why a partial index?** Cancelled rows must not block a slot being re-booked, so uniqueness applies only to BOOKED rows.
9. **Which tables exist?** users, doctors, appointments, proposals, chat_messages, change_log (`src/db/schema.ts`).
10. **How is the reset done?** `resetDemoData()` in `src/lib/seed.ts`, in a transaction: delete chats, proposals, change log, appointments; upsert users and doctors; insert the 3 seed appointments. Exposed at `POST /api/admin/reset` for RECEPTION only.
11. **Is data persistent?** Yes, Neon Postgres; refresh keeps everything.

## Confirmation and proposals
12. **How is confirmation enforced?** The assistant never writes appointments directly. It creates a PENDING row in `proposals`; only `confirmProposal` (planner.ts, via `POST /api/proposals/[id]/confirm`) calls the engine, after checking ownership and PENDING status.
13. **What if the patient says No?** `discardProposal` marks it discarded; nothing changes. Only one PENDING proposal per user; a new one discards the old.
14. **Can someone confirm another user's proposal?** No: ownership is checked against the session user on every confirm/discard.
15. **What if the slot is taken between proposal and confirm?** The engine re-validates at confirm time; failure returns FAILED plus alternative slots.

## Dates and time
16. **How are dates resolved?** `src/lib/clinic/time.ts` plus `resolveDateWords` in `src/lib/assistant/rules-parser.ts` compute kal, parson, Friday, next Monday from the single `CLINIC_TODAY` setting (2026-12-15). A deterministic result overrides the LLM date in `understand.ts`.
17. **Timezone handling?** Asia/Karachi is fixed UTC+5; `toInstant` builds instants with +05:00, never the server timezone.
18. **Where is "today" configured?** Env `CLINIC_TODAY` (and `CLINIC_NOW_TIME`), read only in `time.ts`.
19. **What rules does checkSlot apply, in order?** Weekend, doctor not working that weekday, outside hours or after last slot, not on :00/:30, in the past, already taken (`engine.ts`).

## AI
20. **Which models?** OpenRouter first (`OPENROUTER_MODEL`, default `nvidia/nemotron-3.5-lightning:free`, plus `OPENROUTER_FALLBACK_MODELS`), then Gemini, then Groq (`src/lib/ai/llm.ts`, OpenAI-compatible, JSON mode, temperature 0). One shared 4.5 s budget (`LLM_BUDGET_MS`) covers all providers, and a provider whose key is rejected is skipped for 10 minutes. Keys come from env only.
21. **What happens when the AI is down or slow?** `understand.ts` runs safety checks first (emergency/injection, no LLM), then a deterministic English + Roman Urdu parser fast path answers instantly when it is confident. Otherwise the LLM extracts a strict JSON intent. On any AI failure the parser answers and the UI shows a notice. Booking keeps working. Free models are slow and rate-limited, so the parser handles most requests.
22. **What if the LLM returns bad JSON or a wrong date?** Output is validated with zod; failure uses the rules parser; deterministic date words (kal, parson, Friday, next Monday) override the model date.
23. **How do you handle prompt injection and privacy?** `detectInjection` in `src/lib/assistant/safety.ts`; more importantly every query is scoped to the session user's id, so even a fooled model cannot read others' data. Reply shows only own appointments.
24. **How is an emergency handled?** `detectEmergency` (English and Roman Urdu) runs before the LLM; planner returns the red emergency card with Call 1122 and books nothing.

## Auth and ops
25. **How is auth done and what are the limits?** bcrypt password check, jose HS256 JWT in an httpOnly cookie `sc_session` (`src/lib/auth.ts`), role redirects in `src/proxy.ts`. Limits: demo accounts only, no signup, no rate limiting, polling instead of websockets for the reception live view.

## Extras
26. **How do you prove there is no double booking?** The reception "Proof" tab runs a race test: two concurrent transactions try to book the same slot; exactly one succeeds and the other gets "already booked" from the partial unique index (23505 mapped in `engine.ts`).
27. **What is on the reception screen?** Tabs: appointments (filters by doctor, date, status), schedule board, change history, and the double-booking proof; plus Reset demo data.
28. **How is the 3D done?** Three generated GLB models (stethoscope, heart, clinic) compressed with gltf-transform (meshopt + webp). One model travels with the scroll on the landing page; an interactive heart sits on the sign-in screen. The sign-in and hero also use a live interactive wave and real Unsplash photography.
29. **How is it tested?** `pnpm test` (vitest: dates and the Roman Urdu parser), `node scripts/judge-e2e.mjs <url>` (17 judge scenarios) and `node scripts/smoke-logins.mjs <url>` (all demo logins).
30. **Live links?** App https://shifacare-assistant.vercel.app, repo https://github.com/inventixcity/shifacare-assistant, video TODO.
