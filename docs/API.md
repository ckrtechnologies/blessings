# Blessings — API Contract v1.0

- **Base URL:** `https://blessings.ckrtechnologies.in/api/v1` (staging: `/staging/api/v1`). Domain final per D9.
- **Server:** Express.js (JavaScript), domain modules `routes → controller → service → repository → validation` (see AGENTS.md §6).
- **Source:** Blueprint §14 API catalogue, SCREEN-MAP data column, PRD business rules. Do not add an endpoint, field or shape that is not here — propose it first.
- **Access:** every endpoint lists the roles allowed (`SA` super_admin, `AD` admin, `ADf` admin with Full access, `FD` front_desk, `TH` therapist, `PA` parent, `PUB` public/token). Full matrix: `AUTH-MATRIX.md`.

## 1. Conventions

| Topic | Rule |
|---|---|
| Format | JSON, UTF-8. Field names `camelCase` in JSON, `snake_case` in DB. |
| Envelope | Success `{ "success": true, "data": … , "meta": { page, pageSize, total } }` · Error `{ "success": false, "error": { "code": "FEE_NOT_PAYABLE", "message": "Plain sentence for the user", "fields": { "utr": "UTR has 12 digits" } } }` |
| Auth | `Authorization: Bearer <accessToken>` (JWT HS256, 15 min, claims `sub`, `role`, `access`, `app`). Refresh with opaque refresh token (30 days, rotating, reuse revokes the family). |
| Money | Integer **paise** everywhere (`amountPaise: 2200000` = ₹22,000). The client never sends an amount for gateway orders. |
| Dates | `YYYY-MM-DD` for dates (IST day), ISO-8601 UTC for timestamps, `HH:mm` (24 h) for slot times. Months as `YYYY-MM`. |
| Pagination | `?page=1&pageSize=25` (max 100). Lists return `meta`. |
| Validation | `zod` schema per route in `validation.js`; 422 with `fields`. |
| Idempotency | `POST` that creates money or slots accepts `Idempotency-Key` header (UUID); repeat returns the first result. |
| Errors | 400 bad input · 401 not logged in / token expired · 403 role not allowed · 404 not found or not yours · 409 state/clash conflict · 410 link expired · 413 file too large · 422 validation · 423 account locked · 429 rate limited · 500. |
| Rate limits | `/auth/*` 10/min/IP · public intake 20/hour/IP · everything else 120/min/user. |
| Mobile numbers | 10 digits without `+91` (`9812044871`); display adds `+91`. |

## 2. Auth & profile

| Method | Path | Roles | Purpose |
|---|---|---|---|
| POST | `/auth/login` | public | Log in |
| POST | `/auth/refresh` | public (refresh token) | New access + refresh token |
| POST | `/auth/logout` | any | Revoke refresh token, remove device token |
| POST | `/auth/password` | any | Change password (forced on first login) |
| GET | `/me` | any | Current user + child (parent) or therapist profile |
| POST | `/devices` | PA, TH | Register FCM token `{ fcmToken, platform }` |

`POST /auth/login`
```json
// request
{ "app": "parent", "login": "9812044871", "password": "Temp@4821" }   // app: parent | therapist | panel ; login: mobile, or email for panel
// 200
{ "success": true, "data": {
  "accessToken": "eyJ…", "refreshToken": "r_7Kc…", "expiresIn": 900,
  "mustChangePassword": true,
  "user": { "id": "uuid", "role": "parent", "name": "Shalini Rana", "mobile": "9812044871" } } }
```
Errors: `401 INVALID_CREDENTIALS` "Mobile number or password is incorrect" · `423 ACCOUNT_LOCKED` (5 failures in 15 min) · `403 ACCOUNT_INACTIVE` · `403 WRONG_APP` (e.g. therapist on panel). `app=panel` accepts roles super_admin, admin, front_desk; the panel then routes to `/admin` or `/frontdesk` by role. While `mustChangePassword` is true, every endpoint except `/auth/password`, `/auth/logout`, `/me` returns `403 PASSWORD_CHANGE_REQUIRED`.

