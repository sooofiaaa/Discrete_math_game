import { Icon, type IconName } from '../art/icons';
import { useEffect, useRef, useState } from 'react';
import { levelFromXp, titleForLevel } from '../game/content';
import { useGame } from '../game/store';

function Crest({ level }: { level: number }) {
  return (
    <svg width="52" height="52" viewBox="0 0 52 52" aria-hidden>
      <circle cx="26" cy="26" r="25" fill="#203d32" stroke="#c69b52" strokeWidth="2" />
      <path d="M14 12 H38 V27 Q38 38 26 43 Q14 38 14 27Z" fill="#315c46" stroke="#e2bf78" strokeWidth="1.5" />
      <path d="M19 20 l7 -5 l7 5 M26 15 v18 M19 28 h14" stroke="#e2bf78" strokeWidth="1.4" fill="none" />
      <circle cx="19" cy="20" r="2.2" fill="#e8d8b8" />
      <circle cx="33" cy="20" r="2.2" fill="#e8d8b8" />
      <circle cx="26" cy="33" r="2.2" fill="#e8d8b8" />
      <circle cx="40" cy="41" r="9" fill="#c69b52" stroke="#203d32" strokeWidth="1.5" />
      <text x="40" y="45" textAnchor="middle" fontSize="11" fontFamily="Cinzel" fontWeight="700" fill="#203d32">
        {level}
      </text>
    </svg>
  );
}

function Res({ icon, label, value }: { icon: IconName; label: string; value: number }) {
  const prev = useRef(value);
  const [bump, setBump] = useState(false);
  useEffect(() => {
    if (value !== prev.current) {
      setBump(true);
      const t = setTimeout(() => setBump(false), 700);
      prev.current = value;
      return () => clearTimeout(t);
    }
  }, [value]);
  return (
    <div className={`res ${bump ? 'bump' : ''}`} title={label}>
      <Icon name={icon} size={24} style={{ color: '#16291f' }} />
      <div>
        <small>{label}</small>
        <div className="val">{value}</div>
      </div>
    </div>
  );
}

export function PlayerHUD() {
  const { state } = useGame();
  const lv = levelFromXp(state.xp);
  return (
    <>
      <div className="hud-crest forest-panel">
        <Crest level={lv.level} />
        <div>
          <div className="name">{state.rulerName} of Discreta</div>
          <div className="title">{titleForLevel(lv.level)}</div>
          <div className="xpbar" title={`${lv.into} / ${lv.span} XP to level ${lv.level + 1}`}>
            <i style={{ width: `${(100 * lv.into) / lv.span}%` }} />
          </div>
        </div>
      </div>
      <div className="hud-resources forest-panel">
        <Res icon="gold" label="Gold" value={state.gold} />
        <Res icon="knowledge" label="Knowledge" value={state.knowledge} />
        <Res icon="prosperity" label="Prosperity" value={state.prosperity} />
      </div>
    </>
  );
}
