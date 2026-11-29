import type { DevClock } from '../../../app/clock';

/**
 * A synchronous copy of the saved time-travel offset. IndexedDB answers too late for the first
 * render (and mounting late would miss `beforeinstallprompt`), so boot applies this first and
 * `loadClockOffset` then confirms it. Same pattern as the theme hint.
 */
export const CLOCK_HINT_KEY = 'tt-clock-offset';

export function readClockHint(storage: Pick<Storage, 'getItem'> = localStorage): number {
  try {
    const n = Number(storage.getItem(CLOCK_HINT_KEY));
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

export function writeClockHint(offsetMs: number, storage: Pick<Storage, 'setItem'> = localStorage): void {
  try {
    storage.setItem(CLOCK_HINT_KEY, String(offsetMs));
  } catch {
    // Storage can be unavailable (private mode); IndexedDB still holds the offset.
  }
}

export function applyClockHint(clock: DevClock): void {
  clock.setOffset(readClockHint());
}