`POST /auth/password` `{ "currentPassword": "…", "newPassword": "min 8, 1 letter + 1 digit" }` → 200 `{ "changed": true }`; revokes other refresh tokens.

## 3. Parent app

| Method | Path | Roles | Screen | Notes |
|---|---|---|---|---|
| GET | `/parent/home` | PA | P-04 | `{ child, dueTotalPaise, nextDue, todaySessions[], monthHours{attended,plan}, newVideos[] }` |
| POST | `/auth/guest` | PUB | P-27 | `{ name, mobile }` → `{ guestUser, guestToken }` (upserts `guest_users`) |
| GET | `/parent/child` | PA | P-13 | Child 360: profile + plan + `intake` (health) + parents + fees + schedule + attendance + consent |
| GET | `/parent/timetable` | PA | P-22 | `{ sessions: [...] }` (supports `?view=week|month|year|custom&from=&to=`) |
| GET | `/parent/attendance?from=&to=` | PA | P-12 | `{ days:[{date,mark,hours,therapy,therapist,room,scheduledStart,scheduledEnd}], attendedHours, planHours }` |
| GET | `/parent/fees` | PA | P-05 | `{ plan{hours,slabPaise,discountPaise,netPaise}, open:[Fee], qrProofs:[…], recentReceipts:[…] }` |
| GET | `/parent/receipts` | PA | P-10 | paginated `[Receipt]` |
| GET | `/receipts/:id/pdf` | PA (own), SA, AD | P-11, A-10, A-06 | Official printable/downloadable fee receipt PDF |
| GET | `/parent/upi` | PA | P-24 | `{ vpa, payee, qrImageUrl? , feeId, amountPaise, note }` |
| GET | `/parent/qr-proofs` | PA | P-25 | `[QrProof]` |
| POST | `/parent/ptm` | PA | P-30 | `{ date, time, note? }` → books PTM against Super Admin PTM availability |
| POST | `/guest/enquiries` | GU | P-29 | `{ parentName, mobile, childName, age, concern, notes?, appointment?: { date, time } }` |
| GET | `/owner/slots?date=&kind=OPD|PTM` | FD, SA, PA, GU | P-29, P-30, FD-07 | Live free slots from Super Admin `owner_availability`, minus `holidays` & booked `appointments` |
| GET | `/notifications` · POST `/notifications/:id/read` | PA, TH | P-23 | paginated |
| GET | `/settings/public` | any logged in | P-15 | centre name, phones, email, address |

**Fee** object
```json
{ "id": "uuid", "month": "2026-12", "amountPaise": 2500000, "paidPaise": 0, "balancePaise": 2500000,
  "dueOn": "2026-12-10", "status": "due", "canPayOnline": true, "canPayQr": true }
```
`canPayOnline/canPayQr` are false when status is `awaiting_verification` or `paid`.

### 3.1 Online payment (F-13)

| Method | Path | Roles | Notes |
|---|---|---|---|
| POST | `/payments/orders` | PA | `{ feeId }` → creates provider order for the **full balance** of that fee |
| GET | `/payments/orders/:id` | PA | poll status after checkout: `created|pending|captured|failed` + `receiptId` |
| POST | `/webhooks/payments/:provider` | gateway (HMAC) | see INTEGRATIONS.md §1 |

`POST /payments/orders` → 201
```json
{ "orderId": "uuid", "provider": "razorpay", "providerOrderId": "order_PQ7…", "keyId": "rzp_live_…",
  "amountPaise": 2500000, "currency": "INR", "prefill": { "name": "Shalini Rana", "contact": "9812044871" },
  "notes": { "feeId": "uuid", "admissionNo": "BLS-2026-014" } }
```
Errors: `409 FEE_NOT_PAYABLE` (paid / awaiting verification) · `404` (not own fee). The app opens the provider SDK with these values, then polls `GET /payments/orders/:id` every 2 s for up to 60 s → P-07 / P-08 / P-09. The app's SDK success callback is **never** trusted to mark a fee paid.

