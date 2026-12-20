import { test } from "node:test";
import assert from "node:assert/strict";
import {
  encryptGift, decryptGift, generateClaimCode, generateGiftId,
  hashClaimCode, validateGiftPayload,
} from "../lib/gift-crypto.mjs";

const payload = {
  productSlug: "christmas-cabin-world",
  recipient: "小妍", sender: "帥哥",
  message: "聖誕快樂，這間小屋送給你。",
  photo: null, createdAt: "2026-12-21T00:00:00.000Z",
};

test("正確領取碼可解密禮物", async () => {
  const code = generateClaimCode();
  const encrypted = await encryptGift(payload, code);
  assert.deepEqual(await decryptGift(encrypted, code), payload);
});

test("錯誤領取碼被拒絕，不揭曉內容", async () => {
  const encrypted = await encryptGift(payload, "ABCD-2345");
  await assert.rejects(() => decryptGift(encrypted, "WXYZ-9876"));
});

test("領取碼大小寫與空白不影響解密", async () => {
  const encrypted = await encryptGift(payload, "ABCD-2345");
  assert.deepEqual(await decryptGift(encrypted, " abcd-2345 "), payload);
});

test("竄改加密 payload 被拒絕", async () => {
  const code = generateClaimCode();
  const encrypted = await encryptGift(payload, code);
  const tampered = encrypted.slice(0, -4) + "AAAA";
  await assert.rejects(() => decryptGift(tampered, code));
});

test("加密結果不含明文祝福與領取碼", async () => {
  const code = "ABCD-2345";
  const encrypted = await encryptGift(payload, code);
  assert.ok(!encrypted.includes("聖誕快樂"));
  assert.ok(!encrypted.includes(code));
});

test("領取碼與禮物 ID 格式與唯一性", () => {
  assert.match(generateClaimCode(), /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  const ids = new Set(Array.from({ length: 200 }, generateGiftId));
  assert.equal(ids.size, 200);
});

test("領取碼雜湊穩定且不洩漏明碼", async () => {
  const h1 = await hashClaimCode("ABCD-2345", "gift123");
  const h2 = await hashClaimCode("abcd-2345", "gift123");
  const h3 = await hashClaimCode("ABCD-2345", "other");
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
  assert.ok(!h1.includes("ABCD"));
});

test("payload 驗證拒絕異常資料", () => {
  assert.equal(validateGiftPayload(payload), true);
  assert.equal(validateGiftPayload(null), false);
  assert.equal(validateGiftPayload({ ...payload, message: "x".repeat(601) }), false);
  assert.equal(validateGiftPayload({ ...payload, productSlug: "" }), false);
  assert.equal(validateGiftPayload({ ...payload, photo: "x".repeat(900001) }), false);
});
