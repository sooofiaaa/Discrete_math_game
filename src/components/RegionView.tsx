import { Amount, Icon } from '../art/icons';
import { useState } from 'react';
import { ArtDefs, Castle, House, QuestBanner, Village } from '../art/sprites';
import { BOARD_H, BOARD_W, GraphoriaTerrain, LOCATIONS, riverCrossings } from '../art/GraphoriaTerrain';
import { BUILDINGS, LEVELS, buildingById, type BuildingId, type LevelId } from '../game/content';
import { isLevelUnlocked, regionProgress } from '../game/state';
import { useGame } from '../game/store';
import { regionById } from '../game/regions';

const BANNER_POS: Record<LevelId, [number, number]> = {
  'g1-connect': [300, 300],
  'g2-euler': [330, 215],
  'g3-hamilton': [365, 395],
  'g4-mst': [700, 250],
};

const BUILDING_POS: Partial<Record<BuildingId, { x: number; y: number; roof: string }>> = {
  'post-house': { x: 300, y: 70, roof: '#3f6f8a' },
  waystation: { x: 330, y: 560, roof: '#b0703a' },
  treasury: { x: 905, y: 240, roof: '#c69b52' },
};

const FINAL_ROADS: [string, string][] = [
  ['A', 'T'],
  ['T', 'C'],
  ['D', 'C'],
  ['D', 'E'],
  ['A', 'B'],
];

function Building({ id, level }: { id: BuildingId; level: number }) {
  const p = BUILDING_POS[id];
  if (!p) return null;
  const b = buildingById(id);
  return (
    <g transform={`translate(${p.x} ${p.y})`}>
      <g filter="url(#shadow)">
        <House x={0} y={0} s={1.6 + 0.15 * Math.max(0, level - 1)} roof={p.roof} ruined={level === 0} smoke={level > 0} />
        {level >= 2 && <House x={-26} y={6} s={0.9} roof={p.roof} />}
        {level >= 3 && <House x={26} y={8} s={0.9} roof={p.roof} flip />}
      </g>
      <g transform="translate(0 22)">
        <rect x={-b.name.length * 3.4 - 8} y="-8" width={b.name.length * 6.8 + 16} height="15" rx="3" fill={level ? '#203d32' : '#5c5850'} opacity="0.88" />
        <text textAnchor="middle" y="3" fontSize="9.5" fontFamily="Cinzel" fontWeight="700" fill="#e8d8b8">
          {b.name}
        </text>
      </g>
      {level > 0 && (
        <text y="-46" textAnchor="middle" fontSize="11" fill="#c69b52">
          {'★'.repeat(level)}
        </text>
      )}
    </g>
  );
}

