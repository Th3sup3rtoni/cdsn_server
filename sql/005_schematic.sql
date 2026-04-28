CREATE TABLE IF NOT EXISTS schematics (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID        NOT NULL,
  name       TEXT        NOT NULL DEFAULT 'Untitled',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS schematic_nodes (
  id           UUID   PRIMARY KEY DEFAULT gen_random_uuid(),
  schematic_id UUID   NOT NULL REFERENCES schematics(id) ON DELETE CASCADE,
  component_id UUID,
  x            FLOAT8 NOT NULL DEFAULT 0,
  y            FLOAT8 NOT NULL DEFAULT 0,
  label        TEXT,
  node_type    TEXT   NOT NULL DEFAULT 'component'
);

CREATE TABLE IF NOT EXISTS schematic_connections (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schematic_id UUID NOT NULL REFERENCES schematics(id) ON DELETE CASCADE,
  from_node    UUID NOT NULL REFERENCES schematic_nodes(id) ON DELETE CASCADE,
  to_node      UUID NOT NULL REFERENCES schematic_nodes(id) ON DELETE CASCADE,
  label        TEXT
);
