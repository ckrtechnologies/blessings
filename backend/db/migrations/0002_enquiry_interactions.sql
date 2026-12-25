-- 0002_enquiry_interactions.sql — Enquiry interaction timeline (Call / Walk-in / WhatsApp / Note)
BEGIN;
SET LOCAL ROLE blessings_user;
SET LOCAL search_path = blessings, extensions;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM schema_migrations WHERE version = '0002') THEN
    RAISE EXCEPTION 'Migration 0002 already applied';
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS enquiry_interactions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id  UUID NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
  channel     TEXT NOT NULL CHECK (channel IN ('Call', 'Walk-in', 'WhatsApp', 'Note')),
  note        TEXT NOT NULL,
  logged_by   UUID REFERENCES users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS enquiry_interactions_enq_idx
  ON enquiry_interactions (enquiry_id, created_at DESC);

INSERT INTO schema_migrations (version, name, applied_by)
VALUES ('0002', 'enquiry_interactions', current_user);

COMMIT;
