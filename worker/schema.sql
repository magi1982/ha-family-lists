-- Family Lists Worker – D1 schema. Dashboard: paste into D1 → Console. CLI: npx wrangler d1 execute family-lists --remote --file=schema.sql -c wrangler.local.toml
CREATE TABLE IF NOT EXISTS state (k INTEGER PRIMARY KEY CHECK (k = 1), rev INTEGER NOT NULL, snapshot TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS changes (id TEXT PRIMARY KEY, done INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS nonces (n TEXT PRIMARY KEY, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS rate (k TEXT NOT NULL, win INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (k, win));
-- 0.4: sign-in with a one-time code (pairing) instead of Cloudflare Access. Safe to run again on an existing database.
CREATE TABLE IF NOT EXISTS pairing (k INTEGER PRIMARY KEY CHECK (k = 1), h TEXT NOT NULL, exp INTEGER NOT NULL, tries INTEGER NOT NULL, name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS devices (id TEXT PRIMARY KEY, h TEXT NOT NULL UNIQUE, name TEXT NOT NULL, created INTEGER NOT NULL, seen INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS conf (k TEXT PRIMARY KEY, v TEXT NOT NULL);
