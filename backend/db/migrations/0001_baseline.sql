-- 0001_baseline.sql — Blessings Therapy Centre Platform v1 (pre-go-live baseline)
-- Run by hand via psql / Supabase Studio / pgAdmin (ckr-database).
BEGIN;
SET LOCAL ROLE blessings_user;
SET LOCAL search_path = blessings, extensions;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version    TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  applied_by TEXT NOT NULL,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM schema_migrations WHERE version = '0001') THEN
    RAISE EXCEPTION 'Baseline 0001 already applied — nothing changed';
  END IF;
END $$;

DO $$
DECLARE
  v_missing TEXT;
BEGIN
  SELECT string_agg(ext, ', ') INTO v_missing
  FROM unnest(ARRAY['citext', 'pgcrypto', 'btree_gist']) AS ext
  WHERE NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = ext);
  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'Required extension(s) missing: %. Run provision SQL as superuser first.', v_missing;
  END IF;
END $$;

-- ===== Section: 001_base =====
CREATE OR REPLACE FUNCTION touch_updated_at() RETURNS trigger AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$ LANGUAGE plpgsql;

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

-- ===== Section: 002_identity_settings_audit =====
CREATE TABLE users (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role                 user_role NOT NULL,
  admin_access         admin_access,
  name                 TEXT NOT NULL,
  mobile               TEXT NOT NULL CHECK (mobile ~ '^[6-9][0-9]{9}$'),
  email                CITEXT,
  password_hash        TEXT NOT NULL,
  must_change_password BOOLEAN NOT NULL DEFAULT true,
  status               user_status NOT NULL DEFAULT 'active',
  speciality           TEXT,
  shift                TEXT,
  emp_code             TEXT,
  employment_meta      JSONB NOT NULL DEFAULT '{}'::jsonb,
  failed_logins        INT NOT NULL DEFAULT 0,
  locked_until         TIMESTAMPTZ,
  last_login_at        TIMESTAMPTZ,
  created_by           UUID REFERENCES users(id),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (mobile, role),
  CHECK ((role = 'admin') = (admin_access IS NOT NULL))
);
CREATE UNIQUE INDEX users_email_uq ON users (email) WHERE email IS NOT NULL;
CREATE TRIGGER users_touch BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE refresh_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  family_id  UUID NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE device_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  fcm_token  TEXT NOT NULL UNIQUE,
  platform   TEXT NOT NULL CHECK (platform IN ('android','ios')),
  app        TEXT NOT NULL CHECK (app IN ('parent','therapist')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE settings (
  key        TEXT PRIMARY KEY,
  value      JSONB NOT NULL,
  updated_by UUID REFERENCES users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE files (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  r2_key       TEXT NOT NULL UNIQUE,
  purpose      TEXT NOT NULL CHECK (purpose IN ('diagnosis_report','qr_proof','receipt_pdf','logo','upi_qr','export')),
  content_type TEXT NOT NULL,
  size_bytes   BIGINT NOT NULL CHECK (size_bytes <= 10485760),
  uploaded_by  UUID REFERENCES users(id),
  confirmed    BOOLEAN NOT NULL DEFAULT false,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_log (
  id         BIGSERIAL PRIMARY KEY,
  actor_id   UUID REFERENCES users(id),
  action     TEXT NOT NULL,
  entity     TEXT NOT NULL,
  entity_id  TEXT NOT NULL,
  meta       JSONB,
  ip         INET,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX audit_entity_idx ON audit_log (entity, entity_id);

-- ===== Section: 003_enquiries_appointments_intake =====
CREATE TABLE enquiries (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code          TEXT NOT NULL UNIQUE,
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
  student_id    UUID,
  logged_by     UUID REFERENCES users(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE SEQUENCE enquiry_code_seq START 101;
CREATE INDEX enquiries_status_idx ON enquiries (status, follow_up_on);
CREATE INDEX enquiries_mobile_idx ON enquiries (mobile);
CREATE TRIGGER enquiries_touch BEFORE UPDATE ON enquiries FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE owner_availability (
  id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind     TEXT NOT NULL DEFAULT 'opd' CHECK (kind IN ('opd','ptm')),
  weekday  SMALLINT NOT NULL CHECK (weekday BETWEEN 1 AND 7),
  start_at TIME NOT NULL,
  UNIQUE (kind, weekday, start_at)
);
CREATE TABLE owner_blocked_dates (day DATE PRIMARY KEY, reason TEXT);

CREATE TABLE owner_appointments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code       TEXT NOT NULL UNIQUE,
  kind       TEXT NOT NULL DEFAULT 'opd' CHECK (kind IN ('opd','ptm')),
  enquiry_id UUID REFERENCES enquiries(id),
  student_id UUID,
  starts_at  TIMESTAMPTZ NOT NULL,
  minutes    SMALLINT NOT NULL DEFAULT 30,
  status     appt_status NOT NULL DEFAULT 'booked',
  note       TEXT,
  booked_by  UUID REFERENCES users(id),
  outcome_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE SEQUENCE appt_code_seq START 51;
CREATE UNIQUE INDEX owner_appt_slot_uq ON owner_appointments (starts_at) WHERE status NOT IN ('cancelled');
CREATE TRIGGER owner_appt_touch BEFORE UPDATE ON owner_appointments FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE intake_links (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id UUID NOT NULL REFERENCES enquiries(id),
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at    TIMESTAMPTZ,
  sent_by    UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE consents (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  given_by_name TEXT NOT NULL,
  method        consent_method NOT NULL,
  text_version  TEXT NOT NULL,
  given_at      TIMESTAMPTZ NOT NULL,
  ip            INET,
  recorded_by   UUID REFERENCES users(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE intakes (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id           UUID UNIQUE REFERENCES enquiries(id),
  student_id           UUID UNIQUE,
  consent_id           UUID NOT NULL REFERENCES consents(id),
  child_name           TEXT NOT NULL,
  child_age            SMALLINT,
  gender               TEXT CHECK (gender IN ('boy','girl','other')),
  place                TEXT,
  weight_kg            NUMERIC(5,1),
  height_cm            NUMERIC(5,1),
  diagnosis            TEXT,
  child_aadhaar_last4  CHAR(4) CHECK (child_aadhaar_last4 ~ '^[0-9]{4}$'),
  issues               TEXT[] NOT NULL DEFAULT '{}',
  food_allergy_details TEXT,
  medicines            TEXT,
  father               JSONB,
  mother               JSONB,
  report_file_id       UUID REFERENCES files(id),
  method               consent_method NOT NULL,
  filled_by            UUID REFERENCES users(id),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER intakes_touch BEFORE UPDATE ON intakes FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- ===== Section: 004_students_timetable_attendance =====
CREATE TABLE therapy_types (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL UNIQUE,
  short      TEXT NOT NULL,
  active     BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE students (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admission_no    TEXT NOT NULL UNIQUE,
  name            TEXT NOT NULL,
  dob             DATE NOT NULL,
  gender          TEXT NOT NULL CHECK (gender IN ('boy','girl','other')),
  address         TEXT,
  parent_user_id  UUID NOT NULL UNIQUE REFERENCES users(id),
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
ALTER TABLE owner_appointments ADD CONSTRAINT owner_appt_student_fk FOREIGN KEY (student_id) REFERENCES students(id);

CREATE TABLE enrolments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id      UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  therapy_type_id UUID NOT NULL REFERENCES therapy_types(id),
  therapist_id    UUID NOT NULL REFERENCES users(id),
  active          BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (student_id, therapy_type_id)
);
CREATE INDEX enrolments_therapist_idx ON enrolments (therapist_id) WHERE active;

CREATE TABLE timetable_slots (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id   UUID NOT NULL REFERENCES students(id),
  enrolment_id UUID NOT NULL REFERENCES enrolments(id),
  therapist_id UUID NOT NULL REFERENCES users(id),
  weekday      SMALLINT NOT NULL CHECK (weekday BETWEEN 1 AND 6),
  start_at     TIME NOT NULL,
  end_at       TIME NOT NULL CHECK (end_at > start_at),
  room         TEXT,
  valid_from   DATE NOT NULL,
  valid_to     DATE,
  created_by   UUID NOT NULL REFERENCES users(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  EXCLUDE USING gist (therapist_id WITH =, weekday WITH =,
     tsrange(('2000-01-01'::date + start_at), ('2000-01-01'::date + end_at)) WITH &&,
     daterange(valid_from, COALESCE(valid_to, 'infinity'::date), '[]') WITH &&),
  EXCLUDE USING gist (student_id WITH =, weekday WITH =,
     tsrange(('2000-01-01'::date + start_at), ('2000-01-01'::date + end_at)) WITH &&,
     daterange(valid_from, COALESCE(valid_to, 'infinity'::date), '[]') WITH &&)
);

CREATE TABLE session_attendance (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_id      UUID NOT NULL REFERENCES timetable_slots(id),
  session_date DATE NOT NULL,
  student_id   UUID NOT NULL REFERENCES students(id),
  therapist_id UUID NOT NULL REFERENCES users(id),
  mark         session_mark NOT NULL,
  hours        NUMERIC(3,1) NOT NULL CHECK (hours >= 0 AND hours <= 6 AND (hours * 2) = floor(hours * 2)),
  marked_by    UUID NOT NULL REFERENCES users(id),
  marked_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (slot_id, session_date),
  CHECK (mark = 'attended' OR hours = 0)
);
CREATE INDEX attendance_student_month_idx ON session_attendance (student_id, session_date);

-- ===== Section: 005_fees_payments_receipts =====
CREATE TABLE fee_slabs (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hours          NUMERIC(2,1) NOT NULL,
  monthly_paise  BIGINT NOT NULL CHECK (monthly_paise > 0),
  effective_from DATE NOT NULL,
  created_by     UUID REFERENCES users(id),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (hours, effective_from)
);

CREATE TABLE fees (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id           UUID NOT NULL REFERENCES students(id),
  month                DATE NOT NULL CHECK (extract(day FROM month) = 1),
  slab_hours           NUMERIC(2,1) NOT NULL,
  slab_paise           BIGINT NOT NULL,
  discount_paise       BIGINT NOT NULL DEFAULT 0,
  credit_applied_paise BIGINT NOT NULL DEFAULT 0,
  amount_paise         BIGINT NOT NULL CHECK (amount_paise >= 0),
  due_on               DATE NOT NULL,
  prorata_note         TEXT,
  status               fee_status NOT NULL DEFAULT 'due',
  paid_paise           BIGINT NOT NULL DEFAULT 0,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, month)
);
CREATE INDEX fees_status_idx ON fees (status, due_on);
CREATE TRIGGER fees_touch BEFORE UPDATE ON fees FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE payment_orders (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fee_id            UUID NOT NULL REFERENCES fees(id),
  provider          TEXT NOT NULL,
  provider_order_id TEXT NOT NULL UNIQUE,
  amount_paise      BIGINT NOT NULL,
  status            order_status NOT NULL DEFAULT 'created',
  failure_reason    TEXT,
  created_by        UUID NOT NULL REFERENCES users(id),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE qr_proofs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code         TEXT NOT NULL UNIQUE,
  fee_id       UUID NOT NULL REFERENCES fees(id),
  utr          CHAR(12) NOT NULL UNIQUE CHECK (utr ~ '^[0-9]{12}$'),
  amount_paise BIGINT NOT NULL,
  paid_on      DATE NOT NULL,
  upi_app      TEXT,
  file_id      UUID NOT NULL REFERENCES files(id),
  status       qr_status NOT NULL DEFAULT 'pending',
  reason       TEXT,
  decided_by   UUID REFERENCES users(id),
  decided_at   TIMESTAMPTZ,
  uploaded_by  UUID NOT NULL REFERENCES users(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (status <> 'rejected' OR reason IS NOT NULL)
);
CREATE UNIQUE INDEX qr_one_pending_per_fee ON qr_proofs (fee_id) WHERE status = 'pending';

CREATE TABLE payments (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fee_id       UUID NOT NULL REFERENCES fees(id),
  source       payment_source NOT NULL,
  ref          TEXT NOT NULL,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  received_on  DATE NOT NULL,
  excess       BOOLEAN NOT NULL DEFAULT false,
  collected_by UUID REFERENCES users(id),
  entered_by   UUID REFERENCES users(id),
  order_id     UUID REFERENCES payment_orders(id),
  qr_proof_id  UUID REFERENCES qr_proofs(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (source, ref)
);
CREATE UNIQUE INDEX payments_utr_global_uq ON payments (ref) WHERE source = 'upi_qr';

CREATE TABLE receipt_sequences (fy TEXT PRIMARY KEY, last_no INT NOT NULL DEFAULT 0);
CREATE TABLE receipts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  no          TEXT NOT NULL UNIQUE,
  payment_id  UUID NOT NULL UNIQUE REFERENCES payments(id),
  student_id  UUID NOT NULL REFERENCES students(id),
  pdf_file_id UUID REFERENCES files(id),
  issued_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE webhook_events (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider     TEXT NOT NULL,
  event_id     TEXT NOT NULL,
  type         TEXT NOT NULL,
  payload      JSONB NOT NULL,
  processed_at TIMESTAMPTZ,
  error        TEXT,
  received_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (provider, event_id)
);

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

-- ===== Section: 006_learn_staff =====
CREATE TABLE videos (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  youtube_id    TEXT NOT NULL UNIQUE,
  title         TEXT NOT NULL,
  description   TEXT,
  thumbnail_url TEXT,
  duration_sec  INT,
  is_short      BOOLEAN NOT NULL DEFAULT false,
  published_at  TIMESTAMPTZ NOT NULL,
  topic         TEXT,
  pinned        BOOLEAN NOT NULL DEFAULT false,
  hidden        BOOLEAN NOT NULL DEFAULT false,
  synced_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE notifications (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id),
  kind       notif_kind NOT NULL,
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  link       TEXT,
  read_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_idx ON notifications (user_id, created_at DESC);

CREATE TABLE staff_attendance (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users(id),
  day          DATE NOT NULL,
  check_in_at  TIMESTAMPTZ,
  check_out_at TIMESTAMPTZ CHECK (check_out_at IS NULL OR check_out_at > check_in_at),
  late         BOOLEAN NOT NULL DEFAULT false,
  UNIQUE (user_id, day)
);

CREATE TABLE leave_types (
  id                 TEXT PRIMARY KEY,
  name               TEXT NOT NULL,
  days_per_year      NUMERIC(4,1) NOT NULL,
  notice_days        SMALLINT NOT NULL DEFAULT 0,
  carry_forward_days NUMERIC(4,1) NOT NULL DEFAULT 0,
  half_day_allowed   BOOLEAN NOT NULL DEFAULT false,
  rule_note          TEXT,
  active             BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE leave_requests (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code          TEXT NOT NULL UNIQUE,
  user_id       UUID NOT NULL REFERENCES users(id),
  leave_type_id TEXT NOT NULL REFERENCES leave_types(id),
  from_date     DATE NOT NULL,
  to_date       DATE NOT NULL CHECK (to_date >= from_date),
  days          NUMERIC(4,1) NOT NULL CHECK (days > 0),
  reason        TEXT NOT NULL,
  status        leave_status NOT NULL DEFAULT 'pending',
  decision_note TEXT,
  decided_by    UUID REFERENCES users(id),
  decided_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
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

-- ===== Section: 007_cr_additions =====
CREATE TABLE guest_users (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code           TEXT NOT NULL UNIQUE,
  name           TEXT NOT NULL,
  mobile         TEXT NOT NULL UNIQUE CHECK (mobile ~ '^[6-9][0-9]{9}$'),
  joined_date    DATE NOT NULL DEFAULT current_date,
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE SEQUENCE guest_code_seq START 1;

CREATE TABLE holidays (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code         TEXT NOT NULL UNIQUE,
  name         TEXT NOT NULL,
  holiday_date DATE NOT NULL UNIQUE,
  category     TEXT NOT NULL DEFAULT 'Festival',
  applies_to   TEXT NOT NULL DEFAULT 'All (Centre Closed)',
  note         TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE SEQUENCE holiday_code_seq START 1;

CREATE TABLE rooms (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL UNIQUE,
  floor      TEXT NOT NULL DEFAULT 'Ground Floor',
  room_type  TEXT NOT NULL DEFAULT 'General Therapy',
  capacity   SMALLINT NOT NULL DEFAULT 2,
  active     BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO schema_migrations (version, name, applied_by)
VALUES ('0001', 'baseline', session_user);
COMMIT;
