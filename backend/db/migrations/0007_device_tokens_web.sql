-- 0007_device_tokens_web.sql
-- Allow web push tokens from admin-web and frontdesk-web alongside mobile apps.

ALTER TABLE device_tokens
  DROP CONSTRAINT IF EXISTS device_tokens_platform_check,
  DROP CONSTRAINT IF EXISTS device_tokens_app_check;

ALTER TABLE device_tokens
  ADD CONSTRAINT device_tokens_platform_check CHECK (platform IN ('android', 'ios', 'web')),
  ADD CONSTRAINT device_tokens_app_check CHECK (app IN ('parent', 'therapist', 'admin', 'frontdesk'));
