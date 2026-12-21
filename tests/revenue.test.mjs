import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeEntry, dedupeKey, parseCsv, csvToEntries, summarize, webhookEntry } from "../lib/revenue.mjs";

test("手動記帳：淨額=金額-手續費，欄位驗證", () => {
  const { ok, entry } = normalizeEntry({ channel: "etsy", gross: 3.99, fee: 0.45, currency: "USD", occurredAt: "2026-12-21", item: "互動卡" });
  assert.equal(ok, true); assert.equal(entry.net, 3.54);
  assert.equal(normalizeEntry({ gross: 0, occurredAt: "2026-12-21" }).ok, false);
  assert.equal(normalizeEntry({ gross: 10, fee: 20, occurredAt: "2026-12-21" }).ok, false);
  assert.equal(normalizeEntry({ gross: 10, occurredAt: "bad" }).ok, false);
});

test("CSV 解析引號與自動欄位對應、錯誤列報告", () => {
  const csv = 'Sale Date,Item,Amount,Fees,Currency,Order ID\n12/21/2026,"卡,片",3.99,0.45,USD,E1\nbad,壞列,0,0,USD,E2';
  const { entries, errors, mapping } = csvToEntries(csv, { channel: "etsy" });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].occurredAt, "2026-12-21");
  assert.equal(entries[0].item, "卡,片");
  assert.equal(errors.length, 1); assert.equal(errors[0].row, 3);
  assert.ok(mapping.gross !== undefined);
  assert.deepEqual(parseCsv("a,b\n1,2").rows, [["1", "2"]]);
});

test("去重鍵：外部訂單號優先，CSV 重匯同鍵", () => {
  const e = { channel: "gumroad", externalId: "S1", occurredAt: "2026-12-21", gross: 5, fee: 0.5, currency: "USD", item: "x" };
  assert.equal(dedupeKey(e), "gumroad:S1");
  const a = csvToEntries("date,amount\n2026-12-21,99", { channel: "shopee", currency: "TWD" });
  const b = csvToEntries("date,amount\n2026-12-21,99", { channel: "shopee", currency: "TWD" });
  assert.equal(a.entries[0].dedupeKey, b.entries[0].dedupeKey);
});

test("報表分通路幣別加總，退款負額沖銷", () => {
  const s = summarize([
    { channel: "etsy", currency: "USD", gross: 10, fee: 1, net: 9 },
    { channel: "etsy", currency: "USD", gross: -10, fee: 1, net: -9 },
    { channel: "shopee", currency: "TWD", gross: 199, fee: 10, net: 189 },
  ]);
  assert.equal(s.find((x) => x.channel === "etsy").net, 0);
  assert.equal(s.find((x) => x.channel === "shopee").net, 189);
});

test("webhook 正規化：Gumroad cents 與退款", () => {
  const { ok, entry } = webhookEntry("gumroad", { price_cents: "399", fee_cents: "50", currency: "usd", sale_id: "S9", product_name: "互動卡" });
  assert.equal(ok, true); assert.equal(entry.gross, 3.99); assert.equal(entry.net, 3.49);
  const r = webhookEntry("payhip", { amount: 3.99, currency: "USD", id: "P1", event: "refund" });
  assert.equal(r.entry.gross, -3.99); assert.equal(r.entry.status, "refunded");
});

import { parseGumroadVerify } from "../lib/gumroad.mjs";
test("Gumroad verify：成功/退款/爭議/無效", () => {
  const ok = parseGumroadVerify({ success: true, uses: 0, purchase: { sale_id: "S1", price: 399, currency: "usd", email: "a@b.c" } });
  assert.equal(ok.ok, true); assert.equal(ok.priceCents, 399);
  assert.equal(parseGumroadVerify({ success: true, purchase: { refunded: true } }).ok, false);
  assert.equal(parseGumroadVerify({ success: true, purchase: { disputed: true } }).ok, false);
  assert.equal(parseGumroadVerify({ success: false }).ok, false);
});
