import { memo } from 'react';
import { buildingById, type BuildingId } from '../game/content';
import { Cloud, Ship, shade } from '../art/sprites';
import { NamePlate } from './GraphoriaScene';
import type { RegionScene, SceneArtProps } from './types';

/*
 * Arcanum, the Keep of Secrets: a walled isle of grey stone in a dusky sea.
 * A stair, two clock towers, a gate and a seal house stand round the
 * Cipher Keep, which guards every secret of the kingdom.
 */

const STONE = '#c9bfa8';
const STONE_DARK = '#9a8f7a';
const ROOF = '#4a4252';
const LAMP = '#f3d27a';
const DARK_LAMP = '#7d7a70';
const GOLD = '#c69b52';
const WAX = '#a4493d';
const INK = '#2f2c33';
const SEA = '#8a9fb0';

export const PLACES: Record<string, { x: number; y: number; s: number; building: BuildingId; star: number }> = {
  stair: { x: 250, y: 492, s: 1.05, building: 'doubling-stair', star: -136 },
  clocks: { x: 262, y: 262, s: 1.05, building: 'clock-court', star: -132 },
  gate: { x: 742, y: 262, s: 1.05, building: 'envoy-gate', star: -112 },
  seal: { x: 752, y: 496, s: 1.05, building: 'seal-house', star: -104 },
  keep: { x: 500, y: 382, s: 1.1, building: 'cipher-keep', star: -176 },
};

const ISLE = 'M70 310 Q 100 160 270 150 Q 430 100 570 128 Q 770 112 905 196 Q 980 300 945 455 Q 905 590 725 602 Q 520 640 320 602 Q 115 582 75 455 Q 48 380 70 310Z';

const Terrain = memo(function Terrain() {
  return (
    <g>
      <rect x="-400" y="-300" width="1800" height="1240" fill={SEA} />
      {Array.from({ length: 22 }, (_, i) => {
        const x = ((i * 173) % 1300) - 150;
        const y = ((i * 97) % 760) - 40;
        return <path key={i} d={`M${x} ${y} q10 -6 20 0 t20 0`} stroke="#d6e0e8" strokeWidth="2" fill="none" opacity="0.55" className="anim-shimmer" style={{ animationDelay: `${(i % 6) * 0.5}s` }} />;
      })}
      <Cloud x={420} y={40} s={0.9} />
      <Cloud x={840} y={60} s={0.7} />
      <Ship x={44} y={622} s={1} />
      <Ship x={972} y={104} s={0.8} />
      {/* The isle: a sandy rim round grey-green rock */}
      <path d={ISLE} fill="#d9c9a0" transform="translate(0 10)" opacity="0.6" />
      <path d={ISLE} fill="#e2d3a8" stroke="#8f6a2c" strokeWidth="3" />
      <path d={ISLE} fill="#a5a88e" style={{ transform: 'scale(0.94)', transformOrigin: '500px 370px' }} />
      {/* The ring wall round the keep's courtyard */}
      <ellipse cx="500" cy="392" rx="150" ry="82" fill="#b8b49c" />
      <ellipse cx="500" cy="392" rx="150" ry="82" fill="none" stroke={STONE_DARK} strokeWidth="9" />
      <ellipse cx="500" cy="392" rx="150" ry="82" fill="none" stroke={STONE} strokeWidth="5" strokeDasharray="14 6" />
      {/* Rocks */}
      {[
        [126, 336, 26],
        [884, 366, 28],
        [612, 582, 22],
        [384, 154, 20],
        [928, 236, 18],
        [154, 562, 22],
      ].map(([x, y, r], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.6} fill={STONE_DARK} />
          <ellipse cx={x - r * 0.2} cy={y - r * 0.15} rx={r * 0.7} ry={r * 0.4} fill={STONE} />
        </g>
      ))}
      {/* Stone paths from the courtyard to each building */}
      {['M400 360 L 262 290', 'M600 360 L 742 290', 'M400 430 L 250 500', 'M600 430 L 752 500', 'M500 474 V 600'].map((d) => (
        <g key={d}>
          <path d={d} stroke="#8f8672" strokeWidth="16" fill="none" strokeLinecap="round" />
          <path d={d} stroke="#d8cfba" strokeWidth="11" fill="none" strokeLinecap="round" />
          <path d={d} stroke="#c2b89f" strokeWidth="11" strokeDasharray="8 10" fill="none" />
        </g>
      ))}
    </g>
  );
});

