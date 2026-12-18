# Blessings — Solution Architecture Blueprint (Doc 0) v1.0

> Markdown copy of `BLUEPRINT.pdf` (CKR-BLS-SAD-P1 v1.0, 01 Dec 2026) — Annexure A, the scope boundary for all other docs. The PDF is the signed copy; if they differ, the PDF wins. Detail added after the blueprint lives in PRD.md (e.g. LD-07 cash clarification). Page references below refer to the PDF.

**Prepared for:** Blessings · Karnal  
**Title:** Therapy Centre Management Platform — Version 1

Architecture, screens, API contracts, data model and acceptance plan for the Blessings parent app, therapist app, front desk panel and super admin panel.

Blessings — Center for Special Education ("A Ray of Hope") runs therapy for children with autism, ADHD, learning disability, developmental delay, speech delay, cerebral palsy and Down syndrome. Version 1 gives the centre one system for new-family enquiries, owner appointments, admissions with the parent questionnaire, session scheduling and attendance hours, monthly fees paid online, by UPI QR or in cash, therapist self-attendance and leave, and the Blessings YouTube videos inside both apps.

Parent app · Android + iOS Therapist app · Android + iOS Front desk panel · web Super admin panel · web Gateway + UPI QR + cash 97 user stories 48-day build

Client

Blessings — Center for Special Education  
Ms Maninder Kaur · 251-R, Model Town, Karnal 132001

Prepared by

CKR Technologies  
Chandan Mallik, Co-Founder & CTO

Version

v1.0 · Full edition  
01 Dec 2026

Classification

Confidential  
Blessings and CKR Technologies

## About this blueprint

This document turns the agreed version 1 scope into a build-ready design: what is built for each user, how the system is put together, how every rupee is recorded, how the work is delivered and how each part is accepted. It is intended as Annexure A to the agreement. The rupee fee is shared separately.

It is written for Ms Maninder Kaur (what the centre gets), CKR's delivery team (exactly what to build and test) and the centre's accountant (how fees, receipts and cash are recorded).

| Attribute      | Detail                                                                                                                                                       |
|----------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Document       | CKR-BLS-SAD-P1                                                                                                                                               |
| Version        | v1.0 · full edition · 01 Dec 2026                                                                                                                            |
| Source         | User Stories v1.9 (97 stories) · clickable prototype v1.5 · client calls up to 01 Dec 2026 · General Questionnaire for Parents (paper form) · fee rate sheet |
| Owner          | Chandan Mallik, Co-Founder & CTO, CKR Technologies                                                                                                           |
| Business owner | Ms Maninder Kaur, Blessings                                                                                                                                  |
| Revision       | v1.0 (01 Dec 2026) first issue                                                                                                                               |

**How to read the tags.** \[Stated\] came from the client. \[Proposed\] is CKR's design recommendation. \[Decide\] needs a client decision before build (cards D1–D10 on page 05).

| Contents                         | Page |
|----------------------------------|------|
| **Part A · Analysis**            |      |
| Executive summary                | 03   |
| Scope matrix                     | 04   |
| Risks & open decisions           | 05   |
| **Part B · Architecture**        |      |
| Principles & system context      | 06   |
| Container architecture & stack   | 07   |
| Core state machines              | 08   |
| Key flows (sequence diagrams)    | 09   |
| Money flows & reconciliation     | 10   |
| **Part C · Wireframes**          |      |
| Users & information architecture | 11   |
| Parent app                       | 12   |
| Therapist app                    | 13   |
| Front desk panel                 | 14   |
| Super admin panel                | 15   |
| **Part D · Integration & data**  |      |
| API catalogue                    | 16   |
| Engineering rules                | 17   |
| Data model                       | 18   |
| Business logic & worked example  | 19   |
| **Part E · Delivery**            |      |
| Security, privacy & NFRs         | 20   |
| Roadmap & RACI                   | 21   |
| UAT catalogue                    | 22   |
| Commercial & contract safeguards | 23   |
| Next steps, about CKR, sign-off  | 24   |

## §01 Executive summary — One record per child, from first phone call to monthly receipt

Today enquiries sit in a phone, the questionnaire on paper, timetables on a whiteboard and fees in a register. Version 1 puts them in one system: the front desk handles new families and scheduling, the owner controls money and admissions, therapists record hours, and parents pay and follow their child from an app.

**4**surfaces: 2 mobile apps, 2 web panels

**97**user stories, all in version 1

**3**ways to pay: gateway, UPI QR, cash

**48**days from kick-off to live on stores

**Governing rule · only the super admin records money.** A fee is marked paid only by (a) a server-verified gateway payment, (b) a UPI QR proof the super admin has verified, or (c) a cash-register line the super admin has entered. The front desk can see fees but never record them. Every paid fee produces one numbered receipt, visible in the parent app.

### What the design delivers

- Enquiry and owner appointment in one step at the front desk, with the parent questionnaire filled on screen or by link.
- Admission pre-filled from the questionnaire; parent app login created automatically.
- Session scheduling with a therapist clash check; therapists mark attendance with hours.
- Monthly fees from the centre's hour slabs; online, UPI QR and cash all end in the same receipt.
- Health alerts (fits, seizures, food allergy) shown to the child's therapists.
- Therapist check-in, leave with balances, owner approval.
- Blessings YouTube videos in both apps, with recommendations to parents.

### What the analysis found

- The centre handles children's health data, so consent and access limits matter more than usual (DPDP Act 2023).
- Cash stays physical at the counter; the risk is a gap between the register and the system, so the design makes "to enter" lines visible to both sides.
- UPI QR saves gateway charges but needs manual verification; fake or reused screenshots are the main risk.
- Only the owner meets new families, so her calendar is the bottleneck and is the only one bookable.
- The fee sheet lists ₹51,000 for 5 hrs, off the ₹5,000 step pattern (D6).

**Recommendation.** Approve prototype v1.5 as the design reference, close decisions D1–D10, and start Sprint 2 (backend and database) with the payment gateway and UPI ID applied for in the centre's name in week 1.

## §02 Scope matrix — What version 1 includes

