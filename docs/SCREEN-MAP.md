# Blessings — Screen Map v1.0

- **Prepared by:** CKR Technologies · 11 Dec 2026
- **Scope source:** `BLUEPRINT.md` v1.0 §09–§13 · stories `USER-STORIES.md` v1.9 · visual reference: prototype v1.5 (screen IDs match the prototype)
- **Rule:** build only these screens. A story with no screen is a scope hole; a screen with no story is unbilled work. New screens = change request.

**How to read**
- **Data in/out** lists the API calls from `API.md` (base `/api/v1`). It is also the draft for the schema.
- **Header / notes:** `headerless` = `headerShown: false` → `<Screen edges={['top','bottom']}>`; `tab root` = bottom-tab root with app bar → `edges={[]}` (header handles top); `stack` / `flow` = native-stack header → `edges={['bottom']}`; `form` = `<Screen variant="form">`; `sheet` = bottom sheet.
- Every data screen implements loading (skeleton), empty, error (retry) and offline states (DESIGN.md §4). These are states of the screen, not separate screens.

## 0. App-shell checklist

| Item | Parent app | Therapist app | Decision |
|---|---|---|---|
| Splash | P-01 | T-01 | Yes — logo + session check |
| Onboarding slides | — | — | **Skipped:** accounts are created by the centre and users are shown the app in person; no self sign-up (PRD LD-09) |
| Login / auth | P-02, P-03, P-14 | T-02, T-03, T-10 | Mobile + password, forced change of temp password |
| Empty / error / offline | per screen | per screen | Designed per screen (DESIGN.md §4) |
| Settings / profile | P-13, P-14, P-15 (drawer) | T-09, T-10 | Yes |

