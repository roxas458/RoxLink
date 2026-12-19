CREATE TABLE IF NOT EXISTS friendships(sender bigint REFERENCES users ON DELETE CASCADE,recipient bigint REFERENCES users ON DELETE CASCADE,accepted boolean NOT NULL DEFAULT false,PRIMARY KEY(sender,recipient),CHECK(sender<>recipient));
CREATE UNIQUE INDEX IF NOT EXISTS friendship_pair ON friendships(least(sender,recipient),greatest(sender,recipient));
CREATE TABLE IF NOT EXISTS direct_messages(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,sender bigint NOT NULL REFERENCES users ON DELETE CASCADE,recipient bigint NOT NULL REFERENCES users ON DELETE CASCADE,body varchar(2000) NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS dm_pair ON direct_messages(sender,recipient,id DESC);
CREATE INDEX IF NOT EXISTS channel_history ON messages(channel_id,id DESC);

ALTER TABLE users ADD COLUMN IF NOT EXISTS bio varchar(280) DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS status_text varchar(80) DEFAULT '';
ALTER TABLE community_members ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'member';
CREATE TABLE IF NOT EXISTS community_invites(token text PRIMARY KEY,community_id bigint NOT NULL REFERENCES communities ON DELETE CASCADE,expires_at timestamptz NOT NULL);
ALTER TABLE messages ADD COLUMN IF NOT EXISTS edited_at timestamptz;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_to bigint REFERENCES messages ON DELETE SET NULL;
CREATE TABLE IF NOT EXISTS message_reactions(message_id bigint REFERENCES messages ON DELETE CASCADE,user_id bigint REFERENCES users ON DELETE CASCADE,emoji varchar(16) NOT NULL,PRIMARY KEY(message_id,user_id,emoji));
