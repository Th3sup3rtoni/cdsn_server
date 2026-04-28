CREATE TABLE IF NOT EXISTS arduino_devices (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  label        TEXT        NOT NULL,
  endpoint_url TEXT        NOT NULL,
  last_seen    TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS sensor_readings (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id   UUID        NOT NULL REFERENCES arduino_devices(id) ON DELETE CASCADE,
  sensor_type TEXT,
  value       FLOAT8      NOT NULL,
  unit        TEXT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sensor_readings_device ON sensor_readings(device_id, recorded_at DESC);
