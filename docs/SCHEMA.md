# Blessings — Database Schema v1.0

- **Database:** PostgreSQL 15+ (Supabase `db` container used as plain Postgres, Tier 1). Schema **`blessings`**, role **`blessings_user`** (owns only this schema + `extensions`). See `DEPLOYMENT.md` for provisioning.
- **Source:** Blueprint §16 Data model, PRD §6 business rules, SCREEN-MAP §7 implied tables.
- **Rules:** schema changes only through numbered migrations in `apps/api/migrations/` (never edit an applied migration). Money = integer paise (`*_paise BIGINT`). Times = `TIMESTAMPTZ` (UTC). Dates = `DATE` (IST calendar day). IDs = `UUID` via `gen_random_uuid()`. Every table has `created_at`, most have `updated_at` (trigger). No RLS, no Supabase Auth — Express enforces access (AUTH-MATRIX.md).

## 1. Migration 001 — base

```sql
CREATE SCHEMA IF NOT EXISTS blessings;
SET search_path = blessings, extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA extensions;   -- exclusion constraints
CREATE EXTENSION IF NOT EXISTS citext WITH SCHEMA extensions;

CREATE OR REPLACE FUNCTION touch_updated_at() RETURNS trigger AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$ LANGUAGE plpgsql;

-- Enums
CREATE TYPE user_role        AS ENUM ('super_admin','admin','front_desk','therapist','parent');
CREATE TYPE admin_access     AS ENUM ('full','fees_reports');
CREATE TYPE user_status      AS ENUM ('active','inactive');
CREATE TYPE enquiry_status   AS ENUM ('new','follow_up','appointment_booked','converted','not_interested');
CREATE TYPE appt_status      AS ENUM ('booked','arrived','attended','joined','not_interested','no_show','cancelled');
CREATE TYPE intake_status    AS ENUM ('not_started','link_sent','filled_link','filled_paper');
CREATE TYPE consent_method   AS ENUM ('link','paper');
CREATE TYPE student_status   AS ENUM ('active','paused','discharged');
CREATE TYPE session_mark     AS ENUM ('attended','absent','cancelled');
CREATE TYPE fee_status       AS ENUM ('due','overdue','awaiting_verification','part_paid','paid');
CREATE TYPE payment_source   AS ENUM ('gateway','upi_qr','cash','cheque','transfer');
CREATE TYPE qr_status        AS ENUM ('pending','verified','rejected');
CREATE TYPE order_status     AS ENUM ('created','pending','captured','failed');
CREATE TYPE leave_status     AS ENUM ('pending','approved','rejected','cancelled');
CREATE TYPE staff_day_status AS ENUM ('present','late','absent','on_leave');
CREATE TYPE notif_kind       AS ENUM ('fee_reminder','fee_overdue','payment_success','qr_verified','qr_rejected','recommendation','leave_decision','leave_request','correction_request','general');
```

## 2. Migration 002 — identity, settings, audit