### 3.2 UPI QR proof (F-14)

| Method | Path | Roles | Notes |
|---|---|---|---|
| POST | `/uploads/presign` | PA, FD, SA, AD, PUB(token) | `{ purpose, contentType, sizeBytes }` → `{ fileId, uploadUrl, expiresIn }` (PUT to R2) |
| POST | `/qr-proofs` | PA | `{ feeId, fileId, utr, amountPaise, paidOn, upiApp? }` |

`POST /qr-proofs` → 201 `{ id, code: "QR-0047", status: "pending" }`; the fee moves to `awaiting_verification`. Errors: `422` (UTR not 12 digits, file missing) · `409 UTR_USED` "This UTR has already been used" · `409 PROOF_PENDING` (one pending proof per fee) · `409 FEE_NOT_PAYABLE`.

## 4. Public questionnaire (`/q/:token`)

| Method | Path | Roles | Notes |
|---|---|---|---|
| GET | `/public/intake/:token` | PUB | `{ centre{name,phones}, childName, parentName, appointment{startsAt}? }` · `410 LINK_EXPIRED` if used/expired |
| POST | `/public/intake/:token` | PUB | full questionnaire (below) → 201; marks link used, enquiry `intake_status = filled_link` |

Questionnaire body (same shape for `PUT /enquiries/:id/intake`):
```json
{ "child": { "name": "Advik Rana", "age": 4, "gender": "boy", "place": "Model Town, Karnal",
             "weightKg": 16, "heightCm": 102, "diagnosis": "Speech and language delay", "aadhaarLast4": "4821" },
  "issues": ["Speech Delay", "Oral Sensory Issues"],            // values from the 16 intake conditions
  "foodAllergyDetails": null, "medicines": "None",
  "father": { "name": "Rahul Rana", "age": 34, "place": "Karnal", "occupation": "Business", "mobile": "9813451207", "aadhaarLast4": null },
  "mother": { "name": "Shalini Rana", "age": 31, "place": "Karnal", "occupation": "Homemaker", "mobile": "9813422091", "aadhaarLast4": null },
  "reportFileId": "uuid | null",
  "declaration": { "accepted": true, "name": "Shalini Rana", "textVersion": "decl-v1" } }
```
`aadhaarLast4` must match `^[0-9]{4}$` or be null; a longer number returns 422 (BR-14). `declaration.accepted` must be true (422 otherwise).

## 5. Front desk & admin — enquiries, appointments, intake

| Method | Path | Roles | Screen | Notes |
|---|---|---|---|---|
| GET | `/enquiries?status=&q=&page=` | FD, SA, AD | FD-03, A-03 | includes `loggedBy`, `intakeStatus`, `appointment?` |
| POST | `/enquiries` | FD, SA | FD-03 | `{ childName, childAge, parentName, mobile, concern, source, notes?, followUpOn?, appointment?: { startsAt } }` → creates enquiry and, if `appointment` given, books it in the same transaction. Response includes `duplicateOf?` warning when the mobile has an open enquiry. |
| PATCH | `/enquiries/:id` | FD, SA | FD-03 | `{ status: "follow_up" \| "not_interested", followUpOn?, notes? }` |
| GET | `/owner/slots?date=2026-12-02` | FD, SA | FD-03, FD-07 | `{ date, slots:[{ startsAt, free }] }` — empty on blocked/unavailable days |
| POST | `/enquiries/:id/appointment` | FD, SA | FD-03 | `{ startsAt }` → `409 SLOT_TAKEN` "This slot was just taken" · sends SMS |
| GET | `/appointments?from=&to=` | FD, SA | FD-07, A-24 | each with `enquiry{child, age, concern, parent, mobile, source, loggedBy}`, `intakeStatus` |
| PATCH | `/appointments/:id` | FD (reschedule, cancel, arrived, no_show), SA (all incl. attended, joined, not_interested) | FD-07, A-24 | `{ action: "reschedule", startsAt }` or `{ status }`; invalid transition → 409 |
| POST | `/enquiries/:id/intake-link` | FD, SA | FD-12 | creates token (7 days) + SMS → `{ sentTo, expiresAt }` |
| PUT | `/enquiries/:id/intake` | FD, SA | FD-12 | questionnaire typed from paper; `declaration.method = "paper"`; FD may call once (409 if already filled) |
| GET | `/enquiries/:id/intake` | SA, ADf | A-19 | full questionnaire + report URL + consent; writes `audit_log` `health.read`. FD gets `403`. |

