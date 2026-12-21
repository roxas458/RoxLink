ALTER TABLE direct_messages ADD COLUMN IF NOT EXISTS reply_to bigint REFERENCES direct_messages(id) ON DELETE SET NULL;
ALTER TABLE group_chat_messages ADD COLUMN IF NOT EXISTS reply_to bigint REFERENCES group_chat_messages(id) ON DELETE SET NULL;
ALTER TABLE direct_messages ADD COLUMN IF NOT EXISTS pinned_at timestamptz;
ALTER TABLE group_chat_messages ADD COLUMN IF NOT EXISTS pinned_at timestamptz;
CREATE TABLE IF NOT EXISTS conversation_reactions (
 dm_id bigint REFERENCES direct_messages(id) ON DELETE CASCADE,
 group_message_id bigint REFERENCES group_chat_messages(id) ON DELETE CASCADE,
 user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 emoji varchar(16) NOT NULL,
 CHECK ((dm_id IS NULL) <> (group_message_id IS NULL)),
 UNIQUE(dm_id,user_id,emoji), UNIQUE(group_message_id,user_id,emoji)
);