```sql
SET search_path = blessings, extensions;

CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role          user_role NOT NULL,
  admin_access  admin_access,                       -- only for role = admin
  name          TEXT NOT NULL,
  mobile        TEXT NOT NULL CHECK (mobile ~ '^[6-9][0-9]{9}$'),   -- 10 digits, stored without +91
  email         CITEXT,
  password_hash TEXT NOT NULL,                      -- bcrypt cost 12
  must_change_password BOOLEAN NOT NULL DEFAULT true,
  status        user_status NOT NULL DEFAULT 'active',
  speciality    TEXT,                               -- therapists
  shift         TEXT,                               -- front desk
  failed_logins INT NOT NULL DEFAULT 0,
  locked_until  TIMESTAMPTZ,
  last_login_at TIMESTAMPTZ,
  created_by    UUID REFERENCES users(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (mobile, role),
  CHECK ((role = 'admin') = (admin_access IS NOT NULL))
);
CREATE UNIQUE INDEX users_email_uq ON users (email) WHERE email IS NOT NULL;
CREATE TRIGGER users_touch BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE refresh_tokens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL UNIQUE,                 -- sha256 of the opaque token
  family_id   UUID NOT NULL,                        -- rotation family; reuse => revoke family
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ,
  user_agent  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE device_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  fcm_token  TEXT NOT NULL UNIQUE,
  platform   TEXT NOT NULL CHECK (platform IN ('android','ios')),
  app        TEXT NOT NULL CHECK (app IN ('parent','therapist')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Single-row settings (key/value keeps migrations simple)
CREATE TABLE settings (
  key        TEXT PRIMARY KEY,
  value      JSONB NOT NULL,
  updated_by UUID REFERENCES users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- keys: centre {name, tagline, address, phones[], email, logo_file_id}, owner_name, receipt {prefix, footer},
--       fees {due_day, reminder_days_before, overdue_every_days}, upi {vpa, payee, bank, qr_file_id},
--       gateway {provider, key_id_masked}, youtube {channel_id, uploads_playlist_id}, staff {late_after}

CREATE TABLE files (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  r2_key       TEXT NOT NULL UNIQUE,
  purpose      TEXT NOT NULL CHECK (purpose IN ('diagnosis_report','qr_proof','receipt_pdf','logo','upi_qr','export')),
  content_type TEXT NOT NULL,
  size_bytes   BIGINT NOT NULL CHECK (size_bytes <= 10485760),
  uploaded_by  UUID REFERENCES users(id),           -- null for public questionnaire uploads
  confirmed    BOOLEAN NOT NULL DEFAULT false,      -- set after HEAD check on R2
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_log (
  id         BIGSERIAL PRIMARY KEY,
  actor_id   UUID REFERENCES users(id),
  action     TEXT NOT NULL,          -- e.g. 'health.read','payment.offline.create','qr.verify','fee_slab.update','attendance.edit'
  entity     TEXT NOT NULL,
  entity_id  TEXT NOT NULL,
  meta       JSONB,
  ip         INET,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX audit_entity_idx ON audit_log (entity, entity_id);
```

## 3. Migration 003 — enquiries, owner appointments, intake

```sql
SET search_path = blessings, extensions;

CREATE TABLE enquiries (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code          TEXT NOT NULL UNIQUE,              -- E-121 (sequence enquiry_code_seq)
  child_name    TEXT NOT NULL,
  child_age     SMALLINT NOT NULL CHECK (child_age BETWEEN 0 AND 25),
  parent_name   TEXT NOT NULL,
  mobile        TEXT NOT NULL CHECK (mobile ~ '^[6-9][0-9]{9}$'),
  concern       TEXT NOT NULL,
  source        TEXT NOT NULL,
  notes         TEXT,
  status        enquiry_status NOT NULL DEFAULT 'new',
  follow_up_on  DATE,
  intake_status intake_status NOT NULL DEFAULT 'not_started',
  student_id    UUID,                              -- set on conversion (FK added in 004)
  logged_by     UUID NOT NULL REFERENCES users(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE SEQUENCE enquiry_code_seq START 101;
CREATE INDEX enquiries_status_idx ON enquiries (status, follow_up_on);
CREATE INDEX enquiries_mobile_idx ON enquiries (mobile);
CREATE TRIGGER enquiries_touch BEFORE UPDATE ON enquiries FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE owner_availability (       -- one row per weekday slot
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  weekday   SMALLINT NOT NULL CHECK (weekday BETWEEN 1 AND 7),   -- ISO: 1 = Monday
  start_at  TIME NOT NULL,
  UNIQUE (weekday, start_at)
);
CREATE TABLE owner_blocked_dates (day DATE PRIMARY KEY, reason TEXT);
-- slot length (minutes) lives in settings key 'owner_slot_minutes' (default 30)

CREATE TABLE owner_appointments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code        TEXT NOT NULL UNIQUE,                -- OA-059
  enquiry_id  UUID NOT NULL REFERENCES enquiries(id),
  starts_at   TIMESTAMPTZ NOT NULL,
  minutes     SMALLINT NOT NULL DEFAULT 30,
  status      appt_status NOT NULL DEFAULT 'booked',
  booked_by   UUID NOT NULL REFERENCES users(id),
  outcome_by  UUID REFERENCES users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE SEQUENCE appt_code_seq START 51;
-- one live appointment per slot (cancelled ones free the slot)
CREATE UNIQUE INDEX owner_appt_slot_uq ON owner_appointments (starts_at) WHERE status NOT IN ('cancelled');
CREATE TRIGGER owner_appt_touch BEFORE UPDATE ON owner_appointments FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE intake_links (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id  UUID NOT NULL REFERENCES enquiries(id),
  token_hash  TEXT NOT NULL UNIQUE,               -- sha256 of 32-byte random token; raw token only in the SMS
  expires_at  TIMESTAMPTZ NOT NULL,               -- created_at + 7 days
  used_at     TIMESTAMPTZ,
  sent_by     UUID NOT NULL REFERENCES users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE consents (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  given_by_name TEXT NOT NULL,
  method        consent_method NOT NULL,
  text_version  TEXT NOT NULL,                    -- e.g. 'decl-v1'
  given_at      TIMESTAMPTZ NOT NULL,
  ip            INET,                              -- link method
  recorded_by   UUID REFERENCES users(id),         -- paper method (receptionist)
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE intakes (                             -- the General Questionnaire for Parents
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id      UUID UNIQUE REFERENCES enquiries(id),
  student_id      UUID UNIQUE,                     -- FK added in 004; set on admission
  consent_id      UUID NOT NULL REFERENCES consents(id),
  child_name      TEXT NOT NULL,
  child_age       SMALLINT,
  gender          TEXT CHECK (gender IN ('boy','girl','other')),
  place           TEXT,
  weight_kg       NUMERIC(5,1),
  height_cm       NUMERIC(5,1),
  diagnosis       TEXT,
  child_aadhaar_last4 CHAR(4) CHECK (child_aadhaar_last4 ~ '^[0-9]{4}$'),
  issues          TEXT[] NOT NULL DEFAULT '{}',    -- subset of the 16 intake conditions (seed list in code)
  food_allergy_details TEXT,
  medicines       TEXT,
  father          JSONB,   -- {name, age, place, occupation, mobile, aadhaar_last4}
  mother          JSONB,   -- same shape
  report_file_id  UUID REFERENCES files(id),
  method          consent_method NOT NULL,
  filled_by       UUID REFERENCES users(id),       -- null when filled by parent via link
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER intakes_touch BEFORE UPDATE ON intakes FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
```

