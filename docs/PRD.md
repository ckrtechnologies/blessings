# Blessings — Product Requirements Document (PRD) v1.0

- **Project:** Blessings Therapy Centre Management Platform (version 1)
- **Client:** Blessings — Center for Special Education ("A Ray of Hope"), 251-R, Model Town, Karnal 132001 · +91 72062 02044 · +91 86070 41609 · blessingskarnal@gmail.com
- **Business owner / approver:** Ms Maninder Kaur (name to confirm, D1)
- **Prepared by:** CKR Technologies · Chandan Mallik, Co-Founder & CTO · 11 Dec 2026
- **Scope source:** `docs/BLUEPRINT.md` v1.0 (CKR-BLS-SAD-P1, Annexure A). This PRD adds detail, never scope.
- **Companions:** `USER-STORIES.md` v1.9 · `SCREEN-MAP.md` v1.0 · `DESIGN.md` v1.0 · `API.md` v1.0 · `SCHEMA.md` v1.0 · `TEST-CASES.md` v1.0 · `AGENTS.md` · prototype v1.5 (`/prototype`)

---

## 1. Product summary

Blessings runs therapy for children with autism, ADHD, learning disability, global developmental delay, speech and language delay, cerebral palsy and Down syndrome. Today enquiries live in a phone, the intake questionnaire on paper, the timetable on a whiteboard and fees in a cash register. Version 1 puts all of it in one system:

- **Front desk** logs enquiries, books new families onto the owner's calendar, fills or sends the parent questionnaire, schedules therapy sessions and answers non-fee questions from Student 360. Fees are view-only for the front desk.
- **Owner (super admin)** meets new families, admits children, records cash from the register, verifies UPI QR payments, sets fees and leave policy, approves leave and manages all users.
- **Therapists** check in and out, see today's sessions with health alerts, mark attendance with hours, apply for leave and recommend videos.
- **Parents** pay monthly fees online or by UPI QR, see receipts, the weekly schedule and attendance hours, and watch Blessings YouTube videos.

**Governing rule:** only the super admin records money. A fee becomes paid only by (a) a server-verified gateway webhook, (b) a UPI QR proof the super admin verifies, or (c) an offline payment the super admin enters from the cash register. Every payment produces exactly one numbered receipt.

## 2. Goals and success measures

| # | Goal | Measure at 60 days after go-live |
|---|---|---|
| G1 | Every new family is captured | 100% of enquiries logged in the system with a status |
| G2 | Fees are collected on time | Share of fees paid by the due date rises; overdue list is reviewed weekly |
| G3 | One trusted record per child | Questionnaire, plan, schedule, hours and fees for every active child are in the system |
| G4 | Less counter work | Parents paying in the app (online + QR) above 50% of collections (illustrative target) |
| G5 | Therapist hours are accurate | Sessions marked the same day for 95% of scheduled sessions |

## 3. Users and roles

| Role | Surface | Count at launch (assumed) | Notes |
|---|---|---|---|
| Super admin (owner) | Super admin panel | 1 | Full access. Ms Maninder Kaur. |
| Admin (optional) | Super admin panel | 0–1 | Created by the owner; access "Full" or "Fees & reports". No health data unless Full. |
| Front desk | Front desk panel | 1–2 | Enquiries, owner appointments, questionnaire entry, scheduling, Student 360, fees view-only. |
| Therapist | Therapist app | 6–10 | Sees only assigned children. Self-attendance and leave. |
| Parent | Parent app | ~up to 300 | One child per login (version 1). |
| New parent | Questionnaire link (public web) | — | Not a user; fills the questionnaire from a one-time SMS link. |

The full permission matrix is in `AUTH-MATRIX.md`.

## 4. Scope

### 4.1 In scope (Blueprint §02 Scope matrix)

Logins and roles · enquiries · owner appointments · parent questionnaire (intake) with consent · admissions and Student 360 · session scheduling with clash check · session attendance and hours · fees, slabs, discounts, monthly fee run, reminders, ledger, receipts, reports · online payment (gateway) · UPI QR with proof and owner verification · cash and other offline payments entered by the owner · health alerts · therapist self-attendance and leave · Learn videos from the Blessings YouTube channel · push notifications and SMS.

### 4.2 Out of scope (version 1)

Parent-booked appointments and therapist parent meetings · multiple children per login · OTP login · progress goals, ratings, session notes and reports · child check-in/check-out at the door · parent help desk, visitor log, cash-closing screens · front desk recording any payment · refunds and receipt cancellation · WhatsApp and email messages · website and lead capture · paid online consultations · GST invoicing and Tally · multi-branch · offline mode in the apps (they need a connection). Anything not listed in 4.1 is a change request (`CHANGE-REQUESTS.md`).

## 5. Feature list

| ID | Feature | Surfaces | Stories | Blueprint ref |
|---|---|---|---|---|
| F-01 | Auth: mobile/email + password, temp password by SMS, forced change, JWT refresh, lockout | All | S1, S14, T1, T9, FD1, FD21, A1, A31 | §02, §18 |
| F-02 | Users and roles (admin, front desk, therapist; parent created on admission) | Admin | SA2, SA8, A31 | §13, §18 |
| F-03 | Enquiries with follow-up and "logged by" | Front desk, Admin | FD7, FD8, A2 | §02, §12 |
| F-04 | Owner appointments: availability, booking from enquiry, reschedule/cancel, arrived/no-show, outcome | Front desk, Admin | FD30, FD22, FD29, SA16, SA17 | §06, §12 |
| F-05 | Parent questionnaire: typed from paper or by one-time link; report upload; consent | Front desk, Public web, Admin | FD38, S32, A32, A29 | §07, §12 |
| F-06 | Admissions: pre-filled from questionnaire, admission number, parent login, status | Admin | A3, SA18, A4, A8, A9 | §06, §13 |
| F-07 | Students list, Student 360 (no fees/health), student detail | Front desk, Admin | FD6, FD31, A10, A21 | §12, §13 |
| F-08 | Intake and health: checklist, medicines, alerts, access limits, correction requests | Admin, Therapist, Parent | A33, T21, S33 | §18 |
| F-09 | Therapy types and assignment of therapy + therapist per child | Admin | A28, A6 | §13 |
| F-10 | Session scheduling with clash check; timetable views | Front desk, Admin, Parent, Therapist | FD32, FD33, FD34, A27, S10, T6 | §12 |
| F-11 | Session attendance with hours; month log; attendance report | Therapist, Parent, Admin | T4, T5, S11, A30 | §11 |
| F-12 | Fee slabs, discounts, monthly fee run, ledger, dues | Admin, Front desk (view), Parent | A13, A7, A14, A19, A21, FD35, FD36, FD14, S3, S4 | §17 |
| F-13 | Online payment via gateway + webhook + nightly re-check | Parent, API | S5, S6, S26, A18, SA4 | §07, §15 |
| F-14 | UPI QR: show QR, upload proof, owner verify/reject, status, notifications | Parent, Admin | S28, S29, S30, S31, SA26, SA27 | §07, §08 |
| F-15 | Offline payments (cash register, cheque, transfer) entered by owner | Admin | A15, FD37 | §08 |
| F-16 | Receipts (numbered PDF), collection report | Parent, Admin | S7, A16, A17, A20 | §08 |
| F-17 | Reminders (push + SMS) and notifications | Parent, Therapist | S9, A24, S31 | §15 |
| F-18 | Dashboard | Admin | SA1 | §13 |
| F-19 | Learn videos: sync, topics, pin/hide, recommend | Parent, Therapist, Admin | S18, S19, S20, S21, T14, T15, SA14, SA15 | §10, §11 |
| F-20 | Staff self-attendance, leave, policy, approvals, reports | Therapist, Admin | T18, T19, T8, T20, SA19, SA20, SA21, SA22 | §11, §13 |
| F-21 | Settings: centre identity, receipt prefix/footer, UPI ID + QR, gateway, YouTube channel | Admin | SA3 | §13 |
| F-22 | Home screens and profiles | Parent, Therapist | S25, S2, T17, T2, T3 | §10, §11 |

