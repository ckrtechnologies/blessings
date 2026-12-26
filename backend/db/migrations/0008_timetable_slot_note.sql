-- Add optional class/assignment note to timetable_slots (Bug B32)
ALTER TABLE timetable_slots
  ADD COLUMN IF NOT EXISTS note TEXT;
