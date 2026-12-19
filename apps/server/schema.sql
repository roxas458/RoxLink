CREATE TABLE IF NOT EXISTS users(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, username varchar(32) UNIQUE NOT NULL, password_hash text NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token text PRIMARY KEY, user_id bigint REFERENCES users ON DELETE CASCADE, expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS communities(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name text NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS channels(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, community_id bigint REFERENCES communities ON DELETE CASCADE, name text NOT NULL, UNIQUE(community_id,name));
CREATE TABLE IF NOT EXISTS messages(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, channel_id bigint REFERENCES channels ON DELETE CASCADE, user_id bigint REFERENCES users ON DELETE CASCADE, body varchar(2000) NOT NULL, created_at timestamptz DEFAULT now());
INSERT INTO communities(name) VALUES ('RoxLink') ON CONFLICT DO NOTHING;
INSERT INTO channels(community_id,name) SELECT id,n FROM communities CROSS JOIN (VALUES ('general'),('introductions'),('feedback')) AS names(n) WHERE name='RoxLink' ON CONFLICT DO NOTHING;