| Capability                    | Source       | Version 1 design                                                                                                                                 | Effort |
|-------------------------------|--------------|--------------------------------------------------------------------------------------------------------------------------------------------------|--------|
| Logins & roles                | \[Stated\]   | Mobile + password for parents and therapists (no OTP); email/mobile + password for panels; super admin manages admins, front desk and therapists | M      |
| Enquiries                     | \[Stated\]   | Front desk logs calls and walk-ins, follow-up dates and status; super admin sees all with "logged by"                                            | S      |
| Owner appointments            | \[Stated\]   | Only Ms Maninder Kaur's calendar; booked by the front desk from an enquiry; owner sets availability and records the outcome                      | M      |
| Parent questionnaire (intake) | \[Stated\]   | The centre's paper form as a digital form: typed by front desk or filled by parent from a link; report upload; declaration as consent            | M      |
| Admissions & Student 360      | \[Stated\]   | Pre-filled admission, auto admission number, parent login; Student 360 for front desk without fees or health                                     | M      |
| Session scheduling            | \[Stated\]   | Front desk sets weekly slots per child, therapy and therapist with clash warning; super admin can edit                                           | M      |
| Attendance & hours            | \[Stated\]   | Therapist marks attended / absent / cancelled with hours; parent and owner see monthly hours vs plan                                             | S      |
| Fees & receipts               | \[Stated\]   | Hour slabs, discounts, auto monthly fee, reminders, ledger, numbered receipts, collection report                                                 | L      |
| Online payment                | \[Stated\]   | Gateway (Razorpay or Cashfree) to the centre's own account; webhook-verified                                                                     | M      |
| UPI QR + proof                | \[Stated\]   | Centre QR in app; parent uploads screenshot + UTR; super admin verifies or rejects with reason                                                   | M      |
| Cash via register             | \[Stated\]   | Front desk accepts cash into the physical register; super admin enters each line and the receipt is issued                                       | S      |
| Health alerts                 | \[Proposed\] | Fits, seizures and food allergy shown as alerts to assigned therapists                                                                           | S      |
| Staff attendance & leave      | \[Stated\]   | Therapist check-in/out, leave requests and balances; owner approves and sets policy                                                              | M      |
| Learn videos                  | \[Stated\]   | Latest videos from the Blessings YouTube channel, topics, pin/hide, recommend to a parent                                                        | S      |

**Out of version 1.** Parent-booked appointments and therapist parent meetings; multiple children per login; OTP login; progress goals, ratings and reports; session notes; check-in/check-out of children at the door; parent help desk, visitor log and cash-closing screens; refunds and receipt cancellation; WhatsApp messages; website and lead capture; online paid consultations; GST invoicing and Tally; multi-branch. Locked items in the prototype show these as later phases. Anything not on this page is a change request after sign-off.

## §03 Risks & open decisions — What could go wrong, and what we need from the centre

| \#  | Risk                            | Why it matters                                                                          | Resolution                                                                                                               | Level |
|-----|---------------------------------|-----------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------------|-------|
| R1  | Children's health data          | DPDP Act 2023 needs verifiable parent consent for a child's data and limits who sees it | Declaration stored as consent; health visible only to owner and assigned therapists; Aadhaar last 4 only; audit of reads | High  |
| R2  | Gateway activation delay        | KYC of the centre's merchant account can take 3–10 working days                         | Apply in week 1 (D2); UPI QR and cash work without it                                                                    | Med   |
| R3  | Fake or reused QR screenshots   | A fee could be marked paid without money arriving                                       | Super admin matches UTR to bank statement; duplicate UTR blocked; nothing counts until verified                          | Med   |
| R4  | Register and system drift apart | Cash taken but never entered                                                            | "To enter" lines visible to front desk and admin; dashboard count; register page/line stored on each entry               | Med   |
| R5  | App store review                | Apple/Google review time is outside CKR's control                                       | Internal test builds go out before submission day; accounts in the centre's name early                                   | Med   |
| R6  | Single production server        | Office server outage stops all four surfaces                                            | Nightly encrypted backups off-site; restore tested before go-live; D9 on hosting                                         | Med   |
| R7  | Late client inputs              | Fee slabs, leave policy, videos, logo and UPI ID gate their modules                     | Inputs list on page 24 with owners; timeline moves day-for-day with late inputs                                          | Low   |

### \[D1\] Owner's name

Ms Maninder Kaur or Manpreet, as shown on the calendar, receipts and sign-off. Owner: Blessings.

### \[D2\] Payment gateway

Razorpay or Cashfree, with the merchant account in the centre's name. Owner: Blessings.

### \[D3\] UPI QR

Centre's business UPI ID or bank QR; verification by super admin only (proposed). Owner: Blessings.

### \[D4\] Aadhaar

Store last 4 digits only (proposed) or not at all. Owner: Blessings.

### \[D5\] Health data access

Owner and assigned therapists only (proposed); anyone else? Owner: Blessings.

### \[D6\] Fee rules

5 hrs at ₹51,000 or ₹52,000; hours per day billed monthly; due date; admission or late fee; part payments online. Owner: Blessings.

### \[D7\] Owner availability

Days, slot length and whether the first meeting has a fee. Owner: Ms Maninder Kaur.

### \[D8\] SMS

SMS provider and DLT templates for questionnaire links, fee reminders and temporary passwords. Owner: Blessings with CKR.

### \[D9\] Hosting

CKR-managed server (default) or a dedicated VPS in the centre's name. Owner: Blessings.

### \[D10\] Staff rules

Leave types and days per year, notice, late-after time, check-in method (button, Wi-Fi, selfie); GST on receipts. Owner: Blessings.

## §04 Principles & system context — Six rules the whole system follows

P1**Money is recorded once, by the owner**Gateway webhooks, verified QR proofs and entered cash lines are the only ways a fee becomes paid.

P2**One child, one record**Enquiry, questionnaire, admission, schedule, attendance and fees hang off the same child ID.

P3**Least access**Each role sees only its screens; health data is limited to owner and assigned therapists.

P4**Consent before storage**No questionnaire is saved without the parent's declaration (time, method, who).

P5**Server decides**Fees, hours, balances and clashes are calculated by the API, never by the apps.