## 4. Migration 004 — students, therapies, timetable, attendance

```sql
SET search_path = blessings, extensions;

CREATE TABLE therapy_types (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name      TEXT NOT NULL UNIQUE,
  short     TEXT NOT NULL,
  active    BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE students (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admission_no    TEXT NOT NULL UNIQUE,            -- BLS-2026-014
  name            TEXT NOT NULL,
  dob             DATE NOT NULL,
  gender          TEXT NOT NULL CHECK (gender IN ('boy','girl','other')),
  address         TEXT,
  parent_user_id  UUID NOT NULL UNIQUE REFERENCES users(id),   -- one child per parent login (BR-15)
  parent_relation TEXT NOT NULL CHECK (parent_relation IN ('mother','father','guardian')),
  hours_per_day   NUMERIC(2,1) NOT NULL CHECK (hours_per_day IN (1,1.5,2,2.5,3,3.5,4,4.5,5,5.5,6)),
  discount_paise  BIGINT NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  status          student_status NOT NULL DEFAULT 'active',
  joined_on       DATE NOT NULL DEFAULT current_date,
  enquiry_id      UUID REFERENCES enquiries(id),
  created_by      UUID NOT NULL REFERENCES users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER students_touch BEFORE UPDATE ON students FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TABLE admission_sequences (year INT PRIMARY KEY, last_no INT NOT NULL DEFAULT 0);
ALTER TABLE enquiries ADD CONSTRAINT enquiries_student_fk FOREIGN KEY (student_id) REFERENCES students(id);
ALTER TABLE intakes   ADD CONSTRAINT intakes_student_fk   FOREIGN KEY (student_id) REFERENCES students(id);

CREATE TABLE correction_requests (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id),
  note       TEXT NOT NULL CHECK (length(note) BETWEEN 3 AND 1000),
  status     TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','done')),
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE enrolments (                          -- therapy + therapist per child
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id      UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  therapy_type_id UUID NOT NULL REFERENCES therapy_types(id),
  therapist_id    UUID NOT NULL REFERENCES users(id),
  active          BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (student_id, therapy_type_id)
);
CREATE INDEX enrolments_therapist_idx ON enrolments (therapist_id) WHERE active;

CREATE TABLE timetable_slots (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id      UUID NOT NULL REFERENCES students(id),
  enrolment_id    UUID NOT NULL REFERENCES enrolments(id),
  therapist_id    UUID NOT NULL REFERENCES users(id),
  weekday         SMALLINT NOT NULL CHECK (weekday BETWEEN 1 AND 6),   -- Mon–Sat
  start_at        TIME NOT NULL,
  end_at          TIME NOT NULL CHECK (end_at > start_at),
  room            TEXT,
  valid_from      DATE NOT NULL,
  valid_to        DATE,                              -- null = open-ended
  created_by      UUID NOT NULL REFERENCES users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- BR-17: no overlap for a therapist / for a child on the same weekday within overlapping validity
  EXCLUDE USING gist (therapist_id WITH =, weekday WITH =,
     tsrange(('2000-01-01'::date + start_at), ('2000-01-01'::date + end_at)) WITH &&,
     daterange(valid_from, COALESCE(valid_to, 'infinity'::date), '[]') WITH &&),
  EXCLUDE USING gist (student_id WITH =, weekday WITH =,
     tsrange(('2000-01-01'::date + start_at), ('2000-01-01'::date + end_at)) WITH &&,
     daterange(valid_from, COALESCE(valid_to, 'infinity'::date), '[]') WITH &&)
);

CREATE TABLE session_attendance (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_id     UUID NOT NULL REFERENCES timetable_slots(id),
  session_date DATE NOT NULL,
  student_id  UUID NOT NULL REFERENCES students(id),
  therapist_id UUID NOT NULL REFERENCES users(id),
  mark        session_mark NOT NULL,
  hours       NUMERIC(3,1) NOT NULL CHECK (hours >= 0 AND hours <= 6 AND (hours * 2) = floor(hours * 2)),
  marked_by   UUID NOT NULL REFERENCES users(id),
  marked_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (slot_id, session_date),
  CHECK (mark = 'attended' OR hours = 0)
);
CREATE INDEX attendance_student_month_idx ON session_attendance (student_id, session_date);
```

