-- 0003_user_avatar.sql
-- Add optional profile avatar URL to users table (served from /cdn/avatars/*).

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS avatar_url TEXT;
