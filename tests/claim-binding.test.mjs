import test from "node:test";
import assert from "node:assert";
import { defaultClaimMode, decideClaim, benefitsAllowed, normalizeClaimMode } from "../lib/claim-binding.mjs";

test("預設模式：免費可轉發、付費專屬", () => {
  assert.equal(defaultClaimMode({ kind: "static", paymentEnabled: true }), "shareable");
  assert.equal(defaultClaimMode({ kind: "dynamic", paymentEnabled: true }), "exclusive");
  assert.equal(defaultClaimMode({ kind: "world", paymentEnabled: true }), "exclusive");
  assert.equal(defaultClaimMode({ kind: "static", hasInteractions: true, paymentEnabled: true }), "exclusive");
  // 金流未接、首發免費、未付費 → 可轉發（誠實，不假裝付費）
  assert.equal(defaultClaimMode({ kind: "dynamic", paymentEnabled: false }), "shareable");
  // 已兌換權益/月卡（真的付過）→ 專屬
  assert.equal(defaultClaimMode({ kind: "dynamic", paymentEnabled: false, hasPaidEntitlement: true }), "exclusive");
});

test("領取判定：綁定/同裝置/帳號/轉發擋下/寄件人預覽", () => {
  assert.equal(decideClaim({ mode: "shareable", boundTokenHash: "a", presentedTokenHash: "b" }), "shareable");
  assert.equal(decideClaim({ mode: "exclusive" }), "bind");
  assert.equal(decideClaim({ mode: "exclusive", boundTokenHash: "a", presentedTokenHash: "a" }), "bound-ok");
  assert.equal(decideClaim({ mode: "exclusive", boundTokenHash: "a", presentedTokenHash: "b" }), "already-claimed");
  assert.equal(decideClaim({ mode: "exclusive", boundUserId: "u1", userId: "u1" }), "bound-ok");
  assert.equal(decideClaim({ mode: "exclusive", boundUserId: "u1", userId: "u2" }), "already-claimed");
  assert.equal(decideClaim({ mode: "exclusive", boundTokenHash: "a", isOwner: true }), "owner-preview");
  assert.equal(normalizeClaimMode("bogus"), "shareable");
});

test("權益只給收件人", () => {
  assert.equal(benefitsAllowed("bind"), true);
  assert.equal(benefitsAllowed("bound-ok"), true);
  assert.equal(benefitsAllowed("shareable"), true);
  assert.equal(benefitsAllowed("owner-preview"), false);
  assert.equal(benefitsAllowed("already-claimed"), false);
});

import { friendlyDevice } from "../lib/device-name.mjs";
test("UA 友善名稱", () => {
  assert.equal(friendlyDevice("Mozilla/5.0 (Linux; Android 14) AppleWebKit Chrome/159.0.0.0 Mobile Safari/537.36"), "Android · Chrome");
  assert.equal(friendlyDevice("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Version/17.0 Mobile Safari/604.1"), "iPhone · Safari");
  assert.equal(friendlyDevice("Mozilla/5.0 (Windows NT 10.0) Chrome/120 Safari/537.36 Edg/120"), "Windows 電腦 · Edge");
  assert.equal(friendlyDevice(null), "未知裝置");
});

import { roleFor, canDo, adminConfigured } from "../lib/admin-roles.mjs";
test("管理後台白名單角色", () => {
  const env = { ADMIN_EMAILS: "Boss@Example.com", SUPPORT_EMAILS: "help@example.com", READONLY_EMAILS: "look@example.com" };
  assert.equal(roleFor("boss@example.com", env), "admin");
  assert.equal(roleFor("help@example.com", env), "support");
  assert.equal(roleFor("look@example.com", env), "readonly");
  assert.equal(roleFor("nobody@example.com", env), null);
  assert.equal(adminConfigured({}), false);
  assert.equal(canDo("readonly", "inquiry-stage"), false);
  assert.equal(canDo("support", "inquiry-stage"), true);
  assert.equal(canDo("support", "redeem-generate"), false);
  assert.equal(canDo("admin", "redeem-generate"), true);
});
