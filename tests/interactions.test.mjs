import test from 'node:test';
import assert from 'node:assert/strict';
import {
  interactionCatalog, defaultStep, presetPlan, normalizePlan,
  answerMatches, findFeedback, MAX_STEPS,
} from '../lib/interactions.mjs';

test('catalog has at least 8 true interactions incl flagship + games', () => {
  assert.ok(interactionCatalog.length >= 8);
  for (const id of ['decorate', 'snowman', 'catch-gifts', 'tap-stars', 'memory-match', 'scratch', 'quiz']) {
    assert.ok(interactionCatalog.some((c) => c.id === id), id);
  }
});

test('decorate flagship defaults: goal count, ornaments, top star (christmas)', () => {
  const s = defaultStep('decorate', 'christmas');
  assert.ok(s.count >= 2 && s.ornaments.includes('star') && s.requireTopStar);
  const ny = defaultStep('decorate', 'new-year');
  assert.ok(ny.ornaments.includes('couplets') && ny.ornaments.includes('lantern'));
});

test('snowman defaults: roll count + accessories', () => {
  const s = defaultStep('snowman');
  assert.ok(s.count >= 4 && s.ornaments.includes('scarf') && s.ornaments.includes('arms'));
});

test('normalize caps steps, drops invalid, clamps fields', () => {
  const plan = normalizePlan({
    allowSkip: true,
    steps: [...Array(8)].map(() => defaultStep('scratch')).concat([{ type: 'nope' }]),
  });
  assert.equal(plan.steps.length, MAX_STEPS);
  assert.equal(plan.allowSkip, true);
  assert.deepEqual(normalizePlan(null).steps, []);
  assert.deepEqual(normalizePlan({ steps: 'x' }).steps, []);
});

test('preset plans differ by occasion', () => {
  assert.equal(presetPlan('christmas').steps.length, 3);
  assert.equal(presetPlan('new-year').steps.length, 3);
  assert.notEqual(presetPlan('christmas').steps[0].title, presetPlan('new-year').steps[0].title);
});

test('quiz answer matching ignores case/space/punctuation', () => {
  assert.ok(answerMatches(' 台北 車站！', '台北車站'));
  assert.ok(!answerMatches('高雄', '台北'));
  assert.ok(!answerMatches('anything', ''));
});

test('find feedback tiers', () => {
  assert.equal(findFeedback(5), 'found');
  assert.equal(findFeedback(18), 'hot');
  assert.equal(findFeedback(30), 'warm');
  assert.equal(findFeedback(60), 'cold');
});

test('find hit radius generous + direction hints', async () => {
  const { findDirection } = await import('../lib/interactions.mjs');
  assert.equal(findFeedback(17), 'found');
  assert.equal(findFeedback(17.1), 'hot');
  assert.equal(findDirection(25, 5), '往右邊找');
  assert.equal(findDirection(-20, -20), '往左上找');
  assert.equal(findDirection(0, 30), '往下面找');
  assert.equal(findDirection(2, -3), '就在這附近');
});
