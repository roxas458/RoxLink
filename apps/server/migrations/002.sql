BEGIN;
ALTER TABLE communities ADD COLUMN IF NOT EXISTS owner_id bigint REFERENCES users(id);
ALTER TABLE users ADD COLUMN IF NOT EXISTS display_name varchar(48);
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_color varchar(7) DEFAULT '#5865f2';
CREATE TABLE IF NOT EXISTS community_members(community_id bigint REFERENCES communities ON DELETE CASCADE,user_id bigint REFERENCES users ON DELETE CASCADE,PRIMARY KEY(community_id,user_id));
CREATE TABLE IF NOT EXISTS blocks(blocker bigint REFERENCES users ON DELETE CASCADE,blocked bigint REFERENCES users ON DELETE CASCADE,PRIMARY KEY(blocker,blocked),CHECK(blocker<>blocked));
CREATE TABLE IF NOT EXISTS reports(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,reporter bigint REFERENCES users ON DELETE CASCADE,subject bigint REFERENCES users ON DELETE CASCADE,reason varchar(500) NOT NULL,created_at timestamptz DEFAULT now());
COMMIT;
