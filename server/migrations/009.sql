BEGIN;
ALTER TABLE community_invites ADD COLUMN IF NOT EXISTS max_uses integer CHECK(max_uses>0);
ALTER TABLE community_invites ADD COLUMN IF NOT EXISTS uses integer NOT NULL DEFAULT 0;
ALTER TABLE community_invites ADD COLUMN IF NOT EXISTS revoked boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS community_images(community_id bigint REFERENCES communities ON DELETE CASCADE,kind text CHECK(kind IN ('icon','banner')),data bytea NOT NULL CHECK(octet_length(data)<=524288),PRIMARY KEY(community_id,kind));
CREATE TABLE IF NOT EXISTS custom_roles(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,community_id bigint NOT NULL REFERENCES communities ON DELETE CASCADE,name varchar(48) NOT NULL,color varchar(7) NOT NULL,permissions text[] NOT NULL DEFAULT '{}',UNIQUE(community_id,name));
COMMIT;