## 5. Migration 005 — fees, payments, receipts

```sql
SET search_path = blessings, extensions;

CREATE TABLE fee_slabs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hours         NUMERIC(2,1) NOT NULL,
  monthly_paise BIGINT NOT NULL CHECK (monthly_paise > 0),
  effective_from DATE NOT NULL,                    -- first day of a month
  created_by    UUID REFERENCES users(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (hours, effective_from)
);

CREATE TABLE fees (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id     UUID NOT NULL REFERENCES students(id),
  month          DATE NOT NULL CHECK (extract(day FROM month) = 1),
  slab_hours     NUMERIC(2,1) NOT NULL,
  slab_paise     BIGINT NOT NULL,
  discount_paise BIGINT NOT NULL DEFAULT 0,
  credit_applied_paise BIGINT NOT NULL DEFAULT 0, -- BR-06 excess adjusted
  amount_paise   BIGINT NOT NULL CHECK (amount_paise >= 0),   -- slab − discount − credit
  due_on         DATE NOT NULL,
  status         fee_status NOT NULL DEFAULT 'due',
  paid_paise     BIGINT NOT NULL DEFAULT 0,       -- maintained by settle_fee()
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, month)
);
CREATE INDEX fees_status_idx ON fees (status, due_on);
CREATE TRIGGER fees_touch BEFORE UPDATE ON fees FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE payment_orders (                      -- gateway orders
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fee_id          UUID NOT NULL REFERENCES fees(id),
  provider        TEXT NOT NULL,                   -- 'razorpay' | 'cashfree'
  provider_order_id TEXT NOT NULL UNIQUE,
  amount_paise    BIGINT NOT NULL,
  status          order_status NOT NULL DEFAULT 'created',
  failure_reason  TEXT,
  created_by      UUID NOT NULL REFERENCES users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE qr_proofs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code          TEXT NOT NULL UNIQUE,              -- QR-0047
  fee_id        UUID NOT NULL REFERENCES fees(id),
  utr           CHAR(12) NOT NULL UNIQUE CHECK (utr ~ '^[0-9]{12}$'),
  amount_paise  BIGINT NOT NULL,
  paid_on       DATE NOT NULL,
  upi_app       TEXT,
  file_id       UUID NOT NULL REFERENCES files(id),
  status        qr_status NOT NULL DEFAULT 'pending',
  reason        TEXT,
  decided_by    UUID REFERENCES users(id),
  decided_at    TIMESTAMPTZ,
  uploaded_by   UUID NOT NULL REFERENCES users(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (status <> 'rejected' OR reason IS NOT NULL)
);
CREATE UNIQUE INDEX qr_one_pending_per_fee ON qr_proofs (fee_id) WHERE status = 'pending';

CREATE TABLE payments (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fee_id        UUID NOT NULL REFERENCES fees(id),
  source        payment_source NOT NULL,
  ref           TEXT NOT NULL,                     -- gateway payment id | UTR | register "Pg 42 · #3" | cheque/transfer ref
  amount_paise  BIGINT NOT NULL CHECK (amount_paise > 0),
  received_on   DATE NOT NULL,
  excess        BOOLEAN NOT NULL DEFAULT false,    -- BR-06
  collected_by  UUID REFERENCES users(id),         -- front desk user for cash
  entered_by    UUID REFERENCES users(id),         -- null for gateway (system)
  order_id      UUID REFERENCES payment_orders(id),
  qr_proof_id   UUID REFERENCES qr_proofs(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (source, ref)                             -- idempotency for every mode (BR-08, BR-09)
);
CREATE UNIQUE INDEX payments_utr_global_uq ON payments (ref) WHERE source = 'upi_qr';

CREATE TABLE receipt_sequences (fy TEXT PRIMARY KEY, last_no INT NOT NULL DEFAULT 0);   -- '2026-27'
CREATE TABLE receipts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  no          TEXT NOT NULL UNIQUE,                -- BLS/2026-27/0418
  payment_id  UUID NOT NULL UNIQUE REFERENCES payments(id),
  student_id  UUID NOT NULL REFERENCES students(id),
  pdf_file_id UUID REFERENCES files(id),           -- rendered async by job
  issued_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE webhook_events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider    TEXT NOT NULL,
  event_id    TEXT NOT NULL,
  type        TEXT NOT NULL,
  payload     JSONB NOT NULL,
  processed_at TIMESTAMPTZ,
  error       TEXT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (provider, event_id)
);

-- Guard: a fee can only be 'paid' if verified payments cover it (BR-04)
CREATE OR REPLACE FUNCTION fees_paid_guard() RETURNS trigger AS $$
DECLARE covered BIGINT;
BEGIN
  IF NEW.status = 'paid' THEN
    SELECT COALESCE(SUM(amount_paise),0) INTO covered FROM payments WHERE fee_id = NEW.id AND NOT excess;
    IF covered < NEW.amount_paise THEN
      RAISE EXCEPTION 'fee % cannot be paid: covered % < amount %', NEW.id, covered, NEW.amount_paise;
    END IF;
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
CREATE TRIGGER fees_paid_guard BEFORE UPDATE OF status ON fees FOR EACH ROW EXECUTE FUNCTION fees_paid_guard();
```

