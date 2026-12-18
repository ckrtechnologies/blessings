# AGENTS.md — Blessings (CKR Technologies)

> Copy of `/AGENTS.md` at the repo root (the root file is the one the agent reads; keep both identical).

> Read at the start of every session by the coding agent (Antigravity). This is the rulebook. **What** to build: `docs/PRD.md` + `docs/SCREEN-MAP.md`. **How it looks:** `docs/DESIGN.md` + `prototype/`. **What data exists:** `docs/API.md` + `docs/SCHEMA.md`. **Who may do what:** `docs/AUTH-MATRIX.md`. **When it is done:** the acceptance criteria in `docs/PRD.md` §9 (= `docs/TEST-CASES.md`). Scope boundary: `docs/BLUEPRINT.md` (signed Annexure A).

## 1. Project context

- **Project:** Blessings Therapy Centre Management Platform, version 1
- **Client:** Blessings — Center for Special Education, Karnal (owner Ms Maninder Kaur)
- **Agency:** CKR Technologies · CTO Chandan Mallik
- **Surfaces:** Parent app (RN) · Therapist app (RN) · Front desk panel (web) · Super admin panel (web) · public questionnaire page (web) · Express API + worker
- **Roles:** super_admin, admin (full / fees_reports), front_desk, therapist, parent
- **Governing rule:** only the super admin (and admins she creates) records money; a fee is paid only by a verified gateway webhook, a verified UPI QR proof, or an offline payment entered by the super admin. The front desk can never record money.

## 2. Repository layout (monorepo)

```
blessings/
  AGENTS.md  GEMINI.md  README.md  .editorconfig  .eslintrc.cjs  .prettierrc
  docs/                      # all project documents (read-only for the agent unless told)
  prototype/                 # signed clickable prototype v1.5 — visual reference only, never import from it
  apps/
    api/                     # Express API + BullMQ worker (npm workspace)
    admin-web/               # Super admin panel, React + Vite, base '/admin/' (workspace)
    frontdesk-web/           # Front desk panel, React + Vite, base '/frontdesk/' (workspace)
    public-web/              # '/' + '/q/:token' questionnaire, React + Vite (workspace)
    parent-app/              # React Native bare CLI (standalone, NOT a workspace — Metro)
    therapist-app/           # React Native bare CLI (standalone)
  packages/
    web-ui/                  # shared web components (Button, Input, Modal, DataTable, PageHeader, Badge…) — no theme values inside; reads CSS variables
    shared/                  # pure JS shared by web + api: formatters (₹, dates), enums, intake conditions list, zod schemas for the questionnaire
```
RN apps copy `packages/shared` as a local file dependency (`"@blessings/shared": "file:../../packages/shared"`) with Metro `watchFolders`.

## 3. Stack & versions (fixed — ask before deviating)

- **JavaScript only** (`.js` / `.jsx`). Never TypeScript. Use JSDoc `@param` / `@returns` on shared functions and API payload builders.
- Mobile: **React Native bare CLI**, latest stable at project start (check `npm view react-native version`), New Architecture on, Android edge-to-edge on. **No Expo, no expo-* packages.**
- Web: **React 18 + Vite 5**, `react-router-dom` 6, CSS Modules + CSS variables generated from each app's theme. No Tailwind, no UI kits.
- State/data: **Redux Toolkit** slices for client state + **RTK Query** for all server data. No axios/fetch in screens; no React Query.
- Backend: **Express.js** (Node 20 LTS), `pg` (node-postgres) with plain SQL in repositories, `zod` validation, `bcrypt`, `jsonwebtoken`, `bullmq` + `ioredis`, `pino` logs, `pdfkit`, `exceljs`, `@aws-sdk/client-s3` (R2), `firebase-admin`.
- DB: PostgreSQL schema `blessings` on the CKR server (Tier 1). **Do not use** Supabase Auth, PostgREST, Realtime, Storage, `supabase-js`, RLS, `auth.uid()`, `service_role`, `pg_cron`.
- Icons: **Tabler** only (`@tabler/icons-react-native`, `@tabler/icons-react`), stroke 1.75. No Tamagui, no NativeWind.
- Testing: Jest + Supertest (API), Maestro (app money flows), Playwright (web money flows). PM2 for processes; Docker only for Postgres/Redis.
- Do not add a dependency not named here or in `docs/DESIGN.md` §10 without asking.