## 6. Business rules

| ID | Rule |
|---|---|
| BR-01 | **Monthly fee** = fee of the slab matching the child's hours per day − the child's monthly discount (discount editable by Super Admin only). Raised on the **1st of each month** for every **Active** student; **first month on mid-month admission is pro-rated** (`remaining days / days in month`) with due date on the admission date, and all following months are full slab due on the **1st**. Paused and discharged students are skipped. One fee per student per month (unique). |
| BR-02 | **Fee slabs** run 1 to 6 hours per day in 0.5-hour steps (11 slabs). Default amounts: 1 h ₹11,000 · 1.5 h ₹16,500 · 2 h ₹22,000 · 2.5 h ₹27,000 · 3 h ₹32,000 · 3.5 h ₹37,000 · 4 h ₹42,000 · 4.5 h ₹47,000 · 5 h ₹51,000 (D6, to confirm) · 5.5 h ₹57,000 · 6 h ₹62,000. A slab change takes an effective month; earlier fees never change. |
| BR-03 | **Paid only by a verified source:** gateway webhook (signature-verified), UPI QR proof verified by the super admin, or offline payment entered by the super admin. "Super admin" here includes any admin the owner creates (Full or Fees & reports access). The front desk can never record, verify or edit money (API returns 403). |
| BR-04 | **Fee status** follows the state machine in Blueprint §06: `due → overdue` (day after due date) · `due/overdue → awaiting_verification` (QR proof uploaded) · `awaiting_verification → paid/part_paid` (verified) or back to `due/overdue` (rejected) · `due/overdue → part_paid → paid` (offline part payments) · any unpaid → `paid`. A DB trigger refuses `paid` without a payment row covering the amount. |
| BR-05 | **Part payments** are allowed only for offline payments entered by the owner. Online and QR payments are for the full outstanding balance of one fee (D6). |
| BR-06 | **Excess:** if a second payment arrives for an already settled fee, it is stored as a payment with `excess = true` and shown on the ledger as credit. The owner chooses "Adjust to next fee" (applies credit when the next fee is raised). Refunds are out of scope. |
| BR-07 | **Receipts:** exactly one receipt per payment, numbered `BLS/<FY>/<NNNN>` (FY = Apr–Mar, e.g. `BLS/2026-27/0418`), sequence per FY, never reused, generated in the same DB transaction as the payment. Prefix and footer come from Settings. |
| BR-08 | **UPI QR proof:** screenshot (JPG/PNG/PDF ≤ 10 MB) and a 12-digit UTR are required. A UTR can be used once across all proofs and payments. The fee shows "Pending verification" and is excluded from overdue counts and reminders while pending. Only the super admin or an admin the owner created (either access level) verifies or rejects; reject needs a reason shown to the parent. |
| BR-09 | **Offline payment entry:** mode (Cash, Cheque, Bank transfer), amount, date received, fee/month, register reference (page + line, e.g. "Pg 42 · #3"), collected by (front desk user). Register reference is unique; cheque/transfer need a reference number. |
| BR-10 | **Owner appointments (OPD & PTM):** only Ms Maninder Kaur's calendar is bookable. **OPD** slots can be booked by Front Desk, Super Admin, or directly by a **Guest user** (`P-29`). **PTM** slots can be booked by Front Desk, Super Admin, or directly by a **Registered parent** (`P-30`). Super Admin **My Availability (`A-23`)** stores separate dynamic **OPD** and **PTM** days, start/end times (9 AM–6 PM default), and slot durations, while **Holiday Calendar (`A-32`)** blocks closed dates — forming the single source of truth across all surfaces. One appointment per slot (DB unique on start time). |
| BR-11 | **Questionnaire link:** random 32-byte token, single use, valid 7 days, bound to one enquiry. Submitting requires the declaration tick. A typed (paper) questionnaire needs the receptionist to confirm the parent signed the paper declaration. |
| BR-12 | **Consent:** no intake/health data is stored without a consent record (who, when, method link/paper, declaration text version). |
| BR-13 | **Health data access:** visible to the super admin, admins with Full access, the parent (own child) and therapists assigned to the child. Front desk can write it once (paper entry) but never read it back. Every read of a health record is written to `audit_log`. Alert conditions: Fits, Seizures, Food Allergy. |
| BR-14 | **Aadhaar:** only the last 4 digits of child, father and mother Aadhaar are stored (D4). Full numbers are never accepted by the API (validation rejects >4 digits). |
| BR-15 | **One child per parent login:** a parent mobile can hold only one student in version 1. |
| BR-16 | **Admission number:** `BLS-<YYYY>-<NNN>` (year of admission, sequence per year). |
| BR-17 | **Timetable clash:** a therapist cannot have overlapping slots on the same weekday within overlapping validity dates; a child cannot have overlapping slots either. Enforced in the service (409) and by an exclusion constraint. Changes apply from a chosen date (`valid_from`); old slots end the day before. |
| BR-18 | **Attendance:** therapist marks only their own sessions, only for today; can edit the same day; after the day, only the super admin can edit (audit-logged). Hours in 0.5 steps, 0 for absent/cancelled. Plan hours for a month = working days (Mon–Sat) × hours per day. |
| BR-19 | **Staff attendance:** one check-in and one check-out per day using server time; Late if check-in is after `late_after` (default 09:45). |
| BR-20 | **Leave:** types, days per year, notice and carry-forward come from the leave policy (year Apr–Mar). Defaults: Casual 12 (1 day notice), Sick 8 (same day before 9 am), Earned 10 (7 days notice, carry up to 5). Balance = allowed − approved days this year. Requests beyond balance or breaking notice are refused. |
| BR-21 | **Reminders:** fee reminder 3 days before due, on the due date, and every 7 days while overdue; push + SMS; stop when paid or pending verification. |
| BR-22 | **Money in paise** (integer) everywhere in DB and API; display ₹ with Indian grouping (₹1,29,999). Times stored UTC, shown IST. Dates shown as 12 Mar 2026. |
| BR-23 | **Video sync:** synced via YouTube Data API v3 (`channels.list` → `playlistItems.list` → `videos.list` + `playlists.list` + `UUSH` Shorts playlist) and grouped into **Videos**, **Shorts**, **Playlists**, and **Courses**; played strictly inside the app (`P-19`, `T-17`) with no external YouTube redirect. |
| BR-24 | **Guest users:** parents without an admitted child can sign up with name + 10-digit mobile (`P-27`) to browse **Learn**, submit an admission enquiry, and optionally book a free OPD slot (`P-29`). All guest sign-ups appear in the **Guest Users Master (`FD-24`, `A-34`)** with live conversion status (`Browsing` → `Enquired` → `Admitted`). |

## 7. Locked decisions

