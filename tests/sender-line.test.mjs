import test from "node:test";
import assert from "node:assert/strict";
import { senderLine } from "../lib/sender-line.mjs";

test("一般寄件人附加品牌一次", () => {
  assert.equal(senderLine("小明"), "— 小明 · SnowRealm");
  assert.equal(senderLine("小明", "SnowRealm Cards"), "— 小明 · SnowRealm Cards");
});

test("寄件人已含品牌不重複", () => {
  assert.equal(senderLine("SnowRealm"), "— SnowRealm");
  assert.equal(senderLine("你的 SnowRealm"), "— 你的 SnowRealm");
  assert.equal(senderLine("snowrealm 造界所", "SnowRealm Cards"), "— snowrealm 造界所");
});

test("空寄件人只顯示品牌", () => {
  assert.equal(senderLine(""), "— SnowRealm");
  assert.equal(senderLine("  "), "— SnowRealm");
});
