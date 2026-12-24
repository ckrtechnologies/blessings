# Blessings — Phased Implementation Plan

> **Scope & Contract:** [`BLUEPRINT.md`](BLUEPRINT.md) + [`CHANGE-REQUESTS.md`](CHANGE-REQUESTS.md) (`CR-01`–`CR-08`) + [`PRD.md`](PRD.md) + [`SCREEN-MAP.md`](SCREEN-MAP.md) + [`SCHEMA.md`](SCHEMA.md) + [`API.md`](API.md) + [`AUTH-MATRIX.md`](AUTH-MATRIX.md).  
> **Stack (Fixed):** JavaScript only (never TypeScript) · React 18 + Vite 5 + RTK Query (Web) · React Native bare CLI + RTK Query (Mobile) · Express 5 ESM + `pg` + `zod` + BullMQ (API) · PostgreSQL schema `blessings` · Tabler icons only.  
> **Rule:** Build vertically story-by-story (`DB → API → Jest/Supertest → RTK Query → UI → AC Gate`). Never advance to the next phase until the current phase's gate passes.

---

## Phase 0 — Monorepo Scaffold & `@blessings/shared`
**Goal:** Establish workspace tooling, code quality rules, and pure-JS shared utilities before writing any app or API code.

- **Root & Tooling:**
  - `package.json` npm workspaces (`apps/api`, `apps/admin-web`, `apps/frontdesk-web`, `apps/public-web`, `packages/web-ui`, `packages/shared`)
  - `.editorconfig`, `.eslintrc.cjs` (bans `process.env` outside `secrets.js`, bans `console.log`), `.prettierrc`
- **`packages/shared`:**
  - Indian currency (`₹1,29,999`, integer paise → ₹) & date/time (`12 Mar 2026`, `4:30 PM`, `Asia/Kolkata`) formatters
  - Shared enums (`ROLES`, `FEE_STATUS`, `APPOINTMENT_STATUS`, `LEAVE_STATUS`, `INTAKE_CONDITIONS`)
  - Pro-rata fee calculator (`remaining_days / days_in_month` for mid-month admissions, 1st-of-month full slabs)
  - Dynamic slot generator (`generateTimeSlots(start, end, stepMins)`)
  - `zod` validation schemas for the Parent Intake Questionnaire
- **Gate:** `npm run lint` passes across workspace; unit tests pass for formatters, pro-rata math, and questionnaire `zod` validation.

---

## Phase 1 — Database & Core Backend (`apps/api` — Foundation)
**Goal:** Provision PostgreSQL schema `blessings`, run migrations, and build auth, users, settings, and availability.

- **Database Migrations (`apps/api/migrations/`):**
  - `001_base.sql` through `006_learn_staff.sql` + `CR-01`–`CR-08` tables (`guest_users`, `holidays`, `rooms`, `owner_availability` config)
  - `007_seed.js` (idempotent): fee slabs, therapy types, default leave policy, default 9 AM–6 PM OPD/PTM availability, centre settings, initial `super_admin`
- **Core Infrastructure:**
  - `src/config/secrets.js` (sole `process.env` reader), `src/config/database.js` (`pg` pool), `pino` logger, error/envelope middleware (`{ success, data, meta? }`), `requireRole()` + ownership middleware, `audit_log` writer
- **Domains (Vertical Slice 1):**
  - `auth`: Login (staff + parent), JWT access (15m) + refresh rotation (30d), force password change, guest quick sign-up (`POST /auth/guest`)
  - `users`: Super Admin, Admin (`full` / `fees_reports`), Front Desk, Teachers (full employment profile, RCI, bank/UPI, multi-speciality, password reset)
  - `settings`: Centre identity, receipt prefix/footer, UPI ID + QR, YouTube channel ID, `owner_availability` (separate OPD & PTM dynamic schedules), `holidays` CRUD, `rooms` CRUD, `therapy-types` CRUD
- **Gate:** All migrations run cleanly on Postgres; Jest + Supertest green for auth, RBAC 403s, guest signup, availability, and holidays.

---

## Phase 2 — Backend Domains: Operations, Money & Integrations (`apps/api`)
**Goal:** Complete all business APIs, single money transaction `settleFee()`, webhooks, and BullMQ jobs.

- **Vertical Slice 2 — Enquiries, Guest OPD, Intake & Appointments:**
  - `enquiries`: CRUD, timeline interactions, Guest enquiry + OPD booking (`POST /guest/enquiries`)
  - `appointments`: OPD & PTM booking with `getFreeOwnerSlots(date, kind)` (enforcing `owner_availability`, `holidays`, and DB slot uniqueness), reschedule, status transitions (`arrived`, `attended`, `joined`, `no_show`, `cancelled`), Parent PTM (`POST /parent/ptm`)
  - `intake`: Write-once paper intake (Front Desk), public token link (`/q/:token`), consent record enforcement, audit-logged health reads, last-4-digit Aadhaar validation
