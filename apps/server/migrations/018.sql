ALTER TABLE users ADD COLUMN IF NOT EXISTS share_presence boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_active_at timestamptz;
