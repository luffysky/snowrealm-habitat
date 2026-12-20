// 會員系統純邏輯（可單元測試，不依賴 DB/SMTP）
// 政策版本：條款或隱私政策改版時遞增，同意紀錄以版本為準。
export const POLICY_VERSION = "2026-12-21.v1";
export const MAGIC_LINK_TTL_SECONDS = 60 * 10; // 10 分鐘短效

/** 魔法連結 token 狀態檢查：過期或已用過一律拒絕（一次性）。 */
export function checkMagicToken(record, now = Date.now()) {
  if (!record) return { ok: false, reason: "not_found" };
  if (record.usedAt) return { ok: false, reason: "already_used" };
  if (now > record.expiresAt) return { ok: false, reason: "expired" };
  return { ok: true };
}

export function newMagicTokenRecord(now = Date.now()) {
  return { createdAt: now, expiresAt: now + MAGIC_LINK_TTL_SECONDS * 1000, usedAt: null };
}

/** 簡單固定窗 rate limit（登入請求用；正式環境另有 Better Auth 內建 rate limit）。 */
export function createRateLimiter({ windowMs = 60_000, max = 5 } = {}) {
  const hits = new Map();
  return {
    check(key, now = Date.now()) {
      const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      if (list.length >= max) { hits.set(key, list); return { ok: false, retryAfterMs: windowMs - (now - list[0]) }; }
      list.push(now); hits.set(key, list);
      return { ok: true, remaining: max - list.length };
    },
  };
}

/** 同意紀錄：只記版本與時間，不記內容。 */
export function makeConsentRecord(userId, { policyVersion = POLICY_VERSION, locale = "zh-TW" } = {}, now = new Date()) {
  if (!userId) throw new Error("userId required");
  return { userId, policyVersion, locale, agreedAt: now.toISOString() };
}

/**
 * 刪除帳號的清除計畫：列出必須清掉的資料範圍。
 * 禮物密文以刪除請求方式處理（R2 物件刪除），帳號刪除不解開任何禮物內容。
 */
export function accountDeletionPlan(userId) {
  return {
    userId,
    deleteRows: ["user", "session", "account", "passkey", "habitat_consents", "habitat_sync", "habitat_audit"],
    cloudCiphertext: "delete_request", // 對該使用者擁有的 R2 密文發出刪除請求並執行刪除
    giftContentsDecrypted: false, // 領取碼加密與帳號解耦，刪除流程不接觸明文
  };
}

/** 資料匯出組裝：只含使用者自己的帳號/同意/同步中繼資料，不含他人禮物明文。 */
export function buildDataExport({ user, consents = [], sessions = [], syncMeta = [] }, now = new Date()) {
  return {
    exportedAt: now.toISOString(),
    policyVersion: POLICY_VERSION,
    account: { id: user.id, email: user.email, name: user.name ?? null, createdAt: user.createdAt ?? null },
    consents,
    sessions: sessions.map((s) => ({ id: s.id, createdAt: s.createdAt, expiresAt: s.expiresAt, userAgent: s.userAgent ?? null })),
    sync: syncMeta, // 加密同步的中繼資料（大小/更新時間），不含明文
    purchases: [], // 購買尚未上線，結構先留
  };
}

/** 稽核 log 欄位白名單：永遠不寫入祝福/媒體等明文內容。 */
export function auditEntry(action, userId, now = new Date()) {
  const allowed = ["login_magic_link_sent", "login_success", "logout", "consent_recorded", "name_updated", "data_exported", "account_deleted", "session_revoked", "sync_updated"];
  if (!allowed.includes(action)) throw new Error(`unknown audit action: ${action}`);
  return { action, userId, at: now.toISOString() };
}
