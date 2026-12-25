-- 0004_intake_report_url.sql
-- Store CDN report URL directly on intakes for uploaded diagnosis reports.

ALTER TABLE intakes
  ADD COLUMN IF NOT EXISTS report_url TEXT;
