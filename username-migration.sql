-- Migration to add unique constraint on display_name for username uniqueness
-- Run this in Supabase SQL Editor

-- First, ensure all existing display_names are unique by updating duplicates
-- This will only affect users who haven't set custom usernames yet

-- Update any duplicate default usernames to ensure uniqueness
UPDATE users
SET display_name = CONCAT(display_name, '-', uid::text)
WHERE display_name IN (
  SELECT display_name
  FROM users
  GROUP BY display_name
  HAVING COUNT(*) > 1
) AND display_name LIKE 'User %';

-- Add unique constraint on display_name
ALTER TABLE users ADD CONSTRAINT users_display_name_unique UNIQUE (display_name);

-- Add index for faster username lookups
CREATE INDEX IF NOT EXISTS idx_users_display_name ON users(display_name);

-- Add comment explaining the username system
COMMENT ON COLUMN users.display_name IS 'Unique username with 4 random digits appended (e.g., john1234). Cannot be changed once set.';