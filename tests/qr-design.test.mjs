import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARD_THEMES, QR_FG_COLORS, QR_BG_COLORS, defaultQrDesign,
  contrastRatio, ensureQrContrast, QR_MIN_CONTRAST,
} from '../lib/qr-design.mjs';

test('default QR size is coordinated with card width (28-35%)', () => {
  const d = defaultQrDesign('christmas');
  assert.ok(d.sizePct >= 28 && d.sizePct <= 35, `sizePct=${d.sizePct}`);
});

test('every theme default QR colors pass contrast', () => {
  for (const [id, t] of Object.entries(CARD_THEMES)) {
    assert.ok(contrastRatio(t.qrFg, t.qrBg) >= QR_MIN_CONTRAST, id);
  }
});

test('any fg/bg swatch combo is auto-corrected to scannable contrast', () => {
  for (const fg of QR_FG_COLORS) {
    for (const bg of QR_BG_COLORS) {
      const r = ensureQrContrast(fg.value, bg.value);
      assert.ok(r.ratio >= QR_MIN_CONTRAST, `${fg.id} on ${bg.id}: ${r.ratio}`);
      assert.ok(contrastRatio(r.fg, bg.value) >= QR_MIN_CONTRAST);
    }
  }
});

test('champagne gold on cream is corrected, on forest stays', () => {
  assert.equal(ensureQrContrast('#c9a35c', '#fffaf0').adjusted, true);
  assert.equal(ensureQrContrast('#c9a35c', '#24443a').adjusted, false);
  assert.equal(ensureQrContrast('#faf5ea', '#24443a').adjusted, false);
});
