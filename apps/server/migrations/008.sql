BEGIN;
ALTER TABLE communities ADD COLUMN IF NOT EXISTS description varchar(500) NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS channel_categories(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,community_id bigint NOT NULL REFERENCES communities ON DELETE CASCADE,name varchar(48) NOT NULL,UNIQUE(community_id,name));
ALTER TABLE channels ADD COLUMN IF NOT EXISTS category_id bigint REFERENCES channel_categories ON DELETE SET NULL;
CREATE TABLE IF NOT EXISTS community_audit(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,community_id bigint NOT NULL REFERENCES communities ON DELETE CASCADE,actor_id bigint REFERENCES users ON DELETE SET NULL,action varchar(48) NOT NULL,detail jsonb NOT NULL DEFAULT '{}',created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS community_audit_recent ON community_audit(community_id,id DESC);
COMMIT;
