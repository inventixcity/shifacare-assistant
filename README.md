# ShifaCare — AI Clinic Booking Assistant

Book, move and cancel clinic appointments in plain English or Roman Urdu. The AI understands the request; the clinic backend checks the real schedule and enforces every rule.

- Team name: TODO
- Members: TODO
- Live demo: https://shifacare-assistant.vercel.app
- Demo video: TODO
- GitHub repository: https://github.com/inventixcity/shifacare-assistant

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, motion, Radix UI, lucide-react, Drizzle ORM + Neon Postgres, jose (JWT sessions), bcryptjs, zod, react-three-fiber (landing page), Gemini (primary LLM) with Groq fallback, vitest.

## Features

- Chat assistant for patients: book, reschedule, cancel, list appointments, in English and Roman Urdu, with voice input.
- Live status while the backend checks availability, then an explicit confirm card (old slot to new slot) before anything changes.
- Never double-books (backend validation plus a unique database index), never changes anything without confirmation, never shows another patient's data.
- Emergency detection: no booking, shows "Call 1122".
- Reception dashboard: live appointments, filters, weekly schedule board, change history, Reset demo data.
- Doctor view: own schedule.
- Offline rule-based fallback when AI providers are unavailable.
- Fixed clinic clock: Tue 15 Dec 2026, Asia/Karachi.

## Design

Light ocean / mint palette with a coral accent, pill buttons with a fill-on-hover animation, an interactive live wave on the sign-in screen, a 3D landing page, and real photography from Unsplash.

## Architecture: AI understands, backend decides and enforces

1. The patient writes a message.
2. `understand()` turns it into a structured intent (LLM with JSON output, validated by zod; deterministic date/time resolvers and a rules parser as cross-check and fallback).
3. The planner calls the clinic engine, which validates working days, hours, 30-minute alignment, past times and slot conflicts against the database.
4. Changes become a PENDING proposal. Only the patient's explicit confirmation executes it, re-validated inside a transaction and logged to the change history.

The LLM never writes to the database and never sees other patients' data.

## Setup

```bash
pnpm install
cp .env.example .env.local   # fill in values
pnpm db:push
pnpm db:seed
pnpm dev
```

Open http://localhost:3000. Run tests with `pnpm test`.

## Environment variables

`DATABASE_URL`, `AUTH_SECRET`, `CLINIC_TODAY`, `CLINIC_NOW_TIME`, `CLINIC_TZ`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `GROQ_API_KEY`, `GROQ_MODEL`. See `.env.example` (no secrets are committed).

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

- Clinic date and time are fixed for the demo, not read from the real clock.
- Voice input depends on browser Web Speech API support.
- Roman Urdu understanding covers common phrases; unusual wording may fall back to a clarifying question.
- No signup, email or SMS notifications.
