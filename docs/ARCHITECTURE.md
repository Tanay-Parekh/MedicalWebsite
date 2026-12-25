# CareBridge — Technical Architecture & Implementation Plan

> **Tagline:** Connecting Patients and Better Care.
>
> **Disclaimer:** CareBridge is a hackathon demonstration prototype using **synthetic fictional patient data only**. It does **not** perform autonomous diagnosis or prescribing, and is **not** connected to live ABDM, HIS, or real Aadhaar services.

## 1. High-Level Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                        Next.js 15 App Router                         │
├──────────────────┬────────────────────────┬──────────────────────────┤
│ Public Landing   │  Patient Kiosk (Touch) │ Doctor & Admin Portals   │
│ /                │  /kiosk                │ /login                   │
│                  │  /kiosk/[id]/interview │ /doctor                  │
│                  │  /kiosk/[id]/documents │ /doctor/patients/[id]    │
│                  │  /kiosk/[id]/ayush     │ /doctor/alerts           │
│                  │  /kiosk/[id]/complete  │ /admin                   │
├──────────────────┴────────────────────────┴──────────────────────────┤
│                    Next.js API Route Handlers                        │
│  /api/auth/*      /api/patients/*    /api/sessions/*   /api/admin/*  │
│  /api/documents/* /api/alerts/*      /api/summaries/*  /api/fhir/*   │
├──────────────────────────────────────────────────────────────────────┤
│                     Modular Domain Services (src/lib)                │
│  • AI Adapter (Gemini REST + Deterministic Fallback) + Zod Schemas   │
│  • Adaptive Interview Engine (SOCRATES, Abd Pain, Resp, General)     │
│  • Emergency Red-Flag Rule Engine (clinician-reviewed rules)         │
│  • Document Intelligence / OCR Adapter + Reference Range Evaluator   │
│  • Clinical Summary Generator + FHIR R4 Bundle Builder               │
│  • i18n Dictionary (English, Hindi, Gujarati) + Web Speech helpers   │
│  • RBAC Auth (bcryptjs + jose JWT httpOnly cookies) + Audit Logger   │
├──────────────────────────────────────────────────────────────────────┤
│                 Prisma ORM  →  SQLite (dev.db)                       │
│            Local File Storage (storage/uploads, storage/samples)     │
└──────────────────────────────────────────────────────────────────────┘
```

## 2. Role & Access Control Matrix

| Role | Allowed Routes & APIs |
|---|---|
| Public | `/`, `/login`, `/kiosk` (registration), `/api/auth/login`, `/api/kiosk/register` |
| Patient (scoped cookie `medikiosk_patient_session`) | `/kiosk/[ownId]/*`, `/api/sessions/[ownId]/*`, `/api/documents` (own only) |
| Triage (`TRIAGE`) | `/doctor/alerts`, `/doctor` (read queue + acknowledge alerts) |
| Doctor (`DOCTOR`) | `/doctor`, `/doctor/patients/[id]`, `/doctor/alerts`, reviews, summary edits, OCR verification, FHIR preview |
| Admin (`ADMIN`) | `/admin`, all doctor views, kiosk monitoring, audit logs, demo data reset |

## 3. Database Entities (Prisma + SQLite)

1. `User` — Staff accounts (Doctor, Admin, Triage) with bcrypt password hashes.
2. `Patient` — Demographics, MRN, demo ABHA ID, preferred language, status, priority.
3. `ConsentRecord` — Granular informed consent flags, language, audio playback log, timestamp.
4. `ClinicalSession` — Allopathic or AYUSH mode, active pathway, completeness %, duration, emergency pause state.
5. `ConversationMessage` — Full chat history with input mode (`TEXT`, `VOICE`, `TAP`), quick options, and structured patches.
6. `ClinicalHistoryField` — Normalized 9-section clinical history with source attribution and verification status.
7. `AyushAssessment` — Separate Dashavidha Pariksha + Ahara-Vihara assessment fields.
8. `UploadedDocument` — Prescription, Lab Report, Discharge Summary metadata + storage path outside `public/`.
9. `ExtractedEntity` — OCR entities with value, dosage, frequency, unit, reference range, abnormal flag, confidence, verification state.
10. `MedicalTimelineEvent` — Chronological merged clinical timeline linking to source documents.
11. `ClinicalSummary` — 13-section source-linked summary JSON, draft/approved/rejected status, FHIR R4 bundle.
12. `EmergencyAlert` — Red-flag detections, rule code, severity, acknowledgement state, staff notes.
13. `DoctorReview` — Doctor review actions and modification history.
14. `AuditLog` — Immutable action trail for security and governance demonstrations.
15. `KioskDevice` — Kiosk utilization & status monitoring records.

## 4. Phased Execution Plan

1. **Environment & Scaffold**: Install Node.js LTS, bootstrap Next.js 15 + TypeScript + Tailwind CSS + Prisma + Zod + Recharts + Lucide + Playwright + Vitest.
2. **Database & Seed**: Define Prisma schema, run migrations/push, generate sample document images, write comprehensive idempotent seed & reset script with 5 fictional patients (including chest pain alert, abdominal pain adaptive interview, and document-heavy follow-up).
3. **Design System & Landing Page**: Healthcare SaaS theme (navy `#0f2942`, teal `#0d9488`, crisp white surfaces), logo, reusable UI primitives, public landing page.
4. **Patient Kiosk & AI Interview Engine**: 4-step touch-friendly onboarding (`en`/`hi`/`gu`), informed consent with TTS, adaptive SOCRATES/abdominal/respiratory/general interview engine, completeness tracker, red-flag emergency lockout.
5. **Documents, Timeline & AYUSH**: Multipart upload + validation, OCR adapter (Gemini multimodal + demo fallback), verification editor, abnormal lab detection, unified timeline, separate AYUSH Dashavidha Pariksha module.
6. **Doctor & Admin Dashboards**: Login, doctor overview + queue + emergency banners, full patient record with 13-section editable source-linked summary, FHIR/ABDM demo panel, audit trail, admin Recharts analytics & kiosk monitoring.
7. **Testing & QA**: Unit tests (Vitest) for red-flag engine, reference range checks, interview pathways, summary generation; Playwright E2E tests across major workflows + console/API error checks + responsive checks.
8. **Docs & Final Verification**: README, setup guide, demo credentials, API/AI integration guide, clean production build verification.
