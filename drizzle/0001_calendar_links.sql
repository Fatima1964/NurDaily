CREATE TABLE IF NOT EXISTS calendar_links (
  digest TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL,
  profile_id TEXT NOT NULL,
  time_zone TEXT NOT NULL,
  UNIQUE(account_id, profile_id)
);