**Navigation**
- Parent app: bottom tabs **Home · Fees · Sessions · Learn**; app-bar menu (☰) opens a drawer with Child profile, Receipts, Attendance & hours, Notifications, Change password, Help, Log out. Bell on Home opens Notifications.
- Therapist app: bottom tabs **Today · Students · My log · Learn · Profile**; Leave and My attendance open from Profile and from the Today check-in card.
- Front desk panel: sidebar groups **New families** (Enquiries, Owner's appointments) · **Students** (Students, Session scheduling) · **Fees · view only** (Fee structure, Fee ledger, Dues list). Global search in the top bar.
- Super admin panel: sidebar groups **Overview · Students · Sessions · Fees · Appointments · Learn · Staff · Setup**.
- Locked items shown in the prototype (later phases) are **not built** in version 1 — omit them from production navigation.


## 1. Parent app (React Native · Android + iOS) — 23 app screens (Registered + Guest)

| # | Screen | Purpose | Entry point | Data in/out (API.md) | Stories | Blueprint ref | Header / notes |
|---|---|---|---|---|---|---|---|
| P-01 | Splash | Logo, session check, route to Login or Home | App launch | `GET /me (if token)` | S1 | §09 Users & IA | headerless |
| P-02 | Login | Mobile + password login or Continue as Guest | Splash (no session), logout | `POST /auth/login` | S1 | §10 Parent app | headerless; form |
| P-03 | Set new password | Force change of the SMS temporary password | Login with temp password | `POST /auth/password` | S14 | §10 Parent app | form |
| P-27 | Guest sign up | Quick guest signup (name + mobile) for walkthrough | P-02 Continue as Guest | `POST /auth/guest` | CR-01 | CR-01 | flow; form |
| P-04 | Home | Registered: dues, hours, today's sessions, Book PTM, Learn · Guest: walkthrough, therapies, Learn | Tab: Home | `GET /parent/home` | S25, CR-01 | §10 Parent app | tab root |
| P-05 | Fees & dues | Fee plan, All/Month/Year/Custom filters, unpaid fees, QR proofs, receipts | Tab: Fees; Home Pay now | `GET /parent/fees` | S3, S4, CR-08 | §10, §08 money flows | tab root |
| P-06 | Pay online | Gateway checkout for one fee | P-05 Pay online | `POST /payments/orders → gateway SDK; GET /payments/orders/:id` | S5 | §07 sequence (online) | flow |
| P-07 | Payment successful | Result + receipt number | P-06 success | `GET /payments/orders/:id` | S5, S6 | §07 | headerless result |
| P-08 | Payment failed | Failure reason, Try again | P-06 failure | `GET /payments/orders/:id` | S26 | §08 exceptions | headerless result |
| P-09 | Payment pending | Do not pay again; status refresh | P-06 pending | `GET /payments/orders/:id` | S26 | §08 exceptions | headerless result |
| P-24 | Pay by UPI QR | Centre QR + amount, upload real screenshot + UTR | P-05 Pay by QR; P-25 Upload again | `GET /parent/upi; POST /uploads/presign; POST /qr-proofs` | S28, S29 | §07 sequence (QR) | flow; form |
| P-25 | QR payment status | Proof history with Pending / Verified / Rejected + reason | After P-24 submit; P-05 QR row; push | `GET /parent/qr-proofs` | S30, S31 | §08 | stack |
| P-10 | Receipts | All receipts, every mode | Drawer; P-05 | `GET /parent/receipts` | S7 | §08 | stack |
| P-11 | Receipt detail | Receipt PDF view/download | P-10, P-07 | `GET /receipts/:id/pdf` | S6, S7 | §08 | stack |
| P-22 | Sessions | Week / Month / Year / Custom schedule views | Tab: Sessions | `GET /parent/timetable` | S10, CR-08 | §10 | tab root |
| P-30 | Book PTM | Direct PTM booking using Super Admin PTM availability | P-04 Quick actions / Drawer | `GET /owner/slots?kind=PTM; POST /parent/ptm` | CR-02 | CR-02 | stack |
| P-12 | Attendance & hours | Daily marks (time ref + teacher + room) with Month/Year/Custom filters | Drawer; Quick actions | `GET /parent/attendance?from=&to=` | S11, CR-08 | §10 | stack |
| P-13 | Child 360 | Complete child profile: Overview, Intake & Parents, Fees, Schedule, Attendance | Drawer | `GET /parent/child` | S2, CR-08 | §10 | stack |
| P-29 | Admission enquiry & OPD | Guest/parent enquiry + optional live OPD slot booking | Guest Tab: Enquire; Guest Home | `GET /owner/slots?kind=OPD; POST /guest/enquiries` | CR-01 | CR-01 | tab root (Guest) |
| P-23 | Notifications | Fee reminders, QR verified/rejected | Home bell; push tap | `GET /notifications; POST /notifications/:id/read` | S9, S31 | §10 | stack |
| P-18 | Learn | YouTube Videos, Shorts, Playlists, Courses, search | Tab: Learn | `GET /videos` | S18, S19, S20, CR-08 | §10 | tab root |
| P-19 | Video player | In-app YouTube player (no external YouTube exit) | P-18, P-04 | `— (YouTube ID from list)` | S21, CR-08 | §10 | stack |
| P-14 | Change password | Change password | Drawer | `POST /auth/password` | S14 | §10 | form |
| P-15 | Help & centre contact | Centre phone, email, address | Drawer | `GET /settings/public` | — (app shell) | §10 | stack; app shell |

## 2. Therapist app (React Native · Android + iOS) — 14 screens

| # | Screen | Purpose | Entry point | Data in/out (API.md) | Stories | Blueprint ref | Header / notes |
|---|---|---|---|---|---|---|---|
| T-01 | Splash | Session check | App launch | `GET /me` | T1 | §11 | headerless |
| T-02 | Login | Mobile + password (manual entry, validated against registered teacher) | Splash, logout | `POST /auth/login` | T1 | §11 | headerless; form |
| T-03 | Set new password | Force change of temp password | First login | `POST /auth/password` | T9 | §11 | form |
| T-14 | Today | Self check-in/out + today's sessions with health alerts | Tab: Today | `GET /therapist/today; POST /staff/check-in; POST /staff/check-out` | T21, T6, T18 | §11 | tab root |
| T-06 | Mark attendance | Attended / Absent / Cancelled + hours | T-14 session tap | `POST /sessions/attendance; PUT /sessions/attendance/:id` | T4 | §11 | flow; sheet |
| T-04 | My students | Assigned children with therapy and hours | Tab: Students | `GET /therapist/students` | T2, T3 | §11 | tab root |
| T-05 | Student detail | Plan, hours, health alerts, intake | T-04, T-14 | `GET /therapist/students/:id` | T3, T21 | §11 | stack |
| T-07 | My month log | Sessions and hours marked this month | Tab: My log | `GET /therapist/log?month=` | T5 | §11 | tab root |
| T-16 | Learn | YouTube Videos, Shorts, Playlists, Courses, search | Tab: Learn | `GET /videos` | T14, CR-08 | §11 | tab root |
| T-17 | Video player | Full-screen in-app YouTube player + More videos | T-16 | `— (YouTube ID from list)` | CR-08 | §11 | stack |
| T-15 | My attendance | Own monthly attendance | T-09 | `GET /staff/me/attendance?month=` | T19 | §11 | stack |
| T-08 | Leave & balance | Balances, apply, request status | T-09 | `GET /staff/me/leave; POST /staff/me/leave` | T8, T20 | §11 | stack; form |
| T-09 | Profile | Profile, links, log out | Tab: Profile | `GET /me` | T17 | §11 | tab root |
| T-10 | Change password | Change password | T-09 | `POST /auth/password` | T9 | §11 | form |

## 3. Front desk panel (React + Vite · /frontdesk) — 18 screens

| # | Screen | Purpose | Entry point | Data in/out (API.md) | Stories | Blueprint ref | Header / notes |
|---|---|---|---|---|---|---|---|
| FD-01 | Login | Front desk login + first-login password change | /frontdesk | `POST /auth/login; POST /auth/password` | FD1, FD21 | §12 | — |
| FD-00 | Overview | KPIs (enquiries, OPD/PTM, students, sessions) + My Login Hours punch in/out tile | Sidebar; after login | `GET /dashboard/frontdesk; POST /staff/check-in; POST /staff/check-out` | CR-06 | §12 | — |
| FD-03 | Enquiries | Log enquiry, book owner OPD slot, follow-ups | Sidebar | `GET/POST/PATCH /enquiries; GET /owner/slots; POST /enquiries/:id/appointment` | FD7, FD8, FD30 | §12, §07 | — |
| FD-14 | Enquiry detail | Full enquiry timeline, interactions, intake & OPD actions | FD-03 row | `GET /enquiries/:id; POST /enquiries/:id/notes` | CR-06 | §12 | — |
| FD-12 | Questionnaire | Type the paper intake form | FD-03 / FD-14 | `PUT /enquiries/:id/intake` | FD38 | §12 | write-only for health fields |
| FD-22 | Attendance | Monitor student check-in/out & attendance marked by teachers | Sidebar | `GET /reports/attendance` | CR-06 | §12 | read-only |
| FD-07 | OPD & PTM calendar | Day/Week/Month calendar; book, reschedule, cancel, arrived, no-show | Sidebar | `GET /appointments; PATCH /appointments/:id; GET /owner/slots` | FD22, FD29 | §12 | — |
| FD-09 | Session calendar | Google-calendar style booking, drag duration, clash check | Sidebar; FD-04 | `GET /timetable; POST /timetable/slots; PATCH /timetable/slots/:id` | FD32, FD33, FD34 | §12 | — |
| FD-02 | Students | Search children and parents | Sidebar; top search | `GET /students; GET /search?q=` | FD6 | §12 | — |
| FD-15 / FD-19 | Admit / Edit student | Full admission & edit form (discount locked to Super Admin) | FD-02, FD-03, FD-04 | `POST /students; PATCH /students/:id` | CR-06 | §12 | discount read-only |
| FD-04 | Student 360 | Overview, Intake & Profile, Fee ledger (read-only), Schedule, Attendance, Lifecycle | FD-02 row | `GET /students/:id?view=360` | FD31 | §12 | — |
| FD-13 | Allocations | Teacher–student therapy allocation board | Sidebar; FD-04 | `PUT /students/:id/enrolments` | CR-06 | §12 | — |
| FD-24 | Guest users | Master list of guest sign-ups, enquiry & OPD status | Sidebar | `GET /guest-users` | CR-01 | CR-01 | — |
| FD-16 / FD-20 / FD-21 | Teachers & form | Teachers list, full employment form, multi-speciality | Sidebar | `GET/POST/PATCH /teachers` | CR-06 | §12 | — |
| FD-17 | Rooms | Therapy rooms master (add/edit) | Sidebar | `GET/POST/PATCH /rooms` | CR-06 | §12 | — |
| FD-18 | Specialities | Therapy types master (add/edit/toggle) | Sidebar | `GET/POST/PATCH /therapy-types` | CR-06 | §12 | — |
| FD-10 | Fee slabs | Fee slabs, view only | Sidebar | `GET /fee-slabs` | FD35 | §12 | read-only |
| FD-23 | My shifts | Personal daily punch-in/out & shift hours history (1/day) | Sidebar | `GET /staff/me/attendance` | CR-06 | §12 | — |

## 4. Super admin panel (React + Vite · /admin) — 31 screens

| # | Screen | Purpose | Entry point | Data in/out (API.md) | Stories | Blueprint ref | Header / notes |
|---|---|---|---|---|---|---|---|
| A-01 | Login | Owner/admin login | /admin | `POST /auth/login` | A1 | §13 | — |
| A-02 | Dashboard | Collections, dues, charts, money to-dos, appointments | After login | `GET /dashboard` | SA1 | §13 | — |
| A-05 | Students | Search/filter/export students | Sidebar | `GET /students` | A10 | §13 | — |
| A-03 | Enquiries | All enquiries with logged-by; convert | Sidebar | `GET /enquiries` | A2, A3 | §13 | — |
| A-34 | Guest users | Master list of all guest sign-ups & conversion status | Sidebar | `GET /guest-users` | CR-01 | CR-01 | — |
| A-29 | Enquiry detail | Full enquiry view, notes, intake & OPD actions | A-03 row | `GET /enquiries/:id` | CR-07 | §13 | — |
| A-19 | Questionnaire | Read questionnaire, report, consent before meeting | A-03, A-24 | `GET /enquiries/:id/intake` | A32 | §13 | audit-logged read |
| A-04 / A-33 | Add / Edit student | Full admission & edit form (incl. Super Admin-only discount) | A-03, A-06 | `POST /students; PATCH /students/:id` | A3, A29, CR-07 | §13 | — |
| A-06 | Student 360 | Overview & Health, Intake & Profile, Fee ledger (Receipt PDF), Schedule, Attendance, Lifecycle | A-05 row | `GET /students/:id?view=full; PATCH /students/:id; GET /students/:id/ledger` | A31, A29, A33, CR-07 | §13 | — |
| A-25 | Session calendar | Day / Week / Month / Year views; filter by teacher/student/room | Sidebar | `GET /timetable` | A27, CR-07 | §13 | — |
| A-12 | Attendance report | Hours vs plan per child per month | Sidebar | `GET /reports/attendance?month=` | A30 | §13 | — |
| A-08 | Dues & overdue | Dues, awaiting verification group, manual reminder | Sidebar; dashboard | `GET /dues; POST /fees/:id/remind` | A14, A19, A24 | §13 | — |
| A-18 | QR verification | Pending proofs + screenshot preview modal; verify / reject | Sidebar; dashboard | `GET /qr-proofs; POST /qr-proofs/:id/verify; POST /qr-proofs/:id/reject` | SA26, SA27 | §13, §08 | — |
| A-09 | Enter cash (register) | Record cash/cheque/transfer from the register | Sidebar; dashboard | `POST /payments/offline; GET /students/:id/ledger` | A15 | §13, §08 | — |
| A-10 | Receipts | Search, view, download Receipt PDF, print | Sidebar | `GET /receipts; GET /receipts/:id/pdf` | A18, A16, A17 | §13 | — |
| A-11 | Collection report | By mode and day, Excel export | Sidebar | `GET /reports/collections` | A20 | §13 | — |
| A-07 | Fee slabs | Edit slabs with effective month | Sidebar | `GET/PUT /fee-slabs` | A13 | §13 | — |
| A-24 | OPD & PTM calendar | Day / Week / Month / Year views; outcomes | Sidebar; dashboard | `GET /appointments; PATCH /appointments/:id` | SA17, CR-07 | §13 | — |
| A-23 | My availability | Separate dynamic OPD & PTM days, start/end times, slot duration (9 AM–6 PM default) | Sidebar | `GET/PUT /owner/availability` | SA16, CR-03 | §13 | single source of truth |
| A-32 | Holiday calendar | Monthly grid + list; add/edit/delete centre holidays | Sidebar | `GET/POST/PATCH/DELETE /holidays` | CR-04 | CR-04 | blocks OPD/PTM slots |
| A-22 | Learn videos | Synced videos: topic, pin, hide | Sidebar | `GET /videos?all=1; PATCH /videos/:id; POST /videos/sync` | SA14, SA15 | §13 | — |
| A-31 | Teachers master | All teachers, load, edit, 360, calendar | Sidebar | `GET /teachers` | CR-07 | §13 | — |
| A-26 | Staff shifts | Daily shift board + monthly report (Teachers & Front Desk) | Sidebar | `GET /staff/attendance?date=; GET /reports/staff?month=` | SA19, SA20 | §13 | — |
| A-27 | Leave requests | Approve / reject with note | Sidebar | `GET /leave-requests; POST /leave-requests/:id/decide` | SA21 | §13 | — |
| A-28 | Leave policy | Add/edit/delete leave categories, days/year, notice rules | Sidebar | `GET/PUT /leave-policy` | SA22, CR-07 | §13 | — |
| A-13 | Therapy types | Add/rename/deactivate therapy types | Sidebar | `GET/POST/PATCH /therapy-types` | A28 | §13 | — |
| A-15 | Users & teachers | Create/edit Teacher & Front Desk full employment profiles + password | Sidebar | `GET/POST/PATCH /users; POST /users/:id/reset-password` | SA2, SA8, CR-07 | §13, §18 | — |
| A-30 | Staff & teacher 360 | Employment, payroll, edit profile, assigned students, schedule, attendance, leaves | A-15 / A-31 row | `GET /users/:id/360` | CR-07 | §13 | — |
| A-16 | Settings | Centre details, receipt prefix/footer, UPI ID + QR, gateway keys status, YouTube channel | Sidebar | `GET/PUT /settings` | SA3, SA4 | §13 | — |
| A-17 | Session expired | Token refresh failed → back to login | Any page | `POST /auth/refresh` | A1 | §18 | edge |

## 5. Fixed / seeded master data

| Data | Seed |
|---|---|
| Fee slabs | 11 slabs, 1–6 h in 0.5 h steps (PRD BR-02) |
| Therapy types | Speech Therapy, Occupational Therapy, Behaviour Therapy, Special Education, Remedial Classes, Sensory Integration (inactive) |
| Intake conditions (16) | Hyperactive, Autism, Down Syndrome, Food Allergy, Sensory Issues, ADHD, Cerebral Palsy, Food Intolerance, Fits, Speech Delay, Polio, Gut Health Problem, Seizures, Sleep Issues, Oral Sensory Issues, Constipation/Diarrhoea · alerts: Fits, Seizures, Food Allergy |
| Concerns (enquiry) | Speech delay, Attention difficulty, Learning difficulty, Developmental delay, Sensory needs, Other |
| Enquiry sources | Walk-in, Phone call, YouTube, Instagram, Referral (doctor), Referral (parent) |
| Video topics | Autism, ADHD, Speech, Learning, Parenting |
| Leave types | Casual 12, Sick 8, Earned 10 (PRD BR-20) |
| Settings | Centre name "Blessings — Center for Special Education", tagline "A Ray of Hope", address, phones, email, receipt prefix `BLS`, due day 10, late-after 09:45, owner availability (D7 default) |
| Super admin | One account for the owner, created by the seed script with a temporary password |

## 6. Locked decisions (screen level)

1. Screen IDs, names and flows follow prototype v1.5. Where the prototype differs from the PRD, the PRD wins. Known difference: the "cash register lines / To enter" queue on A-09 and on FD-11 is not built (PRD LD-07); A-09 is a direct entry form plus a list of today's entries.
2. P-26 (questionnaire) is built as the public web page `/q/:token`, not as an app screen.
3. Front desk FD-12 shows health fields only while entering; after save it shows status only.
4. Payment result screens P-07/P-08/P-09 are full-screen results without tabs.
5. Panels are desktop-first (≥ 1280 px) and must work on a 1024 px tablet; they are not phone layouts.
6. The prototype's workbench chrome (gate, launcher, frames, presets, watermark) is not part of the product.

## 7. Implied tables

`users`, `refresh_tokens`, `settings`, `therapy_types` (therapist profile fields live on `users`), `enquiries`, `owner_availability`, `owner_blocked_dates`, `owner_appointments`, `intake_links`, `consents`, `intakes`, `correction_requests`, `students`, `enrolments`, `timetable_slots`, `session_attendance`, `fee_slabs`, `fees`, `payments`, `payment_orders`, `qr_proofs`, `receipts`, `receipt_sequences`, `admission_sequences`, `files`, `videos`, `recommendations`, `notifications`, `device_tokens`, `staff_attendance`, `leave_types` (late-after time in `settings`), `leave_requests`, `webhook_events`, `audit_log`, `jobs_log`, `refresh_tokens`. Full DDL in `SCHEMA.md`.


## Sign-off

| | Name | Role | Signature | Date |
|---|---|---|---|---|
| Client | Ms Maninder Kaur | Owner, Blessings — Center for Special Education | | |
| CKR Technologies | Chandan Mallik | Co-Founder & CTO (Delivery Lead) | | |
