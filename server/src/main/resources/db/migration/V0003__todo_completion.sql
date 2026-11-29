ALTER TABLE todo ADD COLUMN completed_at BIGINT;
ALTER TABLE todo ADD COLUMN client_key VARCHAR(36);
ALTER TABLE todo ADD CONSTRAINT todo_client_key_unique UNIQUE (app_user_id, client_key);