- **Vertical Slice 3 — Students, Allocations, Timetable & Attendance:**
  - `students`: Admission (`BLS-YYYY-NNN`), pro-rata initial fee creation, Student 360 serializers (Front Desk strips `discountPaise` + `intake`; Admin-only discount/plan edits sync unpaid fees), teacher–student `enrolments`
  - `timetable`: Session booking with teacher/student/room clash exclusion (`409`), drag/resize duration updates
  - `attendance`: Therapist today-only session marking (`Attended` / `Absent` / `Cancelled`), Admin audit-logged edits, `staff_attendance` (1 punch-in/out per day for Teachers & Front Desk)
- **Vertical Slice 4 — Fees, Payments, QR Verify, Receipts & BullMQ Jobs:**
  - `fees`: `fees.service.settleFee()` inside a single DB transaction (`SELECT ... FOR UPDATE`, unique `(source, ref)`, sequential FY receipt `BLS/2026-27/NNNN` via `receipt_sequences` lock)
  - `payments` & `webhooks`: Razorpay/Cashfree order creation (amount from DB in paise), HMAC-verified raw-body webhook (< 2s 200 ACK → BullMQ processing)
  - `qr`: Presigned R2/CDN upload + 12-digit UTR uniqueness (`409 UTR_USED`), Super Admin verify (`settleFee`) / reject with reason
  - `receipts`: PDF generation via `pdfkit` + `GET /receipts/:id/pdf`
  - `jobs` (`docs/JOBS.md`, `Asia/Kolkata`): 1st-of-month fee run, fee reminders, YouTube Data API v3 sync (`channels.list` → `playlistItems.list` → `videos.list` + `playlists.list` + `UUSH` Shorts every 6h)
- **Vertical Slice 5 — Staff Leaves, Learn & Reports:**
  - `staff`: Leave policy categories CRUD, leave requests & Super Admin approve/reject with balance validation
  - `learn`: Synced Videos, Shorts, Playlists, Courses endpoints
  - `reports`: Owner Dashboard metrics, Collections, Attendance, Staff Shifts (CSV/Excel via `exceljs` + PDF)
- **Gate (Backend + DB Milestone — 15%):** Full Jest + Supertest suite green (happy path, zod 422, RBAC 403, ownership 404, money idempotency, webhook signature); OpenAPI `/api/docs` + Postman collection exported to `docs/postman/`.

---

## Phase 3 — Shared Web UI & Super Admin Panel (`packages/web-ui` + `apps/admin-web`)
**Goal:** Build the Super Admin web application (`/admin/`) matching the signed prototype and CKR web standards.

- **`packages/web-ui`:** Shared token-driven components (`Button`, `Input`, `Modal`, `DataTable` 5-standard grid, `PageHeader`, `Badge`, `Chip`, `SearchSelect`, `TimeGrid`, `Avatar`, `LogoLoader`) + `admin-web/src/theme/`
- **Vertical Slices in `apps/admin-web` (RTK Query + UI):**
  1. Login (`A-01`) & Owner Dashboard (`A-02` — KPIs, charts, collections, dues, pending actions)
  2. Students (`A-05`), Student 360 (`A-06`), Add/Edit Student (`A-04` / `A-33` with Admin-only discount), Enquiries (`A-03`), Enquiry Detail (`A-29`), Intake (`A-19`), Guest Users (`A-34`)
  3. Calendars: OPD & PTM (`A-24` Day/Week/Month/Year), Session Calendar (`A-25` Day/Week/Month/Year), Dynamic Availability (`A-23` separate OPD & PTM 9 AM–6 PM controls), Holiday Calendar (`A-32`)
  4. Fees: Dues (`A-08`), QR Verification with screenshot preview (`A-18`), Record Offline Payment (`A-09`), Receipts + PDF (`A-10`), Collections (`A-11`), Fee Slabs (`A-07`)
  5. Staff & Setup: Teachers Master (`A-31`), Users & Teachers (`A-15`), Staff & Teacher 360 (`A-30`), Staff Shifts (`A-26`), Leave Requests (`A-27`), Leave Policy (`A-28`), Specialities (`A-13`), Learn Videos (`A-22`), Settings (`A-16`)
- **Gate (Admin Milestone — 15%):** Playwright E2E green for money flows (offline payment, QR verify/reject, receipt PDF, Admin-only discount), availability, holidays, and RBAC checks.

---

## Phase 4 — Front Desk Panel & Public Questionnaire (`apps/frontdesk-web` + `apps/public-web`)
**Goal:** Build the Front Desk operational panel (`/frontdesk/`) and public intake page (`/q/:token`).

- **`apps/frontdesk-web` (`FD-00`–`FD-24`):**
  1. Login (`FD-01`), Overview (`FD-00` with 5 KPIs + 1/day Punch In/Out tile), My Shifts (`FD-23`)
  2. Enquiries (`FD-03`), Enquiry Detail (`FD-14`), Paper Intake (`FD-12`), Guest Users (`FD-24`)
  3. OPD & PTM Calendar (`FD-07` reading Super Admin Availability + Holidays), Session Calendar (`FD-09` with drag-duration & clash checks)
  4. Students (`FD-02`), Admit/Edit Student (`FD-15`/`FD-19` with discount locked), Student 360 (`FD-04`), Allocations (`FD-13`)
  5. Management Masters: Teachers (`FD-16`, `FD-20`, `FD-21`), Rooms (`FD-17`), Specialities (`FD-18`), Fee Slabs view-only (`FD-10`), Attendance monitor (`FD-22`)
