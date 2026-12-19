ALTER TABLE users ADD COLUMN IF NOT EXISTS discoverable boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS activity_text varchar(80) NOT NULL DEFAULT '';
ALTER TABLE communities ADD COLUMN IF NOT EXISTS discoverable boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS users_discoverable_idx ON users(lower(username)) WHERE discoverable;
CREATE INDEX IF NOT EXISTS communities_discoverable_idx ON communities(lower(name)) WHERE discoverable;
