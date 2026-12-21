import { cleanEnv, cleanEnvText } from "@/lib/env";
import { Pool } from "pg";
import { authTestMode } from "./auth";
import { makeConsentRecord, auditEntry, POLICY_VERSION } from "./member-core";

// 會員自有資料表（同意紀錄/加密同步/稽核/刪除請求）。
// 收藏同步只存使用者端加密後的內容，伺服器看不到明文；
// 禮物領取碼加密與帳號解耦，帳號被盜不能解開禮物。
let pool: Pool | null = null;
function getPool() {
  if (authTestMode || !cleanEnv("DATABASE_URL")) return null;
  pool ??= new Pool({ connectionString: cleanEnv("DATABASE_URL") });
  return pool;
}

const mem = { consents: [] as any[], sync: [] as any[], audit: [] as any[], deletions: [] as any[] };

let schemaReady: Promise<void> | null = null;
async function ensure() {
  const p = getPool(); if (!p) return;
  schemaReady ??= (async () => {
    await p.query(`CREATE TABLE IF NOT EXISTS habitat_consents (
      id BIGSERIAL PRIMARY KEY, user_id TEXT NOT NULL, policy_version TEXT NOT NULL,
      locale TEXT NOT NULL DEFAULT 'zh-TW', agreed_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    await p.query(`CREATE TABLE IF NOT EXISTS habitat_sync (
      user_id TEXT PRIMARY KEY, ciphertext TEXT NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    await p.query(`CREATE TABLE IF NOT EXISTS habitat_audit (
      id BIGSERIAL PRIMARY KEY, user_id TEXT NOT NULL, action TEXT NOT NULL, at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    await p.query(`CREATE TABLE IF NOT EXISTS habitat_deletion_requests (
      id BIGSERIAL PRIMARY KEY, user_id TEXT NOT NULL, scope TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending', created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  })();
  await schemaReady;
}

export async function recordConsent(userId: string, locale = "zh-TW") {
  const rec = makeConsentRecord(userId, { locale });
  const p = getPool();
  if (!p) { mem.consents.push(rec); return rec; }
  await ensure();
  await p.query("INSERT INTO habitat_consents(user_id,policy_version,locale) VALUES($1,$2,$3)", [userId, POLICY_VERSION, locale]);
  return rec;
}
export async function listConsents(userId: string) {
  const p = getPool();
  if (!p) return mem.consents.filter((c) => c.userId === userId);
  await ensure();
  const r = await p.query("SELECT policy_version AS \"policyVersion\", locale, agreed_at AS \"agreedAt\" FROM habitat_consents WHERE user_id=$1 ORDER BY agreed_at", [userId]);
  return r.rows;
}
export async function putSync(userId: string, ciphertext: string) {
  const p = getPool();
  if (!p) { mem.sync = [...mem.sync.filter((s) => s.userId !== userId), { userId, ciphertext, updatedAt: new Date().toISOString() }]; return; }
  await ensure();
  await p.query(`INSERT INTO habitat_sync(user_id,ciphertext) VALUES($1,$2)
    ON CONFLICT(user_id) DO UPDATE SET ciphertext=EXCLUDED.ciphertext, updated_at=now()`, [userId, ciphertext]);
}
export async function syncMeta(userId: string) {
  const p = getPool();
  if (!p) return mem.sync.filter((s) => s.userId === userId).map((s) => ({ bytes: s.ciphertext.length, updatedAt: s.updatedAt }));
  await ensure();
  const r = await p.query("SELECT length(ciphertext) AS bytes, updated_at AS \"updatedAt\" FROM habitat_sync WHERE user_id=$1", [userId]);
  return r.rows;
}
export async function audit(action: string, userId: string) {
  const e = auditEntry(action, userId); // 白名單檢查，不含明文
  const p = getPool();
  if (!p) { mem.audit.push(e); return; }
  await ensure();
  await p.query("INSERT INTO habitat_audit(user_id,action) VALUES($1,$2)", [userId, action]);
}
/** 刪除帳號時清自有資料並對雲端密文發出刪除請求（真刪流程由 cloud 模組執行 R2 刪除）。 */
export async function purgeMemberData(userId: string) {
  const p = getPool();
  if (!p) {
    mem.consents = mem.consents.filter((c) => c.userId !== userId);
    mem.sync = mem.sync.filter((s) => s.userId !== userId);
    mem.audit = mem.audit.filter((a) => a.userId !== userId);
    mem.deletions.push({ userId, scope: "cloud_ciphertext", status: "requested" });
    return;
  }
  await ensure();
  await p.query("INSERT INTO habitat_deletion_requests(user_id,scope) VALUES($1,'cloud_ciphertext')", [userId]);
  await p.query("DELETE FROM habitat_consents WHERE user_id=$1", [userId]);
  await p.query("DELETE FROM habitat_sync WHERE user_id=$1", [userId]);
  await p.query("DELETE FROM habitat_audit WHERE user_id=$1", [userId]);
}