## 4. Design rules (non-negotiable)

1. Read `docs/DESIGN.md` fully before any UI work; match the prototype screen with the same ID (e.g. `P-24` → `prototype/parent-app/features/fees/screens/P24PayQr.jsx`) for layout and copy — but rebuild natively; never copy web code into RN.
2. **Each domain has its own theme folder** — `apps/parent-app/src/theme/`, `apps/therapist-app/src/theme/`, `apps/admin-web/src/theme/`, `apps/frontdesk-web/src/theme/`, `apps/public-web/src/theme/` — files `colors.js, typography.js, spacing.js, radius.js, elevation.js, standards.js, motion.js, components.js, index.js`, identical token names, values from DESIGN.md §1.
3. **No styling in screen or component files.** A `StyleSheet.create` (or CSS) with colours, font sizes, spacing, radii, shadows or durations in a screen file fails review even if it matches a token. Screens contain layout composition, data and handlers; one-off layout math only.
4. Missing value → stop and propose adding it to DESIGN.md §1. Never invent.
5. Every data screen implements loading (skeleton), empty, error (retry) and offline states (DESIGN.md §4).
6. Every interactive component implements default, pressed, focused, disabled, loading (same width), error.
7. Reuse `src/shared/ui/` (RN) or `packages/web-ui` (web) before creating a component; build new shared components there first.
8. RN screens are built on `src/shared/ui/Screen.jsx` (safe areas via `useSafeAreaInsets`, `KeyboardAwareScrollView` + `KeyboardStickyView` from `react-native-keyboard-controller`, sticky CTA). Banned: core `SafeAreaView`, `KeyboardAvoidingView` as the solution, hardcoded inset numbers, keyboard toolbars, `Alert` for choices (use bottom sheets).
9. `edges` per SCREEN-MAP notes: headerless `['top','bottom']`, stack/flow `['bottom']`, tab root with app bar `[]`.
10. Copy from `src/i18n/en.js`; ₹ Indian grouping and `12 Mar 2026` via `@blessings/shared/format`.
11. Before marking a screen done, run DESIGN.md §9 checklist and list which ACs pass.

## 5. API & data rules

1. The contract is `docs/API.md`. Do not invent endpoints, fields or shapes. Missing → stop and ask.
2. Frontends call the API only through RTK Query endpoint files per domain (`src/domains/<name>/api.js`) built on one base API (`src/shared/store/baseApi.js`) that injects the Bearer token, refreshes on 401 once, and logs out on refresh failure (A-17 / Session expired).
3. Mutations show loading on the trigger and are disabled while in flight — no double submit (payments, QR proofs, offline payments, slots, attendance).
4. **Never trust the client with money.** Apps never send an amount for gateway orders, never mark a fee paid from an SDK callback; they poll `GET /payments/orders/:id`.
5. Money is integer paise end to end; convert to ₹ only in the formatter.
6. Tokens: RN in `react-native-keychain`; web keeps the access token in memory and the refresh token in `localStorage` (panels are staff-only, HTTPS).

## 6. Backend rules

