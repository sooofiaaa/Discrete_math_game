import { memo } from 'react';
import { buildingById, type BuildingId } from '../game/content';
import { Alchemy, Cloud, Mountain, Tree } from '../art/sprites';
import { NamePlate } from './GraphoriaScene';
import type { RegionScene, SceneArtProps } from './types';

/*
 * Ringheim, the Alchemist's Kingdom: a town built round a ring road, as its
 * arithmetic goes round and round. Workshops stand on the ring; the Great
 * Athanor, the furnace that feeds them all, stands in the middle.
 */

const STONE = '#cdbd94';
const STONE_DARK = '#a8996f';
const COPPER = '#5f8c86';
const COPPER_DARK = '#46706b';
const BREW = '#7fc4a6';
const GOLD = '#c69b52';
const INK = '#3e3022';
const IRON = '#3f3a36';

export const PLACES: Record<string, { x: number; y: number; s: number; building: BuildingId; star: number }> = {
  cauldron: { x: 250, y: 500, s: 1.15, building: 'great-cauldron', star: -112 },
  flasks: { x: 255, y: 250, s: 1.05, building: 'flask-hall', star: -104 },
  keys: { x: 745, y: 250, s: 1.05, building: 'key-forge', star: -116 },
  crucible: { x: 760, y: 505, s: 1.1, building: 'pure-crucible', star: -150 },
  athanor: { x: 500, y: 372, s: 1.15, building: 'great-athanor', star: -196 },
};

/** The ring road round the town. */
const RING = { cx: 500, cy: 380, rx: 290, ry: 165 };

const Terrain = memo(function Terrain() {
  return (
    <g>
      <rect x="-400" y="-300" width="1800" height="1240" fill="#bdb57f" />
      <path d="M-400 70 Q 200 30 500 62 Q 800 26 1400 70 V -300 H -400Z" fill="#d3dcd6" />
      <Mountain x={60} y={96} s={1.2} tone={1} />
      <Mountain x={230} y={86} s={0.9} tone={0} />
      <Mountain x={780} y={88} s={1.25} snow tone={1} />
      <Mountain x={950} y={100} s={1} tone={0} />
      <path d="M-400 90 Q 300 60 700 86 Q 1000 70 1400 96 V 140 H -400Z" fill="#aaa36c" />
      <Cloud x={430} y={30} s={0.9} />
      <Cloud x={640} y={46} s={0.7} />
      {/* Meadow and herb gardens */}
      {[
        [120, 380, 160, 70, '#b1ab72'],
        [880, 380, 150, 70, '#b3ad74'],
        [500, 590, 230, 60, '#c5bc86'],
        [500, 170, 200, 40, '#c4bb84'],
      ].map(([x, y, rx, ry, c], i) => (
        <ellipse key={i} cx={x as number} cy={y as number} rx={rx as number} ry={ry as number} fill={c as string} opacity="0.75" />
      ))}
      {[
        [40, 200, -6],
        [880, 600, 8],
        [930, 150, -10],
      ].map(([x, y, r], i) => (
        <g key={i} transform={`rotate(${r} ${x} ${y})`}>
          <rect x={x} y={y} width="90" height="38" rx="4" fill="#9fae6c" />
          {Array.from({ length: 4 }, (_, k) => (
            <g key={k}>
              {Array.from({ length: 6 }, (_, j) => (
                <circle key={j} cx={x + 10 + j * 14} cy={y + 7 + k * 8} r="3" fill={k % 2 ? '#c99ad6' : '#6f9c5e'} />
              ))}
            </g>
          ))}
        </g>
      ))}
      {/* The ring road, and the spokes that lead to the Athanor */}
      {[
        `M${RING.cx - RING.rx} ${RING.cy} a${RING.rx} ${RING.ry} 0 1 0 ${2 * RING.rx} 0 a${RING.rx} ${RING.ry} 0 1 0 ${-2 * RING.rx} 0`,
        'M300 470 Q 400 420 460 392',
        'M700 476 Q 600 420 540 392',
        'M310 260 Q 400 300 456 340',
        'M690 262 Q 600 300 544 340',
        'M500 545 V 700',
      ].map((d) => (
        <g key={d}>
          <path d={d} stroke="#9d9268" strokeWidth="18" fill="none" strokeLinecap="round" />
          <path d={d} stroke="#ddd3ad" strokeWidth="13" fill="none" strokeLinecap="round" />
          <path d={d} stroke="#c9bd92" strokeWidth="13" strokeDasharray="2 8" fill="none" />
        </g>
      ))}
      {/* Domed cottages of the alchemists */}
      {[
        [80, 300, 0.7],
        [120, 560, 0.75],
        [410, 175, 0.62],
        [590, 180, 0.6],
        [900, 300, 0.7],
        [930, 520, 0.72],
        [380, 620, 0.66],
        [640, 625, 0.66],
        [420, 470, 0.5],
        [600, 480, 0.5],
      ].map(([x, y, s], i) => (
        <Alchemy key={i} x={x} y={y} s={s} />
      ))}
      {[
        [30, 450, 0.9],
        [160, 160, 0.8],
        [360, 120, 0.7],
        [660, 130, 0.75],
        [840, 170, 0.8],
        [980, 420, 0.9],
        [300, 640, 0.8],
        [720, 640, 0.85],
        [960, 640, 0.9],
        [20, 640, 0.9],
      ].map(([x, y, s], i) => (
        <Tree key={i} x={x} y={y} s={s} hue={1} />
      ))}
    </g>
  );
});

