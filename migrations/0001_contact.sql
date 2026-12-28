-- Contact form messages: shape read by the owner's Studio inbox (id, path, payload, created_at)
-- plus the name/email/message columns declared in the site's backend contract.
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL DEFAULT '/contact/',
  payload TEXT NOT NULL DEFAULT '{}',
  name TEXT,
  email TEXT,
  message TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  ip_hash TEXT
);

CREATE INDEX IF NOT EXISTS idx_shipsit_contact_created ON shipsite_contact_messages (created_at);