/** The Doubling Stair: a stair whose landings grow taller step by step, each twice the one below. */
function Stair({ level }: { level: number }) {
  const up = level > 0;
  const steps = [
    [-60, 10],
    [-36, 20],
    [-12, 40],
    [12, 80],
    [36, 120],
  ];
  return (
    <g>
      <ellipse cx="4" cy="4" rx="78" ry="11" fill={INK} opacity="0.25" />
      {steps.map(([x, h], i) => (
        <g key={i}>
          <rect x={x - 12} y={-h} width="24" height={h} fill={up ? STONE : shade(STONE, 0.15)} stroke={STONE_DARK} strokeWidth="1.5" />
          <text x={x} y={-h + 13} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="9" fill={up ? '#5a4c38' : '#7a7266'}>
            {['b', 'b²', 'b⁴', 'b⁸', 'b¹⁶'][i]}
          </text>
        </g>
      ))}
      {up && <circle cx="36" cy="-128" r="16" fill="url(#gold-glow)" className="anim-pulse" />}
      <circle cx="36" cy="-128" r="5" fill={up ? LAMP : DARK_LAMP} />
      {!up && <path d="M-20 -40 l8 10 l-6 8 l10 6" stroke={INK} strokeWidth="1.6" fill="none" />}
      {level >= 2 && <path d="M-72 -10 L-48 -20 L-24 -40 L0 -80 L24 -120" stroke={GOLD} strokeWidth="2.4" fill="none" />}
      {level >= 3 && <circle cx="36" cy="-146" r="5" fill={GOLD} />}
      {!up && <circle cy="-50" r="52" fill="url(#chaos-glow)" opacity="0.5" />}
    </g>
  );
}