| ID | Decision |
|---|---|
| LD-01 | Surfaces: Parent app and Therapist app (React Native bare CLI, Android + iOS), Front desk panel and Super admin panel (React + Vite SPAs), public questionnaire page (small React + Vite page), Express API. |
| LD-02 | Auth: mobile (apps) or mobile/email (panels) + password. No OTP, no self sign-up. Accounts are created by the super admin (staff) or by admission (parents); temporary password by SMS; forced change at first login. JWT access 15 min + refresh 30 days (rotating). |
| LD-03 | Hosting Tier 1 (CKR standard): shared Postgres (Supabase `db` container used as plain Postgres) on CKR's office server, schema `blessings`, role `blessings_user`. Express owns auth, files, jobs. **Not used:** Supabase Auth, PostgREST, Realtime, Storage, `supabase-js`, RLS. Hosting choice is still open as D9; code must not depend on the tier. |
| LD-04 | Files: Cloudflare R2, one private bucket per client (`blessings-prod`, `blessings-staging`), presigned PUT/GET URLs from Express (10-minute expiry). |
| LD-05 | Payments: gateway adapter (`PaymentProvider`) with Razorpay implemented first; Cashfree as a second adapter only if D2 chooses it. Server-side orders, webhook-verified, money settles to the centre's merchant account. |
| LD-06 | Appointments exist only for new families with the owner; booked by the front desk. Parents cannot book. Therapists have no parent meetings. |
| LD-07 | Front desk fees are view-only. Cash goes into the physical register and only the super admin enters it. **Clarification over prototype v1.5:** the prototype's pre-filled "cash register lines … To enter" queue on Enter cash and on the front desk ledger is illustrative only; in version 1 there is no front desk pre-entry. The owner enters each line directly from the register (BR-09); the front desk ledger shows only entered payments. |
| LD-08 | One domain with sub-paths (D9 decides the domain; default `blessings.ckrtechnologies.in`): `/` public, `/q/:token` questionnaire, `/admin`, `/frontdesk`, `/api`, `/prototype`. |
| LD-09 | App shell: Splash yes. **Onboarding slides skipped** — parents and therapists are given accounts and shown the app in person at the centre; there is no self sign-up. Settings/Profile present in both apps. |
| LD-10 | Notifications: Firebase Cloud Messaging push + SMS (DLT templates, D8). No WhatsApp or email in version 1. |
| LD-11 | Prototype v1.5 is the visual and flow reference. Its data is mock. Where the prototype and this PRD differ, this PRD wins (see LD-07). |
| LD-12 | Language: English only in version 1. Currency INR only. |
| LD-13 | Apps require a network connection; no offline queueing in version 1 (screens show the offline state). |

## 8. Open decisions and build defaults

Build with the default and keep it configurable; replace when the client answers.

| ID | Decision | Default to build with | Where configured |
|---|---|---|---|
| D1 | Owner's name (Maninder Kaur or Manpreet) | "Ms Maninder Kaur" | Settings → owner_name |
| D2 | Gateway: Razorpay or Cashfree | Razorpay adapter | Settings + `.env` |
| D3 | Centre UPI ID / bank QR; verifier | Placeholder UPI ID, verify = super admin (+ Full admin) | Settings |
| D4 | Aadhaar storage | Last 4 digits only | Code rule (BR-14) |
| D5 | Health data access | Owner, Full admin, assigned therapists, own parent | Code rule (BR-13) |
| D6 | Fee rules (5 h amount, due day, admission/late fee, part payments online) | ₹51,000; due 10th; no admission/late fee; online = full balance | Fee slabs + Settings |
| D7 | Owner availability and consultation fee | Mon, Wed, Fri · 30 min · 11:00–12:30 and 16:00–17:30 · no fee | Owner availability |
| D8 | SMS provider and DLT templates | Adapter `SmsProvider`; console driver in dev | `.env` |
| D9 | Hosting and domain | CKR server, `blessings.ckrtechnologies.in` | `DEPLOYMENT.md` |
| D10 | Leave policy, late time, check-in method, GST on receipts | BR-20 defaults; 09:45; plain button; no GST line | Leave policy + Settings |

## 9. User stories and acceptance criteria

97 stories (all P1), 164 acceptance criteria. Story IDs match `USER-STORIES.md`. Each AC is a test case in `TEST-CASES.md` (`TC-<story>-<n>`). "Test" shows the primary automation layer: **api** = Jest + Supertest in CI, **maestro** = end-to-end money/flow test (Maestro for apps, Playwright for web), **manual** = manual check.

### 9.1 Parent app

**S1** · Common · P1 · Screens: P-01, P-02 · Test: api  
As a parent, I want to log in with my mobile number and password so that only I can see my child's account.

- AC-1: Given a parent account exists, when the parent enters the registered mobile number and correct password, then the Home screen opens for their child.
- AC-2: Given a wrong password, when the parent taps Log in, then "Mobile number or password is incorrect" shows under the form and no session is created.
- AC-3: Given 5 failed attempts in 15 minutes, when the parent tries again, then login is blocked for 15 minutes with that message shown.
- AC-4: Given a valid session, when the app is reopened, then the Splash screen routes straight to Home without asking for the password.

**S14** · Common · P1 · Screens: P-03, P-14 · Test: api  
As a parent, I want to change my password after first login so that my account stays secure.

- AC-1: Given a parent logs in with the temporary password sent by SMS, when login succeeds, then Set New Password opens and Home cannot be reached until a new password is saved.
- AC-2: Given the new password has fewer than 8 characters or does not match the confirmation, when Save is tapped, then the field shows the error and nothing is saved.
- AC-3: Given a logged-in parent, when they change their password from the drawer with the correct current password, then the change is confirmed and other sessions are signed out.

**S25** · Common · P1 · Screens: P-04 · Test: manual  
As a parent, I want a home screen showing my child's fee due, today's sessions and newest videos so that I see what needs attention at a glance.

- AC-1: Given a fee is due, when Home opens, then a card shows the total due in ₹ with the due date and a Pay now button.
- AC-2: Given no fee is due, when Home opens, then the fee card shows "All fees paid" and no Pay button.
- AC-3: Given sessions are scheduled today, then Home lists them with time, therapy and therapist; given none, it shows "No sessions today".
- AC-4: Given new videos were synced, then Home shows the newest Learn videos in a row that opens the player.

**S32** · Enquiries · P1 · Screens: P-26 · Test: maestro  
As a parent, I want to fill the centre's General Questionnaire for Parents from a link sent by the front desk (child details, health checklist, medicines, parents' details, declaration and diagnosis report) before my meeting so that I don't have to fill a paper form at the centre.

- AC-1: Given the front desk sent a questionnaire link, when the parent opens it within 7 days, then the questionnaire opens without login, showing the centre name and the child's name pre-filled.
- AC-2: Given the declaration box is not ticked, when Submit is tapped, then submission is blocked with "Please tick the declaration".
- AC-3: Given all required fields are filled and the declaration is ticked, when Submit is tapped, then a thank-you screen shows the meeting date and time, and the enquiry's questionnaire status becomes "Filled · link".
- AC-4: Given the link was already used or is older than 7 days, when it is opened, then a "This link has expired" page shows the centre's phone numbers.

**S2** · Students · P1 · Screens: P-13 · Test: manual  
As a parent, I want to see my child's profile and admission details so that I know the centre has correct information.

- AC-1: Given a logged-in parent, when Child profile opens, then it shows the child's name, admission number, age, therapy types with therapists, hours per day and date of joining.

