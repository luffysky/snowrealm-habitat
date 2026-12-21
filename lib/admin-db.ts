import { getDb, ensureSchema } from "@/lib/db";

// 管理後台 CRM+ERP 資料表（Neon）。隱私紅線：只存聚合/營運資料，
// 不存禮物明文、領取碼、bind token 明文。
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Sql = any;
let ready: Promise<void> | null = null;
export async function ensureAdminSchema(sql: Sql) {
  await ensureSchema();
  if (!ready) {
    ready = (async () => {
      await sql`CREATE TABLE IF NOT EXISTS habitat_crm_profiles (
        email TEXT PRIMARY KEY, tags TEXT NOT NULL DEFAULT '', segment TEXT NOT NULL DEFAULT '',
        note TEXT NOT NULL DEFAULT '', updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
      await sql`ALTER TABLE habitat_business_inquiries ADD COLUMN IF NOT EXISTS stage TEXT NOT NULL DEFAULT 'new'`;
      await sql`ALTER TABLE habitat_business_inquiries ADD COLUMN IF NOT EXISTS next_followup TIMESTAMPTZ`;
      await sql`CREATE TABLE IF NOT EXISTS habitat_followups (
        id BIGSERIAL PRIMARY KEY, email TEXT NOT NULL DEFAULT '', inquiry_id BIGINT,
        note TEXT NOT NULL, remind_at TIMESTAMPTZ, done BOOLEAN NOT NULL DEFAULT false,
        created_by TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
      await sql`CREATE TABLE IF NOT EXISTS habitat_admin_audit (
        id BIGSERIAL PRIMARY KEY, actor_email TEXT NOT NULL, role TEXT NOT NULL,
        action TEXT NOT NULL, target TEXT NOT NULL DEFAULT '', at TIMESTAMPTZ NOT NULL DEFAULT now())`;
      await sql`CREATE TABLE IF NOT EXISTS habitat_user_flags (
        user_id TEXT PRIMARY KEY, disabled BOOLEAN NOT NULL DEFAULT false,
        reason TEXT NOT NULL DEFAULT '', updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
      await sql`CREATE TABLE IF NOT EXISTS habitat_pricing_overrides (
        key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_by TEXT NOT NULL DEFAULT '',
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
      await sql`CREATE TABLE IF NOT EXISTS habitat_blind_prizes (
        id BIGSERIAL PRIMARY KEY, name TEXT NOT NULL, rarity TEXT NOT NULL DEFAULT 'common',
        stock INT NOT NULL DEFAULT 0, total INT NOT NULL DEFAULT 0,
        active BOOLEAN NOT NULL DEFAULT true)`;
      await sql`CREATE TABLE IF NOT EXISTS habitat_events_admin (
        id BIGSERIAL PRIMARY KEY, title TEXT NOT NULL, starts_at TIMESTAMPTZ, ends_at TIMESTAMPTZ,
        active BOOLEAN NOT NULL DEFAULT true, note TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
      await sql`CREATE TABLE IF NOT EXISTS habitat_orders (
        id BIGSERIAL PRIMARY KEY, source TEXT NOT NULL DEFAULT 'manual', email TEXT NOT NULL DEFAULT '',
        item TEXT NOT NULL DEFAULT '', amount INT NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'pending', created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
      await sql`CREATE TABLE IF NOT EXISTS habitat_revenue_entries (
        id BIGSERIAL PRIMARY KEY, channel TEXT NOT NULL DEFAULT 'other',
        external_id TEXT NOT NULL DEFAULT '', dedupe_key TEXT NOT NULL UNIQUE,
        gross NUMERIC NOT NULL DEFAULT 0, fee NUMERIC NOT NULL DEFAULT 0,
        net NUMERIC NOT NULL DEFAULT 0, currency TEXT NOT NULL DEFAULT 'TWD',
        occurred_at DATE NOT NULL, item TEXT NOT NULL DEFAULT '',
        note TEXT NOT NULL DEFAULT '', source TEXT NOT NULL DEFAULT 'manual',
        status TEXT NOT NULL DEFAULT 'paid', refund_of BIGINT,
        created_by TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
      await sql`CREATE TABLE IF NOT EXISTS habitat_reports (
        id BIGSERIAL PRIMARY KEY, gift_id TEXT NOT NULL, reason TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
      await sql`ALTER TABLE habitat_reports ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending'`;
      await sql`CREATE TABLE IF NOT EXISTS habitat_redeem_codes (
        code_hash TEXT PRIMARY KEY, tier TEXT NOT NULL, batch TEXT NOT NULL DEFAULT '',
        redeemed_at TIMESTAMPTZ, redeemed_by TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
      await sql`CREATE TABLE IF NOT EXISTS habitat_replies (
        id BIGSERIAL PRIMARY KEY, gift_id TEXT NOT NULL, cipher TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
      const prizes = await sql`SELECT count(*)::int AS n FROM habitat_blind_prizes`;
      if ((prizes[0]?.n ?? 0) === 0) {
        for (const [name, rarity, stock] of [
          ["限定卡面", "common", 100], ["限定貼紙", "common", 100],
          ["空間家具", "rare", 30], ["寵物外觀", "rare", 30], ["隱藏款場景", "hidden", 5],
        ] as const) {
          await sql`INSERT INTO habitat_blind_prizes (name, rarity, stock, total)
            VALUES (${name}, ${rarity}, ${stock}, ${stock})`;
        }
      }
    })();
  }
  await ready;
}
export async function audit(sql: Sql, actor: string, role: string, action: string, target = "") {
  await sql`INSERT INTO habitat_admin_audit (actor_email, role, action, target)
    VALUES (${actor}, ${role}, ${action}, ${String(target).slice(0, 200)})`.catch(() => {});
}
export { getDb };