P6**Accounts in the centre's name**Stores, gateway, UPI, domain and SMS belong to Blessings; CKR gets delegated access.

```mermaid
flowchart LR
  P([Parent]) --> PA[Parent app]
  N([New parent]) --> QL[Questionnaire link]
  T([Therapist]) --> TA[Therapist app]
  F([Front desk]) --> FD[Front desk panel]
  O([Owner / super admin]) --> SA[Super admin panel]
  PA & QL & TA & FD & SA --> API[Blessings API]
  API --> DB[(Database + file storage)]
  API --> PG[Payment gateway]
  API --> YT[YouTube Data API]
  API --> SMS[SMS gateway]
  API --> PUSH[Firebase push]
  PG -. webhook .-> API
```

System context (C4 level 1). The centre's bank receives gateway settlements and UPI QR payments directly; cash stays in the counter register until the owner enters it.

## §05 Container architecture — How the pieces fit

Channels

**Parent app**React Native · Android + iOS

**Therapist app**React Native · Android + iOS

**Front desk panel**React + Vite · /frontdesk

**Super admin panel**React + Vite · /admin

**Questionnaire link**Web form · /q/:token

Edge

**nginx + SSL**One domain, paths /, /admin, /frontdesk, /api, /q · rate limits

Services

**Blessings API**Express.js · domain modules · PM2 cluster

**Jobs worker**BullMQ: monthly fees, reminders, video sync, webhooks

**Redis**Queues and rate limits

Data

**Postgres**Self-hosted Supabase · own schema and role

**File storage**Reports, QR proofs, receipts (private buckets)

**Backups**Nightly pg_dump + files, encrypted, off-site

External

**Razorpay / Cashfree**Orders, checkout, webhooks

**YouTube Data API**Channel videos

**SMS (DLT)**Links, reminders

**Firebase (FCM)**Push notifications

| Layer       | Choice                                                                                     | Why                                                                        | Source       |
|-------------|--------------------------------------------------------------------------------------------|----------------------------------------------------------------------------|--------------|
| Mobile apps | React Native bare CLI, JavaScript, Redux Toolkit + RTK Query                               | One codebase for Android and iOS; same state pattern as the panels         | \[Stated\]   |
| Web panels  | React + Vite, JavaScript, Redux Toolkit + RTK Query, Tabler icons                          | Fast build, no SEO needed; each panel has its own theme tokens             | \[Stated\]   |
| API         | Express.js, domain-driven (routes → controller → service → repository → validation)        | Clear module boundaries: students, sessions, fees, enquiries, staff, learn | \[Stated\]   |
| Database    | Self-hosted Supabase (Postgres) on CKR's server; client schema blessings with its own role | Isolation from other clients; direct connection string from Express        | \[Stated\]   |
| Jobs        | BullMQ + Redis                                                                             | Monthly fee run, reminders, retries, scheduled video sync                  | \[Stated\]   |
| Runtime     | PM2 for API and worker; Docker only for Supabase and utilities; nginx + Certbot            | CKR standard operations                                                    | \[Stated\]   |
| Payments    | Razorpay or Cashfree, server-side orders, webhook-verified                                 | Money settles to the centre's own account (D2)                             | \[Decide\]   |
| Testing     | Playwright (web), Detox-style smoke tests (apps), API tests                                | Repeatable UAT on every release                                            | \[Proposed\] |

## §06 Core state machines — A family's journey and a fee's life

```mermaid
stateDiagram-v2
  [*] --> New: front desk logs enquiry
  New --> FollowUp: called, no booking
  FollowUp --> Booked: owner slot booked
  New --> Booked: booked in same step
  Booked --> Attended: met owner
  Booked --> NoShow
  NoShow --> FollowUp
  Attended --> Joined: owner marks joined
  Attended --> NotInterested
  FollowUp --> NotInterested
  Joined --> Active: admission saved
  Active --> Paused
  Paused --> Active
  Active --> Discharged
  Discharged --> [*]
```

```mermaid
stateDiagram-v2
  [*] --> Due: raised on 1st
  Due --> Overdue: after due date
  Due --> PartPaid: part entered
  Overdue --> PartPaid
  PartPaid --> Paid: balance cleared
  Due --> Paid: gateway / verified QR / cash
  Overdue --> Paid
  Due --> AwaitingVerification: QR proof uploaded
  AwaitingVerification --> Paid: owner verifies
  AwaitingVerification --> Due: owner rejects
  Paid --> [*]
```

### App layer

Buttons appear only for allowed moves (e.g. "Verify" only on a pending QR proof; "Joined" only after a meeting).

### API layer

Each move is a named command checked against the current state and the caller's role; illegal moves return 409.

### Database layer

Status columns are enums; a trigger blocks a fee from becoming Paid unless a payment row of a verified type exists.

| Fee status            | Parent sees            | Front desk sees           | Counted in dues       |
|-----------------------|------------------------|---------------------------|-----------------------|
| Due / Overdue         | Pay online · Pay by QR | Due / Overdue (view only) | Yes                   |
| Awaiting verification | Pending verification   | Pending verification      | No (shown separately) |
| Part paid             | Balance due            | Balance due               | Balance only          |
| Paid                  | Receipt                | Paid · receipt no.        | No                    |

**Edge case · cash and QR for the same month.** If a parent pays cash and also uploads a QR proof for the same fee, the first one recorded clears the fee; the second is flagged "excess" and the super admin chooses to adjust it against next month or return it outside the system (refunds are out of version 1).

## §07 Key flows — New family, online fee and QR fee

```mermaid
sequenceDiagram
  autonumber
  participant FD as Front desk
  participant API as Blessings API
  participant P as New parent
  participant O as Owner (super admin)
  FD->>API: Log enquiry + book owner slot
  API-->>FD: Enquiry E-121, slot held
  FD->>API: Send questionnaire link
  API->>P: SMS with one-time link
  P->>API: Submit questionnaire + declaration + report
  API-->>O: Appears in My appointments
  O->>API: After meeting, mark Joined
  API-->>O: Add student pre-filled
  O->>API: Save admission (therapies, slab)
  API->>P: Parent login by SMS
  FD->>API: Schedule weekly slots
```