**S33** · Students · P1 · Screens: P-13 · Test: manual  
As a parent, I want to see my child's intake and health details (conditions, medicines, allergies) and ask the centre to correct anything wrong so that therapists work with correct information.

- AC-1: Given the child has an intake record, when Child profile opens, then it shows diagnosis, weight and height, the "yes" issues, medicines and any health alerts.
- AC-2: Given the parent taps Request a correction and sends a note, then the note reaches the super admin and the parent sees "Correction request sent".

**S10** · Sessions · P1 · Screens: P-22 · Test: manual  
As a parent, I want to see my child's weekly session schedule (set by the centre's front desk) and the therapist for each session so that I can plan our visits.

- AC-1: Given the front desk has scheduled slots, when Sessions opens, then the week shows each day's sessions with time, therapy, therapist and room.
- AC-2: Given the timetable changes from a date, when Sessions is opened after that date, then the new slots are shown.

**S11** · Sessions · P1 · Screens: P-12 · Test: manual  
As a parent, I want to see my child's daily attendance and a monthly summary of hours attended against plan hours so that I can match it with the fee billed.

- AC-1: Given therapists have marked sessions, when Attendance opens, then each day shows Attended, Absent or Cancelled with hours.
- AC-2: Given a month is selected, then a summary shows hours attended against plan hours (working days × hours per day) for that month.

**S3** · Fees · P1 · Screens: P-05 · Test: manual  
As a parent, I want to see my child's fee plan (hours per day and monthly fee) so that I know what I am paying for.

- AC-1: Given a child on a fee slab, when Fees opens, then it shows hours per day, slab fee, discount and the net monthly fee.

**S4** · Fees · P1 · Screens: P-05 · Test: manual  
As a parent, I want to see pending fees with due dates and choose how to pay (online or by QR) so that I can pay on time.

- AC-1: Given unpaid fees exist, when Fees opens, then each shows month, amount, due date and status (Due, Overdue, Part paid, Pending verification).
- AC-2: Given a fee is due, then two actions are shown: Pay online and Pay by QR.
- AC-3: Given a fee is pending QR verification, then no Pay buttons show for that fee and the status reads "Pending verification".

**S9** · Fees · P1 · Screens: P-23 · Test: api  
As a parent, I want a reminder before every fee due date, and again if it becomes overdue, so that I don't miss a payment.

- AC-1: Given a fee due on the 10th, when the reminder job runs 3 days before and on the due date, then the parent receives a push notification and an SMS with the amount.
- AC-2: Given the fee is still unpaid after the due date, then an overdue reminder is sent every 7 days until it is paid.
- AC-3: Given the fee is paid, then no further reminders are sent for it.

**S5** · Fees · P1 · Screens: P-06, P-07 · Test: maestro  
As a parent, I want to pay online by UPI, card or net banking through the payment gateway, with the money going straight to the centre's account, so that I don't have to visit the centre to pay.

- AC-1: Given a due fee, when the parent taps Pay online, then a gateway checkout opens for the exact amount set by the server (the app never sends an amount).
- AC-2: Given the gateway confirms the payment and the webhook is verified, then the fee shows Paid within 1 minute and Payment Successful shows the receipt number.
- AC-3: Given the payment succeeds, then the money is settled to the centre's own merchant account (no CKR account in the flow).

**S6** · Fees · P1 · Screens: P-07, P-11 · Test: maestro  
As a parent, I want a receipt immediately after paying online so that I have proof of payment.

- AC-1: Given an online payment is captured, then a numbered receipt (BLS/2026-27/NNNN) is created and can be opened as a PDF from Payment Successful.

**S28** · Fees · P1 · Screens: P-24 · Test: manual  
As a parent, I want to see the centre's UPI QR code and UPI ID with the amount due, so that I can pay from any UPI app.

- AC-1: Given a due fee, when Pay by QR opens, then the centre's UPI QR code is shown with the exact amount, the payee name and the UPI ID.
- AC-2: Given the parent taps the UPI ID, then it is copied and "UPI ID copied" shows.

**S29** · Fees · P1 · Screens: P-24 · Test: api  
As a parent, I want to upload a screenshot or photo of my QR payment with the UTR / reference number, amount and date so that the centre can verify it.

- AC-1: Given no screenshot is attached, when Submit for verification is tapped, then "Add the payment screenshot" shows and nothing is sent.
- AC-2: Given the UTR is not 12 digits, then "UTR / reference number has 12 digits" shows.
- AC-3: Given a UTR already used on another payment, when submitted, then the server refuses it with "This UTR has already been used".
- AC-4: Given a valid screenshot and UTR, when submitted, then the fee status becomes "Pending verification" and the QR status screen opens.

**S30** · Fees · P1 · Screens: P-25 · Test: manual  
As a parent, I want to see whether my QR payment is pending verification, verified or rejected (with the reason), and upload again if rejected, so that I know it has been accepted.

- AC-1: Given QR proofs were uploaded, when QR payments opens, then each shows month, amount, UTR, upload time and status (Pending, Verified, Rejected).
- AC-2: Given a proof was rejected, then the reason is shown with an Upload again button that opens Pay by QR for the same fee.

**S31** · Fees · P1 · Screens: P-23, P-25 · Test: api  
As a parent, I want a notification when my QR payment is verified or rejected so that I don't have to keep checking.

- AC-1: Given the super admin verifies or rejects a proof, then the parent gets a push notification within 1 minute saying which, with the reason when rejected.

**S7** · Fees · P1 · Screens: P-10, P-11 · Test: manual  
As a parent, I want to view and download all my receipts, including cash paid at the centre and verified QR payments, so that I can keep records or claim reimbursement.

- AC-1: Given payments in any mode, when Receipts opens, then every receipt is listed with number, date, month, amount and mode (Online, UPI QR, Cash, Cheque, Transfer).
- AC-2: Given the parent opens a receipt, then the PDF can be viewed and shared or downloaded.

**S26** · Fees · P1 · Screens: P-08, P-09 · Test: maestro  
As a parent, I want a clear message when an online payment fails or is pending so that I don't pay twice.

- AC-1: Given the gateway reports a failure, then Payment Failed shows the reason, the fee stays Due and a Try again button is shown.
- AC-2: Given the gateway reports pending, then Payment Pending says "Do not pay again" and the status updates when the webhook or nightly re-check confirms.

**S18** · Learn · P1 · Screens: P-18 · Test: manual  
As a parent, I want a Learn section that shows the latest videos from the Blessings YouTube channel automatically so that I never miss new guidance.

- AC-1: Given the video sync has run, when Learn opens, then the latest channel videos appear newest first, with pinned videos at the top and hidden videos excluded.

**S19** · Learn · P1 · Screens: P-18 · Test: manual  
As a parent, I want to filter videos by topic and search them so that I find what is relevant.

- AC-1: Given topic chips and a search box, when a topic is chosen or text is typed, then the list shows only matching videos; with no match, "No videos found" shows.

**S20** · Learn · P1 · Screens: P-18 · Test: manual  
As a parent, I want to see videos the centre or my child's therapist has recommended for my child so that I can practise the right activities at home.

- AC-1: Given the centre or a therapist recommended videos for the child, then a "Recommended for <child>" row shows them with who recommended each.

**S21** · Learn · P1 · Screens: P-19 · Test: manual  
As a parent, I want to watch the videos inside the app so that I don't have to switch to another app.

