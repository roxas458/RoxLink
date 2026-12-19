CREATE TABLE IF NOT EXISTS group_chats(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,name varchar(80) NOT NULL,owner_id bigint NOT NULL REFERENCES users ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS group_chat_members(group_id bigint REFERENCES group_chats ON DELETE CASCADE,user_id bigint REFERENCES users ON DELETE CASCADE,PRIMARY KEY(group_id,user_id));
CREATE TABLE IF NOT EXISTS group_chat_messages(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,group_id bigint NOT NULL REFERENCES group_chats ON DELETE CASCADE,sender bigint NOT NULL REFERENCES users ON DELETE CASCADE,body varchar(2000) NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS group_chat_history ON group_chat_messages(group_id,id DESC);
CREATE INDEX IF NOT EXISTS group_chat_members_user ON group_chat_members(user_id,group_id);
