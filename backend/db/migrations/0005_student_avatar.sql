-- 0005_student_avatar.sql
-- Store student avatar URL / preset key on students table.

ALTER TABLE students
  ADD COLUMN IF NOT EXISTS avatar_url TEXT;
