import { Amount, Icon } from '../art/icons';
import { useEffect, useRef, useState } from 'react';
import { ArtDefs, QuestBanner } from '../art/sprites';
import { BOARD_H, BOARD_W } from '../art/GraphoriaTerrain';
import { BUILDINGS, LEVELS, capitalOf, type BuildingId, type LevelId } from '../game/content';
import { isLevelUnlocked, regionProgress } from '../game/state';
import { useGame } from '../game/store';
import { regionById, type RegionId } from '../game/regions';
import { GRAPHORIA_SCENE } from '../scenes/GraphoriaScene';
import { PERMUTOPIA_SCENE } from '../scenes/PermutopiaScene';
import { CODEHOLM_SCENE } from '../scenes/CodeholmScene';
import { FIELDLANDS_SCENE } from '../scenes/FieldlandsScene';
import { RINGHEIM_SCENE } from '../scenes/RingheimScene';
import { SYMMETRIA_SCENE } from '../scenes/SymmetriaScene';
import { ARCANUM_SCENE } from '../scenes/ArcanumScene';
import type { RegionScene } from '../scenes/types';
import type { Celebration } from './celebration';
import { useNarrow } from './useNarrow';
import { RewardMoment } from './RewardMoment';

const SCENES: Partial<Record<RegionId, RegionScene>> = {
  graphoria: GRAPHORIA_SCENE,
  symmetria: SYMMETRIA_SCENE,
  permutopia: PERMUTOPIA_SCENE,
  ringheim: RINGHEIM_SCENE,
  fieldlands: FIELDLANDS_SCENE,
  codeholm: CODEHOLM_SCENE,
  arcanum: ARCANUM_SCENE,
};

/** Regions that have a map to show. */
export const hasScene = (id: RegionId) => !!SCENES[id];