- **`apps/public-web` (`/q/:token`):** Token-validated Parent Intake Questionnaire with declaration consent & report upload.
- **Gate:** Playwright E2E green for enquiry → OPD → intake → admission → allocation → session booking; verify Front Desk receives `403` on money/health-readback actions.

---

## Phase 5 — Parent App (`apps/parent-app` — React Native Bare CLI)
**Goal:** Build the Android & iOS app for both **Registered Parents** and **Guest Users**.

- **Setup:** RN bare CLI (New Architecture + edge-to-edge), `src/theme/`, `Screen.jsx` (`react-native-keyboard-controller`), `react-native-keychain`, RTK Query `baseApi.js`
- **Vertical Slices:**
  1. **Onboarding & Guest:** Splash (`P-01`), Login (`P-02`), Set Password (`P-03`), Guest Sign Up (`P-27`)
  2. **Guest Mode:** Guest Walkthrough Home (`P-04`), Guest Admission Enquiry + Direct OPD Booking (`P-29` using `GET /owner/slots?kind=OPD`)
  3. **Registered Home & Child 360:** Registered Home (`P-04`), Child 360 (`P-13` — Overview, Intake & Parents, Fees, Schedule, Attendance), Notifications (`P-23`), Help (`P-15`), Change Password (`P-14`)
  4. **Sessions, Attendance & PTM:** Sessions (`P-22` Week/Month/Year/Custom), Attendance & Hours (`P-12` Month/Year/Custom + time/teacher/room), Direct Book PTM (`P-30` using `GET /owner/slots?kind=PTM`)
  5. **Fees, Payments & Receipts:** Fees & Dues (`P-05` All/Month/Year/Custom), Online Gateway (`P-06`–`P-09` polling `GET /payments/orders/:id`), Pay by QR + Screenshot Upload (`P-24`, `P-25`), Receipts & PDF (`P-10`, `P-11`)
  6. **Learn (YouTube):** Videos, Shorts, Playlists, Courses (`P-18`), In-app `react-native-youtube-iframe` player (`P-19`)
- **Gate:** Maestro E2E flows green on Android emulator & iOS simulator (Guest signup + OPD, Parent login, Gateway checkout polling, QR proof upload, PTM booking, Child 360).

---

## Phase 6 — Therapist App (`apps/therapist-app` — React Native Bare CLI)
**Goal:** Build the Android & iOS app for therapists & special educators.

- **Setup:** RN bare CLI, `src/theme/`, `Screen.jsx`, `react-native-keychain`, RTK Query `baseApi.js`
- **Vertical Slices:**
  1. **Auth & Today:** Splash (`T-01`), Login (`T-02`), Set Password (`T-03`), Today (`T-14` self check-in/out + today's sessions + health alerts)
  2. **Attendance & Students:** Mark Attendance (`T-06`), My Students (`T-04` allocated-only), Student Detail (`T-05` with health alerts & intake), My Month Log (`T-07`)
  3. **Staff & Account:** My Attendance (`T-15`), Leave & Balance (`T-08`), Profile (`T-09`), Change Password (`T-10`)
  4. **Learn (YouTube):** Videos, Shorts, Playlists, Courses (`T-16`) + full-screen `react-native-youtube-iframe` player (`T-17`)
- **Gate:** Maestro E2E flows green (check-in/out, mark session attendance, apply leave, allocated-only student access).

---

## Phase 7 — Native Builds, Server Deployment & Production Go-Live
**Goal:** Complete Android/iOS store-ready builds, CKR VPS deployment, backups, and UAT sign-off.

- **Mobile Builds & Native Gate:**
  - **Android Milestone (15%):** Signed release AAB/APK, edge-to-edge verified, Maestro suite green, prototype parity check.
  - **iOS Milestone (15%):** Xcode archive / TestFlight build, safe-area & keyboard checks, Maestro suite green.
- **Deployment (`docs/DEPLOYMENT.md` — Deployment Milestone 15%):**
  - Office server Postgres (`blessings` schema + `blessings_user` role), Redis, `/srv/cdn/blessings` + `/srv/private/blessings`
  - PM2 processes (`api`, `worker`, `yt-sync`), nginx reverse proxy (`/`, `/admin`, `/frontdesk`, `/api`, `/cdn`) with SSL
  - Nightly `pg_dump` + CDN backup + restore drill
- **Production Go-Live (Production Milestone 10%):**
  - Full `docs/TEST-CASES.md` UAT sign-off with Ms Maninder Kaur, live Razorpay/Cashfree webhook verification, monitoring & exit kit handover.