/** Smoke or steam rising, drawn with the shared drifting animation. */
function Plume({ x, y, color = '#d6e9df' }: { x: number; y: number; color?: string }) {
  return (
    <>
      <circle className="smoke" cx={x} cy={y} r="4" fill={color} />
      <circle className="smoke" cx={x} cy={y} r="4" fill={color} style={{ animationDelay: '1.6s' }} />
    </>
  );
}

/** The Great Cauldron, in an open pavilion: cold and tipped over until restored. */
function Cauldron({ level }: { level: number }) {
  const up = level > 0;
  return (
    <g>
      <ellipse cx="4" cy="4" rx="66" ry="10" fill={INK} opacity="0.25" />
      <path d="M-62 0 H62 L56 -10 H-56Z" fill={STONE_DARK} />
      {up ? (
        <>
          {[-50, 50].map((x) => (
            <rect key={x} x={x - 5} y="-92" width="10" height="82" fill={STONE} />
          ))}
          <path d="M-62 -92 Q 0 -128 62 -92Z" fill={COPPER} />
          <path d="M0 -114 Q 40 -108 62 -92 H 20Z" fill={COPPER_DARK} />
          <path d="M-20 -10 l6 -14 l6 10 l6 -16 l6 14 l6 -10 l6 16Z" fill="#e08a3c" />
          <path d="M-34 -44 Q -34 -8 0 -8 Q 34 -8 34 -44Z" fill={IRON} />
          <ellipse cx="0" cy="-44" rx="36" ry="9" fill={level >= 2 ? GOLD : '#57504a'} />
          <ellipse cx="0" cy="-44" rx="30" ry="6" fill={BREW} />
          <circle cx="-8" cy="-46" r="3" fill="#c3ecd8" />
          <circle cx="10" cy="-44" r="2" fill="#c3ecd8" />
          <Plume x={0} y={-56} color="#c3ecd8" />
          {level >= 3 && <path d="M-62 -92 Q 0 -128 62 -92" stroke={GOLD} strokeWidth="2.4" fill="none" />}
        </>
      ) : (
        <>
          <rect x="-55" y="-58" width="10" height="48" fill={STONE} />
          <path d="M45 -10 V -40 l10 6 V -10Z" fill={STONE} />
          <g transform="rotate(-70 10 -14)">
            <path d="M-24 -40 Q -24 -12 0 -12 Q 24 -12 24 -40Z" fill="#57504a" />
            <ellipse cx="0" cy="-40" rx="25" ry="6" fill="#6b625a" />
          </g>
          <circle cx="0" cy="-40" r="40" fill="url(#chaos-glow)" opacity="0.5" />
        </>
      )}
    </g>
  );
}