- **Domain-driven layout:** `apps/api/src/domains/<name>/{routes.js, controller.js, service.js, repository.js, validation.js}`. Domains: `auth, users, settings, enquiries, appointments, intake, students, timetable, attendance, fees, payments, qr, receipts, reports, learn, notifications, staff, uploads, webhooks`. `app.js` only mounts each domain's `routes.js`. A domain's repository is the only code touching its tables; services call other domains' services, never their repositories.
- **Secrets gateway:** only `src/config/secrets.js` reads `process.env` (ESLint `no-restricted-properties` bans `process.env` elsewhere). `src/config/database.js` builds the pool from `DATABASE_URL`.
- Controllers thin; business rules in services; every route validated with `zod` before any DB access.
- Response envelope `{ success, data, meta? }` / `{ success:false, error:{ code, message, fields? } }` (API.md §1).
- **One money function:** `fees.service.settleFee({ feeId, source, ref, amountPaise, receivedOn, enteredBy, collectedBy, orderId?, qrProofId? })` in a single DB transaction: lock fee (`SELECT … FOR UPDATE`), insert payment (unique `(source, ref)` = idempotency), set `paid_paise` and status (`part_paid`/`paid`, or `excess` if already paid), create receipt with the next FY number (`receipt_sequences` row lock), enqueue `receipts.pdf` + `notify.push`. Gateway, QR verify and offline entry all call it. Nothing else changes fee status to paid.
- Authorisation middleware `requireRole()` + ownership checks per AUTH-MATRIX.md §3; health reads write `audit_log`.
- Migrations only (`apps/api/migrations/NNN_name.sql`, from `docs/SCHEMA.md`); never edit an applied migration.
- Webhook route uses `express.raw()`, verifies the signature, stores the event, replies 200 < 2 s, processes in a job (INTEGRATIONS.md §1).
- Jobs per `docs/JOBS.md`, Asia/Kolkata time, idempotent.
- Tests: every endpoint gets Jest + Supertest tests for happy path, validation, role 403/404 and the ACs marked `api` in PRD §9.

## 7. Code conventions

- Components PascalCase files (`PayQrScreen.jsx`), other files kebab-case or camelCase as per folder; one component per file; screens ≤ ~250 lines.
- RN app shape: `src/domains/<domain>/screens/`, `src/domains/<domain>/api.js`, `src/shared/{ui,navigation,store,hooks}`, `src/theme/`, `src/i18n/`.
- Web app shape: `src/domains/<domain>/pages/`, `src/domains/<domain>/api.js`, `src/shared/{layout,store,hooks}`, `src/theme/`.
- Screen file names carry the Screen Map ID in a header comment: `// P-24 Pay by UPI QR — stories S28, S29`.
- No `console.log` in committed code (use the logger). ESLint + Prettier must pass; never disable rules to make a build pass.
- Conventional commits: `feat(payments): verify razorpay webhook (A18)`.

## 8. Build order (follow; do not jump ahead)

1. Monorepo scaffold, ESLint/Prettier, `packages/shared` (formatters, enums, intake conditions, questionnaire zod schema).
2. API: config, migrations 001–007, seed, auth + users + settings, then domains in this order: enquiries/appointments/intake → students/enrolments → timetable/attendance → fees/payments/qr/receipts (+ webhooks, jobs) → learn → staff → reports/dashboard. Tests green per domain. Postman collection exported to `docs/postman/`.
3. Super admin panel → Front desk panel → public questionnaire page.
4. Parent app → Therapist app (Android first, then iOS).
5. QA per TEST-CASES.md, native-feel gate, UAT.

## 9. Never do

- Never commit secrets or `.env`; never put gateway secrets, R2 keys or DB URLs in apps.
- Never let the front desk record, verify or edit money, or read health data back.
- Never store a full Aadhaar number (last 4 digits only).
- Never save intake/health data without a consent record.
- Never create a screen, field, endpoint, table or notification type not in the docs without flagging it first.
- Never build the prototype's locked "Coming later" items or its "To enter" cash queue (PRD LD-07).
- Never mark a fee paid outside `settleFee()`; never reuse a receipt number.
- Never change `src/theme/` without the same change in DESIGN.md §1.
- Never use TypeScript, Expo, Tamagui, NativeWind, Supabase client SDKs or RLS.

## 10. When unsure

Stop and ask one specific question (quote the doc and section). A plausible guess that "looks fine" is a bug. Open client decisions D1–D10 have build defaults in PRD §8 — use the default and keep it configurable.
