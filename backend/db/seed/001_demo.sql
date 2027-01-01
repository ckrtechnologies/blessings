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
  (1.5, 1650000, '2026-04-01'),
  (2, 2200000, '2026-04-01'),
  (2.5, 2700000, '2026-04-01'),
  (3, 3200000, '2026-04-01'),
  (3.5, 3700000, '2026-04-01'),
  (4, 4200000, '2026-04-01'),
  (4.5, 4700000, '2026-04-01'),
  (5, 5100000, '2026-04-01'),
  (5.5, 5700000, '2026-04-01'),
  (6, 6200000, '2026-04-01')
ON CONFLICT (hours, effective_from) DO UPDATE SET monthly_paise = EXCLUDED.monthly_paise;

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
  ('30000000-0000-4000-8000-000000000003', 'therapist',   NULL, 't1',               '9812000003', NULL,                 crypt('Blessings@2026', gen_salt('bf', 10)), false, 'active', 'Speech Therapy', '09:00-18:00', 'EMP-003'),
  ('30000000-0000-4000-8000-000000000004', 'therapist',   NULL, 'Priya Sharma',     '9812000004', NULL,                 crypt('Blessings@2026', gen_salt('bf', 10)), false, 'active', 'Occupational Therapy', '09:00-18:00', 'EMP-004'),
  ('30000000-0000-4000-8000-000000000005', 'therapist',   NULL, 'Rahul Verma',      '9812000005', NULL,                 crypt('Blessings@2026', gen_salt('bf', 10)), false, 'active', 'Behaviour Therapy', '09:00-18:00', 'EMP-005'),
  ('30000000-0000-4000-8000-000000000006', 'therapist',   NULL, 'Neha Kapoor',      '9812000006', NULL,                 crypt('Blessings@2026', gen_salt('bf', 10)), false, 'active', 'Special Education', '09:00-18:00', 'EMP-006'),
  ('30000000-0000-4000-8000-000000000007', 'therapist',   NULL, 'Ankit Mehra',      '9812000007', NULL,                 crypt('Blessings@2026', gen_salt('bf', 10)), false, 'active', 'Physiotherapy', '10:00-19:00', 'EMP-007')
ON CONFLICT (mobile, role) DO NOTHING;

-- Demo Enquiries (5 families)
INSERT INTO enquiries (id, code, child_name, child_age, parent_name, mobile, concern, source, notes, status, intake_status, logged_by)
VALUES
  ('40000000-0000-4000-8000-000000000001', 'E-101', 'Harshit Malik',  4, 'Pooja Malik',   '9812640311', 'Speech delay',         'Walk-in',           'Prefers morning OPD slot',        'new',       'not_started', '30000000-0000-4000-8000-000000000002'),
  ('40000000-0000-4000-8000-000000000002', 'E-102', 'Aarav Sharma',   5, 'Rohan Sharma',  '9812999888', 'Attention difficulty', 'Phone call',        'School teacher recommended check',  'follow_up', 'not_started', '30000000-0000-4000-8000-000000000002'),
  ('40000000-0000-4000-8000-000000000003', 'E-103', 'Ananya Verma',   3, 'Meera Verma',   '9813001122', 'Developmental delay',  'YouTube',           'Watched parent guide video',      'new',       'not_started', '30000000-0000-4000-8000-000000000002'),
  ('40000000-0000-4000-8000-000000000004', 'E-104', 'Kabir Gill',     6, 'Simran Gill',   '9813002233', 'Learning difficulty',  'Referral (doctor)', 'Dr. Gupta referral from Karnal',  'follow_up', 'not_started', '30000000-0000-4000-8000-000000000002'),
  ('40000000-0000-4000-8000-000000000005', 'E-105', 'Myra Joshi',     4, 'Karan Joshi',   '9813003344', 'Sensory needs',        'Instagram',         'Mother enquired for afternoon',   'new',       'not_started', '30000000-0000-4000-8000-000000000002')
ON CONFLICT (code) DO NOTHING;

SELECT setval('enquiry_code_seq', GREATEST(106, (SELECT COALESCE(MAX(NULLIF(regexp_replace(code, '\D', '', 'g'), '')::int), 100) FROM enquiries) + 1), false);

-- Owner OPD & PTM Default Availability (Mon-Sat, 9:00 AM - 6:00 PM)
INSERT INTO owner_availability (kind, weekday, start_at) VALUES
  ('opd', 1, '09:30'), ('opd', 1, '10:00'), ('opd', 1, '11:30'),
  ('opd', 2, '09:30'), ('opd', 2, '10:00'), ('opd', 2, '11:30'),
  ('opd', 3, '09:30'), ('opd', 3, '10:00'), ('opd', 3, '11:30'),
  ('ptm', 6, '11:00'), ('ptm', 6, '11:30'), ('ptm', 6, '12:00')
ON CONFLICT (kind, weekday, start_at) DO NOTHING;

COMMIT;
