# CareBridge — Connecting Patients and Better Care.

> **Important Disclaimer:** CareBridge is an **educational hackathon prototype** built strictly for demonstration using **synthetic fictional records only**. It is **not** a production-ready healthcare system, does **not** perform autonomous diagnosis or prescribing, does **not** collect Aadhaar numbers, does **not** claim DPDP Act or regulatory certification, and is **not** connected to live ABDM or hospital information systems (`DEMO INTEGRATION – NOT CONNECTED TO LIVE ABDM`).

---

## Overview

CareBridge is an AI-assisted patient case-taking and clinical intake web application designed for high-volume outpatient departments (OPDs). Patients can check in, select their preferred language, provide informed consent, complete an adaptive symptom interview, and attach previous medical documents. The system organizes intake data into a structured draft summary, timeline, and priority alert queue for clinician review.

---

## Implemented Features

### Patient Self Check-In Kiosk (`/kiosk`)
- **4-step touch-friendly onboarding** (optimized for 1366×768 displays and responsive on mobile):
  1. Patient identification (new/existing visit, optional demo ABHA ID — no Aadhaar collected)
  2. Language selection: **English**, **Hindi**, and **Gujarati**
  3. Accessible informed consent with browser text-to-speech audio readout (`speechSynthesis`)
  4. Detail confirmation and choice between **Allopathic Intake** and **AYUSH Mode**

### Adaptive History-Taking Engine (`/kiosk/[patientId]/interview`)
- Captures all 9 clinical history sections: Chief Complaint, HPI, Past Medical History, Past Surgical History, Current Medications, Allergies, Family History, Personal History, and Review of Systems.
- **Adaptive symptom pathways** in English, Hindi, and Gujarati:
  - Chest discomfort (**SOCRATES** checklist)
  - Abdominal pain
  - Headache
  - Respiratory / fever
  - General intake
- Supports typing, quick-tap touch options, browser speech-to-text where available (`SpeechRecognition`), text-to-speech question replay, and a live **Clinical Completeness Tracker**.
- Uses **Google Gemini** via a server-side route when `GEMINI_API_KEY` is configured, with a deterministic demo fallback engine when no API key is present.

### Emergency Priority (Red-Flag) Engine
- Clinician-reviewable demonstration rules (`RF_CARDIAC_DYSPNEA`, `RF_STROKE_FAST`, `RF_SEVERE_RESP`, `RF_GI_BLEED`, `RF_HEADACHE_URGENT`).
- Immediately pauses routine questioning, displays urgent escalation instructions, persists an `EmergencyAlert`, and notifies the doctor/triage queue for human assessment.

### Medical Document Upload & Extraction (`/kiosk/[patientId]/documents`)
- Accepts PNG, JPG, WEBP, and PDF files (validated up to 8 MB, stored outside `public/` in `storage/uploads/`, served only through authenticated API route `/api/documents/[id]/file`).
- Uses Gemini multimodal OCR when `GEMINI_API_KEY` is set; otherwise runs an honest non-fabricating fallback that marks manual review required.
- Includes 3 built-in synthetic sample documents (`storage/samples/`) for one-click extraction demos: Prescription, Pathology Lab Report (with numeric reference-range abnormality checks when value, unit, and range are present), and Discharge Summary.

### Optional AYUSH Assessment Mode (`/kiosk/[patientId]/ayush`)
- Dedicated **Dashavidha Pariksha** and **Ahara-Vihara** intake kept separate from the standard allopathic workflow. Does not generate Ayurvedic diagnoses or prescriptions.