/** The Hall of Flasks: shelves of reagents under a copper dome. */
function Flasks({ level }: { level: number }) {
  const up = level > 0;
  const colors = ['#9fd3c7', '#d6a0c8', '#e3c56f', '#a8c4e8'];
  return (
    <g>
      <ellipse cx="4" cy="3" rx="54" ry="8" fill={INK} opacity="0.25" />
      <rect x="-46" y="-56" width="92" height="56" fill={STONE} />
      <rect x="14" y="-56" width="32" height="56" fill={STONE_DARK} />
      {up ? <path d="M-50 -56 a50 40 0 0 1 100 0Z" fill={COPPER} /> : <path d="M-50 -56 a50 40 0 0 1 60 -30 l-8 14 l10 6 l-6 10Z" fill="#7d8f8a" />}
      {[-28, -4].map((x) => (
        <g key={x}>
          <rect x={x - 9} y="-44" width="18" height="30" rx="2" fill="#3e3a33" />
          {up && [0, 1].map((r) => [0, 1].map((c) => <path key={`${r}${c}`} d={`M${x - 6 + c * 8} ${-20 - r * 12} l1 -6 h2 l1 6Z`} fill={colors[(r * 2 + c + (x > -20 ? 1 : 0)) % 4]} />))}
        </g>
      ))}
      <path d="M22 0 v-22 a8 8 0 0 1 16 0 v22Z" fill={INK} />
      {level >= 2 && <circle cy="-92" r="5" fill={GOLD} />}
      {level >= 3 && <path d="M-50 -56 a50 40 0 0 1 100 0" stroke={GOLD} strokeWidth="2" fill="none" />}
      {!up && <circle cy="-40" r="44" fill="url(#chaos-glow)" opacity="0.5" />}
    </g>
  );
}

/** The Key Forge: a smithy with a tall chimney and a great key over the door. */
function KeyForge({ level }: { level: number }) {
  const up = level > 0;
  return (
    <g>
      <ellipse cx="4" cy="3" rx="56" ry="8" fill={INK} opacity="0.25" />
      <rect x="-48" y="-50" width="96" height="50" fill={STONE} />
      <rect x="16" y="-50" width="32" height="50" fill={STONE_DARK} />
      <path d="M-54 -50 L0 -84 L54 -50Z" fill={up ? '#8a5a48' : '#7a6a5c'} />
      <rect x="22" y="-104" width="14" height={up ? 40 : 22} fill="#7a6a58" />
      {up && <Plume x={29} y={-108} color="#cfc6bd" />}
      <path d="M-14 0 v-24 a14 14 0 0 1 28 0 v24Z" fill={up ? '#e08a3c' : INK} opacity={up ? 0.85 : 1} />
      {up && (
        <g transform="translate(-11 -60)" fill={level >= 2 ? GOLD : '#a99a80'} stroke={INK} strokeWidth="1">
          <circle r="7" fill="none" strokeWidth="3" stroke={level >= 2 ? GOLD : '#a99a80'} />
          <rect x="6" y="-2" width="22" height="4" />
          <rect x="20" y="2" width="4" height="6" />
          <rect x="26" y="2" width="3" height="5" />
        </g>
      )}
      {level >= 3 && <circle cx="29" cy="-108" r="4" fill={GOLD} />}
      {!up && <circle cy="-40" r="44" fill="url(#chaos-glow)" opacity="0.5" />}
    </g>
  );
}

/** The Pure Crucible: a slender tower with a glowing crucible at its top. */
function Crucible({ level }: { level: number }) {
  const up = level > 0;
  return (
    <g>
      <ellipse cx="4" cy="3" rx="40" ry="7" fill={INK} opacity="0.25" />
      <path d="M-30 0 H30 L24 -12 H-24Z" fill={STONE_DARK} />
      <path d="M-18 -12 L-14 -100 H14 L18 -12Z" fill={STONE} />
      <path d="M4 -12 L4 -100 H14 L18 -12Z" fill={STONE_DARK} />
      {[-40, -72].map((y) => (
        <rect key={y} x="-5" y={y - 8} width="10" height="14" rx="5" fill={INK} />
      ))}
      {up ? (
        <>
          <path d="M-22 -100 H22 L16 -124 H-16Z" fill={IRON} />
          <ellipse cy="-124" rx="17" ry="5" fill={level >= 2 ? '#f6e29a' : '#e9a65a'} />
          <circle cy="-128" r="16" fill="#f6d27a" opacity="0.35" />
          {level >= 3 && <path d="M-22 -100 H22" stroke={GOLD} strokeWidth="3" />}
        </>
      ) : (
        <>
          <path d="M-14 -100 l6 -10 l6 8 l8 -12 l8 14Z" fill={STONE} />
          <circle cy="-90" r="36" fill="url(#chaos-glow)" opacity="0.5" />
        </>
      )}
    </g>
  );
}

