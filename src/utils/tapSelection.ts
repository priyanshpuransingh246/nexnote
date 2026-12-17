export interface TapTrackerState {
  selectedKey: string | null;
  lastTappedKey: string | null;
  lastTapAtMs: number;
}

export type TapAction = 'select' | 'open';

export const DOUBLE_TAP_WINDOW_MS = 380;

export const INITIAL_TAP_STATE: TapTrackerState = {
  selectedKey: null,
  lastTappedKey: null,
  lastTapAtMs: 0,
};

/**
 * Pure single-tap vs double-tap recognizer:
 * - First tap always selects the item immediately (enabling top-right "Open as FBook")
 * - Second tap on the same item within threshold triggers "open"
 */
export function processItemTap(
  state: TapTrackerState,
  itemKey: string,
  nowMs: number,
  thresholdMs = DOUBLE_TAP_WINDOW_MS,
): { nextState: TapTrackerState; action: TapAction } {
  const elapsed = nowMs - state.lastTapAtMs;
  const isDoubleTap =
    state.lastTappedKey === itemKey && elapsed >= 0 && elapsed <= thresholdMs;

  if (isDoubleTap) {
    return {
      action: 'open',
      nextState: {
        selectedKey: itemKey,
        lastTappedKey: null,
        lastTapAtMs: 0,
      },
    };
  }

  return {
    action: 'select',
    nextState: {
      selectedKey: itemKey,
      lastTappedKey: itemKey,
      lastTapAtMs: nowMs,
    },
  };
}