## 6. Students

| Method | Path | Roles | Screen | Notes |
|---|---|---|---|---|
| GET | `/search?q=` | FD, SA, AD | top bar | children + parents by name/mobile/admission no. (min 2 chars, 10 results) |
| GET | `/students?q=&status=&therapistId=&page=` | FD, SA, AD | FD-02, A-05 | list; `export=xlsx` for SA/AD |
| GET | `/students/:id?view=360` | FD, SA, AD | FD-04 | **no fee or health fields**: profile, parents (names, mobile), therapies, timetable, attendance summary, lifecycle `[ {event, at} ]` |
| GET | `/students/:id?view=full` | SA, AD | A-06 | adds plan + discount, enrolments, consent; `intake` only for SA/ADf (audit-logged) |
| POST | `/students` | SA | A-04 | admission (below) |
| PATCH | `/students/:id` | SA | A-06 | `{ name?, address?, hoursPerDay?, discountPaise?, status? }` — status change audit-logged |
| PUT | `/students/:id/enrolments` | SA | A-04, A-06 | `[ { therapyTypeId, therapistId } ]` (replace set) |
| PUT | `/students/:id/intake` | SA | A-06 | edit health fields (after a parent correction request) |
| GET | `/correction-requests?status=open` · PATCH `/correction-requests/:id` | SA | A-02, A-06 | mark done |

`POST /students`
```json
{ "fromEnquiryId": "uuid | null",
  "child": { "name": "Yuvraj Sandhu", "dob": "2021-03-14", "gender": "boy", "address": "House 482, Sector 13, Urban Estate, Karnal" },
  "intake": { /* questionnaire body (§4) — copied from the enquiry when fromEnquiryId is set */ },
  "login": { "relation": "mother", "mobile": "9812390547", "email": null },
  "enrolments": [ { "therapyTypeId": "uuid", "therapistId": "uuid" } ],
  "plan": { "hoursPerDay": 2.5, "discountPaise": 200000, "joinedOn": "2026-12-07" } }
```
201 → `{ id, admissionNo: "BLS-2026-015", parentUserId, tempPasswordSent: true }`. Errors: `409 PARENT_HAS_CHILD` (mobile already a parent — one child per login) · `422` · `409 CONSENT_REQUIRED` (intake without declaration). The enquiry becomes `converted` with `studentId`.

## 7. Timetable & attendance

| Method | Path | Roles | Screen | Notes |
|---|---|---|---|---|
| GET | `/timetable?weekday=1` · `?studentId=` · `?therapistId=` | FD, SA, AD | FD-09, A-25 | slots valid today (or `?on=YYYY-MM-DD`) grouped by therapist |
| POST | `/timetable/slots` | FD, SA | FD-09 | `{ studentId, enrolmentId, weekdays:[1,3,5], startAt:"10:00", hours:1, room?, validFrom }` → creates one slot per weekday; `409 SLOT_CLASH` `{ clashes:[{weekday, therapist, child, start, end}] }` |
| PATCH | `/timetable/slots/:id` | FD, SA | FD-09, A-25 | `{ fromDate, startAt?, hours?, therapistId?, room? }` → ends old slot `fromDate − 1`, creates new; `{ fromDate, cancel: true }` ends it |
| GET | `/therapist/today` | TH | T-14 | `{ checkIn{at,late}?, sessions:[{slotId, start, end, child{id,name}, therapy, room, alerts:["Seizures"], mark?}] }` |
| GET | `/therapist/students` · `/therapist/students/:id` | TH | T-04, T-05 | own children only (404 otherwise); detail includes intake health (audit-logged) |
| POST | `/sessions/attendance` | TH (own, today), SA | T-06 | `{ slotId, sessionDate, mark, hours }` → `409 NOT_TODAY` for TH on past dates |
| PUT | `/sessions/attendance/:id` | TH (same day), SA (any, audit) | T-06 | `{ mark, hours }` |
| GET | `/therapist/log?month=` | TH | T-07 | days, hours, total |
| GET | `/reports/attendance?month=&export=xlsx` | SA, AD | A-12 | per child: attended, plan, gap |

