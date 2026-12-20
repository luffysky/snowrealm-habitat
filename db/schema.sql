-- SnowRealm Habitat schema (Neon PostgreSQL)
-- 伺服器只存禮物登記與雜湊，不存祝福內容與領取碼明碼。
CREATE TABLE IF NOT EXISTS habitat_gifts (
  id TEXT PRIMARY KEY,
  product_slug TEXT NOT NULL,
  claim_code_hash TEXT NOT NULL,
  owner_token_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active', -- active | claimed | revoked
  claimed_at TIMESTAMPTZ,
  cloud_key TEXT, -- R2 密文位置（模式 C），伺服器不存明文媒體
  expires_at TIMESTAMPTZ, -- 密文到期自動刪除（預設 30 天，可設定）
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS habitat_intents (
  id BIGSERIAL PRIMARY KEY,
  product_slug TEXT NOT NULL,
  contact TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
