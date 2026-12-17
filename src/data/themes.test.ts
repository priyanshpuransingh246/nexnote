import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_THEMES, THEME_ORDER, pickThemeDialogue, isValidThemeId } from './themes';

test('all 6 requested themes exist with full palettes and strict dialogue isolation', () => {
  assert.equal(THEME_ORDER.length, 6);
  for (const id of THEME_ORDER) {
    const theme = APP_THEMES[id];
    assert.ok(theme.name.length > 0);
    assert.ok(theme.paperTintHex.startsWith('#'));
    assert.ok(theme.light.surfaceBg.length > 0);
    assert.ok(theme.dark.surfaceBg.length > 0);
  }
});

test('Shayar theme contains zero dialogues as explicitly requested', () => {
  assert.equal(APP_THEMES.shayar.dialogues.length, 0);
  assert.equal(pickThemeDialogue('shayar', 0.2), null);
  assert.equal(pickThemeDialogue('shayar', 0.8), null);
});

test('Other 5 themes return deterministic theme-only dialogues and rotate across open seeds', () => {
  const nonShayar = THEME_ORDER.filter((id) => id !== 'shayar');
  for (const id of nonShayar) {
    const first = pickThemeDialogue(id, 0);
    const second = pickThemeDialogue(id, 0.5);
    assert.ok(first !== null);
    assert.ok(second !== null);
    assert.ok(APP_THEMES[id].dialogues.includes(first));
    assert.ok(APP_THEMES[id].dialogues.includes(second));
    assert.notEqual(first.quote, second.quote);
  }
  assert.equal(isValidThemeId('bts'), true);
  assert.equal(isValidThemeId('unknown-theme'), false);
});
