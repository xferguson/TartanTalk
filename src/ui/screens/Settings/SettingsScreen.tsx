import { useEffect, useState } from 'react';
import { appClock, type DevClock } from '../../../app/clock';
import { useThemePref } from '../../../app/theme';
import { db, getSetting, setSetting, type TartanDB } from '../../../db/db';
import type { ThemePref } from '../../../domain/theme';
import { DeveloperSection } from './DeveloperSection';
import styles from './SettingsScreen.module.css';

const OPTIONS: { value: ThemePref; label: string; hint: string }[] = [
  { value: 'system', label: 'Match system', hint: 'Follows your device setting' },
  { value: 'day', label: 'Daylight', hint: 'Undyed wool and lamplit oak' },
  { value: 'night', label: 'Peat fire', hint: 'Embers on dark peat' },
];

const DEV_TOOLS_KEY = 'devToolsEnabled';
const TAPS_TO_REVEAL = 7;

interface Props {
  clock?: DevClock;
  database?: TartanDB;
  /** Dev builds show the developer section at once; production builds need the title tapped seven times. */
  showDeveloper?: boolean;
}

export function SettingsScreen({ clock = appClock, database = db, showDeveloper = import.meta.env.DEV }: Props) {
  const [pref, setPref] = useThemePref();
  const [revealed, setRevealed] = useState(showDeveloper);
  const [taps, setTaps] = useState(0);

  // The production build has no other way in, so the title doubles as the hidden switch.
  const tapTitle = () => {
    if (revealed) return;
    const next = taps + 1;
    setTaps(next);
    if (next >= TAPS_TO_REVEAL) {
      setRevealed(true);
      void setSetting(DEV_TOOLS_KEY, true, database);
    }
  };

  // Once switched on it stays on, but a stored flag loads asynchronously.
  useEffect(() => {
    let live = true;
    void getSetting(DEV_TOOLS_KEY, false, database).then((on) => live && on && setRevealed(true));
    return () => {
      live = false;
    };
  }, [database]);

  return (
    <>
      <h1 onClick={tapTitle}>Settings</h1>
      <fieldset className={styles.group}>
        <legend>Theme</legend>
        {OPTIONS.map((o) => (
          <label key={o.value} className={styles.option}>
            <input
              type="radio"
              name="theme"
              id={`theme-${o.value}`}
              value={o.value}
              checked={pref === o.value}
              onChange={() => void setPref(o.value)}
            />
            <span>
              <b>{o.label}</b>
              <small>{o.hint}</small>
            </span>
          </label>
        ))}
      </fieldset>
      {revealed && <DeveloperSection clock={clock} database={database} />}
    </>
  );
}
