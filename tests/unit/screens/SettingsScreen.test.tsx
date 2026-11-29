// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { CLOCK_OFFSET_KEY, createDevClock } from '../../../src/app/clock';
import { TartanDB, getSetting } from '../../../src/db/db';
import { SettingsScreen } from '../../../src/ui/screens/Settings/SettingsScreen';
import { CLOCK_HINT_KEY, readClockHint, writeClockHint } from '../../../src/ui/screens/Settings/clockHint';

const DAY = 86_400_000;
let database: TartanDB;
let n = 0;

beforeEach(() => {
  database = new TartanDB(`settings-${n++}`);
});

function renderScreen(showDeveloper = false) {
  const clock = createDevClock(() => 0);
  render(<SettingsScreen clock={clock} database={database} showDeveloper={showDeveloper} />);
  return clock;
}

const tapTitle = (times: number) => {
  for (let i = 0; i < times; i++) fireEvent.click(screen.getByRole('heading', { name: 'Settings' }));
};

describe('Settings developer section', () => {
  it('is hidden until the title is tapped seven times', async () => {
    renderScreen();
    expect(screen.queryByRole('button', { name: '+1 day' })).toBeNull();
    tapTitle(6);
    expect(screen.queryByRole('button', { name: '+1 day' })).toBeNull();
    tapTitle(1);
    expect(await screen.findByRole('button', { name: '+1 day' })).toBeTruthy();
  });

  it('stays revealed once switched on', async () => {
    renderScreen();
    tapTitle(7);
    await screen.findByRole('button', { name: '+1 day' });
    await waitFor(async () => expect(await getSetting('devToolsEnabled', false, database)).toBe(true));
  });

  it('is shown straight away when asked to (dev builds)', () => {
    renderScreen(true);
    expect(screen.getByRole('button', { name: '+1 week' })).toBeTruthy();
  });

  it('moves the clock forward and saves the offset', async () => {
    const clock = renderScreen(true);
    fireEvent.click(screen.getByRole('button', { name: '+1 day' }));
    fireEvent.click(screen.getByRole('button', { name: '+1 week' }));
    expect(clock.offsetMs).toBe(8 * DAY);
    await waitFor(async () => expect(await getSetting(CLOCK_OFFSET_KEY, 0, database)).toBe(8 * DAY));
    expect(screen.getByText(/8 days ahead/)).toBeTruthy();
  });

  it('resets the clock and the saved offset', async () => {
    const clock = renderScreen(true);
    fireEvent.click(screen.getByRole('button', { name: '+1 week' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(clock.offsetMs).toBe(0);
    await waitFor(async () => expect(await getSetting(CLOCK_OFFSET_KEY, 1, database)).toBe(0));
    expect(screen.getByText(/Real time/)).toBeTruthy();
  });
});

describe('clock hint', () => {
  it('round-trips the offset and ignores junk', () => {
    const store: Record<string, string> = {};
    const storage = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => void (store[k] = v) };
    expect(readClockHint(storage)).toBe(0);
    writeClockHint(3 * DAY, storage);
    expect(readClockHint(storage)).toBe(3 * DAY);
    store[CLOCK_HINT_KEY] = 'nope';
    expect(readClockHint(storage)).toBe(0);
  });

  it('is saved when the clock moves', () => {
    localStorage.clear();
    renderScreen(true);
    fireEvent.click(screen.getByRole('button', { name: '+1 day' }));
    expect(readClockHint()).toBe(DAY);
  });
});
