-- Analytics events, the contract shape read by the owner's Studio data view:
-- id TEXT, name, path, props as JSON text, occurred_at as an ISO time, sid.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT '/',
  props TEXT NOT NULL DEFAULT '{}',
  occurred_at TEXT NOT NULL,
  sid TEXT
);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred ON shipsite_events (occurred_at);
CREATE INDEX IF NOT EXISTS idx_shipsite_events_name ON shipsite_events (name);
