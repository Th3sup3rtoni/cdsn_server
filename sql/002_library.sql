CREATE TABLE IF NOT EXISTS components (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  type         TEXT        NOT NULL,
  subtype      TEXT,
  name         TEXT        NOT NULL,
  manufacturer TEXT,
  datasheet_url TEXT,
  project_id   UUID,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS component_specs (
  id           UUID   PRIMARY KEY DEFAULT gen_random_uuid(),
  component_id UUID   NOT NULL REFERENCES components(id) ON DELETE CASCADE,
  key          TEXT   NOT NULL,
  value        TEXT   NOT NULL,
  unit         TEXT
);
