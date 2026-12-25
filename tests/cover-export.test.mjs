import { test } from "node:test";
import assert from "node:assert/strict";
import { COVER_MAX_LINES, shouldCoverExport, coverHint } from "../lib/cover-export.mjs";

test("長文匯出走封面：超過 3 行不塞全文", () => {
  assert.equal(COVER_MAX_LINES, 3);
  assert.equal(shouldCoverExport("聖誕快樂", 1), false);
  assert.equal(shouldCoverExport("三行祝福", 3), false);
  assert.equal(shouldCoverExport("很多行祝福", 4), true);
  assert.equal(shouldCoverExport("字".repeat(120)), true);
  assert.equal(shouldCoverExport("短祝福"), false);
});

test("封面引導收件人自己划完整祝福", () => {
  assert.match(coverHint(true), /掃 QR/);
  assert.match(coverHint(true), /上下划/);
  assert.match(coverHint(false), /專屬連結/);
  assert.match(coverHint(false), /上下划/);
});
