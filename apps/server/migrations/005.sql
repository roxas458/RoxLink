BEGIN;
CREATE TABLE IF NOT EXISTS attachments (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 message_id bigint NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
 filename varchar(120) NOT NULL,
 mime varchar(80) NOT NULL,
 data bytea NOT NULL CHECK(octet_length(data)<=2097152)
);
CREATE INDEX IF NOT EXISTS attachments_message_idx ON attachments(message_id);
COMMIT;
