import { cleanEnv, cleanEnvText } from "@/lib/env";
import { neon } from "@neondatabase/serverless";

// Neon PostgreSQL adapter：DATABASE_URL 存在時啟用雲端登記/領取/撤銷，
// 不存在時回傳 null，API 誠實回報 cloud:false，禮物仍以加密 payload＋領取碼運作。
export function getDb() {
  const url = cleanEnv("DATABASE_URL");
  if (!url) return null;
  return neon(url);
}

let schemaReady: Promise<void> | null = null;
export async function ensureSchema() {
  const sql = getDb();
  if (!sql) return false;
  if (!schemaReady) {
    schemaReady = (async () => {
      await sql`CREATE TABLE IF NOT EXISTS habitat_gifts (
        id TEXT PRIMARY KEY,
        product_slug TEXT NOT NULL,
        claim_code_hash TEXT NOT NULL,
        owner_token_hash TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        claimed_at TIMESTAMPTZ,
        cloud_key TEXT,
        expires_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
      await sql`ALTER TABLE habitat_gifts ADD COLUMN IF NOT EXISTS cloud_key TEXT`;
      await sql`ALTER TABLE habitat_gifts ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ`;
      await sql`ALTER TABLE habitat_gifts ADD COLUMN IF NOT EXISTS claim_mode TEXT NOT NULL DEFAULT 'shareable'`;
      await sql`ALTER TABLE habitat_gifts ADD COLUMN IF NOT EXISTS bound_token_hash TEXT`;
      await sql`ALTER TABLE habitat_gifts ADD COLUMN IF NOT EXISTS bound_user_id TEXT`;
      await sql`ALTER TABLE habitat_gifts ADD COLUMN IF NOT EXISTS bound_at TIMESTAMPTZ`;
      await sql`CREATE TABLE IF NOT EXISTS habitat_scheduled_gifts (
        id BIGSERIAL PRIMARY KEY,
        gift_id TEXT NOT NULL,
        gift_link TEXT NOT NULL,
        recipient_email TEXT NOT NULL,
        sender_name TEXT NOT NULL DEFAULT '',
        sender_email TEXT,
        send_at TIMESTAMPTZ NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        attempts INT NOT NULL DEFAULT 0,
        last_error TEXT,
        cancel_token_hash TEXT NOT NULL,
        sent_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
      await sql`CREATE TABLE IF NOT EXISTS habitat_gift_opens (
        gift_id TEXT PRIMARY KEY,
        opened_at TIMESTAMPTZ,
        notify_email TEXT,
        notified_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
      await sql`ALTER TABLE habitat_gift_opens ADD COLUMN IF NOT EXISTS line_user_id TEXT`;
      await sql`CREATE TABLE IF NOT EXISTS habitat_business_inquiries (
        id BIGSERIAL PRIMARY KEY,
        company TEXT NOT NULL,
        contact_name TEXT NOT NULL,
        contact TEXT NOT NULL,
        quantity TEXT NOT NULL,
        needs TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
      await sql`CREATE TABLE IF NOT EXISTS habitat_intents (
        id BIGSERIAL PRIMARY KEY,
        product_slug TEXT NOT NULL,
        contact TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
    })();
  }
  await schemaReady;
  return true;
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