/** The Great Athanor, capital of Ringheim: the domed furnace at the heart of the ring. */
function Athanor({ level }: { level: number }) {
  const up = level > 0;
  return (
    <g>
      <ellipse cx="6" cy="4" rx="70" ry="11" fill={INK} opacity="0.28" />
      <path d="M-66 0 H66 L58 -14 H-58Z" fill={STONE_DARK} />
      <path d="M-48 -14 V-110 H48 V-14Z" fill={STONE} />
      <path d="M14 -14 V-110 H48 V-14Z" fill={STONE_DARK} />
      <path d="M-16 -14 v-30 a16 16 0 0 1 32 0 v30Z" fill={up ? '#f0a24a' : INK} />
      {up && <path d="M-10 -14 v-26 a10 10 0 0 1 20 0 v26Z" fill="#f8d27a" opacity="0.8" />}
      {[-30, 30].map((x) => (
        <rect key={x} x={x - 6} y="-92" width="12" height="18" rx="6" fill={up ? '#f8d27a' : INK} opacity={up ? 0.85 : 1} />
      ))}
      {up ? (
        <>
          <path d="M-54 -110 a54 50 0 0 1 108 0Z" fill={COPPER} />
          <path d="M0 -160 a54 50 0 0 1 54 50 H22 a30 50 0 0 0 -22 -50Z" fill={COPPER_DARK} />
          <rect x="-6" y="-184" width="12" height="26" fill="#7a6a58" />
          <Plume x={0} y={-188} color="#e7dcc4" />
          {level >= 2 && <circle cy="-196" r="6" fill={GOLD} />}
          {level >= 3 && <ellipse cy="-110" rx="56" ry="5" fill="none" stroke={GOLD} strokeWidth="2.4" />}
        </>
      ) : (
        <>
          <path d="M-54 -110 a54 50 0 0 1 60 -48 l-10 18 l14 8 l-8 22Z" fill="#7d8f8a" />
          <circle cy="-110" r="58" fill="url(#chaos-glow)" opacity="0.55" />
        </>
      )}
    </g>
  );
}

const SPRITES: Record<string, (p: { level: number }) => JSX.Element> = {
  cauldron: Cauldron,
  flasks: Flasks,
  keys: KeyForge,
  crucible: Crucible,
  athanor: Athanor,
};

function RingheimArt({ level, rising }: SceneArtProps) {
  return (
    <>
      <Terrain />
      {Object.entries(PLACES)
        .sort(([, a], [, b]) => a.y - b.y)
        .map(([key, p]) => {
          const Sprite = SPRITES[key];
          const lv = level(p.building);
          return (
            <g key={key} transform={`translate(${p.x} ${p.y})`}>
              <g filter="url(#shadow)" className={rising(p.building) ? 'rising' : undefined}>
                <g transform={`scale(${p.s})`}>
                  <Sprite level={lv} />
                </g>
              </g>
              <NamePlate name={buildingById(p.building).name} y={18} dim={!lv} />
              {lv > 0 && (
                <text y={p.star * p.s} textAnchor="middle" fontSize="11" fill={GOLD}>
                  {'★'.repeat(lv)}
                </text>
              )}
            </g>
          );
        })}
    </>
  );
}

export const RINGHEIM_SCENE: RegionScene = {
  background: '#bdb57f',
  Art: RingheimArt,
  banners: {
    'r1-cauldron': [345, 520],
    'r2-flasks': [350, 230],
    'r3-keys': [645, 230],
    'r4-crucible': [660, 520],
  },
  anchors: {
    'great-cauldron': [250, 440],
    'flask-hall': [255, 200],
    'key-forge': [745, 200],
    'pure-crucible': [760, 420],
    'great-athanor': [500, 260],
  },
};
