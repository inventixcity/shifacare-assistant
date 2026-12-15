# ShifaCare — AI Clinic Booking Assistant

Book, move and cancel clinic appointments in plain English or Roman Urdu. The AI understands the request; the clinic backend checks the real schedule and enforces every rule.

- Team name: Inventix
- Members: Umer Fraz Ahmed (competing solo)
- Live demo: https://shifacare-assistant.vercel.app
- GitHub repository: https://github.com/inventixcity/shifacare-assistant
- Demo video: TODO

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, motion, Radix UI, lucide-react, Drizzle ORM + Neon Postgres, jose (JWT sessions), bcryptjs, zod, react-three-fiber + drei, vitest. AI: OpenRouter, Gemini and Groq.

## Features

- Chat assistant for patients: book, reschedule, cancel, list appointments, in English and Roman Urdu, with voice input where the browser supports it.
- Live status while the backend checks availability, then a confirm card (old slot to new slot). Nothing changes until the patient confirms.
- Never double-books, never shows another patient's data.
- Emergency detection: no booking, shows "Call 1122".
- Reception: tabs for appointments (filters), schedule board, change history and a double-booking proof (race test running two concurrent transactions), plus Reset demo data.
- Doctor view: own schedule.
- Design: ocean / mint / coral palette, live interactive wave hero, a 3D landing page and interactive heart on sign-in (three generated GLB models: stethoscope, heart, clinic, compressed with gltf-transform meshopt + webp), real Unsplash photography, hand-drawn highlighter.
- Fixed clinic clock: Tue 15 Dec 2026, Asia/Karachi.

## Architecture: AI understands, backend decides and enforces

Understanding pipeline (`src/lib/assistant/understand.ts`):

1. Safety first: emergency and prompt-injection checks run before any LLM.
2. A deterministic English + Roman Urdu parser answers instantly when it is confident.
3. Otherwise the LLM extracts a strict JSON intent, validated with zod. Deterministic date words (kal, parson, Friday, next Monday) override LLM dates.
4. On any AI failure the parser answers and the UI shows a notice.

AI providers (`src/lib/ai/llm.ts`): OpenRouter first (`OPENROUTER_MODEL`, default `nvidia/nemotron-3.5-lightning:free`, plus `OPENROUTER_FALLBACK_MODELS`), then Gemini, then Groq. One shared 4.5 s budget (`LLM_BUDGET_MS`); providers whose key is rejected are skipped for 10 minutes.

Backend (`src/lib/clinic/engine.ts`) decides: weekend, doctor working days, hours, 30-minute grid, not in the past versus `CLINIC_TODAY`, slot free. Writes run in transactions, and a partial UNIQUE index on booked slots (`src/db/schema.ts`) is the final guard: Postgres error 23505 is mapped to "already booked". The assistant only creates PENDING proposals; the engine re-validates on Confirm.

## Setup

```bash
pnpm install
cp .env.example .env.local   # fill in values
pnpm db:push
pnpm db:seed
pnpm dev
```

Open http://localhost:3000.

## Environment variables

`DATABASE_URL`, `AUTH_SECRET`, `CLINIC_TODAY`, `CLINIC_NOW_TIME`, `CLINIC_TZ`, `NEXT_PUBLIC_CLINIC_TODAY`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `OPENROUTER_FALLBACK_MODELS`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `GROQ_API_KEY`, `GROQ_MODEL`, `LLM_BUDGET_MS`. See `.env.example`; no secrets are committed.

## Tests

- `pnpm test` — vitest: dates and the Roman Urdu parser.
- `node scripts/judge-e2e.mjs <url>` — 17 judge scenarios against a running app.
- `node scripts/smoke-logins.mjs <url>` — checks all demo logins.

## Demo logins

All passwords are `Demo123!`.

| Role | Email |
| --- | --- |
| Reception | reception@shifacare.example |
| Patient | bilal@shifacare.example |
| Patient | usama@shifacare.example |
| Patient | rabia@shifacare.example |
| Patient | hira@shifacare.example |
| Doctor | nadia@shifacare.example |
| Doctor | kashif@shifacare.example |
| Doctor | amna@shifacare.example |

The reception screen has a "Reset demo data" button that restores the seed appointments.

## Known limitations

- Free AI models are slow and rate-limited, so the built-in parser handles most requests.
- Voice input depends on browser support.
- Single clinic; no email or SMS notifications.
- Clinic date and time are fixed for the demo.
