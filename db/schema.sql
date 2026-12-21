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
  claim_mode TEXT NOT NULL DEFAULT 'shareable', -- exclusive 專屬一人 | shareable 可轉發
  bound_token_hash TEXT, -- 第一次解鎖裝置 token 的 hash（不存明文）
  bound_user_id TEXT, -- 第一次解鎖時若已登入，綁帳號（不強制註冊）
  bound_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ, -- 不自動刪除，長期保留至寄件人撤銷
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS habitat_intents (
  id BIGSERIAL PRIMARY KEY,
  product_slug TEXT NOT NULL,
  contact TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 會員系統（Better Auth 的 user/session/account/verification/passkey 表
-- 由 `npx @better-auth/cli migrate` 依 DATABASE_URL 建立，見 docs/MEMBER-SETUP.md）
CREATE TABLE IF NOT EXISTS habitat_consents (
  id BIGSERIAL PRIMARY KEY, user_id TEXT NOT NULL, policy_version TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'zh-TW', agreed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS habitat_sync (
  user_id TEXT PRIMARY KEY, ciphertext TEXT NOT NULL, -- 使用者端加密後內容，伺服器不看明文
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS habitat_audit (
  id BIGSERIAL PRIMARY KEY, user_id TEXT NOT NULL, action TEXT NOT NULL,
  at TIMESTAMPTZ NOT NULL DEFAULT now() -- 只記動作，不含祝福/媒體明文
);
CREATE TABLE IF NOT EXISTS habitat_deletion_requests (
  id BIGSERIAL PRIMARY KEY, user_id TEXT NOT NULL, scope TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS habitat_business_inquiries (
  id BIGSERIAL PRIMARY KEY,
  company TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact TEXT NOT NULL,
  quantity TEXT NOT NULL,
  needs TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
