-- Session and payment tables for the sign-in fallback and Stripe fulfillment.
-- The platform auth module (lib/shipsite-auth.mjs) creates these itself when
-- it runs; these statements only make them exist for the site's own
-- fallback handlers. All idempotent.
CREATE TABLE IF NOT EXISTS shipsite_sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT UNIQUE,
  user_sub TEXT,
  user_email TEXT,
  user_name TEXT,
  user_picture TEXT,
  expires_at TEXT
);
CREATE TABLE IF NOT EXISTS shipsite_entitlements (
  id TEXT PRIMARY KEY,
  user_sub TEXT NOT NULL,
  buyer_email TEXT,
  tier TEXT NOT NULL,
  order_id TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  stripe_subscription_id TEXT,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_shipsite_entitlements_sub ON shipsite_entitlements (user_sub);
CREATE TABLE IF NOT EXISTS shipsite_relay_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT,
  processed_at_ms INTEGER
);