```mermaid
sequenceDiagram
  autonumber
  participant PA as Parent app
  participant API as Blessings API
  participant G as Gateway
  PA->>API: Create order (fee id)
  API->>G: Order for exact due
  G-->>PA: Checkout
  G->>API: Webhook payment.captured
  API->>API: Verify signature, idempotent
  API-->>PA: Paid + receipt
```

```mermaid
sequenceDiagram
  autonumber
  participant PA as Parent app
  participant API as Blessings API
  participant O as Owner
  PA->>API: Upload screenshot + UTR
  API->>API: Block duplicate UTR
  API-->>O: Added to QR queue
  O->>API: Verify (matched bank)
  API-->>PA: Paid + receipt
  O-->>PA: or Reject with reason
```

### Questionnaire link

Single-use token, valid 7 days, tied to one enquiry; no login. Expired links show the centre's phone number.

### Gateway amount

The API sets the amount from the fee record; the app never sends an amount. Paise throughout.

### QR verification

The owner checks the UTR against the bank statement; only "Verify" creates a receipt.

## §08 Money flows — Three ways in, one receipt out

| Mode                   | Where money goes                                       | Who records it                          | When the fee is paid | Receipt                  |
|------------------------|--------------------------------------------------------|-----------------------------------------|----------------------|--------------------------|
| Online (gateway)       | Gateway → centre's bank (T+2 settlement, illustrative) | System, from the verified webhook       | On payment.captured  | Instant, in app          |
| UPI QR                 | Directly into the centre's bank account                | Super admin verifies the uploaded proof | On "Verify"          | On verify, in app        |
| Cash                   | Counter → physical register → owner                    | Super admin enters the register line    | On entry             | On entry, in app + print |
| Cheque / bank transfer | Centre's bank                                          | Super admin, with reference             | On entry             | On entry                 |

### Cash register rules

- Front desk accepts cash and writes it in the register (page, line, child, amount, date, name).
- The register goes to the owner; each line is entered once with its page/line reference.
- The front desk sees each line as "To enter" or "Entered" on the child's ledger.
- Part payments are allowed; the balance stays due.

### Reconciliation

- Daily collection report by mode (online, UPI QR, cash, other), Excel export.
- Gateway settlements matched to payments by payment ID; nightly job re-fetches any missed webhook.
- UPI QR: a UTR can be used once; verified QR total per day matches the bank statement.
- Dashboard shows QR proofs waiting and cash lines to enter, with totals.

| Exception                         | Handling in version 1                                                                                                                 |
|-----------------------------------|---------------------------------------------------------------------------------------------------------------------------------------|
| Gateway payment pending or failed | Parent sees a clear message and is told not to pay twice; status refreshes from the webhook or the nightly re-check                   |
| QR proof rejected                 | Fee returns to Due; reason shown; parent uploads again                                                                                |
| Overpayment or double payment     | Flagged as excess on the ledger; owner adjusts against next month (refund handling is out of version 1)                               |
| Wrong cash entry                  | Owner edits within the same day with a reason; later corrections need a note on the ledger (receipt cancellation is out of version 1) |

## §09 Users & information architecture — Five people, four surfaces

### Parent

One child per login. Pays fees, follows schedule and hours, watches videos. Path: Home → Fees → Pay online or by QR → Receipt.

### New parent

Not yet a user. Fills the questionnaire from an SMS link before meeting the owner.

### Therapist

Checks in, sees today's sessions with health alerts, marks attendance with hours, applies for leave.

### Front desk

Logs enquiries, books the owner, fills questionnaires, schedules sessions, answers non-fee questions from Student 360, views fees.

### Owner / super admin

Meets new families, admits children, records cash, verifies QR, sets fees and policy, approves leave, manages users.

### Admin (optional)

A second admin login with full or fees-and-reports access, created by the owner.

| Surface           | Navigation                                                                            | Screens (prototype v1.5)                                                                                                                                                                                                                                               |
|-------------------|---------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Parent app        | Tabs: Home · Fees · Sessions · Learn · drawer for profile, receipts, attendance       | P-01–P-26 (22 screens): login, home, fees, pay online, pay by QR, QR status, receipts, sessions, attendance, Learn, child profile with health, questionnaire link                                                                                                      |
| Therapist app     | Tabs: Today · Students · My log · Learn · Profile                                     | T-01–T-16 (13 screens): check-in, today's sessions, mark attendance, students with health, month log, leave, my attendance, Learn                                                                                                                                      |
| Front desk panel  | Sidebar: New families · Students · Fees (view only)                                   | FD-01–FD-12 (10 screens): enquiries, questionnaire, owner calendar, students, Student 360, session scheduling, fee structure, ledger, dues                                                                                                                             |
| Super admin panel | Sidebar: Overview · Students · Sessions · Fees · Appointments · Learn · Staff · Setup | A-01–A-28 (25 screens): dashboard, enquiries, questionnaire, add student, students, timetable, attendance report, dues, QR verification, enter cash, receipts, collections, fee slabs, my appointments, availability, videos, staff attendance, leave, users, settings |

## §10 Parent app — Pay, follow, learn

*Wireframes: see the clickable prototype v1.5 (screens listed in SCREEN-MAP.md). Callouts below describe the key elements.*

**(1)** Total due from the server; one tap to pay. Hidden when nothing is due.

**(2)** Hours attended vs plan for the month, from therapist marks.

**(3)** QR proofs with status; rejected ones show the reason and "Upload again".

**(4)** Two ways to pay; cash at the counter appears here once the owner enters it.

**(5)** The centre's UPI QR with the exact amount; UPI ID can be copied.

**(6)** Screenshot and UTR are required; the fee shows "Pending verification" until checked.

| Rule               | Detail                                                                                       |
|--------------------|----------------------------------------------------------------------------------------------|
| Login              | Mobile number + password; temporary password by SMS on admission; must change on first login |
| Questionnaire link | Opens without login (P-26); not part of the logged-in app                                    |
| Health details     | Read-only; "Request a correction" sends a note to the centre                                 |

## §11 Therapist app — Check in, run the day, record hours

