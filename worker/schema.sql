-- Family Lists Worker – D1 schema. Dashboard: paste into D1 → Console. CLI: npx wrangler d1 execute family-lists --remote --file=schema.sql -c wrangler.local.toml
CREATE TABLE IF NOT EXISTS state (k INTEGER PRIMARY KEY CHECK (k = 1), rev INTEGER NOT NULL, snapshot TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS changes (id TEXT PRIMARY KEY, done INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS nonces (n TEXT PRIMARY KEY, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS rate (k TEXT NOT NULL, win INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (k, win));
