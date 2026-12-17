import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_THEMES } from '../data/themes';
import {
  applyCustomAccentToTokens,
  computeAccessibleAccentText,
  computeReadableInkOnColor,
  normalizeHexColor,
} from './customTheme';

test('normalizeHexColor validates 3-digit and 6-digit hex strings cleanly', () => {
  assert.equal(normalizeHexColor('#abc'), '#AABBCC');
  assert.equal(normalizeHexColor(' #0284c7 '), '#0284C7');
  assert.equal(normalizeHexColor('not-a-color', '#E11D48'), '#E11D48');
});

test('computeReadableInkOnColor returns dark ink on bright accents and white on dark accents', () => {
  assert.equal(computeReadableInkOnColor('#FACC15'), '#141016');
  assert.equal(computeReadableInkOnColor('#1E1B4B'), '#FFFFFF');
});

test('applyCustomAccentToTokens updates accent, ink, and selection ring while preserving surfaces', () => {
  const baseDark = APP_THEMES.shayar.dark;
  const customized = applyCustomAccentToTokens(baseDark, '#10B981', true);
  assert.equal(customized.accentBg, '#10B981');
  assert.equal(customized.surfaceBg, baseDark.surfaceBg);
  assert.equal(customized.selectionRing, computeAccessibleAccentText('#10B981', true));
});
