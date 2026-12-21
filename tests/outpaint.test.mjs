import test from "node:test";
import assert from "node:assert";
import { outpaintPlan } from "../lib/outpaint.mjs";
test("square photo expands to 2:1 in steps", () => {
  const steps = outpaintPlan(1024, 1024);
  const total = 1024 + steps.reduce((a, s) => a + s.expand_left + s.expand_right, 0);
  assert.equal(total, 2048);
  assert.ok(steps.every((s) => s.expand_left <= 768 && s.expand_right <= 768));
});
test("portrait needs multiple steps", () => {
  const steps = outpaintPlan(512, 1536);
  assert.ok(steps.length >= 2);
  const total = 512 + steps.reduce((a, s) => a + s.expand_left + s.expand_right, 0);
  assert.equal(total, 3072);
});
test("already 2:1 no expansion", () => {
  assert.deepEqual(outpaintPlan(2048, 1024), []);
});
