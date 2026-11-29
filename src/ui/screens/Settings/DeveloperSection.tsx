import { useState } from 'react';
import { saveClockOffset, type DevClock } from '../../../app/clock';
import type { TartanDB } from '../../../db/db';
import { writeClockHint } from './clockHint';
import styles from './SettingsScreen.module.css';

const DAY_MS = 86_400_000;

/** Whole days, so "8 days ahead" reads the same however the offset was reached. */
function describeOffset(offsetMs: number): string {
  if (offsetMs === 0) return 'Real time';
  const days = Math.round(offsetMs / DAY_MS);
  return `${days} ${days === 1 ? 'day' : 'days'} ahead`;
}

interface Props {
  clock: DevClock;
  database: TartanDB;
}

/** Fast-forwards the app's clock so testers can see moths without waiting. */
export function DeveloperSection({ clock, database }: Props) {
  // The clock is a plain object, so mirror its offset in state to re-render.
  const [offsetMs, setOffsetMs] = useState(clock.offsetMs);

  const move = (change: () => void) => {
    change();
    setOffsetMs(clock.offsetMs);
    writeClockHint(clock.offsetMs);
    void saveClockOffset(clock, database);
  };

  return (
    <fieldset className={styles.group} aria-label="Developer">
      <legend>Developer</legend>
      <p className={styles.devNote}>
        Time travel: <b>{describeOffset(offsetMs)}</b>
      </p>
      <div className={styles.devButtons}>
        <button type="button" className={styles.devButton} onClick={() => move(() => clock.advance(DAY_MS))}>
          +1 day
        </button>
        <button type="button" className={styles.devButton} onClick={() => move(() => clock.advance(7 * DAY_MS))}>
          +1 week
        </button>
        <button type="button" className={styles.devButton} onClick={() => move(() => clock.reset())}>
          Reset
        </button>
      </div>
    </fieldset>
  );
}
