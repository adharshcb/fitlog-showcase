-- Migration 003: Create user_api_keys table for ChatGPT / external API access per user

CREATE TABLE IF NOT EXISTS user_api_keys (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name         TEXT NOT NULL DEFAULT 'ChatGPT Custom Action',
  key_prefix   TEXT NOT NULL,          -- e.g. 'fit_usr_7f8a' (safe for display)
  key_hash     TEXT NOT NULL UNIQUE,   -- SHA-256 hash of the full secret key
  last_used_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ DEFAULT now() NOT NULL,
  is_active    BOOLEAN DEFAULT true NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_user_api_keys_hash ON user_api_keys (key_hash) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_user_api_keys_user ON user_api_keys (user_id);

ALTER TABLE user_api_keys ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own API keys" ON user_api_keys;
DROP POLICY IF EXISTS "Users can insert own API keys" ON user_api_keys;
DROP POLICY IF EXISTS "Users can update own API keys" ON user_api_keys;
DROP POLICY IF EXISTS "Users can delete own API keys" ON user_api_keys;

CREATE POLICY "Users can view own API keys" ON user_api_keys
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE POLICY "Users can insert own API keys" ON user_api_keys
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own API keys" ON user_api_keys
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own API keys" ON user_api_keys
  FOR DELETE TO authenticated USING (user_id = auth.uid());