- AC-1: Given a video is tapped, then it plays inside the app (YouTube player) with title and description, without opening another app.

### 9.2 Therapist app

**T1** · Common · P1 · Screens: T-01, T-02 · Test: api  
As a therapist, I want to log in with my mobile number and password so that I only see my own students.

- AC-1: Given a therapist account is active, when the therapist logs in with mobile and password, then Today opens.
- AC-2: Given the account is deactivated, when login is attempted, then "Your account is inactive. Contact the centre" shows.

**T9** · Common · P1 · Screens: T-03, T-10 · Test: api  
As a therapist, I want to change my password after first login so that my account stays secure.

- AC-1: Given a first login with the temporary password, then Set New Password must be completed before Today opens.
- AC-2: Given the correct current password, when a new password is saved from Profile, then the change is confirmed.

**T17** · Common · P1 · Screens: T-09 · Test: manual  
As a therapist, I want to see my profile details and log out so that I can manage my account.

- AC-1: Given a logged-in therapist, when Profile opens, then it shows name, mobile, speciality and app version, and Log out ends the session after confirmation.

**T2** · Students · P1 · Screens: T-04 · Test: api  
As a therapist, I want to see the list of children assigned to me so that I know whom I am working with.

- AC-1: Given children are assigned to the therapist, when Students opens, then only those children are listed; another therapist's children are never returned by the API.

**T3** · Students · P1 · Screens: T-04, T-05 · Test: manual  
As a therapist, I want to see each child's therapy type and plan hours so that I deliver the right number of hours.

- AC-1: Given a child in the list, then each row shows the therapy types assigned to this therapist and the child's hours per day.

**T21** · Students · P1 · Screens: T-05, T-14 · Test: api  
As a therapist, I want to see each of my children's intake and health details, with alerts for seizures or fits, allergies and current medicines shown on the student and session screens, so that I can keep the child safe during sessions.

- AC-1: Given a child with Fits, Seizures or Food Allergy marked Yes, then a red health alert shows on the child's row in Today and at the top of Student detail.
- AC-2: Given a child assigned to the therapist, when Student detail opens, then diagnosis, "yes" issues, medicines and the diagnosis report are shown.
- AC-3: Given a child not assigned to the therapist, when their health record is requested, then the API returns 403.

**T6** · Sessions · P1 · Screens: T-14 · Test: manual  
As a therapist, I want to see today's sessions from the timetable scheduled by the front desk so that I can plan my day.

- AC-1: Given the timetable has sessions for today, when Today opens, then sessions are listed in time order with child, therapy and room; given none, "No sessions today" shows.

**T4** · Sessions · P1 · Screens: T-06 · Test: api  
As a therapist, I want to mark each session as attended, absent or cancelled with its hours so that the centre and the parent have an accurate record.

- AC-1: Given a session today, when the therapist marks Attended, then hours default to the slot length and can be changed in 0.5-hour steps before saving.
- AC-2: Given Absent or Cancelled is chosen, then hours are saved as 0.
- AC-3: Given a session already marked, when it is opened again the same day, then the mark can be edited; after the day ends it is read-only for the therapist.

**T5** · Sessions · P1 · Screens: T-07 · Test: manual  
As a therapist, I want to see the sessions and hours I have marked this month so that I can check my own records.

- AC-1: Given marked sessions this month, when My log opens, then it lists each day with sessions and hours, and the month total.

**T14** · Learn · P1 · Screens: T-16 · Test: manual  
As a therapist, I want to watch the Blessings YouTube videos in the app, with topic filter and search, so that I can use them in my work.

- AC-1: Given synced videos, when Learn opens, then videos can be filtered by topic and searched, and play inside the app.

**T15** · Learn · P1 · Screens: T-16 · Test: api  
As a therapist, I want to recommend a video to a child's parent as a home activity so that practice continues at home.

- AC-1: Given a video, when the therapist taps Recommend and picks one of their children, then the recommendation is saved and the parent sees it in Learn with a push notification.

**T18** · Staff · P1 · Screens: T-14 · Test: api  
As a therapist, I want to check in when I arrive and check out when I leave, with the time saved automatically, so that my own attendance is recorded.

- AC-1: Given the therapist has not checked in today, when Check in is tapped, then the server time is saved and shown; after the policy late time it is marked Late.
- AC-2: Given checked in, when Check out is tapped, then the check-out time and total hours are saved; a second check-in the same day is not allowed.

**T19** · Staff · P1 · Screens: T-15 · Test: manual  
As a therapist, I want to see my own attendance for the month (present, absent, on leave, hours) so that I can check my record.

- AC-1: Given a month, when My attendance opens, then each day shows Present, Late, Absent or On leave with check-in and check-out times, and monthly totals.

**T8** · Staff · P1 · Screens: T-08 · Test: api  
As a therapist, I want to apply for leave with dates, leave type and a reason, and see whether it is pending, approved or rejected, so that the centre can plan around my absence.

- AC-1: Given leave types from the policy, when the therapist submits dates, type and reason, then a request is created as Pending and the owner is notified.
- AC-2: Given the requested days exceed the balance or break the notice rule, then the form shows the error and does not submit.
- AC-3: Given the owner decides, then the request shows Approved or Rejected with the note, and the therapist gets a push notification.

**T20** · Staff · P1 · Screens: T-08 · Test: manual  
As a therapist, I want to see my leave balance for each leave type as per the centre's leave policy so that I know how many days I have left.

- AC-1: Given a leave policy, then the Leave screen shows remaining days per leave type for the current year (allowed − approved).

### 9.3 Front desk panel

**FD1** · Common · P1 · Screens: FD-01 · Test: api  
As a receptionist, I want to log in to the Front Desk Panel with my own account so that my work is recorded under my name.

- AC-1: Given a front desk account, when it logs in, then the panel opens on Enquiries with only front desk menus visible.
- AC-2: Given a therapist or parent account, when it tries to log in to the panel, then access is refused.

**FD21** · Common · P1 · Screens: FD-01 · Test: api  
As a receptionist, I want to change my password after first login so that my account stays secure.

- AC-1: Given a first login with a temporary password, then a Set new password form must be completed before any panel page opens.

**FD6** · Common · P1 · Screens: FD-02 · Test: manual  
As a receptionist, I want to search any child or parent by name, mobile number or admission number so that I can help them quickly.

- AC-1: Given the search box, when a name, mobile number or admission number is typed, then matching children and parents appear as they type (minimum 2 characters).

**FD7** · Enquiries · P1 · Screens: FD-03 · Test: api  
As a receptionist, I want to log every call or walk-in enquiry with the parent's and child's details, age, concern and source so that no new family is missed.

- AC-1: Given the New enquiry form, when child name, age, parent name and mobile are filled, then Save creates an enquiry with status New, source, concern and "logged by" the receptionist.
- AC-2: Given a required field is missing or the mobile is not 10 digits, then Save is blocked with the field error.
- AC-3: Given a mobile number that already has an open enquiry, then a warning shows the existing enquiry before saving.

**FD38** · Enquiries · P1 · Screens: FD-12 · Test: maestro  
As a receptionist, I want to fill the General Questionnaire for Parents on screen from the paper copy, or send it to the parent as a link, and attach the diagnosis report, so that the owner has the child's details before the meeting.