## 6. Migration 006 — learn, notifications, staff

```sql
SET search_path = blessings, extensions;

CREATE TABLE videos (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  youtube_id   TEXT NOT NULL UNIQUE,
  title        TEXT NOT NULL,
  description  TEXT,
  thumbnail_url TEXT,
  duration_sec INT,
  published_at TIMESTAMPTZ NOT NULL,
  topic        TEXT CHECK (topic IN ('Autism','ADHD','Speech','Learning','Parenting')),
  pinned       BOOLEAN NOT NULL DEFAULT false,
  hidden       BOOLEAN NOT NULL DEFAULT false,
  synced_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE recommendations (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id       UUID NOT NULL REFERENCES videos(id),
  student_id     UUID NOT NULL REFERENCES students(id),
  recommended_by UUID NOT NULL REFERENCES users(id),
  note           TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (video_id, student_id)
);

CREATE TABLE notifications (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id),
  kind       notif_kind NOT NULL,
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  link       TEXT,                                  -- in-app route, e.g. 'qr-payments'
  read_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_idx ON notifications (user_id, created_at DESC);

CREATE TABLE staff_attendance (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id),
  day         DATE NOT NULL,
  check_in_at TIMESTAMPTZ,
  check_out_at TIMESTAMPTZ CHECK (check_out_at IS NULL OR check_out_at > check_in_at),
  late        BOOLEAN NOT NULL DEFAULT false,
  UNIQUE (user_id, day)
);

CREATE TABLE leave_types (
  id          TEXT PRIMARY KEY,                     -- 'cl','sl','el'
  name        TEXT NOT NULL,
  days_per_year NUMERIC(4,1) NOT NULL,
  notice_days SMALLINT NOT NULL DEFAULT 0,
  carry_forward_days NUMERIC(4,1) NOT NULL DEFAULT 0,
  half_day_allowed BOOLEAN NOT NULL DEFAULT false,
  active      BOOLEAN NOT NULL DEFAULT true
);
CREATE TABLE leave_requests (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code        TEXT NOT NULL UNIQUE,                 -- LV-032
  user_id     UUID NOT NULL REFERENCES users(id),
  leave_type_id TEXT NOT NULL REFERENCES leave_types(id),
  from_date   DATE NOT NULL,
  to_date     DATE NOT NULL CHECK (to_date >= from_date),
  days        NUMERIC(4,1) NOT NULL CHECK (days > 0),
  reason      TEXT NOT NULL,
  status      leave_status NOT NULL DEFAULT 'pending',
  decision_note TEXT,
  decided_by  UUID REFERENCES users(id),
  decided_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX leave_user_idx ON leave_requests (user_id, from_date);

CREATE TABLE jobs_log (
  id          BIGSERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  started_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ,
  ok          BOOLEAN,
  summary     JSONB
);

-- CR-01 / CR-03 / CR-04 / CR-06 additions (synced with prototype)
CREATE TABLE guest_users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code        TEXT NOT NULL UNIQUE,                 -- GST-001
  name        TEXT NOT NULL,
  mobile      TEXT NOT NULL UNIQUE,
  joined_date DATE NOT NULL DEFAULT CURRENT_DATE,
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE holidays (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code        TEXT NOT NULL UNIQUE,                 -- HOL-001
  name        TEXT NOT NULL,
  holiday_date DATE NOT NULL UNIQUE,
  category    TEXT NOT NULL DEFAULT 'Festival',     -- National Holiday | Festival | Centre Closure | Half Day
  applies_to  TEXT NOT NULL DEFAULT 'All (Centre Closed)',
  note        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE rooms (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL UNIQUE,
  floor       TEXT NOT NULL DEFAULT 'Ground Floor',
  room_type   TEXT NOT NULL DEFAULT 'General Therapy',
  capacity    SMALLINT NOT NULL DEFAULT 2,
  active      BOOLEAN NOT NULL DEFAULT true
);

-- owner_availability (stored in settings JSONB or dedicated config):
-- { opdDays[], opdStart, opdEnd, opdStep, opdSlots[], ptmDays[], ptmStart, ptmEnd, ptmStep, ptmSlots[], blocked[] }
```