*Wireframes: see the clickable prototype v1.5 (screens listed in SCREEN-MAP.md). Callouts below describe the key elements.*

**(1)** Check-in and check-out time saved by the server; late after the policy time (D10).

**(2)** Sessions from the front desk's timetable; health alert under the child's name.

**(3)** Hours default to the planned slot; editable before save; feeds the parent's hours.

**(4)** Balance per leave type from the owner's leave policy; owner approves or rejects.

Therapists see only their assigned children. The student screen shows diagnosis, "yes" issues, medicines and the report; parents' phone numbers are not shown (contact goes through the front desk). Therapists can recommend a Blessings video to a child's parent.

## §12 Front desk panel — New families and scheduling; fees are view-only

*Wireframe: see prototype v1.5.*

2Advik Rana · 4 yrs · Speech delay · YouTube · New · Questionnaire: Not started · \[Book\] \[Mark as…\]

Aadhya Singla · 7 yrs · Developmental delay · Follow-up · Questionnaire: Link sent

3Questionnaire: Type from paper \| Send link · child · 16 yes/no issues · medicines · father · mother · report · declaration

4Session scheduling · Mon … Sat · therapist boards · "Ms Ritu already has Aarav 10:00–11:00 on Mon"

**(1)** One form logs the enquiry and books a free owner slot (or sets a follow-up date).

**(2)** Status and questionnaire status per family; super admin sees the same list with "logged by".

**(3)** The centre's General Questionnaire for Parents, typed from paper or sent as an SMS link.

**(4)** Weekly slots per child, therapy and therapist; save is blocked on a clash.

| Front desk can                                                                | Front desk cannot                                            |
|-------------------------------------------------------------------------------|--------------------------------------------------------------|
| Log enquiries, book and reschedule owner appointments, mark arrived / no-show | Book any calendar other than the owner's                     |
| Fill or send the questionnaire                                                | View health details after saving                             |
| Schedule, change or cancel session slots                                      | Add or discharge students                                    |
| View fee structure, a child's ledger and dues; accept cash into the register  | Record any payment, issue receipts, change fees or discounts |

## §13 Super admin panel — The owner's control room

*Wireframe: see prototype v1.5.*

2To do: 4 QR proofs (₹74,000) · 3 cash lines (₹67,000)

3My next appointments · 02 Dec 11:00 Meher Grover · \[Read questionnaire\]

4Add student · 8 sections pre-filled from the questionnaire

**(1)** Collections, dues and students at a glance; Excel export. Figures shown are prototype data.

**(2)** Money waiting for the owner: QR proofs to verify and register lines to enter.

**(3)** New-family meetings booked by the front desk, with the questionnaire one click away.

**(4)** Child, issues and medicines, father, mother, login, consent, therapies, fee plan.

| Module       | Owner actions                                                                                                  |
|--------------|----------------------------------------------------------------------------------------------------------------|
| Students     | Add (pre-filled), search, status active / paused / discharged, Intake & health tab, reset parent password      |
| Fees         | Fee slabs, discounts, auto monthly fees, reminders, verify QR, enter cash, receipts, ledger, collection report |
| Appointments | Availability, blocked days, outcomes (attended, joined, not interested)                                        |
| Staff        | Attendance board, monthly report, approve leave, leave policy                                                  |
| Setup        | Users for all roles, therapy types, centre details, receipt prefix, UPI QR, YouTube channel                    |

## §14 API catalogue — Blessings API (v1) and third parties

| Method   | Endpoint                                                            | Purpose                                            | Caller · auth                   |
|----------|---------------------------------------------------------------------|----------------------------------------------------|---------------------------------|
| POST     | /api/v1/auth/login                                                  | Mobile/email + password → access + refresh token   | All · public                    |
| POST     | /api/v1/auth/password                                               | Change password (forced on first login)            | All · JWT                       |
| GET/POST | /api/v1/enquiries                                                   | List, create, update status and follow-up          | Front desk, admin               |
| POST     | /api/v1/enquiries/:id/appointment                                   | Book, reschedule, cancel, outcome of owner slot    | Front desk, admin               |
| GET      | /api/v1/owner/slots?date=                                           | Free owner slots for a date                        | Front desk, admin               |
| POST     | /api/v1/enquiries/:id/intake-link                                   | Create token, send SMS link                        | Front desk, admin               |
| GET/POST | /q/:token · /api/v1/intake/:token                                   | Load and submit questionnaire, upload report       | New parent · token              |
| PUT      | /api/v1/enquiries/:id/intake                                        | Save questionnaire typed from paper                | Front desk, admin               |
| POST     | /api/v1/students                                                    | Admit (from enquiry), create parent login          | Super admin                     |
| GET      | /api/v1/students/:id\[?view=360\]                                   | Student detail; 360 view strips fees and health    | Role-filtered                   |
| GET/PUT  | /api/v1/timetable                                                   | Weekly slots; PUT returns 409 on therapist clash   | Front desk, admin               |
| POST     | /api/v1/sessions/:id/attendance                                     | Mark attended / absent / cancelled with hours      | Therapist                       |
| GET      | /api/v1/fees?student=                                               | Dues and ledger (read-only for front desk)         | Parent (own), front desk, admin |
| POST     | /api/v1/payments/order                                              | Create gateway order for a fee                     | Parent                          |
| POST     | /api/v1/webhooks/gateway                                            | Payment events (signature-verified)                | Gateway · HMAC                  |
| POST     | /api/v1/qr-proofs                                                   | Upload screenshot + UTR                            | Parent                          |
| POST     | /api/v1/qr-proofs/:id/verify \| reject                              | Verify → payment + receipt; reject with reason     | Super admin                     |
| POST     | /api/v1/payments/offline                                            | Enter cash/cheque/transfer with register reference | Super admin                     |
| GET      | /api/v1/receipts/:no.pdf                                            | Receipt PDF                                        | Parent (own), admin             |
| POST     | /api/v1/staff/checkin \| checkout · /leave                          | Self-attendance and leave                          | Therapist                       |
| GET      | /api/v1/videos                                                      | Synced channel videos, topics, recommendations     | Parent, therapist               |
| CRUD     | /api/v1/admin/{users,fee-slabs,therapy-types,leave-policy,settings} | Setup                                              | Super admin                     |

