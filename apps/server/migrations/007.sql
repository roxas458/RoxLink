CREATE INDEX IF NOT EXISTS sessions_user_expiry_idx ON sessions(user_id,expires_at);
CREATE INDEX IF NOT EXISTS community_members_user_community_idx ON community_members(user_id,community_id);
CREATE INDEX IF NOT EXISTS blocks_reverse_idx ON blocks(blocked,blocker);
DELETE FROM sessions WHERE expires_at<=now();
