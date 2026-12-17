export type TurnDirection = 'next' | 'prev';

/**
 * Evaluates a finger swipe delta (endX - startX, endY - startY).
 * Right-to-left swipe (dx < 0) advances to the next page;
 * Left-to-right swipe (dx > 0) returns to the previous page.
 */
export function resolveHorizontalSwipe(
  dx: number,
  dy: number,
  minDistance = 42,
): TurnDirection | null {
  if (Math.abs(dx) < minDistance) return null;
  if (Math.abs(dx) <= Math.abs(dy) * 1.15) return null;
  return dx < 0 ? 'next' : 'prev';
}

/**
 * Resolves whether a double-tap on the book stage turns to the previous
 * or next page based on horizontal tap position inside the book container.
 */
export function resolveBookDoubleTapDirection(
  clientX: number,
  rectLeft: number,
  rectWidth: number,
  currentPage: number,
): TurnDirection {
  if (currentPage <= 0 || rectWidth <= 0) {
    return 'next';
  }
  const relativeX = clientX - rectLeft;
  return relativeX < rectWidth * 0.42 ? 'prev' : 'next';
}

/**
 * Resolves lateral phone shake/flick motion from DeviceMotionEvent X acceleration.
 * Right-to-left lateral impulse (negative ax beyond threshold) advances to the next page;
 * Left-to-right lateral impulse (positive ax beyond threshold) flips to the previous page.
 */
export function resolveShakeDirection(
  ax: number | null | undefined,
  ay: number | null | undefined,
  threshold = 11,
): TurnDirection | null {
  if (typeof ax !== 'number' || !Number.isFinite(ax)) return null;
  const absX = Math.abs(ax);
  if (absX < threshold) return null;
  const absY = typeof ay === 'number' && Number.isFinite(ay) ? Math.abs(ay) : 0;
  if (absX <= absY * 1.1) return null;
  return ax < 0 ? 'next' : 'prev';
}

/**
 * Ensures cooldown lockout between gesture/shake turns so rebound waves do not double-flip.
 */
export function canTriggerTurn(
  nowMs: number,
  lastTurnMs: number,
  cooldownMs = 750,
): boolean {
  return nowMs - lastTurnMs >= cooldownMs;
}