## 8. Fees, payments, receipts (admin)

| Method | Path | Roles | Screen | Notes |
|---|---|---|---|---|
| GET | `/fee-slabs` | FD, SA, AD | FD-10, A-07 | current slabs |
| PUT | `/fee-slabs` | SA | A-07 | `{ effectiveFrom: "2027-01-01", slabs:[{hours, monthlyPaise}] }` |
| GET | `/students/:id/ledger` | FD, SA, AD | FD-11, A-06 | `{ entries:[{date, type:"fee"\|"payment", month, amountPaise, source?, receiptNo?, ref?}], balancePaise, creditPaise }` |
| GET | `/dues?filter=due\|overdue\|awaiting` | FD, SA, AD | FD-06, A-08 | grouped; awaiting verification separate |
| POST | `/fees/:id/remind` | SA, AD | A-08 | manual push + SMS |
| POST | `/payments/offline` | SA, AD | A-09 | below |
| POST | `/payments/:id/adjust-excess` | SA | A-06 | apply excess as credit to next fee (BR-06) |
| GET | `/qr-proofs?status=pending` | SA, AD | A-18 | with signed screenshot URL |
| POST | `/qr-proofs/:id/verify` | SA, AD | A-18 | → payment `upi_qr` + receipt; `409 ALREADY_DECIDED` |
| POST | `/qr-proofs/:id/reject` | SA, AD | A-18 | `{ reason }` required → fee back to due/overdue |
| GET | `/receipts?q=&source=&from=&to=` | SA, AD | A-10 | |
| GET | `/reports/collections?from=&to=&export=xlsx` | SA, AD | A-11 | `{ bySource:{gateway,upi_qr,cash,other}, byDay:[…], totalPaise }` |
| GET | `/dashboard` | SA, AD | A-02 | today/month collections by source, dues, pending QR (count, sum), today's offline entries, active students, today's appointments, open correction requests |

`POST /payments/offline`
```json
{ "feeId": "uuid", "source": "cash", "amountPaise": 1500000, "receivedOn": "2026-12-04",
  "registerRef": "Pg 42 · #3", "collectedBy": "uuid-of-front-desk-user", "reference": null }
```
201 → `{ paymentId, receiptNo: "BLS/2026-27/0418", feeStatus: "part_paid", balancePaise: 1000000 }`. Rules: `source` cash \| cheque \| transfer; `reference` required for cheque/transfer; `registerRef` required for cash and unique (`409 DUPLICATE_REF`); amount > balance → stored with `excess` for the surplus only if the fee is already paid, otherwise 422 `AMOUNT_EXCEEDS_BALANCE`. **FD always 403.**

## 9. Appointments setup, learn, staff, holidays, guests, setup

| Method | Path | Roles | Notes |
|---|---|---|---|
| GET/PUT | `/owner/availability` | SA (M), FD/PA/GU (V) | `{ opdDays, opdStart, opdEnd, opdStep, opdSlots, ptmDays, ptmStart, ptmEnd, ptmStep, ptmSlots, blocked }` |
| GET/POST/PATCH/DELETE | `/holidays` | SA (M), FD/PA/GU (V) | Centre holiday calendar (`A-32`) |
| GET | `/guest-users` | SA, AD, FD | Guest Users Master (`FD-24`, `A-34`) with enquiry/OPD/admission status |
| GET/POST/PATCH | `/rooms` | SA, FD | Therapy rooms master (`FD-17`) |
| GET | `/videos` · `/playlists/:id` | SA, AD, TH, PA, GU | YouTube Data API v3 synced Videos, Shorts, Playlists, Courses |

