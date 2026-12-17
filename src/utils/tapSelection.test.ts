import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_TAP_STATE, processItemTap } from './tapSelection';

test('single tap selects an item and enables Open as FBook', () => {
  const res = processItemTap(INITIAL_TAP_STATE, 'file-1', 1000);
  assert.equal(res.action, 'select');
  assert.equal(res.nextState.selectedKey, 'file-1');
});

test('double tap on the same item within threshold opens it immediately', () => {
  const first = processItemTap(INITIAL_TAP_STATE, 'file-1', 1000);
  const second = processItemTap(first.nextState, 'file-1', 1240);
  assert.equal(second.action, 'open');
  assert.equal(second.nextState.selectedKey, 'file-1');
  // Triple tap resets so a quick 3rd tap behaves like a fresh select
  const third = processItemTap(second.nextState, 'file-1', 1400);
  assert.equal(third.action, 'select');
});

test('slow second tap or tap on a different item only selects', () => {
  const first = processItemTap(INITIAL_TAP_STATE, 'file-1', 1000);
  const different = processItemTap(first.nextState, 'file-2', 1150);
  assert.equal(different.action, 'select');
  assert.equal(different.nextState.selectedKey, 'file-2');

  const slowSecond = processItemTap(different.nextState, 'file-2', 2000);
  assert.equal(slowSecond.action, 'select');
  assert.equal(slowSecond.nextState.selectedKey, 'file-2');
});
