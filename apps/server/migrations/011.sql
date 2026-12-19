ALTER TABLE direct_messages ADD COLUMN IF NOT EXISTS edited_at timestamptz;
ALTER TABLE direct_messages ADD COLUMN IF NOT EXISTS delivered_at timestamptz;
ALTER TABLE direct_messages ADD COLUMN IF NOT EXISTS read_at timestamptz;
CREATE INDEX IF NOT EXISTS dm_conversation_idx ON direct_messages(sender,recipient,id DESC);
CREATE INDEX IF NOT EXISTS dm_unread_idx ON direct_messages(recipient,sender) WHERE read_at IS NULL;