/** A clock face with the given number of marks and a hand. */
function ClockFace({ x, y, r, marks, hand, up }: { x: number; y: number; r: number; marks: number; hand: number; up: boolean }) {
  const a = (k: number) => (2 * Math.PI * k) / marks - Math.PI / 2;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={up ? '#efe6d2' : '#a49c8a'} stroke="#6e5f48" strokeWidth="1.5" />
      {Array.from({ length: marks }, (_, k) => (
        <circle key={k} cx={x + (r - 4) * Math.cos(a(k))} cy={y + (r - 4) * Math.sin(a(k))} r="1.6" fill="#5a4c38" />
      ))}
      <line x1={x} y1={y} x2={x + (r - 7) * Math.cos(a(hand))} y2={y + (r - 7) * Math.sin(a(hand))} stroke={up ? WAX : '#5a5048'} strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

/** The Clock Court: two clock towers of different heights, one of five marks and one of seven. */
function Clocks({ level }: { level: number }) {
  const up = level > 0;
  return (
    <g>
      <ellipse cx="4" cy="4" rx="70" ry="11" fill={INK} opacity="0.25" />
      <path d="M-56 0 V-96 H-16 V0Z" fill={STONE} stroke={STONE_DARK} strokeWidth="1.5" />
      <path d="M-60 -96 L-36 -118 L-12 -96Z" fill={up ? ROOF : shade(ROOF, 0.2)} />
      <path d="M14 0 V-76 H54 V0Z" fill={STONE} stroke={STONE_DARK} strokeWidth="1.5" />
      <path d="M10 -76 L34 -98 L58 -76Z" fill={up ? ROOF : shade(ROOF, 0.2)} />
      <ClockFace x={-36} y={-72} r={15} marks={5} hand={3} up={up} />
      <ClockFace x={34} y={-52} r={15} marks={7} hand={4} up={up} />
      <path d="M-16 -30 H14" stroke={STONE_DARK} strokeWidth="5" />
      {!up && <path d="M-50 -40 l10 6 l-4 10 l10 6" stroke={INK} strokeWidth="1.6" fill="none" />}
      {level >= 2 && <circle cx="-36" cy="-126" r="5" fill={GOLD} />}
      {level >= 3 && <circle cx="34" cy="-106" r="5" fill={GOLD} />}
      {!up && <circle cy="-50" r="52" fill="url(#chaos-glow)" opacity="0.5" />}
    </g>
  );
}

/** The Envoys' Gate: an arch with two banners, one for each envoy. */
function Gate({ level }: { level: number }) {
  const up = level > 0;
  return (
    <g>
      <ellipse cx="4" cy="4" rx="70" ry="11" fill={INK} opacity="0.25" />
      <path d="M-60 0 V-80 H-28 V0Z M28 0 V-80 H60 V0Z" fill={STONE} stroke={STONE_DARK} strokeWidth="1.5" />
      <path d="M-28 -80 H28 V-54 a28 28 0 0 0 -56 0Z" fill={STONE} stroke={STONE_DARK} strokeWidth="1.5" />
      <path d="M-64 -80 h8 v-8 h10 v8 h10 v-8 h10 v8 h52 v-8 h10 v8 h10 v-8 h10 v8 h8 v6 h-128Z" fill={STONE_DARK} />
      <path d="M-26 0 V-54 a26 26 0 0 1 52 0 V0Z" fill={up ? '#6a5a4a' : '#4a4252'} />
      {up ? (
        <>
          <path d="M-44 -76 v34 l-8 -6 l-8 6 v-34Z" fill="#3f6f8a" transform="translate(16 0)" />
          <path d="M44 -76 v34 l-8 -6 l-8 6 v-34Z" fill={WAX} transform="translate(16 0)" />
          <circle cy="-30" r="22" fill="url(#gold-glow)" opacity="0.6" />
        </>
      ) : (
        <path d="M-26 -40 H26 M-26 -24 H26" stroke="#2f2a22" strokeWidth="3" />
      )}
      {level >= 2 && <circle cy="-98" r="5" fill={GOLD} />}
      {level >= 3 && <path d="M-26 -54 a26 26 0 0 1 52 0" stroke={GOLD} strokeWidth="2.4" fill="none" />}
      {!up && <circle cy="-46" r="50" fill="url(#chaos-glow)" opacity="0.5" />}
    </g>
  );
}

/** The Seal House: a hall with the crown's great wax seal on its front. */
function SealHouse({ level }: { level: number }) {
  const up = level > 0;
  return (
    <g>
      <ellipse cx="4" cy="4" rx="74" ry="11" fill={INK} opacity="0.25" />
      <path d="M-66 0 V-50 H66 V0Z" fill={STONE} stroke={STONE_DARK} strokeWidth="1.5" />
      <path d="M-74 -50 L0 -86 L74 -50Z" fill={up ? ROOF : shade(ROOF, 0.2)} />
      <circle cy="-28" r="17" fill={up ? WAX : '#7d6a62'} stroke={shade(WAX, -0.2)} strokeWidth="2" />
      <path d="M-7 -30 l3 -8 l4 5 l4 -5 l3 8Z" fill={up ? LAMP : '#a49c8a'} />
      <rect x="-56" y="-38" width="16" height="20" rx="3" fill={up ? LAMP : DARK_LAMP} />
      <rect x="40" y="-38" width="16" height="20" rx="3" fill={up ? LAMP : DARK_LAMP} />
      {!up && <path d="M-12 -40 l10 10 l-6 6 l12 10" stroke={INK} strokeWidth="1.6" fill="none" />}
      {level >= 2 && <circle cy="-96" r="5" fill={GOLD} />}
      {level >= 3 && <path d="M-74 -50 L0 -86 L74 -50" stroke={GOLD} strokeWidth="2.4" fill="none" />}
      {!up && <circle cy="-40" r="50" fill="url(#chaos-glow)" opacity="0.5" />}
    </g>
  );
}

/** The Cipher Keep, capital of Arcanum: a square keep with a golden keyhole above its door. */
function Great({ level }: { level: number }) {
  const up = level > 0;
  return (
    <g>
      <ellipse cx="6" cy="4" rx="78" ry="12" fill={INK} opacity="0.28" />
      <path d="M-70 0 V-60 H70 V0Z" fill={STONE} stroke={STONE_DARK} strokeWidth="1.5" />
      <path d="M-74 -60 h10 v-10 h12 v10 h12 v-10 h12 v10 h56 v-10 h12 v10 h12 v-10 h12 v10 h10 v6 h-148Z" fill={STONE_DARK} />
      <path d="M-34 -60 V-150 H34 V-60Z" fill={STONE} stroke={STONE_DARK} strokeWidth="1.5" />
      <path d="M-38 -150 h9 v-10 h10 v10 h10 v-10 h10 v10 h10 v-10 h10 v10 h9 v6 h-76Z" fill={STONE_DARK} />
      {up && <circle cy="-110" r="40" fill="url(#gold-glow)" className="anim-pulse" />}
      <circle cy="-116" r="9" fill={up ? LAMP : DARK_LAMP} />
      <path d="M-6 -112 L6 -112 L9 -92 H-9Z" fill={up ? LAMP : DARK_LAMP} />
      <path d="M-14 0 V-26 a14 14 0 0 1 28 0 V0Z" fill={ROOF} />
      {up ? (
        <>
          {level >= 2 && <circle cy="-172" r="6" fill={GOLD} />}
          {level >= 3 && <path d="M-70 -60 H70" stroke={GOLD} strokeWidth="2.4" />}
        </>
      ) : (
        <>
          <path d="M-30 -130 l12 6 l-6 10 l12 8" stroke={INK} strokeWidth="1.8" fill="none" />
          <circle cy="-90" r="70" fill="url(#chaos-glow)" opacity="0.55" />
        </>
      )}
    </g>
  );
}

const SPRITES: Record<string, (p: { level: number }) => JSX.Element> = {
  stair: Stair,
  clocks: Clocks,
  gate: Gate,
  seal: SealHouse,
  keep: Great,
};

function ArcanumArt({ level, rising }: SceneArtProps) {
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
              <NamePlate name={buildingById(p.building).name} y={22} dim={!lv} />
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

export const ARCANUM_SCENE: RegionScene = {
  background: SEA,
  Art: ArcanumArt,
  banners: {
    'a1-stair': [390, 520],
    'a2-clocks': [380, 236],
    'a3-handshake': [624, 236],
    'a4-seal': [636, 520],
  },
  anchors: {
    'doubling-stair': [250, 420],
    'clock-court': [262, 200],
    'envoy-gate': [742, 200],
    'seal-house': [752, 430],
    'cipher-keep': [500, 250],
  },
};
