CREATE TABLE IF NOT EXISTS group_message_receipts(message_id bigint REFERENCES group_chat_messages ON DELETE CASCADE,user_id bigint REFERENCES users ON DELETE CASCADE,delivered_at timestamptz NOT NULL DEFAULT now(),read_at timestamptz,PRIMARY KEY(message_id,user_id));
CREATE INDEX IF NOT EXISTS group_receipts_user ON group_message_receipts(user_id,message_id);
