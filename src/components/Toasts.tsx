import { Icon, type IconName } from '../art/icons';
import { useContext, useEffect } from 'react';
import { HudHoldContext } from './celebration';
import { useGame } from '../game/store';

const ICON: Record<string, IconName> = { quest: 'main', achievement: 'achievement', level: 'building', info: 'spark' };

export function Toasts() {
  const { notices, dismiss } = useGame();
  const { hold } = useContext(HudHoldContext);
  useEffect(() => {
    if (!notices.length || hold) return;
    const t = setTimeout(() => dismiss(notices[0].id), notices.length > 2 ? 2200 : 4200);
    return () => clearTimeout(t);
  }, [notices, dismiss, hold]);
  if (hold) return null;
  return (
    <div className="toasts" aria-live="polite">
      {notices.slice(0, 2).map((n) => (
        <div key={n.id} className="toast forest-panel" onClick={() => dismiss(n.id)}>
          <Icon name={ICON[n.kind]} size={22} style={{ color: '#e8d8b8', marginTop: 1 }} />
          <div>
            <b>{n.title}</b>
            {n.detail && <span>{n.detail}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}
