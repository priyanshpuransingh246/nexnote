import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canTriggerTurn,
  resolveBookDoubleTapDirection,
  resolveHorizontalSwipe,
  resolveShakeDirection,
} from './bookGestures';

test('resolveHorizontalSwipe detects right-to-left next and left-to-right prev', () => {
  assert.equal(resolveHorizontalSwipe(-75, 10), 'next');
  assert.equal(resolveHorizontalSwipe(80, -8), 'prev');
  assert.equal(resolveHorizontalSwipe(-18, 0), null);
  assert.equal(resolveHorizontalSwipe(-60, 80), null);
});

test('resolveBookDoubleTapDirection opens closed cover and splits left/right halves when open', () => {
  assert.equal(resolveBookDoubleTapDirection(100, 0, 800, 0), 'next');
  assert.equal(resolveBookDoubleTapDirection(150, 0, 800, 2), 'prev');
  assert.equal(resolveBookDoubleTapDirection(600, 0, 800, 2), 'next');
});

test('resolveShakeDirection converts right-to-left vs left-to-right lateral flick into page turns', () => {
  assert.equal(resolveShakeDirection(-14.5, 2.0), 'next');
  assert.equal(resolveShakeDirection(15.2, 1.5), 'prev');
  assert.equal(resolveShakeDirection(-6.0, 0.5), null);
  assert.equal(resolveShakeDirection(-13.0, 15.0), null);
});

test('canTriggerTurn enforces cooldown window to prevent double-flip rebounds', () => {
  assert.equal(canTriggerTurn(1500, 1000, 750), false);
  assert.equal(canTriggerTurn(1750, 1000, 750), true);
});
