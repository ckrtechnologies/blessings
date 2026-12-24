-- 001_demo.sql — Reference + Prototype Demo Seed (dev/staging only, run by hand)
-- Aborts automatically if environment = 'production' in settings.
BEGIN;
SET LOCAL ROLE blessings_user;
SET LOCAL search_path = blessings, extensions;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM settings
    WHERE key = 'environment' AND value = '"production"'::jsonb
  ) THEN
    RAISE EXCEPTION 'Refusing to run demo seed in production';
  END IF;
END $$;

-- Reference: Therapy Types
INSERT INTO therapy_types (id, name, short, active) VALUES
  ('10000000-0000-4000-8000-000000000001', 'Speech Therapy',        'ST',  true),
  ('10000000-0000-4000-8000-000000000002', 'Occupational Therapy',  'OT',  true),
  ('10000000-0000-4000-8000-000000000003', 'Special Education',     'SE',  true),
  ('10000000-0000-4000-8000-000000000004', 'Behaviour Therapy',     'BT',  true),
  ('10000000-0000-4000-8000-000000000005', 'Physiotherapy',         'PT',  true)
ON CONFLICT (name) DO NOTHING;

-- Reference: Fee Slabs (paise)
INSERT INTO fee_slabs (hours, monthly_paise, effective_from) VALUES
  (1, 1100000, '2026-04-01'),
  (2, 2200000, '2026-04-01'),
  (3, 3200000, '2026-04-01'),
  (4, 4200000, '2026-04-01'),
  (5, 5200000, '2026-04-01'),
  (6, 6200000, '2026-04-01')
ON CONFLICT (hours, effective_from) DO NOTHING;

-- Reference: Rooms
INSERT INTO rooms (id, name, floor, room_type, capacity, active) VALUES
  ('20000000-0000-4000-8000-000000000001', 'Room 1 (Speech)', 'Ground Floor', 'Speech Therapy', 2, true),
  ('20000000-0000-4000-8000-000000000002', 'Room 2 (OT Gym)', 'Ground Floor', 'Occupational Therapy', 4, true),
  ('20000000-0000-4000-8000-000000000003', 'Room 3 (Special Ed)', 'First Floor', 'Special Education', 3, true)
ON CONFLICT (name) DO NOTHING;

-- Reference: Settings
INSERT INTO settings (key, value) VALUES
  ('environment', '"development"'::jsonb),
  ('centre_name', '"Blessings — Center for Special Education"'::jsonb),
  ('centre_city', '"Karnal, Haryana"'::jsonb),
  ('upi_id', '"blessings.karnal@sbi"'::jsonb),
  ('upi_name', '"Blessings Center for Special Education"'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- Demo Staff Users (password for all demo accounts: Blessings@2026)
INSERT INTO users (id, role, admin_access, name, mobile, email, password_hash, must_change_password, status, speciality, shift, emp_code)
VALUES
  ('30000000-0000-4000-8000-000000000001', 'super_admin', NULL, 'Ms Maninder Kaur', '9812000001', 'owner@blessings.in', crypt('Blessings@2026', gen_salt('bf', 10)), false, 'active', NULL, NULL, 'EMP-001'),
  ('30000000-0000-4000-8000-000000000002', 'front_desk',  NULL, 'Front Desk',       '9812000002', NULL,                 crypt('Blessings@2026', gen_salt('bf', 10)), false, 'active', NULL, '09:00-18:00', 'EMP-002'),
  ('30000000-0000-4000-8000-000000000003', 'therapist',   NULL, 't1',               '9812000003', NULL,                 crypt('Blessings@2026', gen_salt('bf', 10)), false, 'active', 'Speech Therapy', '09:00-18:00', 'EMP-003')
ON CONFLICT (mobile, role) DO NOTHING;

-- Owner OPD & PTM Default Availability (Mon-Sat, 9:00 AM - 6:00 PM)
INSERT INTO owner_availability (kind, weekday, start_at) VALUES
  ('opd', 1, '09:30'), ('opd', 1, '10:00'), ('opd', 1, '11:30'),
  ('opd', 2, '09:30'), ('opd', 2, '10:00'), ('opd', 2, '11:30'),
  ('opd', 3, '09:30'), ('opd', 3, '10:00'), ('opd', 3, '11:30'),
  ('ptm', 6, '11:00'), ('ptm', 6, '11:30'), ('ptm', 6, '12:00')
ON CONFLICT (kind, weekday, start_at) DO NOTHING;

COMMIT;