| Third party              | Operation                                          | Used for                                              |
|--------------------------|----------------------------------------------------|-------------------------------------------------------|
| Razorpay / Cashfree (D2) | Create order, checkout SDK, webhook, fetch payment | Online fees; nightly re-check                         |
| YouTube Data API v3      | playlistItems.list on the channel uploads playlist | Learn videos, synced every 6 hours                    |
| SMS gateway, DLT (D8)    | Send templated SMS                                 | Questionnaire link, temporary password, fee reminders |
| Firebase Cloud Messaging | Push to device tokens                              | Fee due, QR verified / rejected, leave decision       |

Adapter pattern: payments and SMS sit behind one interface each (PaymentProvider, SmsProvider), so switching Razorpay ↔ Cashfree or the SMS vendor changes one module, not the apps.

## §15 Engineering rules — How money, jobs and files are handled safely

### Webhook pipeline

- Verify the signature with the webhook secret; reject on mismatch.
- Store the raw event with its event ID (unique) before anything else.
- Reply 200 in under 2 seconds; processing happens in a BullMQ job.
- Handler is idempotent on payment ID; a replay does nothing.
- 5 retries with back-off, then a dead-letter queue the CKR team watches.
- Nightly job fetches all payments of the last 48 hours from the gateway and fills any gap.

### Scheduled jobs (BullMQ)

- 1st of month, 6:00 am: raise monthly fees for active children.
- Fee reminders: 3 days before due, on due date, every 7 days overdue.
- Daily 11:00 pm: mark fees overdue; close expired questionnaire links.
- Every 6 hours: sync YouTube channel videos.
- Nightly 2:00 am: encrypted database and file backup, copied off-site.

```js
// Mark a fee paid from any verified source — one path for all three modes
async function settleFee({ feeId, source, ref, amountPaise, by }) {
  return db.tx(async (t) => {
    const fee = await t.fees.lockById(feeId);                 // SELECT … FOR UPDATE
    if (await t.payments.exists({ source, ref })) return fee; // idempotent (payment id / UTR / register line)
    await t.payments.insert({ feeId, source, ref, amountPaise, by });
    const paid = await t.payments.sum(feeId);
    const status = paid >= fee.amountPaise ? 'PAID' : 'PART_PAID';
    await t.fees.update(feeId, { status });
    const receipt = await t.receipts.next({ feeId, amountPaise }); // BLS/2026-27/0001…
    await queue.add('notify.receipt', { feeId, receiptNo: receipt.no });
    return { ...fee, status };
  });
}
```

| Rule         | Detail                                                                                                  |
|--------------|---------------------------------------------------------------------------------------------------------|
| Money        | Stored as integer paise; displayed with Indian grouping (₹1,29,999)                                     |
| Time         | Stored in UTC, shown in IST; dates as 12 Mar 2026                                                       |
| Files        | Private buckets; signed URLs valid 10 minutes; images resized; PDFs up to 10 MB                         |
| Environments | Local → staging (/staging, test keys) → production; same build promoted                                 |
| Audit        | Every payment, verification, cash entry, fee change and health-record read is logged with user and time |

## §16 Data model — Main entities (schema blessings)

**users**id · role (super_admin, admin, front_desk, therapist, parent) · name · mobile · email · password_hash · must_change · status

**enquiries**id · child_name · age · parent_name · phone · concern · source · status · follow_up_on · logged_by

**owner_appointments**id · enquiry_id · starts_at · status (booked, arrived, attended, joined, not_interested, no_show, cancelled)

**intakes**id · enquiry_id · student_id · weight · height · diagnosis · issues jsonb · medicines · allergy · father jsonb · mother jsonb · aadhaar_last4 · report_fileconsent_id (required)

**consents**id · given_by · given_at · method (link, paper) · text_version · ip / typed_by

**students**id · admission_no · name · dob · gender · address · parent_user_id · status · since

**enrolments**student_id · therapy_type_id · therapist_id · hours_per_day

**timetable_slots**student_id · therapist_id · therapy_type_id · weekday · start · end · room · valid_from · valid_to

**session_attendance**slot_id · date · status · hours · marked_by · marked_at

**fee_slabs**hours · monthly_fee_paise · active_from

**fees**id · student_id · month · slab_hours · amount_paise · discount_paise · due_onstatus (due, overdue, awaiting_verification, part_paid, paid)

**payments**id · fee_id · source (gateway, upi_qr, cash, cheque, transfer) · ref (unique per source) · amount_paise · entered_by

**qr_proofs**id · fee_id · utr (unique) · amount_paise · paid_on · file · status · reason · verified_by

**receipts**no (BLS/2026-27/NNNN) · payment_id · pdf_file · issued_at

**staff_attendance · leave_requests · leave_policy**check_in · check_out · late · type · from · to · status · days_per_year

**videos · recommendations**youtube_id · title · topic · pinned · hidden · student_id · recommended_by

| Data                               | System of record                                                               |
|------------------------------------|--------------------------------------------------------------------------------|
| Children, parents, health, consent | Blessings database (centre is the data fiduciary; CKR processes on its behalf) |
| Online payment status              | Gateway, mirrored by webhook and nightly re-check                              |
| UPI QR and cash                    | Centre's bank statement and physical register, recorded by the owner           |
| Videos                             | Blessings YouTube channel                                                      |

## §17 Business logic — Fees, hours and leave, worked through

### Fee slabs (client rate sheet)

| Hours / day | Monthly fee | Hours / day | Monthly fee    |
|-------------|-------------|-------------|----------------|
| 1           | ₹11,000     | 3.5         | ₹37,000        |
| 1.5         | ₹16,500     | 4           | ₹42,000        |
| 2           | ₹22,000     | 4.5         | ₹47,000        |
| 2.5         | ₹27,000     | 5           | ₹51,000 \[D6\] |
| 3           | ₹32,000     | 5.5         | ₹57,000        |
|             |             | 6           | ₹62,000        |