| Method | Path | Roles | Screen | Notes |
|---|---|---|---|---|
| GET / PUT | `/owner/availability` | SA | A-23 | `{ slotMinutes, slots:[{weekday, startAt}], blockedDates:[{day, reason}] }` |
| GET | `/videos?topic=&q=&page=` | PA, TH, SA | P-18, T-16, A-22 | apps get non-hidden, pinned first; `?all=1` for SA |
| PATCH | `/videos/:id` | SA | A-22 | `{ topic?, pinned?, hidden? }` |
| POST | `/videos/sync` | SA | A-22 | queue an immediate sync |
| POST | `/recommendations` | TH (own children), SA | T-16, A-22 | `{ videoId, studentId, note? }` → notifies parent |
| POST | `/staff/check-in` · `/staff/check-out` | TH | T-14 | server time; `409 ALREADY_CHECKED_IN` / `NOT_CHECKED_IN` |
| GET | `/staff/me/attendance?month=` | TH | T-15 | |
| GET | `/staff/me/leave` | TH | T-08 | `{ balances:[{typeId,name,allowed,used,left}], requests:[…] }` |
| POST | `/staff/me/leave` | TH | T-08 | `{ leaveTypeId, fromDate, toDate, halfDay?, reason }` → `422 INSUFFICIENT_BALANCE` / `NOTICE_RULE` |
| GET | `/staff/attendance?date=` | SA, AD | A-26 | board |
| GET | `/reports/staff?month=&export=xlsx` | SA, AD | A-26 | |
| GET | `/leave-requests?status=` · POST `/leave-requests/:id/decide` | SA | A-27 | `{ decision: "approved"\|"rejected", note? }` |
| GET / PUT | `/leave-policy` | SA | A-28 | `{ lateAfter:"09:45", types:[{id,name,daysPerYear,noticeDays,carryForwardDays,halfDayAllowed,active}] }` |
| GET / POST / PATCH | `/therapy-types` | SA (write), all staff (read) | A-13 | deactivate instead of delete |
| GET / POST / PATCH | `/users?role=` | SA | A-15 | create `{ role, name, mobile, email?, adminAccess?, speciality?, shift? }` → temp password SMS; PATCH `{ status }` deactivates |
| POST | `/users/:id/reset-password` | SA | A-15, A-06 | new temp password SMS |
| GET / PUT | `/settings` | SA | A-16 | centre, ownerName, receipt, fees, upi, youtube, staff (gateway secrets never returned — only `keyIdMasked`) |

## 10. Object shapes (reference)

```json
// QrProof
{ "id": "uuid", "code": "QR-0047", "feeId": "uuid", "month": "2026-12", "amountPaise": 2500000, "utr": "433519204871",
  "paidOn": "2026-12-08", "upiApp": "PhonePe", "status": "pending", "reason": null, "uploadedAt": "2026-12-08T05:12:00Z",
  "screenshotUrl": "signed-url (admin only)" }
// Receipt
{ "id": "uuid", "no": "BLS/2026-27/0418", "month": "2026-12", "amountPaise": 1500000, "source": "cash",
  "issuedAt": "2026-12-04T13:40:00Z", "studentName": "Ishaan Goyal", "admissionNo": "BLS-2025-031" }
// Session (therapist today)
{ "slotId": "uuid", "start": "11:00", "end": "12:00", "child": { "id": "uuid", "name": "Reyansh Kalra" },
  "therapy": "Speech Therapy", "room": "Room 2", "alerts": ["Food Allergy"], "mark": null }
```
