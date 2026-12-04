import { Icon, type IconName } from '../art/icons';
import { levelFromXp, titleForLevel } from '../game/content';
import { useGame } from '../game/store';
import { useCountedValue, type Counted } from './celebration';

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

function Res({ icon, label, k, value }: { icon: IconName; label: string; k: Counted; value: number }) {
  const shown = useCountedValue(value, k);
  return (
    <div className={`res ${shown !== value ? 'counting' : ''}`} title={label} data-res={k}>
      <Icon name={icon} size={24} style={{ color: '#16291f' }} />
      <div>
        <small>{label}</small>
        <div className="val">{shown}</div>
      </div>
    </div>
  );
}

export function PlayerHUD({ onName }: { onName?: () => void }) {
  const { state } = useGame();
  const unnamed = state.rulerName === 'Ruler';
  const xp = useCountedValue(state.xp, 'xp');
  const lv = levelFromXp(xp);
  return (
    <>
      <div className="hud-crest forest-panel" data-res="xp">
        <Crest level={lv.level} />
        <div>
          {unnamed && onName ? (
            <button className="name name-prompt" onClick={onName}>
              Choose your name
            </button>
          ) : (
            <div className="name">{state.rulerName} of Discreta</div>
          )}
          <div className="title">{titleForLevel(lv.level)}</div>
          <div className="xpbar" title={`${lv.into} / ${lv.span} XP to level ${lv.level + 1}`}>
            <i style={{ width: `${(100 * lv.into) / lv.span}%` }} />
          </div>
        </div>
      </div>
      <div className="hud-resources forest-panel">
        <Res icon="gold" label="Gold" k="gold" value={state.gold} />
        <Res icon="knowledge" label="Knowledge" k="knowledge" value={state.knowledge} />
        <Res icon="prosperity" label="Prosperity" k="prosperity" value={state.prosperity} />
      </div>
    </>
  );
}