Assumed: hours per day, Monday–Saturday, billed monthly on the 1st, due by the 10th (D6).

### Formulas

- **Monthly fee** = slab fee for the child's hours per day − monthly discount.
- **Balance** = fee − sum of verified payments for that fee.
- **Hours this month** = sum of hours on sessions marked Attended; plan = working days × hours per day.
- **Leave balance** = days allowed per year for the type − approved leave days this year.
- **Late** = check-in after the policy time (default 9:45 am, D10).

**Worked example (illustrative figures).** Ishaan is on 2.5 hrs/day with a ₹2,000 monthly discount. December fee = ₹27,000 − ₹2,000 = **₹25,000**, raised 01 Dec 2026, due 10 Dec 2026. On 04 Dec his mother pays ₹15,000 cash at the counter; it goes into the register as page 42, line 3, and the owner enters it the same evening → receipt BLS/2026-27/0418, status Part paid, balance ₹10,000. On 08 Dec she pays ₹10,000 by UPI QR and uploads the screenshot with UTR 433519204871; the owner matches it to the bank statement and verifies → receipt BLS/2026-27/0421, status Paid, balance ₹0. In December he attends 23 of 25 working days at 2.5 hrs = 57.5 of 62.5 plan hours.

| Rule                      | Value                                                   | Source       |
|---------------------------|---------------------------------------------------------|--------------|
| Fee raised for            | Active children only; paused and discharged are skipped | \[Stated\]   |
| Mid-month admission       | Full month or pro-rata by remaining working days        | \[D6\]       |
| Owner slot length         | 30 min, Mon, Wed, Fri (prototype default)               | \[D7\]       |
| Questionnaire link expiry | 7 days, single use                                      | \[Proposed\] |
| Health alert conditions   | Fits, Seizures, Food Allergy                            | \[Proposed\] |

## §18 Security, privacy & NFRs — Who can do what, and how data is protected

| Resource                       | Super admin | Admin          | Front desk              | Therapist        | Parent        |
|--------------------------------|-------------|----------------|-------------------------|------------------|---------------|
| Enquiries & owner appointments | M           | V              | E                       | –                | –             |
| Questionnaire & health         | M           | V              | E (create only)         | V (own children) | V (own child) |
| Students & admissions          | M           | V              | V (360, no fees/health) | V (own children) | V (own child) |
| Timetable                      | M           | V              | E                       | V (own)          | V (own child) |
| Session attendance             | M           | V              | V                       | E (own sessions) | V (own child) |
| Fees, ledger, dues             | M           | E              | V                       | –                | V (own child) |
| Record payment / verify QR     | A           | A (if granted) | –                       | –                | –             |
| Staff attendance & leave       | A           | V              | –                       | E (own)          | –             |
| Users, settings, fee slabs     | M           | –              | –                       | –                | –             |

E = create/edit · V = view · A = approve/record · R = report · M = manage all · – = no access. Enforced in the API on every request, not only by hiding screens.

### Privacy (DPDP Act 2023)

- Parent's declaration stored as verifiable consent before any child data is saved.
- Health details limited to the owner and assigned therapists; every read is logged.
- Aadhaar: last 4 digits only (D4); no full numbers in the database or logs.
- Parent can view and request correction; deletion on request after discharge, subject to record-keeping rules.
- Data stays in India; backups encrypted.

### Security

- HTTPS only; passwords hashed (bcrypt); JWT access 15 min + refresh 30 days.
- Lock after 5 failed logins for 15 minutes; rate limits at nginx.
- No card data touches CKR servers (gateway-hosted checkout; PCI scope stays with the gateway).
- Database role limited to schema blessings; private file buckets.

| Target       | Version 1                                                              |
|--------------|------------------------------------------------------------------------|
| Availability | 99.5% monthly (centre hours 8 am–8 pm)                                 |
| Speed        | API p95 under 500 ms; app screens open under 2 s on 4G                 |
| Capacity     | Up to 300 children, 30 staff, 600 app users without changes            |
| Backups      | Nightly; RPO 24 hours, RTO 4 hours; restore tested before go-live      |
| Devices      | Android 9+, iOS 15+; panels on current Chrome/Edge, 1280 px and tablet |

## §19 Roadmap & RACI — Seven sprints, 48 days

[TABLE]

Prototyping is billed on client approval; each later sprint is invoiced when its gate is met, and the next sprint starts on receipt of payment. Days are working days and move day-for-day with late client inputs.

**Store review.** Play internal-testing and TestFlight builds go out during sprints 4 and 5, before submission day, because Apple and Google review time is outside CKR's control. Developer accounts must be in the centre's name by D30.

| Activity                                                 | Blessings | CKR | Third parties                   |
|----------------------------------------------------------|-----------|-----|---------------------------------|
| Prototype review and sign-off                            | A         | R   | –                               |
| Decisions D1–D10, fee slabs, leave policy, videos, logo  | R/A       | C   | –                               |
| Gateway, UPI ID, store and SMS accounts in centre's name | R/A       | C   | Gateway, Apple, Google, SMS (I) |
| Design, build, test, deploy                              | I         | R/A | –                               |
| Existing student and fee data for import                 | R         | A   | –                               |
| UAT and acceptance                                       | A         | R   | –                               |
| Staff training (front desk, therapists, owner)           | C         | R   | –                               |

## §20 UAT catalogue — How each part is accepted

