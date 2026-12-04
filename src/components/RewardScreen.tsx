import { Amount } from '../art/icons';
import { buildingById, type BuildingId } from '../game/content';
import { sumRewards, type RewardLine } from '../game/state';

export function RewardScreen({
  title,
  lines,
  firstTime,
  building,
  onDone,
}: {
  title: string;
  lines: RewardLine[];
  firstTime: boolean;
  building: BuildingId;
  onDone: () => void;
}) {
  const total = sumRewards(lines);
  const b = buildingById(building);
  return (
    <div className="reward">
      <div className="card parchment">
        <svg width="90" height="70" viewBox="0 0 90 70" aria-hidden>
          <circle cx="45" cy="38" r="30" fill="url(#gold-glow)" className="anim-pulse" />
          <path d="M18 56 h54 v-26 l-10 8 l-9 -20 l-8 14 l-8 -14 l-9 20 l-10 -8z" fill="#c69b52" stroke="#6e5020" strokeWidth="2" />
          <circle cx="45" cy="34" r="4" fill="#a4493d" />
          <circle cx="27" cy="42" r="3" fill="#3f6f8a" />
          <circle cx="63" cy="42" r="3" fill="#3f6f8a" />
        </svg>
        <div className="kicker">{firstTime ? 'Order restored' : 'Practice complete'}</div>
        <h2 style={{ color: 'var(--forest-deep)', fontSize: '1.6rem', margin: '4px 0' }}>{title}</h2>
        {firstTime && (
          <p className="story" style={{ margin: '4px 0 0' }}>
            {b.name}: restored from the ruins.
          </p>
        )}
        <div className="lines">
          {lines.map((l, i) => (
            <div className="line" key={l.label} style={{ animationDelay: `${0.15 + i * 0.12}s` }}>
              <span>{l.label}</span>
              <span className="r">
                <span className="row" style={{ gap: 10, flexWrap: 'nowrap' }}>
                  {!!l.gold && <Amount icon="gold" value={l.gold} />}
                  {!!l.knowledge && <Amount icon="knowledge" value={l.knowledge} />}
                  {!!l.xp && <Amount icon="xp" value={l.xp} />}
                </span>
              </span>
            </div>
          ))}
        </div>
        <div className="row" style={{ justifyContent: 'center', gap: 18, fontFamily: 'var(--font-title)', fontWeight: 700, marginBottom: 16 }}>
          <Amount icon="gold" value={total.gold} />
          <Amount icon="knowledge" value={total.knowledge} />
          <Amount icon="xp" value={total.xp} />
        </div>
        <button className="btn" onClick={onDone}>
          Return to Graphoria
        </button>
      </div>
    </div>
  );
}