### Doctor Dashboard, Alerts & Clinical Record (`/doctor`, `/doctor/alerts`, `/doctor/patients/[id]`)
- Searchable, filterable patient queue ordered by priority (`EMERGENCY` → `URGENT` → `ROUTINE`).
- Active red-flag alert banner and acknowledgement/resolution console for authorized staff.
- Patient clinical record featuring:
  - **13-section source-linked draft clinical summary** (`PATIENT`, `DOCUMENT`, `CLINICIAN`, `NOT_PROVIDED`) with verification labels (`Verified`, `Needs review`, `Not provided`)
  - Inline summary editing, review notes, approve/reject, return for clarification, and consultation completion actions
  - Side-by-side original document preview and OCR entity verify/correct/reject controls
  - Chronological medical timeline (unknown dates stay explicitly marked `Unknown date`) with **conflict detection** between self-reported history and uploaded documents
  - Mock **FHIR R4 Bundle** viewer and simulated ABDM/HIS submission (`DEMO INTEGRATION – NOT CONNECTED TO LIVE ABDM`)
  - Doctor review history and immutable audit trail

### Administration Dashboard (`/admin`)
- Live database KPIs (`Total Patients`, `Active Sessions`, `Waiting Patients`, `Completed Visits`, `Avg Intake Time`, `Active / Total Alerts`).
- Recharts bar & donut charts (pathway and language distributions).
- Kiosk fleet table distinguishing live SQLite patient counts from clearly labeled simulated demo telemetry.
- Recent audit activity log and protected **Reset Demo Data** button (`ADMIN` only, with same-origin check, database role re-verification, and `ALLOW_DEMO_RESET` kill-switch).

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 3, Lucide icons, Recharts
- **Backend:** Next.js Route Handlers (API routes), Zod validation, `bcryptjs`, `jose` (HS256 `httpOnly` JWT cookies)
- **Database:** Prisma ORM 6 + SQLite (local development prototype)
- **AI / Speech:** Google Gemini REST API adapter (server-side only, optional) + deterministic fallback; Web Speech API (browser-dependent)
- **Testing:** Vitest (unit tests) & Playwright (end-to-end browser tests)

---

## Project Structure

```text
├── docs/
│   └── ARCHITECTURE.md          # System architecture & RBAC overview
├── prisma/
│   ├── schema.prisma            # 15-model SQLite Prisma schema
│   └── seed.ts                  # Demo seed script entry point
├── src/
│   ├── app/                     # Next.js App Router pages & API routes
│   ├── components/              # Reusable UI primitives & feature views
│   └── lib/                     # Auth, Prisma, audit, validation, i18n, AI engines
├── storage/
│   ├── samples/                 # Fictional sample SVG documents (safe for Git)
│   └── uploads/                 # Runtime uploads (gitignored — keep private)
├── tests/
│   ├── unit/                    # Vitest tests (clinical engines & security)
│   └── e2e/                     # Playwright E2E test suite
├── .env.example                 # Placeholder variable names only
└── .gitignore                   # Blocks secrets, local DBs, uploads, build files
```

---

## Security & Secret Hygiene

> **Never upload secret or private files to GitHub.**

The following files and folders are excluded by `.gitignore` and **must stay private**:
- `.env`, `.env.local`, and any `.env.*` file containing real values
- `prisma/*.db`, `prisma/*.db-*`, `prisma/*.db.bak`, `*.sqlite`, `*.sqlite3`
- `storage/uploads/` (runtime user-uploaded documents)
- Private keys/certificates (`*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.cert`)
- Build/cache/test folders (`node_modules/`, `.next/`, `test-results/`, etc.)

Use **`.env.example`** strictly for placeholder variable names with empty values.

### Prototype Security Controls Included
- Role-based access control (`DOCTOR`, `ADMIN`, `TRIAGE`) and scoped patient kiosk session cookies.
- Server-side `SESSION_SECRET` hardening: in production (`NODE_ENV=production`), `src/lib/auth.ts` refuses to run without a strong random secret of at least 32 characters (no hardcoded production fallback).
- Same-origin check, database role re-verification, audit logging, and `ALLOW_DEMO_RESET` kill-switch on `POST /api/admin/reset-demo`.
- File upload MIME/size validation and storage outside `public/` with authenticated file streaming.
- **Not production-compliant:** Do not enter real patient health data into this prototype.

---

## Environment Variables

