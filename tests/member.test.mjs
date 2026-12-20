import { test } from "node:test";
import assert from "node:assert/strict";
import {
  checkMagicToken, newMagicTokenRecord, createRateLimiter,
  makeConsentRecord, accountDeletionPlan, buildDataExport, auditEntry, POLICY_VERSION,
} from "../lib/member-core.mjs";

test("魔法連結 token 有效期內可用", () => {
  const r = newMagicTokenRecord(1000);
  assert.equal(checkMagicToken(r, 2000).ok, true);
});
test("魔法連結 token 過期被拒絕", () => {
  const r = newMagicTokenRecord(1000);
  assert.deepEqual(checkMagicToken(r, r.expiresAt + 1), { ok: false, reason: "expired" });
});
test("魔法連結 token 重用被拒絕（一次性）", () => {
  const r = { ...newMagicTokenRecord(1000), usedAt: 1500 };
  assert.deepEqual(checkMagicToken(r, 2000), { ok: false, reason: "already_used" });
});
test("登入 rate limit 超限拒絕", () => {
  const rl = createRateLimiter({ windowMs: 60000, max: 3 });
  assert.equal(rl.check("a@b.c", 0).ok, true);
  assert.equal(rl.check("a@b.c", 1).ok, true);
  assert.equal(rl.check("a@b.c", 2).ok, true);
  assert.equal(rl.check("a@b.c", 3).ok, false);
  assert.equal(rl.check("a@b.c", 60001).ok, true);
});
test("同意紀錄含政策版本與時間", () => {
  const c = makeConsentRecord("u1", {}, new Date("2026-12-21T00:00:00Z"));
  assert.equal(c.policyVersion, POLICY_VERSION);
  assert.equal(c.agreedAt, "2026-12-21T00:00:00.000Z");
});
test("刪除帳號計畫清全部資料且不解禮物明文", () => {
  const p = accountDeletionPlan("u1");
  for (const t of ["user", "session", "account", "passkey", "habitat_consents", "habitat_sync"]) assert.ok(p.deleteRows.includes(t));
  assert.equal(p.cloudCiphertext, "delete_request");
  assert.equal(p.giftContentsDecrypted, false);
});
test("資料匯出不含禮物明文、購買結構先留", () => {
  const e = buildDataExport({ user: { id: "u1", email: "a@b.c", name: "帥哥" }, consents: [], sessions: [{ id: "s1", token: "secret" }] });
  assert.equal(e.account.email, "a@b.c");
  assert.deepEqual(e.purchases, []);
  assert.equal(JSON.stringify(e).includes("secret"), false);
});
test("稽核 log 白名單外動作被拒", () => {
  assert.equal(auditEntry("login_success", "u1").action, "login_success");
  assert.throws(() => auditEntry("log_blessing_text", "u1"));
});
