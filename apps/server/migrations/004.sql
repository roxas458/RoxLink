BEGIN;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS pinned_at timestamptz;
CREATE TABLE IF NOT EXISTS channel_reads (
 user_id bigint REFERENCES users(id) ON DELETE CASCADE,
 channel_id bigint REFERENCES channels(id) ON DELETE CASCADE,
 last_read_id bigint NOT NULL DEFAULT 0,
 PRIMARY KEY(user_id,channel_id)
);
CREATE INDEX IF NOT EXISTS messages_channel_history_idx ON messages(channel_id,id DESC);
COMMIT;