Copy `.env.example` to `.env` (or `.env.local`) for local development. Only variable names are listed below — never commit actual values.

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | Database connection string (e.g., local SQLite file URL) |
| `SESSION_SECRET` | Yes (prod) | Strong random secret (32+ chars) for signing JWT session cookies |
| `GEMINI_API_KEY` | Optional | Server-side Google Gemini API key; leave empty for Demo AI / Demo OCR mode |
| `GEMINI_MODEL` | Optional | Gemini model identifier (defaults to `gemini-2.0-flash` in code) |
| `NEXT_PUBLIC_DEMO_MODE` | Optional | Public boolean flag indicating demo mode (`true` / `false`) |
| `ALLOW_DEMO_RESET` | Optional | Set to `false` to disable `/api/admin/reset-demo` even for admins |

*Note: Only `NEXT_PUBLIC_DEMO_MODE` is exposed to the browser; all other variables stay strictly server-side.*

---

## Local Setup

### Prerequisites
- Node.js LTS (20+) and npm

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in:
- `DATABASE_URL` pointing to your local SQLite database file
- `SESSION_SECRET` set to a freshly generated random string of at least 32 characters
  - Example generator (Node.js):
    ```bash
    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
    ```
- `GEMINI_API_KEY` *(optional — leave blank to run offline Demo AI & Demo OCR mode)*

### 3. Set Up Database & Seed Synthetic Demo Data
```bash
npx prisma generate
npm run db:push
npm run db:seed
```
This creates the local SQLite database (`prisma/dev.db`) and seeds fictional demonstration accounts, 4 kiosk status entries, 5 synthetic patient profiles (covering an active chest-pain red-flag alert, an adaptive abdominal-pain interview, 3 sample medical documents with timeline entries, a completed respiratory visit, and an AYUSH wellness intake).

### 4. Run Locally
Development server:
```bash
npm run dev
```

Or build and run the production server locally:
```bash
npm run build
npm start
```

Open **`http://localhost:3000`** (or `http://127.0.0.1:3000`).

---

## Demo Access

For the hackathon demonstration, seeded staff roles are available at **`/login`**:
- **Doctor** — access to `/doctor`, `/doctor/alerts`, and `/doctor/patients/[id]`
- **Admin** — access to `/admin` (analytics, kiosk overview, audit logs, and Reset Demo Data) plus doctor views
- **Triage Nurse** — access to `/doctor/alerts` and read access to the queue

Demo credentials are **not** printed in this README. For local testing, refer to the demo setup in `src/lib/demo-seed.ts` or use the one-click demo buttons on `/login` in a demo environment. Before any non-demo deployment, set `NEXT_PUBLIC_DEMO_MODE=false`, `ALLOW_DEMO_RESET=false`, and remove/replace seeded demo accounts.

---

## Running Tests

```bash
# Unit tests (clinical engines, red flags, lab ranges, summary, FHIR, security)
npm test

# TypeScript check
npx tsc --noEmit

# Production build
npm run build

# Playwright E2E browser tests (run while server is listening)
npm run test:e2e
```

---

## Cloud Deployment Notes (e.g., Vercel + Supabase)

This repository is currently configured for local **SQLite** and local disk uploads (`storage/uploads/`). Before deploying to a serverless platform such as Vercel:
1. Switch `provider` in `prisma/schema.prisma` from `sqlite` to `postgresql`, configure pooled `DATABASE_URL` and `DIRECT_URL` (e.g., Supabase Postgres), push/migrate schema, and seed if desired.
2. Replace local filesystem reads/writes in `src/app/api/documents/upload/route.ts` and `src/app/api/documents/[id]/file/route.ts` with a private object storage bucket (e.g., Supabase Storage).
3. Configure all required environment variables in your hosting provider's dashboard — never commit them to Git.
4. Set `FORCE_SECURE_COOKIES=true` when serving strictly over HTTPS.
5. Set `ALLOW_DEMO_RESET=false` (and remove demo sign-in shortcuts) if the deployment is exposed outside a controlled hackathon demo.

---

## Additional Documentation

- Architecture, role matrix, and database entities: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
