CREATE TABLE IF NOT EXISTS analysis_runs (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  schematic_id  UUID,
  analysis_type TEXT        NOT NULL,
  input_params  JSONB       NOT NULL DEFAULT '{}',
  result        JSONB,
  status        TEXT        NOT NULL DEFAULT 'pending',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