- AC-1: Given an enquiry, when the receptionist chooses Type from the paper form, fills it and ticks the declaration, then the questionnaire is saved with consent method "paper" and status "Filled · paper".
- AC-2: Given Send link to parent, when Send link is tapped, then an SMS with a one-time link (valid 7 days) goes to the parent and the status becomes "Link sent".
- AC-3: Given the questionnaire is saved, then the receptionist can no longer open its health details (status only).
- AC-4: Given a diagnosis report up to 10 MB (PDF or image), then it is attached; larger files are refused with a message.

**FD8** · Enquiries · P1 · Screens: FD-03 · Test: manual  
As a receptionist, I want to see all enquiries with a follow-up date and update their status (follow-up, appointment booked, not interested) so that every family gets a reply.

- AC-1: Given enquiries exist, then the list can be filtered by To follow up, Appointment booked and All, and searched by child, parent or phone.
- AC-2: Given an open enquiry, when it is marked Follow-up (with a date) or Not interested, then the status and follow-up date update.

**FD31** · Students · P1 · Screens: FD-04 · Test: api  
As a receptionist, I want a Student 360 view of each child (profile, parents, therapy plan, schedule, attendance and hours, enquiry and appointment history, and status from enquiry to active, paused or left), without fee or health details, so that I can answer any everyday question.

- AC-1: Given a student, when Student 360 opens, then it shows overview, schedule, attendance and hours, and the lifecycle (enquiry → appointment → admitted → active/paused/left).
- AC-2: Given the front desk role, then the API response for Student 360 contains no fee amounts and no health fields.

**FD32** · Sessions · P1 · Screens: FD-09 · Test: api  
As a receptionist, I want to schedule a child's therapy sessions by choosing the therapy, therapist, days and time slot, with a warning if the therapist is already booked, so that each child has a fixed timetable.

- AC-1: Given a child, therapy, therapist, days and start time, when the slot does not overlap any of the therapist's slots, then Save creates the weekly slots and they appear in the therapist and parent apps.
- AC-2: Given the slot overlaps, then the clash message names the other child and time and Save is disabled; the API also returns 409 if called directly.

**FD33** · Sessions · P1 · Screens: FD-09 · Test: api  
As a receptionist, I want to change or cancel a child's session slots from a given date so that the timetable stays up to date.

- AC-1: Given an existing slot, when it is changed or cancelled from a chosen date, then earlier dates keep the old slot and later dates show the change.

**FD34** · Sessions · P1 · Screens: FD-09 · Test: manual  
As a receptionist, I want a daily and weekly session board by therapist so that I can see free slots before booking.

- AC-1: Given a weekday, when the session board opens, then each therapist's sessions for that day are shown with booked hours and free time.

**FD35** · Fees · P1 · Screens: FD-10 · Test: manual  
As a receptionist, I want to see the fee structure (fee slabs by hours) so that I can answer fee questions from new parents.

- AC-1: Given fee slabs are set, when Fee structure opens, then all slabs are listed read-only with a "View only" label.

**FD36** · Fees · P1 · Screens: FD-11 · Test: api  
As a receptionist, I want to see a child's fee ledger (raised, paid by mode, balance) in read-only form so that I can tell a parent what is due.

- AC-1: Given a child, when Fee ledger opens, then fees raised, payments by mode and balance are shown read-only; cash payments show their register reference and receipt number.
- AC-2: Given the front desk role, when any payment-recording endpoint is called, then the API returns 403.

**FD14** · Fees · P1 · Screens: FD-06 · Test: manual  
As a receptionist, I want to see the list of due and overdue fees in read-only form so that I know whom to remind.

- AC-1: Given unpaid fees, when Dues opens, then children with dues are listed with amount, status and days overdue, filterable by Due and Overdue, with no payment actions.

**FD37** · Fees · P1 · Screens: FD-11 · Test: manual  
As a receptionist, I want to accept cash at the counter and note it in the physical cash register for the super admin, without recording it in the system myself, so that only the admin enters money.

- AC-1: Given cash is accepted at the counter and written in the register, when the super admin enters that line, then the child's ledger shows that cash payment with its register reference and receipt number; until then nothing is shown in the system.

**FD30** · Appointments · P1 · Screens: FD-03 · Test: api  
As a receptionist, I want to book an enquiry onto Ms Maninder Kaur's calendar by choosing a free slot, in the same step as logging the enquiry, so that new parents can meet the owner.

- AC-1: Given the owner's availability, when booking from an enquiry, then only free slots on the owner's available days are offered; booked and blocked slots are hidden.
- AC-2: Given a slot is booked, then the enquiry status becomes Appointment booked and the parent gets an SMS with the date and time.
- AC-3: Given two users book the same slot at the same moment, then only the first succeeds and the second gets "This slot was just taken".

**FD22** · Appointments · P1 · Screens: FD-07 · Test: manual  
As a receptionist, I want to see the owner's appointment calendar by day and week so that bookings never clash.

- AC-1: Given owner appointments, when the calendar opens, then the week view shows each day's appointments with time, child and status, and days the owner is unavailable are marked.

**FD29** · Appointments · P1 · Screens: FD-07 · Test: api  
As a receptionist, I want to reschedule or cancel an owner appointment and mark the parent as arrived or no-show so that the owner's calendar stays correct.

- AC-1: Given a booked appointment, when Reschedule picks a new free slot, then the appointment moves and the parent gets an SMS.
- AC-2: Given a booked appointment, when Cancel, Arrived or No-show is chosen, then the status updates and a cancelled slot becomes free again.

### 9.4 Super admin panel

**A1** · Common · P1 · Screens: A-01, A-17 · Test: api  
As the super admin, I want to log in to the Super Admin Panel with full access to every module so that I can run the whole centre.

- AC-1: Given the owner account, when it logs in, then the Dashboard opens with every module in the sidebar.
- AC-2: Given the access token expires and refresh fails, then Session Expired shows and the user returns to login without losing the page they were on.

**SA1** · Common · P1 · Screens: A-02 · Test: manual  
As the super admin, I want a dashboard of today's and this month's collections, pending dues, QR payments awaiting verification, active students and today's enquiry appointments so that I know the centre's position at a glance.

- AC-1: Given today's data, when the Dashboard opens, then it shows collections today and this month (by mode), pending dues, QR proofs waiting with total, today's offline (cash/cheque/transfer) entries with total, active students and today's appointments.

**SA2** · Common · P1 · Screens: A-15 · Test: api  
As the super admin, I want to add, edit and deactivate users of every type (therapists, front desk staff and admins) and create their logins so that only current staff can log in.

- AC-1: Given Add user with role Admin, Front desk or Therapist and a 10-digit mobile, then the login is created with a temporary password sent by SMS.
- AC-2: Given a user is deactivated, then their next request is refused and they cannot log in; their past records stay.

**SA8** · Common · P1 · Screens: A-15 · Test: api  
As the super admin, I want each role to see only its own modules, with the front desk limited to read-only fee screens and no way to record payments, so that money controls stay with me.

- AC-1: Given each role, then the API enforces the access matrix in AUTH-MATRIX.md on every endpoint, not only by hiding menus.
- AC-2: Given the front desk role, then no endpoint that records, verifies or edits money accepts its token (403).

**A31** · Common · P1 · Screens: A-15, A-06 · Test: api  
As the super admin, I want to reset any parent's, therapist's, front desk or admin user's password so that anyone who forgets it can log in again.

- AC-1: Given any user, when Reset password is chosen, then a new temporary password is sent by SMS and the user must change it at next login.

