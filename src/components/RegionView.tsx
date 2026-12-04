import { Amount, Icon } from '../art/icons';
import { useEffect, useRef, useState } from 'react';
import { ArtDefs, Castle, House, QuestBanner, Village } from '../art/sprites';
import { BOARD_H, BOARD_W, GraphoriaTerrain, LOCATIONS, riverCrossings } from '../art/GraphoriaTerrain';
import { BUILDINGS, LEVELS, buildingById, type BuildingId, type LevelId } from '../game/content';
import { isLevelUnlocked, regionProgress } from '../game/state';
import { useGame } from '../game/store';
import { regionById } from '../game/regions';
import type { Celebration } from './celebration';
import { RewardMoment } from './RewardMoment';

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

function Building({ id, level, rising }: { id: BuildingId; level: number; rising?: boolean }) {
  const p = BUILDING_POS[id];
  if (!p) return null;
  const b = buildingById(id);
  return (
    <g transform={`translate(${p.x} ${p.y})`}>
      <g filter="url(#shadow)" className={rising ? 'rising' : undefined}>
        <House x={0} y={0} s={1.6 + 0.15 * Math.max(0, level - 1)} roof={p.roof} ruined={level === 0} smoke={level > 0} />
        {level >= 2 && <House x={-26} y={6} s={0.9} roof={p.roof} />}
        {level >= 3 && <House x={26} y={8} s={0.9} roof={p.roof} flip />}
      </g>
      <g transform="translate(0 24)" opacity={level ? 1 : 0.75}>
        <path d={`M${-b.name.length * 3.3 - 10} -8 H${b.name.length * 3.3 + 10} l-4 8 l4 8 H${-b.name.length * 3.3 - 10} l4 -8Z`} fill={level ? '#e8d8b8' : '#cfc6b2'} stroke="#8f6a2c" strokeWidth="0.8" />
        <text textAnchor="middle" y="3.5" fontSize="9.5" fontFamily="Cinzel" fontWeight="700" fill="#2c241a">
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

export function RegionView({
  onPlay,
  onBack,
  celebration,
  onLanded,
  onCelebrationDone,
}: {
  onPlay: (id: LevelId) => void;
  onBack: () => void;
  celebration: Celebration | null;
  onLanded: () => void;
  onCelebrationDone: () => void;
}) {
  const { state, dispatch } = useGame();
  const region = regionById('graphoria');
  const wide = typeof window !== 'undefined' && window.innerWidth > 900;
  const [panel, setPanel] = useState(wide && !celebration);
  const cel = useCelebration(celebration, onCelebrationDone);
  const svgRef = useRef<SVGSVGElement>(null);
  const showPanel = panel && !celebration;

  // During the first beat of a celebration the restored building is still shown in ruins.
  const ruinNow = !!celebration?.firstTime && cel.phase === 'focus';
  const risingNow = !!celebration?.firstTime && (cel.phase === 'rise' || cel.phase === 'coins');
  const target = celebration?.building;
  const restored = !!state.levels['g1-connect'] && !(ruinNow && target === 'village-halls');
  const castle = ruinNow && celebration?.castle ? 0 : state.buildings.castle;
  const castleRising = risingNow && !!celebration?.castle;
  const villagesRising = risingNow && target === 'village-halls';

  // Roads the ruler has actually built
  const roads = new Map<string, [string, string]>();
  const l1 = state.solutions['g1-connect']?.[0];
  if (l1 && restored) for (const k of l1.split('|')) roads.set(k, k.split('-') as [string, string]);
  if (state.levels['g4-mst']) for (const [a, b] of FINAL_ROADS) roads.set([a, b].sort().join('-'), [a, b]);

  const progress = regionProgress(state, 'graphoria');

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 10, animation: 'fade .4s', background: '#7d9558' }}>
      <svg
        ref={svgRef}
        viewBox={showPanel && wide ? `-300 -10 ${BOARD_W + 300} ${BOARD_H + 20}` : `0 0 ${BOARD_W} ${BOARD_H}`}
        preserveAspectRatio="xMidYMid meet"
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <ArtDefs />
        <g className="camera" style={{ transform: cel.zoomed && celebration ? cameraFor(celebration).css : 'none' }}>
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
          <Building key={b.id} id={b.id} level={ruinNow && b.id === target ? 0 : state.buildings[b.id]} rising={risingNow && b.id === target} />
        ))}
        {Object.values(LOCATIONS).map((l) =>
          l.kind === 'castle' ? (
            <g key={l.id} filter="url(#shadow)" className={castleRising ? 'rising' : undefined}>
              <Castle x={l.x} y={l.y + 20} s={0.85 + 0.08 * Math.max(0, castle - 1)} ruined={castle === 0} />
            </g>
          ) : (
            <g key={l.id} filter="url(#shadow)" className={villagesRising ? 'rising' : undefined}>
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
        {celebration && risingNow && <Burst at={anchorFor(celebration)} />}
        </g>
        <rect x="-500" y="-300" width={BOARD_W + 1000} height={BOARD_H + 600} fill="url(#vignette)" pointerEvents="none" />
      </svg>

      {celebration && cel.phase === 'coins' && <RewardMoment c={celebration} origin={screenPoint(svgRef.current, celebration)} onLanded={onLanded} onContinue={cel.finish} />}

      {!celebration && (
      <div style={{ position: 'absolute', top: 84, left: 14, zIndex: 15, display: 'flex', gap: 8 }}>
        <button className="btn small forest" onClick={onBack}>
          <Icon name="back" size={14} /> Kingdom map
        </button>
        <button className="btn small forest" onClick={() => setPanel((p) => !p)}>
          {panel ? 'Hide ledger' : 'Region ledger'}
        </button>
      </div>
      )}

      {showPanel && (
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
          <h2 style={{ color: 'var(--forest-deep)', fontSize: '1.5rem' }}>{region.name}</h2>
          <div className="muted">{region.epithet} · {region.subject}</div>
          <div className="story" style={{ fontSize: '1.05rem' }}>
            {region.blurb}
          </div>
          <div className="xpbar" style={{ width: '100%', height: 8, margin: '10px 0 2px' }}>
            <i style={{ width: `${progress * 100}%` }} />
          </div>
          <div className="muted">{Math.round(progress * 100)}% restored</div>

          <h3 className="ledger-head">Challenges</h3>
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
                {open && !done ? (
                  <button className="btn small" onClick={() => onPlay(lv.id)}>
                    Play
                  </button>
                ) : open ? (
                  <button className="text-btn" onClick={() => onPlay(lv.id)}>
                    Replay
                  </button>
                ) : null}
              </div>
            );
          })}

          <h3 className="ledger-head">Buildings</h3>
          {BUILDINGS.map((b) => {
            const lv = state.buildings[b.id];
            const cost = b.upgradeCosts[lv - 1];
            return (
              <div key={b.id} style={{ padding: '7px 0', borderBottom: '1px dotted rgba(143,106,44,.4)' }}>
                <div className="row">
                  <b style={{ fontSize: '.9rem' }}>{b.name}</b>
                  <span className="muted" style={{ fontSize: '.82rem' }}>{b.tiers[lv]}</span>
                  <span className="spacer" />
                  {lv > 0 && cost !== undefined && (
                    <button className="btn small ghost" disabled={state.gold < cost} onClick={() => dispatch({ type: 'upgrade', id: b.id })} title={`Upgrade to ${b.tiers[lv + 1]}`}>
                      <Icon name="upgrade" size={13} /> <Amount icon="gold" value={cost} sign={false} />
                    </button>
                  )}
                  {lv > 0 && cost === undefined && <span className="muted" style={{ fontSize: '.82rem' }}>Fully upgraded</span>}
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

/* ------------------------------------------------------------------ */
/* The reward moment                                                    */
/* ------------------------------------------------------------------ */

const ANCHOR: Record<BuildingId, [number, number]> = {
  'village-halls': [480, 290],
  'post-house': [300, 70],
  waystation: [330, 560],
  treasury: [905, 240],
  castle: [615, 318],
};

function anchorFor(c: Celebration): [number, number] {
  return c.castle ? ANCHOR.castle : ANCHOR[c.building];
}

const ZOOM = 1.35;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Zoom towards the anchor without showing anything past the edge of the board. */
function cameraFor(c: Celebration) {
  const [ax, ay] = anchorFor(c);
  const tx = clamp(BOARD_W / 2 - ZOOM * ax, BOARD_W - ZOOM * BOARD_W, 0);
  const ty = clamp(BOARD_H / 2 - ZOOM * ay, BOARD_H - ZOOM * BOARD_H, 0);
  return { tx, ty, s: ZOOM, css: `translate(${tx}px, ${ty}px) scale(${ZOOM})` };
}

/** Where the anchor sits on screen once the camera has zoomed in. */
function screenPoint(svg: SVGSVGElement | null, c: Celebration): { x: number; y: number } {
  const m = svg?.getScreenCTM();
  if (!svg || !m) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const cam = cameraFor(c);
  const [ax, ay] = anchorFor(c);
  const p = new DOMPoint(cam.s * ax + cam.tx, cam.s * ay + cam.ty).matrixTransform(m);
  return { x: p.x, y: p.y };
}

type Phase = 'focus' | 'rise' | 'coins' | 'out';

function useCelebration(c: Celebration | null, onDone: () => void) {
  const [phase, setPhase] = useState<Phase>('focus');
  const [zoomed, setZoomed] = useState(false);
  useEffect(() => {
    if (!c) return;
    setPhase('focus');
    const raf = requestAnimationFrame(() => setZoomed(true));
    const t1 = setTimeout(() => setPhase('rise'), c.firstTime ? 1150 : 700);
    const t2 = setTimeout(() => setPhase('coins'), c.firstTime ? 2050 : 1100);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [c]);
  const finish = () => {
    setPhase('out');
    setZoomed(false);
    setTimeout(onDone, 900);
  };
  return { phase, zoomed, finish };
}

function Burst({ at }: { at: [number, number] }) {
  return (
    <g transform={`translate(${at[0]} ${at[1]})`} pointerEvents="none">
      <circle r="90" fill="url(#gold-glow)" className="burst-glow" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <g key={i} className="burst-spark" style={{ ['--dx' as string]: `${Math.cos(a) * 70}px`, ['--dy' as string]: `${Math.sin(a) * 50 - 20}px`, animationDelay: `${(i % 3) * 0.08}s` }}>
            <path d="M0 -5 L1.3 -1.3 L5 0 L1.3 1.3 L0 5 L-1.3 1.3 L-5 0 L-1.3 -1.3Z" fill="#f3dc9e" />
          </g>
        );
      })}
    </g>
  );
}