## 7. Migration 007 — seed (idempotent)

Seed script `apps/api/scripts/seed.js` inserts: fee slabs (BR-02, `effective_from = 2026-04-01`), therapy types (SCREEN-MAP §5), leave types (BR-20), owner availability (D7 default: Mon/Wed/Fri 11:00, 11:30, 12:00, 12:30, 16:00, 16:30, 17:00), settings (centre identity from the questionnaire letterhead: "Blessings — Center for Special Education", "A Ray of Hope", 251-R Model Town Karnal 132001, 7206202044 / 8607041609, blessingskarnal@gmail.com; receipt prefix `BLS`; due_day 10; late_after 09:45; owner_slot_minutes 30) and one `super_admin` user from `SEED_OWNER_MOBILE` with a random temporary password printed once.

## 8. Key queries the services rely on

| Need | Query outline |
|---|---|
| Monthly fee run (A14) | `INSERT INTO fees (…) SELECT … FROM students s JOIN LATERAL (latest slab ≤ month for s.hours_per_day) WHERE s.status='active' ON CONFLICT (student_id, month) DO NOTHING` |
| Overdue sweep | `UPDATE fees SET status='overdue' WHERE status='due' AND due_on < current_date` |
| Plan hours (S11, A30) | count of Mon–Sat days in month × `hours_per_day` |
| Owner free slots (FD30) | availability rows for the weekday − blocked date − live appointments at that `starts_at` |
| Therapist today (T6) | slots with `weekday = isodow(today)` and `valid_from ≤ today ≤ COALESCE(valid_to, ∞)` for `therapist_id` |
| Ledger (A21, FD36) | fees for student + payments (with receipt no.) ordered by date, running balance |
| Leave balance (T20) | `days_per_year − SUM(days) WHERE status='approved' AND from_date in current Apr–Mar year` |
