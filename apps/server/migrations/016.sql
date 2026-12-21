CREATE TABLE IF NOT EXISTS conversation_media (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 dm_id bigint UNIQUE REFERENCES direct_messages(id) ON DELETE CASCADE,
 group_message_id bigint UNIQUE REFERENCES group_chat_messages(id) ON DELETE CASCADE,
 filename varchar(120) NOT NULL,
 mime varchar(40) NOT NULL,
 data bytea NOT NULL CHECK(octet_length(data) BETWEEN 1 AND 2097152),
 CHECK ((dm_id IS NULL) <> (group_message_id IS NULL))
);