| ID   | Scenario                 | Steps                                                                                             | Pass criteria                                                             |
|------|--------------------------|---------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------|
| U-01 | New family end to end    | Front desk logs enquiry + books owner → sends link → parent submits → owner marks Joined → admits | Admission pre-filled; admission no. created; parent gets login SMS        |
| U-02 | Questionnaire from paper | Front desk types the paper form with declaration ticked                                           | Owner sees it on the appointment; front desk cannot reopen health details |
| U-03 | Owner slot clash         | Two bookings for the same owner slot                                                              | Second booking refused; slot not shown as free                            |
| U-04 | Session scheduling       | Schedule a child on a therapist's busy time                                                       | Clash message; save blocked; free slot saves and appears in both apps     |
| U-05 | Attendance and hours     | Therapist marks sessions for a month                                                              | Parent and owner see the same hours vs plan                               |
| U-06 | Monthly fee run          | Run on the 1st                                                                                    | One fee per active child at slab − discount; paused child skipped         |
| U-07 | Online payment           | Parent pays on gateway test mode                                                                  | Fee Paid within 1 minute; receipt in app; collection report shows Online  |
| U-08 | Failed / pending payment | Simulate failure and pending                                                                      | Clear message; fee still Due; no receipt                                  |
| U-09 | Duplicate webhook        | Replay the same payment event                                                                     | Exactly one payment and one receipt                                       |
| U-10 | UPI QR verify            | Parent uploads proof → owner verifies                                                             | Fee Paid; receipt; parent notified                                        |
| U-11 | UPI QR reject and reuse  | Owner rejects; parent re-uploads same UTR for another fee                                         | Reason shown; reused UTR refused                                          |
| U-12 | Cash via register        | Front desk accepts ₹15,000; owner enters register line                                            | Ledger shows To enter → Entered; Part paid; receipt                       |
| U-13 | Front desk money lock    | Front desk tries to record a payment through the API                                              | 403; no change                                                            |
| U-14 | Health alert             | Child with Seizures = Yes on a therapist's day                                                    | Alert on Today and Student screens; not visible to another therapist      |
| U-15 | Check-in and leave       | Therapist checks in late, applies leave; owner approves                                           | Marked late; balance reduces; therapist notified                          |
| U-16 | Learn videos             | New video on the channel; owner pins one; therapist recommends                                    | Appears within 6 hours; pinned first; parent sees recommendation          |
| U-17 | Users and roles          | Owner adds a front desk user and deactivates a therapist                                          | New login works; deactivated login refused                                |
| U-18 | Backup restore           | Restore last night's backup to staging                                                            | Data complete; restore within 4 hours                                     |

**Acceptance rule.** A sprint is accepted when its UAT cases pass on staging, or when no defect is reported within 5 working days of the build being shared. Cosmetic issues do not block acceptance and are fixed in the next build.

## §21 Commercial & contract safeguards — How payments and responsibilities are structured

| Module value                          | %   |
|---------------------------------------|-----|
| Backend, database and integrations    | 20  |
| Fees, payments, QR and receipts       | 20  |
| Super admin panel                     | 18  |
| Parent app (Android + iOS)            | 15  |
| Front desk panel + questionnaire link | 12  |
| Therapist app (Android + iOS)         | 10  |
| Deployment, training, handover        | 5   |
| Total                                 | 100 |

| Payment schedule (sprint gates)        | %   |
|----------------------------------------|-----|
| 1 · Prototyping approved               | 15  |
| 2 · Backend + database live on staging | 15  |
| 3 · Web panels on staging              | 15  |
| 4 · Android builds delivered           | 15  |
| 5 · iOS builds delivered               | 15  |
| 6 · Deployed, apps submitted           | 15  |
| 7 · Live, handover complete            | 10  |
| Total                                  | 100 |

| Recurring cost outside CKR's fee (approximate, verify at purchase)      | Paid to             |
|-------------------------------------------------------------------------|---------------------|
| Google Play developer account, one-time about US\$25 (about ₹2,100)     | Google              |
| Apple developer account, about US\$99 a year (about ₹8,500)             | Apple               |
| Gateway charges per transaction, as per the gateway's published pricing | Razorpay / Cashfree |
| SMS and DLT registration, per message                                   | SMS provider        |
| Domain renewal                                                          | Registrar           |
| Hosting and annual maintenance, as per CKR's separate plan              | CKR Technologies    |

### Clauses

- **Scope freeze:** the approved prototype and the 97 stories in v1.9 are the scope; additions are change requests with their own estimate.
- **Client inputs:** decisions D1–D10, accounts, logo, fee slabs, leave policy and data for import; timelines move with late inputs.
- **Acceptance:** through the UAT catalogue on page 22.

###  

- **Store review:** approval timing is set by Apple and Google; CKR fixes any review feedback within scope.
- **Ownership:** source code, data and accounts pass to Blessings on final payment.
- **Warranty:** 30 days of defect fixes after go-live; AMC thereafter by separate agreement.

Commercial draft for discussion, not legal advice. The rupee fee is shared separately.

## §22 Next steps — What happens next

| \#  | Action                                                                                     | Owner                  |
|-----|--------------------------------------------------------------------------------------------|------------------------|
| 1   | Review this blueprint and the prototype; approve prototype v1.5 or send final comments     | Ms Maninder Kaur       |
| 2   | Answer decisions D1–D10 (page 05)                                                          | Blessings              |
| 3   | Open gateway merchant account and share UPI ID / bank QR in the centre's name              | Blessings, CKR assists |
| 4   | Create Google Play and Apple developer accounts in the centre's name; add CKR as developer | Blessings, CKR assists |
| 5   | Share the student list, fee status, therapist list and YouTube channel link for import     | Blessings              |
| 6   | Sign the agreement with this document as Annexure A; first invoice on prototype approval   | Blessings and CKR      |
| 7   | Kick off Sprint 2 (backend and database)                                                   | CKR                    |

**CKR Technologies**

**About CKR Technologies.** An MSME-registered software agency in Greater Noida, run by partners Chandan Mallik (CTO), Krishna (CEO) and Rishabh (Head of Sales). We build mobile apps, websites, admin panels, CRM/ERP, AI automations and voice agents, and provide hosting, store publishing and maintenance.

618, Hope Towers, Galaxy Blue Sapphire Plaza, Sector 4, Greater Noida West, Uttar Pradesh 201009 · chandan@ckrtechnologies.in · +91 79822 96878 · Udyam UDYAM-UP-58-0059042

**Prepared & approved by**Chandan Mallik  
Co-Founder & CTO, CKR Technologies  
  
Date: \_\_\_\_\_\_\_\_\_\_\_\_

**Accepted for the client**Ms Maninder Kaur  
Blessings — Center for Special Education  
  
Date: \_\_\_\_\_\_\_\_\_\_\_\_

**CKR contact**chandan@ckrtechnologies.in  
+91 79822 96878  
Greater Noida