export function RegionView({ onPlay, onBack }: { onPlay: (id: LevelId) => void; onBack: () => void }) {
  const { state, dispatch } = useGame();
  const region = regionById('graphoria');
  const wide = typeof window !== 'undefined' && window.innerWidth > 900;
  const [panel, setPanel] = useState(wide);
  const restored = !!state.levels['g1-connect'];
  const castle = state.buildings.castle;

  // Roads the ruler has actually built
  const roads = new Map<string, [string, string]>();
  const l1 = state.solutions['g1-connect']?.[0];
  if (l1) for (const k of l1.split('|')) roads.set(k, k.split('-') as [string, string]);
  if (state.levels['g4-mst']) for (const [a, b] of FINAL_ROADS) roads.set([a, b].sort().join('-'), [a, b]);

  const progress = regionProgress(state, 'graphoria');

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 10, animation: 'fade .4s', background: '#7d9558' }}>
      <svg viewBox={panel && wide ? `-300 -10 ${BOARD_W + 300} ${BOARD_H + 20}` : `0 0 ${BOARD_W} ${BOARD_H}`} preserveAspectRatio="xMidYMid meet" style={{ width: '100%', height: '100%', display: 'block' }}>
        <ArtDefs />
        <GraphoriaTerrain />
        {[...roads.values()].map(([a, b]) => {
          const p = LOCATIONS[a],
            q = LOCATIONS[b];
          return (
            <g key={a + b}>
              <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#7c5f3c" strokeWidth="10" strokeLinecap="round" />
              <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#c8a979" strokeWidth="6" strokeLinecap="round" />
              {riverCrossings([p.x, p.y], [q.x, q.y]).map((c, i) => (
                <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.angle})`}>
                  <rect x="-20" y="-9" width="40" height="18" rx="3" fill="#8b6a45" stroke="#4e3a2a" strokeWidth="2" />
                </g>
              ))}
            </g>
          );
        })}
        {BUILDINGS.filter((b) => BUILDING_POS[b.id]).map((b) => (
          <Building key={b.id} id={b.id} level={state.buildings[b.id]} />
        ))}
        {Object.values(LOCATIONS).map((l) =>
          l.kind === 'castle' ? (
            <g key={l.id} filter="url(#shadow)">
              <Castle x={l.x} y={l.y + 20} s={0.85 + 0.08 * Math.max(0, castle - 1)} ruined={castle === 0} />
            </g>
          ) : (
            <g key={l.id} filter="url(#shadow)">
              <Village x={l.x} y={l.y} s={1.1} roof={l.roof} ruined={!restored} seed={l.id.charCodeAt(0)} />
            </g>
          ),
        )}
        {Object.values(LOCATIONS).map((l) => (
          <g key={l.id} transform={`translate(${l.x} ${l.y + (l.kind === 'castle' ? 40 : 36)})`}>
            <path d={`M${-l.name.length * 4 - 12} -9 H${l.name.length * 4 + 12} l-5 9 l5 9 H${-l.name.length * 4 - 12} l5 -9Z`} fill="#e8d8b8" stroke="#8f6a2c" />
            <text textAnchor="middle" y="4.5" fontSize="12" fontFamily="Cinzel" fontWeight="700" fill="#2c241a">
              {l.name}
            </text>
          </g>
        ))}
        {LEVELS.map((lv) => {
          const [x, y] = BANNER_POS[lv.id];
          const st = state.levels[lv.id] ? 'done' : isLevelUnlocked(state, lv.id) ? 'open' : 'locked';
          return (
            <g key={lv.id} style={{ cursor: st !== 'locked' ? 'pointer' : 'not-allowed' }} onClick={() => st !== 'locked' && onPlay(lv.id)}>
              <title>{lv.title}</title>
              <circle cx={x + 10} cy={y - 36} r="26" fill="transparent" />
              <QuestBanner x={x} y={y} label={String(lv.order)} state={st} />
            </g>
          );
        })}
        <rect x="-500" y="-300" width={BOARD_W + 1000} height={BOARD_H + 600} fill="url(#vignette)" pointerEvents="none" />
      </svg>

      <div style={{ position: 'absolute', top: 84, left: 14, zIndex: 15, display: 'flex', gap: 8 }}>
        <button className="btn small forest" onClick={onBack}>
          <Icon name="back" size={14} /> Kingdom map
        </button>
        <button className="btn small forest" onClick={() => setPanel((p) => !p)}>
          {panel ? 'Hide ledger' : 'Region ledger'}
        </button>
      </div>

      {panel && (
        <div
          className="parchment"
          style={{
            position: 'absolute',
            top: 130,
            left: 14,
            bottom: 100,
            width: 'min(340px, calc(100vw - 28px))',
            zIndex: 15,
            padding: '18px 20px',
            overflowY: 'auto',
            animation: 'fade .3s',
          }}
        >
          <div className="kicker">{region.subject}</div>
          <h2 style={{ color: 'var(--forest-deep)', fontSize: '1.5rem' }}>{region.name}</h2>
          <div className="story" style={{ fontSize: '1.05rem' }}>
            {region.blurb}
          </div>
          <div className="xpbar" style={{ width: '100%', height: 8, margin: '10px 0 2px' }}>
            <i style={{ width: `${progress * 100}%` }} />
          </div>
          <div className="muted">{Math.round(progress * 100)}% restored</div>

          <div className="divider" />
          <div className="kicker" style={{ marginBottom: 4 }}>
            Challenges
          </div>
          {LEVELS.map((lv) => {
            const done = !!state.levels[lv.id];
            const open = isLevelUnlocked(state, lv.id);
            return (
              <div key={lv.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0', borderBottom: '1px dotted rgba(143,106,44,.4)' }}>
                <span
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    display: 'grid',
                    placeItems: 'center',
                    background: done ? 'var(--forest)' : open ? 'var(--danger)' : 'var(--stone)',
                    color: 'var(--parchment)',
                    fontFamily: 'var(--font-title)',
                    fontSize: '.8rem',
                    flexShrink: 0,
                  }}
                >
                  {done ? <Icon name="check" size={14} /> : lv.order}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '.92rem' }}>{lv.title}</div>
                  <div className="muted" style={{ fontSize: '.8rem' }}>
                    {open ? (done ? 'Restored · replay for discoveries' : lv.questTitle) : 'Requires the previous challenge'}
                  </div>
                </div>
                <button className="btn small" disabled={!open} onClick={() => onPlay(lv.id)}>
                  {done ? 'Replay' : 'Play'}
                </button>
              </div>
            );
          })}

          <div className="divider" />
          <div className="kicker" style={{ marginBottom: 4 }}>
            Buildings
          </div>
          {BUILDINGS.map((b) => {
            const lv = state.buildings[b.id];
            const cost = b.upgradeCosts[lv - 1];
            return (
              <div key={b.id} style={{ padding: '7px 0', borderBottom: '1px dotted rgba(143,106,44,.4)' }}>
                <div className="row">
                  <b style={{ fontSize: '.9rem' }}>{b.name}</b>
                  <span className={`chip ${lv ? 'ok' : ''}`}>{b.tiers[lv]}</span>
                  <span className="spacer" />
                  {lv > 0 && cost !== undefined && (
                    <button className="btn small ghost" disabled={state.gold < cost} onClick={() => dispatch({ type: 'upgrade', id: b.id })} title={`Upgrade to ${b.tiers[lv + 1]}`}>
                      <Icon name="upgrade" size={13} /> <Amount icon="gold" value={cost} sign={false} />
                    </button>
                  )}
                  {lv > 0 && cost === undefined && <span className="chip ok">Max</span>}
                </div>
                <div className="muted" style={{ fontSize: '.8rem' }}>
                  {lv === 0 ? (b.id === 'castle' ? 'Restored when all of Graphoria is restored.' : 'Restored by completing its challenge.') : b.description}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
