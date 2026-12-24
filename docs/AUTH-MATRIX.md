# Blessings — Auth & Permission Matrix v1.0

Source: Blueprint §18 RBAC, PRD BR-03, BR-13, LD-02. Enforced in the API on **every request** (middleware `requireRole(...)` + ownership checks in services), never only by hiding UI.

## 1. Roles

| Code | Role | Logs in to | Created by |
|---|---|---|---|
| SA | super_admin (owner) | Super admin panel | Seed script (one) |
| AD | admin — access `full` (ADf) or `fees_reports` | Super admin panel | SA |
| FD | front_desk | Front desk panel | SA |
| TH | therapist | Therapist app | SA |
| PA | parent | Parent app | Admission (`POST /students`) |
| GU | guest | Parent app (Guest mode) | Self sign-up (`P-27` / `POST /auth/guest`) |
| PUB | holder of a questionnaire link token | `/q/:token` | FD/SA sends link |

A mobile number may hold at most one panel role and, separately, the parent role (`UNIQUE (mobile, role)` + one-panel-role check in the users service).

## 2. Matrix

E = create/edit · V = view · A = approve/record · M = manage all · W1 = write once (no read-back) · own = only own records/assigned children · – = 403

| Resource / action | SA | ADf | AD fees | FD | TH | PA |
|---|---|---|---|---|---|---|
| Enquiries (list, create, update) | M | V | V | E | – | – |
| Guest users (list, view) | M | V | V | V | – | E own (`GU`) |
| Owner appointments (OPD): book, reschedule, cancel, arrived, no-show | M | V | V | E | – | E own (`GU` self-book) |
| Owner appointments (PTM): book, view | M | V | V | E | – | E own (`PA` self-book) |
| Owner appointments: attended, joined, not interested | M | – | – | – | – | – |
| Owner availability (separate OPD & PTM) & holidays | M | – | – | V (slots) | – | V (free slots) |
| Questionnaire link send | E | – | – | E | – | – |
| Questionnaire / health read | M (audit) | V (audit) | – | – | V own (audit) | V own |
| Questionnaire / health write | M | – | – | W1 (paper entry) | – | – |
| Students: list, search, Student 360 | M | V | V | E (admit/edit, no discount, no health) | own | own (Child 360) |
| Students: discount, status, plan | M | – | – | – | – | – |
| Teachers, rooms, therapy types (specialities), allocations | M | V | V | E | V | – |
| Timetable slots | M | V | V | E | V own | V own |
| Session attendance mark | M (any date, audit) | V | V | V | E own, today only | V own |
| Fee slabs | M | V | V | V | – | V (own plan) |
| Fees, ledger, dues | M | V | V | V | – | V own |
| Record offline payment | A | A | A | **–** | – | – |
| Verify / reject QR proof | A | A | A | **–** | – | – |
| Gateway order | – | – | – | – | – | E own |
| Upload QR proof | – | – | – | – | – | E own |
| Receipts | M | V | V | V (numbers on ledger) | – | V own |
| Reports (collections, attendance, staff) | M | V | V | – | – | – |
| Dashboard | M | V | V | – | – | – |
| Videos: list/watch (Videos, Shorts, Playlists, Courses) | M | V | V | – | V | V (`PA` + `GU`) |
| Videos: topic, pin, hide, sync | M | – | – | – | – | – |
| Staff self check-in/out (Teachers & Front Desk), own leave | – | – | – | E own (shifts) | E own | – |
| Staff attendance board, leave decisions, leave policy | M | V | V | – | – | – |
| Users: create, deactivate, reset password | M | – | – | – | – | – |
| Settings | M | V | V | – | – | – |
| Audit log | V | – | – | – | – | – |

## 3. Ownership checks (service layer)

- **Parent:** every `/parent/*`, receipt PDF, order and QR proof query filters by `students.parent_user_id = req.user.id`. A foreign id returns **404** (not 403) so ids cannot be probed.
- **Therapist:** child access requires an active `enrolments` row with `therapist_id = req.user.id`. Attendance writes require the slot's `therapist_id = req.user.id` and `session_date = today (IST)`.
- **Front desk:** Student 360 serializer strips `discountPaise`, ledger is a separate endpoint, and the `intake` object is never included. `PUT /enquiries/:id/intake` is accepted only when `intake_status` is `not_started` or `link_sent`.
- **Health reads** (`GET /enquiries/:id/intake`, `GET /students/:id?view=full` with intake, `GET /therapist/students/:id`) insert `audit_log(action='health.read')`.

## 4. Sessions and passwords

- Access JWT 15 min (HS256, `JWT_SECRET`), refresh token 30 days, rotated on every refresh; reuse of an old refresh token revokes the whole family.
- Temporary passwords: 10 characters, random, SMS only, `must_change_password = true`.
- Password rules: ≥ 8 characters with at least one letter and one digit; bcrypt cost 12.
- Lockout: 5 failed logins within 15 minutes → `locked_until = now() + 15 min` (423).
- Deactivating a user revokes all their refresh tokens; the next request with a live access token is refused by a `status` check in the auth middleware (cached ≤ 60 s).
