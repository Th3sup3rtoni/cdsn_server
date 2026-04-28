CREATE TABLE IF NOT EXISTS spice_models (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  component_id UUID        NOT NULL,
  model_type   TEXT        NOT NULL,
  status       TEXT        NOT NULL DEFAULT 'draft',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS spice_measurements (
  id       UUID  PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id UUID  NOT NULL REFERENCES spice_models(id) ON DELETE CASCADE,
  label    TEXT,
  data     JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS spice_parameters (
  id       UUID   PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id UUID   NOT NULL REFERENCES spice_models(id) ON DELETE CASCADE,
  name     TEXT   NOT NULL,
  value    FLOAT8 NOT NULL,
  unit     TEXT,
  source   TEXT   NOT NULL DEFAULT 'manual'
);

CREATE TABLE IF NOT EXISTS spice_fit_jobs (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id    UUID        NOT NULL REFERENCES spice_models(id) ON DELETE CASCADE,
  algorithm   TEXT        NOT NULL,
  status      TEXT        NOT NULL DEFAULT 'pending',
  result      JSONB,
  error       TEXT,
  started_at  TIMESTAMPTZ,
  finished_at TIMESTAMPTZ
);
