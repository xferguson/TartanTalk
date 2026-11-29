import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './app/App';
import { appClock, loadClockOffset } from './app/clock';
import { applyClockHint } from './ui/screens/Settings/clockHint';
import './styles/global.css';

registerSW({ immediate: true });

// Apply the offset synchronously so the first render already sees the time-travelled clock,
// then let the database confirm it. Mounting must not wait: the install prompt can fire early.
applyClockHint(appClock);
void loadClockOffset(appClock).catch(() => undefined);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
