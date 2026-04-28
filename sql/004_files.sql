CREATE TABLE IF NOT EXISTS files (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type   TEXT        NOT NULL,
  entity_id     UUID        NOT NULL,
  original_name TEXT        NOT NULL,
  stored_path   TEXT        NOT NULL,
  mime_type     TEXT,
  size_bytes    BIGINT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_files_entity ON files(entity_type, entity_id);