**SA3** · Common · P1 · Screens: A-16 · Test: manual  
As the super admin, I want to set the centre name, logo, address, receipt prefix, footer and UPI QR code / UPI ID so that receipts, apps and QR payments carry the centre's identity.

- AC-1: Given Settings, when the centre name, logo, address, receipt prefix, footer, UPI ID and QR image are saved, then new receipts and the parent app QR screen use them.

**A2** · Enquiries · P1 · Screens: A-03 · Test: manual  
As the super admin, I want to see every enquiry logged by the front desk, with who logged it, its status and follow-up date, so that I know how many new families are coming in.

- AC-1: Given enquiries from any user, when Enquiries opens, then each shows child, parent, concern, source, logged by, date, status and questionnaire status, filterable by status.

**A32** · Enquiries · P1 · Screens: A-19 · Test: api  
As the super admin, I want to read the filled questionnaire and diagnosis report from each enquiry before the appointment so that I am prepared for the family.

- AC-1: Given an enquiry with a filled questionnaire, when the owner opens it, then all questionnaire sections, the report and the consent record are shown.
- AC-2: Given the owner opens a questionnaire, then the read is written to the audit log.

**A3** · Enquiries · P1 · Screens: A-03, A-04 · Test: maestro  
As the super admin, I want to convert an enquiry into a student in one click, with the child's and parents' details already filled in from the questionnaire, so that nothing is typed twice.

- AC-1: Given an enquiry marked Joined, when Convert is chosen, then Add student opens with child, issues, medicines, father, mother and consent pre-filled from the questionnaire.
- AC-2: Given the admission is saved, then the enquiry status becomes Converted and links to the new student.

**A29** · Students · P1 · Screens: A-04, A-06 · Test: api  
As the super admin, I want the parent's declaration and consent (name, date, time and how it was given: link or paper) to be saved with the child's record so that the centre has proof of consent for storing the child's details.

- AC-1: Given a questionnaire saved by link or paper, then a consent record stores who gave it, date, time, method and the declaration text version.
- AC-2: Given no consent record, then the API refuses to save health fields for that child.

**A33** · Students · P1 · Screens: A-06 · Test: api  
As the super admin, I want each child's intake and health details (conditions checklist, medicines, diagnosis, report) on the student record, visible only to me and the child's assigned therapists, so that sensitive information stays private.

- AC-1: Given a student, when the Intake & health tab opens, then the conditions checklist, medicines, diagnosis and report are shown.
- AC-2: Given the admin (limited), front desk or an unassigned therapist role, then health fields are not returned by the API.

**SA18** · Students · P1 · Screens: A-04 · Test: api  
As the super admin, I want to add a child with parent details, from an enquiry or directly, so that the child is registered at the centre.

- AC-1: Given the Add student form, when required fields (child name, date of birth, gender, login mobile, at least one therapy, fee slab) are filled, then the student is created as Active.
- AC-2: Given a required field is missing, then Save is blocked with the field error.

**A4** · Students · P1 · Screens: A-04 · Test: api  
As the super admin, I want each child to get an automatic admission number so that every student has a unique ID.

- AC-1: Given a new student, then an admission number BLS-YYYY-NNN is generated in sequence and never reused.

**A8** · Students · P1 · Screens: A-04 · Test: api  
As the super admin, I want the parent's app login to be created automatically when I add a child so that the parent can start using the app right away.

- AC-1: Given a student is saved, then a parent login is created on the login mobile and a temporary password is sent by SMS; if that mobile already has a parent login, the save is refused (one child per login in version 1).

**A9** · Students · P1 · Screens: A-06 · Test: api  
As the super admin, I want to set a child as active, paused or discharged so that fees are raised only for active children.

- AC-1: Given a student, when status is changed to Paused or Discharged, then no new monthly fee is raised for them from the next cycle; Active resumes fees.

**A10** · Students · P1 · Screens: A-05 · Test: manual  
As the super admin, I want to search and filter children by name, admission number, therapist or status so that I find records quickly.

- AC-1: Given students, then the list can be searched by name or admission number and filtered by therapist and status, with an Excel export.

**A28** · Students · P1 · Screens: A-13 · Test: manual  
As the super admin, I want to manage the list of therapy types the centre offers so that new therapies can be added without a developer.

- AC-1: Given therapy types, when one is added, renamed or deactivated, then it appears or disappears in assignment and scheduling lists; deactivated types stay on past records.

**A6** · Sessions · P1 · Screens: A-04, A-06 · Test: api  
As the super admin, I want to assign one or more therapy types, each with its therapist, to a child so that the front desk can schedule the sessions.

- AC-1: Given a student, when therapies are assigned each with a therapist, then those therapists see the child in their app and the front desk can schedule only those therapy-therapist pairs.

**A27** · Sessions · P1 · Screens: A-25 · Test: api  
As the super admin, I want to see and, if needed, edit the weekly session timetable scheduled by the front desk so that I stay in control of the schedule.

- AC-1: Given the weekly timetable, when the owner edits a slot, then the same clash rule as the front desk applies and the change is logged with who made it.

**A30** · Sessions · P1 · Screens: A-12 · Test: manual  
As the super admin, I want a monthly attendance report per child (hours attended against plan hours, as marked by therapists) so that fee queries are easy to settle.

- AC-1: Given a month, when the attendance report opens, then each child shows hours attended, plan hours and the gap, exportable to Excel.

**A13** · Fees · P1 · Screens: A-07 · Test: api  
As the super admin, I want to manage the fee slabs (1 hr to 6 hrs, in half-hour steps) so that prices can be updated without a developer.

- AC-1: Given fee slabs from 1 to 6 hours in 0.5-hour steps, when a slab fee is changed with an effective month, then fees raised from that month use the new amount; earlier fees are unchanged.

**A7** · Fees · P1 · Screens: A-04, A-06 · Test: api  
As the super admin, I want to assign a fee slab and an optional discount to each child so that the correct fee is charged.

- AC-1: Given a student, when a slab and a monthly discount are set, then the next fee raised = slab fee − discount; the discount cannot exceed the slab fee.

**A14** · Fees · P1 · Screens: A-08 · Test: api  
As the super admin, I want fees to be raised automatically for every active child each billing cycle so that dues are never missed.

- AC-1: Given active students, when the monthly job runs on the 1st at 6:00 am IST, then exactly one fee per active student is raised with due date the 10th (configurable).
- AC-2: Given the job runs twice for the same month, then no duplicate fees are created.

**A18** · Fees · P1 · Screens: A-10 · Test: api  
As the super admin, I want online gateway payments to be marked paid automatically so that I don't have to reconcile them by hand.

- AC-1: Given a verified gateway webhook for payment.captured, then the matching fee becomes Paid (or Part paid), a payment row and a receipt are created, and a repeated webhook creates nothing new.
- AC-2: Given a webhook with a bad signature, then it is rejected with 400 and nothing changes.
- AC-3: Given a missed webhook, when the nightly re-check runs, then captured payments from the last 48 hours are settled.

**SA4** · Fees · P1 · Screens: A-16 · Test: manual  
As the super admin, I want online payments to settle directly into the centre's bank account so that money never passes through a third party.

- AC-1: Given the gateway keys in Settings belong to the centre's merchant account, then every order is created on that account and settles to the centre's bank.

**A15** · Fees · P1 · Screens: A-09 · Test: maestro  
As the super admin, I want to enter cash payments from the front desk's cash register (child, amount, date, register page no.) and other offline payments so that all collections are in one system and the parent sees them in the app.

