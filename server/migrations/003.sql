CREATE TABLE IF NOT EXISTS friendships(sender bigint REFERENCES users ON DELETE CASCADE,recipient bigint REFERENCES users ON DELETE CASCADE,accepted boolean NOT NULL DEFAULT false,PRIMARY KEY(sender,recipient),CHECK(sender<>recipient));
CREATE UNIQUE INDEX IF NOT EXISTS friendship_pair ON friendships(least(sender,recipient),greatest(sender,recipient));
CREATE TABLE IF NOT EXISTS direct_messages(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,sender bigint NOT NULL REFERENCES users ON DELETE CASCADE,recipient bigint NOT NULL REFERENCES users ON DELETE CASCADE,body varchar(2000) NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS dm_pair ON direct_messages(sender,recipient,id DESC);
CREATE INDEX IF NOT EXISTS channel_history ON messages(channel_id,id DESC);
