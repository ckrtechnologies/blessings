# Blessings — Business Context Brief (Doc −1) v1.1

- **Sources:** client calls with Ms Maninder Kaur (Nov–Dec 2026, notes in chat 01 Dec 2026), fee rate sheet (image), "General Questionnaire for Parents" (paper form), YouTube @BLESSINGSMANINDER, Instagram @blessingskarnal.
- **Status:** v1.0 drafted at scoping; v1.1 updated 11 Dec 2026 with the 01 Dec client call. Items still open are marked `UNKNOWN — ask client` and tracked in PRD §8.

## 1. Business snapshot

- **Name:** Blessings — Center for Special Education · "A Ray of Hope"
- **What:** therapy and special education for children with Autism Spectrum Disorder, ADHD, Learning Disability, Global Developmental Delay, Speech and Language Delay, Cerebral Palsy and Down Syndrome.
- **Where:** 251-R, Model Town, Karnal 132001 (Haryana) · +91 72062 02044 · +91 86070 41609 · blessingskarnal@gmail.com
- **Stage:** running offline.
- **Today's process:** enquiries by phone/walk-in noted informally; the paper questionnaire is filled at the first visit; the owner meets new families; session slots are fixed by hand at the front desk; therapists' hours are tracked manually; fees are collected in cash at the counter and written in a physical cash register handed to the owner; some parents pay by UPI to the centre; parent guidance is shared through the owner's YouTube channel.
- **Problem to solve:** one record per child; fees collected on time with receipts; front desk workload; owner control of money; parents informed without calls.
- **Success in 6 months:** all families and fees in the system; over half of fees paid in the app (target to confirm); same-day attendance marking.

## 2. Business model & money

- **Revenue:** monthly therapy fee by hours per day (assumed hours per day, billed monthly — open question 2).
- **Rate card (client sheet):** 1 h ₹11,000 · 1.5 h ₹16,500 · 2 h ₹22,000 · 2.5 h ₹27,000 · 3 h ₹32,000 · 3.5 h ₹37,000 · 4 h ₹42,000 · 4.5 h ₹47,000 · 5 h ₹51,000 (`UNKNOWN — confirm`, pattern suggests ₹52,000) · 5.5 h ₹57,000 · 6 h ₹62,000.
- **Who sets prices:** owner. Discounts per child at the owner's discretion.
- **Taxes:** `UNKNOWN — is the centre GST-registered?` (receipts show no GST line by default).
- **Payments (client, 01 Dec 2026):** (1) online in the parent app through a gateway; (2) **UPI QR** — parent scans the centre's QR in the app, pays, uploads the screenshot/receipt, the super admin checks it; (3) **cash at the front desk** — written in the physical register, register given to the admin, **admin updates the cash transaction**. The front desk does not log fees in the system; it can see the fee structure, ledger and dues and accept cash.
- **Gateway:** Razorpay or Cashfree — `UNKNOWN`; merchant account in the centre's name.
- **Admission/late fee, part payments online:** `UNKNOWN — ask client`.
- **Refunds:** none in the system for version 1.

## 3. Users & roles

| Role | Who | What they do | Device | Count at launch |
|---|---|---|---|---|
| Owner / super admin | Ms Maninder Kaur (name to confirm: "Manpreet" was also said) | Meets new families, admits, enters cash, verifies QR, fees, staff, users | Laptop/desktop | 1 |
| Admin | Optional delegate created by the owner | Fees & reports or full | Desktop | 0–1 |
| Front desk (receptionist) | 1–2 staff | Enquiries, owner appointments, questionnaire, session scheduling, Student 360, fees view-only | Desktop or tablet (`UNKNOWN`) | 1–2 |
| Therapist | Speech, OT, behaviour, special educator, remedial | Today's sessions, attendance with hours, own attendance, leave, videos | Android/iPhone | 6–10 (assumed) |
| Parent | Parent of a child in therapy | Fees, receipts, schedule, hours, videos | Android/iPhone | up to ~300 (assumed) |

- **Account creation:** owner creates staff logins; parent login created on admission. No self sign-up, no OTP.
- **Approvals:** owner approves leave, admissions, QR payments; owner enters cash.

## 4. Services

- Therapy types: Speech Therapy, Occupational Therapy, Behaviour Therapy, Special Education, Remedial Classes, Sensory Integration (inactive for now).
- A child can have more than one therapy, each with its own therapist; fee depends only on total hours per day.
- Content: Blessings YouTube channel videos (topics Autism, ADHD, Speech, Learning, Parenting).

## 5. Operations

- **Service area:** one centre, Karnal.
- **Timings:** sessions Mon–Sat (assumed 9:30 am – 6 pm); owner meets new families on set days (`UNKNOWN`, default Mon/Wed/Fri, 30-min slots).
- **Enquiry → appointment (client, 01 Dec 2026):** appointments are only for new parents, only with the owner, only her calendar is bookable, booked only by the front desk like an enquiry — the front desk captures parent and child details, creates the appointment, and it shows in the admin panel to the owner.
- **Session scheduling:** done manually by the front desk.
- **Intake:** the centre's paper questionnaire (child info, 16 yes/no issues, ongoing medicines, father/mother details incl. Aadhaar, declaration, diagnosis report).
- **Staff:** therapists check in/out; leave approved by the owner under a leave policy (`UNKNOWN` — types and days; default CL 12, SL 8, EL 10; late after 9:45 am).

## 6. Journeys (as the client tells them)

1. **New family:** a parent calls or walks in → front desk notes details → books a meeting with the owner → questionnaire filled (paper typed in, or link to parent) → owner meets the family → if they join, the owner admits the child → front desk fixes the session slots → parent gets the app login.
2. **Monthly fee:** fee due on the 1st → parent pays in the app (online or QR with screenshot) or brings cash → cash goes in the register → owner enters it / verifies the QR → receipt appears in the app.
3. **Therapist day:** check in → see today's sessions → mark each session with hours → check out.
4. **Leave:** therapist applies → owner approves or rejects.
5. **Learning:** parent and therapist watch Blessings videos; therapist recommends a video to a parent.

## 7. Constraints

- Children's health data → DPDP Act 2023 (parent consent, least access). Aadhaar on the paper form → store last 4 digits only (recommended).
- Owner wants money control to stay with her.
- CKR fixed stack (JavaScript, RN bare CLI, React + Vite, Express, self-hosted Postgres, PM2, nginx).

## 8. Out of scope (agreed)

Parent-booked appointments, therapist–parent meetings, multiple children per login, OTP, progress reports/goals/notes, front desk fee logging, child check-in at the door, refunds, WhatsApp, website, GST invoicing, multi-branch.