- AC-1: Given cash register lines, when the owner selects a line and saves with mode, amount, date and register reference, then a payment and receipt are created and the line shows Entered.
- AC-2: Given the amount is less than the balance, then the fee becomes Part paid and the remaining balance stays due.
- AC-3: Given the same register reference is entered twice, then the second save is refused.
- AC-4: Given mode Cheque or Bank transfer, then a reference number is required.

**SA26** · Fees · P1 · Screens: A-18 · Test: manual  
As the super admin, I want a queue of QR payment proofs uploaded by parents (screenshot, UTR, amount, date, child) so that I can check each one against the bank.

- AC-1: Given uploaded QR proofs, when QR verification opens, then pending proofs are listed with child, month, amount, UTR, app, paid-on date and the screenshot.

**SA27** · Fees · P1 · Screens: A-18 · Test: maestro  
As the super admin, I want to verify a QR payment, which marks the fee paid and creates a receipt, or reject it with a reason the parent can see, so that only real payments are counted.

- AC-1: Given a pending proof, when Verify is chosen, then the fee is settled, a receipt is created and the parent is notified.
- AC-2: Given a pending proof, when Reject is chosen, then a reason is required, the fee returns to Due and the parent sees the reason.
- AC-3: Given a proof was already decided, then it cannot be verified or rejected again.

**A16** · Fees · P1 · Screens: A-10 · Test: api  
As the super admin, I want every payment (online, verified QR or cash) to create a numbered receipt so that receipts are consistent and traceable.

- AC-1: Given any payment is recorded (gateway, verified QR, cash, cheque, transfer), then exactly one receipt with the next number in the financial-year series is created; numbers are never reused.

**A17** · Fees · P1 · Screens: A-10 · Test: manual  
As the super admin, I want to see, download or reprint any receipt so that I can give a parent a copy.

- AC-1: Given receipts, then the list can be searched and filtered by mode and date, and any receipt can be viewed, downloaded as PDF or printed.

**A21** · Fees · P1 · Screens: A-06 · Test: manual  
As the super admin, I want to see a child's full fee ledger (raised, paid, balance) so that I can answer parent queries.

- AC-1: Given a student, when the Fees tab opens, then all fees raised, payments by mode with receipt numbers and the running balance are shown.

**A19** · Fees · P1 · Screens: A-08 · Test: manual  
As the super admin, I want a list of pending and overdue fees, showing payments awaiting QR verification separately, so that I follow up with the right parents.

- AC-1: Given unpaid fees, then Dues lists due and overdue amounts, with fees awaiting QR verification in a separate group not counted as overdue.

**A24** · Fees · P1 · Screens: A-08 · Test: api  
As the super admin, I want fee reminders to go to parents before the due date and when overdue so that collections improve.

- AC-1: Given reminder settings, then reminders go 3 days before due, on the due date and every 7 days overdue; the owner can send a manual reminder to one parent from Dues.

**A20** · Fees · P1 · Screens: A-11 · Test: manual  
As the super admin, I want a daily and monthly collection report by payment mode (online, UPI QR, cash, other), exportable to Excel, so that accounts can be closed easily.

- AC-1: Given a date range, when the collection report opens, then totals by mode (Online, UPI QR, Cash, Other) and by day are shown and can be exported to Excel; totals match the receipts.

**SA16** · Appointments · P1 · Screens: A-23 · Test: api  
As the super admin, I want to set my availability for new-parent appointments (days, time slots, slot length, blocked dates) so that the front desk can only book real free slots.

- AC-1: Given availability days, slots, slot length and blocked dates are saved, then the front desk booking only offers those slots; a blocked date offers none.

**SA17** · Appointments · P1 · Screens: A-24 · Test: manual  
As the super admin, I want to see the enquiry appointments booked on my calendar with the parent's and child's details, and mark each as attended, joined or not interested, so that I can prepare and track conversions.

- AC-1: Given appointments on the owner's calendar, then the list shows date, time, child, parent, enquiry source and questionnaire status, and each can be marked Attended, Joined or Not interested.
- AC-2: Given Joined is chosen, then Add student opens pre-filled from that enquiry.

**SA14** · Learn · P1 · Screens: A-22 · Test: api  
As the super admin, I want new videos from the Blessings YouTube channel to appear in the app automatically, and to tag by topic, pin or hide any video, so that parents and therapists see the right content.

- AC-1: Given the channel ID in Settings, when the sync job runs every 6 hours, then new channel videos are added with title, thumbnail and date.
- AC-2: Given the owner tags a topic, pins or hides a video, then both apps reflect it on the next load.

**SA15** · Learn · P1 · Screens: A-22, A-06 · Test: manual  
As the super admin, I want to recommend a video to a specific child's parent as a home activity so that practice continues at home.

- AC-1: Given a video, when the owner recommends it to a child, then the parent sees it under Recommended with "Recommended by the centre".

**SA19** · Staff · P1 · Screens: A-26 · Test: manual  
As the super admin, I want a daily staff attendance board showing who has checked in, who is late and who is absent so that I know who is at the centre.

- AC-1: Given today, when Staff attendance opens, then each therapist shows Checked in (time), Late, Absent or On leave.

**SA20** · Staff · P1 · Screens: A-26 · Test: manual  
As the super admin, I want a monthly staff attendance report with Excel export so that salaries can be worked out correctly.

- AC-1: Given a month, then the staff report shows present, late, absent and leave days and hours per therapist, exportable to Excel.

**SA21** · Staff · P1 · Screens: A-27 · Test: api  
As the super admin, I want to approve or reject leave requests from therapists, with an optional note, so that leave is always my decision.

- AC-1: Given a pending leave request, when the owner approves or rejects with an optional note, then the balance updates on approval and the therapist is notified.

**SA22** · Staff · P1 · Screens: A-28 · Test: api  
As the super admin, I want to set the leave policy (leave types, days allowed per year and rules such as notice needed) so that leave balances are worked out automatically.

- AC-1: Given leave types with days per year, notice days and late-after time are saved, then therapist balances and late marks use the new values from the next request or check-in.


## 10. Non-functional requirements

| Area | Requirement |
|---|---|
| Availability | 99.5% monthly during centre hours (08:00–20:00 IST) |
| Performance | API p95 < 500 ms; app screens interactive < 2 s on 4G; lists paginated (25 per page) |
| Capacity | 300 students, 30 staff, 600 app users without changes |
| Security | HTTPS only; bcrypt (cost 12); JWT; lockout after 5 failed logins / 15 min; rate limits; no card data on CKR servers |
| Privacy | DPDP Act 2023: consent record, least access to health data, audit of health reads, Aadhaar last 4 only, data in India |
| Backups | Nightly `pg_dump -n blessings` + R2 versioning; 30-day retention; RPO 24 h, RTO 4 h; restore tested before go-live |
| Devices | Android 9+ (API 28+), iOS 15+; panels on current Chrome/Edge at ≥ 1280 px and on tablets (≥ 1024 px) |
| Accessibility | Touch targets ≥ 44 px; body text ≥ 15 px in apps; WCAG AA contrast |
| Formats | ₹ with Indian grouping; dates `12 Mar 2026`; times `10:30 am` |

## Sign-off

| | Name | Role | Signature | Date |
|---|---|---|---|---|
| Client | Ms Maninder Kaur | Owner, Blessings — Center for Special Education | | |
| CKR Technologies | Chandan Mallik | Co-Founder & CTO (Delivery Lead) | | |