export function RegionView({
  regionId,
  onPlay,
  onBack,
  celebration,
  onLanded,
  onCelebrationDone,
}: {
  regionId: RegionId;
  onPlay: (id: LevelId) => void;
  onBack: () => void;
  celebration: Celebration | null;
  onLanded: () => void;
  onCelebrationDone: () => void;
}) {
  const { state, dispatch } = useGame();
  const region = regionById(regionId);
  const scene = SCENES[regionId]!;
  const capital = capitalOf(regionId);
  const levels = LEVELS.filter((l) => l.region === regionId);
  const buildings = BUILDINGS.filter((b) => b.region === regionId);
  const wide = typeof window !== 'undefined' && window.innerWidth > 900;
  const narrow = useNarrow();
  const [panel, setPanel] = useState(wide && !celebration);
  const cel = useCelebration(celebration, onCelebrationDone);
  const svgRef = useRef<SVGSVGElement>(null);
  const showPanel = panel && !celebration;

  // During the first beat of a celebration the restored building is still shown in ruins.
  const ruinNow = !!celebration?.firstTime && cel.phase === 'focus';
  const risingNow = !!celebration?.firstTime && (cel.phase === 'rise' || cel.phase === 'coins');
  const celebrated = (id: BuildingId) => !!celebration && (id === celebration.building || (celebration.castle && id === capital.id));
  const level = (id: BuildingId) => (ruinNow && celebrated(id) ? 0 : state.buildings[id]);
  const rising = (id: BuildingId) => risingNow && celebrated(id);

  const progress = regionProgress(state, regionId);
  const Art = scene.Art;
  const anchor = (c: Celebration) => anchorFor(scene, c, capital.id);

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 10, animation: 'fade .4s', background: scene.background }}>
      <svg
        ref={svgRef}
        viewBox={showPanel && wide ? `-300 -10 ${BOARD_W + 300} ${BOARD_H + 20}` : narrow ? '70 0 920 640' : `0 0 ${BOARD_W} ${BOARD_H}`}
        preserveAspectRatio="xMidYMid meet"
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <ArtDefs />
        <g className="camera" style={{ transform: cel.zoomed && celebration ? cameraFor(anchor(celebration)).css : 'none' }}>
          <Art level={level} rising={rising} />
          {levels.map((lv) => {
            const pos = scene.banners[lv.id];
            if (!pos || lv.ready === false) return null;
            const [x, y] = pos;
            const st = state.levels[lv.id] ? 'done' : isLevelUnlocked(state, lv.id) ? 'open' : 'locked';
            return (
              <g key={lv.id} style={{ cursor: st !== 'locked' ? 'pointer' : 'not-allowed' }} onClick={() => st !== 'locked' && onPlay(lv.id)}>
                <title>{lv.title}</title>
                <circle cx={x + 10} cy={y - 36} r="26" fill="transparent" />
                <QuestBanner x={x} y={y} label={String(lv.order)} state={st} />
              </g>
            );
          })}
          {celebration && risingNow && <Burst at={anchor(celebration)} />}
        </g>
        <rect x="-500" y="-300" width={BOARD_W + 1000} height={BOARD_H + 600} fill="url(#vignette)" pointerEvents="none" />
      </svg>

      {celebration && cel.phase === 'coins' && <RewardMoment c={celebration} origin={screenPoint(svgRef.current, anchor(celebration))} onLanded={onLanded} onContinue={cel.finish} />}

      {!celebration && (
        <div className="region-controls">
          <button className="btn small forest" onClick={onBack}>
            <Icon name="back" size={14} /> Kingdom map
          </button>
          <button className="btn small forest" onClick={() => setPanel((p) => !p)}>
            {panel ? 'Hide ledger' : 'Region ledger'}
          </button>
        </div>
      )}

      {showPanel && (
        <div className="region-ledger parchment">
          <h2 style={{ color: 'var(--forest-deep)', fontSize: '1.5rem' }}>{region.name}</h2>
          <div className="muted">
            {region.epithet} · {region.subject}
          </div>
          <div className="story" style={{ fontSize: '1.05rem' }}>
            {region.blurb}
          </div>
          <div className="xpbar" style={{ width: '100%', height: 8, margin: '10px 0 2px' }}>
            <i style={{ width: `${progress * 100}%` }} />
          </div>
          <div className="muted">{Math.round(progress * 100)}% restored</div>

          <h3 className="ledger-head">Challenges</h3>
          {levels.map((lv) => {
            const done = !!state.levels[lv.id];
            const planned = lv.ready === false;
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
                  {done ? <Icon name="check" size={14} /> : planned ? <Icon name="lock" size={12} /> : lv.order}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '.92rem' }}>{lv.title}</div>
                  <div className="muted" style={{ fontSize: '.8rem' }}>
                    {lv.optional && 'Optional · '}
                    {planned ? 'Still being built for a future update' : open ? (done ? 'Restored · replay for discoveries' : lv.questTitle) : 'Requires the previous challenge'}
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
          {buildings.map((b) => {
            const lv = state.buildings[b.id];
            const cost = b.upgradeCosts[lv - 1];
            return (
              <div key={b.id} style={{ padding: '7px 0', borderBottom: '1px dotted rgba(143,106,44,.4)' }}>
                <div className="row">
                  <b style={{ fontSize: '.9rem' }}>{b.name}</b>
                  <span className="muted" style={{ fontSize: '.82rem' }}>
                    {b.tiers[lv]}
                  </span>
                  <span className="spacer" />
                  {lv > 0 && cost !== undefined && (
                    <button
                      className="btn small ghost"
                      disabled={state.gold < cost}
                      onClick={() => dispatch({ type: 'upgrade', id: b.id })}
                      title={`Upgrade to ${b.tiers[lv + 1]}`}
                      aria-label={`Upgrade ${b.name} to ${b.tiers[lv + 1]} for ${cost} gold`}
                    >
                      <Icon name="upgrade" size={13} /> <Amount icon="gold" value={cost} sign={false} />
                    </button>
                  )}
                  {lv > 0 && cost === undefined && (
                    <span className="muted" style={{ fontSize: '.82rem' }}>
                      Fully upgraded
                    </span>
                  )}
                </div>
                <div className="muted" style={{ fontSize: '.8rem' }}>
                  {lv === 0 ? (b.capital ? `Restored when all of ${region.name} is restored.` : 'Restored by completing its challenge.') : b.description}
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

function anchorFor(scene: RegionScene, c: Celebration, capital: BuildingId): [number, number] {
  return scene.anchors[c.castle ? capital : c.building] ?? [BOARD_W / 2, BOARD_H / 2];
}

const ZOOM = 1.35;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Zoom towards the anchor without showing anything past the edge of the board. */
function cameraFor([ax, ay]: [number, number]) {
  const tx = clamp(BOARD_W / 2 - ZOOM * ax, BOARD_W - ZOOM * BOARD_W, 0);
  const ty = clamp(BOARD_H / 2 - ZOOM * ay, BOARD_H - ZOOM * BOARD_H, 0);
  return { tx, ty, s: ZOOM, css: `translate(${tx}px, ${ty}px) scale(${ZOOM})` };
}

/** Where the anchor sits on screen once the camera has zoomed in. */
function screenPoint(svg: SVGSVGElement | null, at: [number, number]): { x: number; y: number } {
  const m = svg?.getScreenCTM();
  if (!svg || !m) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const cam = cameraFor(at);
  const [ax, ay] = at;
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
