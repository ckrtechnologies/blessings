# Blessings — Therapy Centre Management Platform (v1)

CKR Technologies · for Blessings — Center for Special Education, Karnal · docs pack v1.0 · 11 Dec 2026

## Start here (agents and developers)

1. `GEMINI.md` → `AGENTS.md` (rules, stack, structure, build order).
2. `docs/` in this order: `BLUEPRINT.md` (scope, signed) → `PRD.md` → `SCREEN-MAP.md` → `DESIGN.md` → `API.md` → `SCHEMA.md` → `AUTH-MATRIX.md` → `INTEGRATIONS.md` → `JOBS.md` → `DEPLOYMENT.md` → `TEST-CASES.md`.
3. `prototype/` — the signed clickable prototype v1.5 (React + Vite). Run `cd prototype && npm install && npm run dev`; demo login `demo@blessings.ckr` / `Blessings@Proto26`. Visual reference only.

## Documents

| Doc | What it is | Version |
|---|---|---|
| `docs/BLUEPRINT.md` / `.pdf` | Doc 0 — solution architecture, Annexure A (scope boundary) | v1.0 · 01 Dec 2026 |
| `docs/BRIEF.md` | Business context from client calls and documents | v1.1 |
| `docs/INTAKE.json` | Brand inputs (draft, to lock) | v1.0-draft |
| `docs/USER-STORIES.md` / `.xlsx` | 97 stories, all version 1 | v1.9 |
| `docs/PRD.md` | Features, business rules, locked decisions, defaults, stories with 164 acceptance criteria, NFRs | v1.0 |
| `docs/SCREEN-MAP.md` | 70 screens + 1 public page, data, stories, navigation, app shell | v1.0 |
| `docs/DESIGN.md` | Tokens, components, states, native rules, icon map, library map | v1.0 |
| `docs/API.md` | REST contract `/api/v1` | v1.0 |
| `docs/SCHEMA.md` | Postgres schema `blessings`, migrations 001–007 | v1.0 |
| `docs/AUTH-MATRIX.md` | Roles, permissions, ownership checks | v1.0 |
| `docs/INTEGRATIONS.md` | Gateway, UPI QR, SMS, FCM, YouTube, R2, Excel | v1.0 |
| `docs/JOBS.md` | BullMQ jobs and schedules | v1.0 |
| `docs/DEPLOYMENT.md` | Server layout, env, nginx, release, backups, go-live | v1.0 |
| `docs/TEST-CASES.md` | UAT: one test per AC + cross-cutting checks | v1.0 |
| `docs/CHANGE-REQUESTS.md` | CR log and pre-sign-off history | — |
| `AGENTS.md` (copy in `docs/`) | Agent rulebook | v1.0 |
| `GEMINI.md` | Antigravity entry point | v1.0 |

## Delivery plan (Blueprint §19)

| Sprint | Gate | % | Days |
|---|---|---|---|
| 1 Prototyping | Prototype v1.5 + PRD + Screen Map signed | 15 | D1–D15 |
| 2 Backend + Database | APIs live on staging, Postman-verified against API.md | 15 | D16–D25 |
| 3 Web panels | Super admin + front desk + questionnaire page on staging | 15 | D26–D31 |
| 4 Android apps | Parent + therapist Android builds pass their test cases | 15 | D32–D43 |
| 5 iOS apps | TestFlight builds pass their test cases | 15 | D44–D46 |
| 6 Deployment | Production live, apps submitted | 15 | D47 |
| 7 Production | UAT signed (TEST-CASES.md), handover | 10 | D48 |

## Open client decisions

D1 owner's name · D2 gateway · D3 UPI ID/QR · D4 Aadhaar (last 4) · D5 health access · D6 fee rules (₹51,000 for 5 h?) · D7 owner availability · D8 SMS provider · D9 hosting/domain · D10 leave policy, late time, GST. Build defaults: `docs/PRD.md` §8.
