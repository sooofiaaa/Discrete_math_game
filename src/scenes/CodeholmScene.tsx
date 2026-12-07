import { memo } from 'react';
import { buildingById, type BuildingId } from '../game/content';
import { Cloud, Ship, shade } from '../art/sprites';
import { NamePlate } from './GraphoriaScene';
import type { RegionScene, SceneArtProps } from './types';

/*
 * Codeholm, the Lighthouse Isle: a rocky fortress isle in a grey-green sea.
 * Lanterns carry the kingdom's messages from its walls; quays and towers
 * stand round the Great Lighthouse on the isle's crown.
 */

const STONE = '#c9c2b0';
const STONE_DARK = '#9d947f';
const ROOF = '#4a5a6a';
const LAMP = '#f3d27a';
const DARK_LAMP = '#7d7a70';
const GOLD = '#c69b52';
const INK = '#2f3436';
const SEA = '#8fb1bb';

export const PLACES: Record<string, { x: number; y: number; s: number; building: BuildingId; star: number }> = {
  beacon: { x: 250, y: 492, s: 1.05, building: 'parity-beacon', star: -96 },
  harbour: { x: 262, y: 262, s: 1.05, building: 'word-harbour', star: -96 },
  tower: { x: 742, y: 262, s: 1.05, building: 'hamming-tower', star: -150 },
  hall: { x: 752, y: 496, s: 1.05, building: 'chart-hall', star: -104 },
  lighthouse: { x: 500, y: 382, s: 1.1, building: 'great-lighthouse', star: -200 },
};

const ISLE = 'M60 300 Q 90 150 260 150 Q 420 96 560 130 Q 760 110 900 190 Q 985 300 940 460 Q 900 590 720 600 Q 520 640 320 600 Q 110 580 70 450 Q 40 380 60 300Z';

const Terrain = memo(function Terrain() {
  return (
    <g>
      <rect x="-400" y="-300" width="1800" height="1240" fill={SEA} />
      {Array.from({ length: 22 }, (_, i) => {
        const x = ((i * 173) % 1300) - 150;
        const y = ((i * 97) % 760) - 40;
        return <path key={i} d={`M${x} ${y} q10 -6 20 0 t20 0`} stroke="#d4e4e8" strokeWidth="2" fill="none" opacity="0.6" className="anim-shimmer" style={{ animationDelay: `${(i % 6) * 0.5}s` }} />;
      })}
      <Cloud x={420} y={40} s={0.9} />
      <Cloud x={820} y={70} s={0.7} />
      <Ship x={40} y={620} s={1} />
      <Ship x={975} y={110} s={0.8} />
      {/* The isle: a sandy rim round grassy rock */}
      <path d={ISLE} fill="#d9c9a0" transform="translate(0 10)" opacity="0.6" />
      <path d={ISLE} fill="#e2d3a8" stroke="#8f6a2c" strokeWidth="3" />
      <path d={ISLE} fill="#a7b48d" style={{ transform: 'scale(0.94)', transformOrigin: '500px 370px' }} />
      {/* Rocks */}
      {[
        [120, 330, 26],
        [880, 360, 30],
        [610, 580, 22],
        [380, 150, 20],
        [930, 230, 18],
        [150, 560, 22],
      ].map(([x, y, r], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.6} fill={STONE_DARK} />
          <ellipse cx={x - r * 0.2} cy={y - r * 0.15} rx={r * 0.7} ry={r * 0.4} fill={STONE} />
        </g>
      ))}
      {/* Stone paths from the lighthouse to each building */}
      {['M500 400 L 262 290', 'M500 400 L 742 290', 'M500 410 L 250 500', 'M500 410 L 752 500', 'M500 420 V 600'].map((d) => (
        <g key={d}>
          <path d={d} stroke="#8f8672" strokeWidth="16" fill="none" strokeLinecap="round" />
          <path d={d} stroke="#d8cfba" strokeWidth="11" fill="none" strokeLinecap="round" />
          <path d={d} stroke="#c2b89f" strokeWidth="11" strokeDasharray="8 10" fill="none" />
        </g>
      ))}
    </g>
  );
});

/** A lantern on a post: dark until its building is restored. */
function Lantern({ x, y, lit, framed = false }: { x: number; y: number; lit: boolean; framed?: boolean }) {
  return (
    <g>
      <rect x={x - 1.5} y={y} width="3" height="22" fill="#5a5048" />
      {lit && <circle cx={x} cy={y - 6} r="11" fill="url(#gold-glow)" />}
      <rect x={x - 6} y={y - 13} width="12" height="14" rx="3" fill={lit ? LAMP : DARK_LAMP} stroke={framed ? GOLD : '#5a5048'} strokeWidth={framed ? 2.4 : 1.2} />
    </g>
  );
}

/** The Parity Beacon: a wall with eight lanterns, the last one framed in gold. */
function Beacon({ level }: { level: number }) {
  const up = level > 0;
  const lit = [true, false, true, true, false, false, true, false];
  return (
    <g>
      <ellipse cx="4" cy="4" rx="76" ry="11" fill={INK} opacity="0.25" />
      <path d="M-74 0 V-26 H74 V0Z" fill={STONE} stroke={STONE_DARK} strokeWidth="1.5" />
      {[-60, -36, -12, 12, 36, 60].map((x) => (
        <path key={x} d={`M${x - 8} -26 h16`} stroke={STONE_DARK} strokeWidth="2" />
      ))}
      {lit.map((l, i) => (
        <Lantern key={i} x={-63 + i * 18} y={-48} lit={up && l} framed={i === 7} />
      ))}
      {!up && <path d="M-40 -26 l10 -12 l6 8 l8 -14" stroke={INK} strokeWidth="1.6" fill="none" />}
      {level >= 2 && <circle cy="-78" r="5" fill={GOLD} />}
      {level >= 3 && <path d="M-74 -26 H74" stroke={GOLD} strokeWidth="2.4" />}
      {!up && <circle cy="-30" r="50" fill="url(#chaos-glow)" opacity="0.5" />}
    </g>
  );
}

/** The Harbour of Words: a stone quay with a moored boat and a signal mast. */
function Harbour({ level }: { level: number }) {
  const up = level > 0;
  return (
    <g>
      <ellipse cx="4" cy="4" rx="72" ry="11" fill={INK} opacity="0.25" />
      <path d="M-70 0 H70 L62 -16 H-62Z" fill={STONE_DARK} />
      <path d="M-62 -16 H62 V-22 H-62Z" fill={STONE} />
      <path d="M-50 -22 q20 14 46 0 l-6 -12 h-34Z" fill={up ? '#8a5a3a' : '#6a6058'} />
      <path d="M-27 -34 V-70 l22 22 h-22" fill={up ? '#efe6d2' : '#9a958a'} stroke="#6e5f48" strokeWidth="1.2" />
      <rect x="32" y="-82" width="3" height="60" fill="#5a5048" />
      {[0, 1, 2].map((i) => (
        <rect key={i} x="35" y={-80 + i * 10} width="18" height="8" fill={up ? ['#a4493d', '#3f6f8a', LAMP][i] : DARK_LAMP} />
      ))}
      {!up && <path d="M-60 -16 l12 -6 l10 6" stroke={INK} strokeWidth="1.6" fill="none" />}
      {level >= 2 && <circle cx="34" cy="-92" r="5" fill={GOLD} />}
      {level >= 3 && <path d="M-62 -16 H62" stroke={GOLD} strokeWidth="2.4" />}
      {!up && <circle cy="-36" r="48" fill="url(#chaos-glow)" opacity="0.5" />}
    </g>
  );
}

/** The Seven-Lantern Tower: a square tower with seven lit windows. */
function Tower({ level }: { level: number }) {
  const up = level > 0;
  const windows: [number, number][] = [
    [-12, -112],
    [12, -112],
    [-12, -88],
    [0, -100],
    [12, -88],
    [-12, -64],
    [12, -64],
  ];
  return (
    <g>
      <ellipse cx="4" cy="4" rx="50" ry="9" fill={INK} opacity="0.25" />
      <path d="M-30 0 V-128 H30 V0Z" fill={STONE} stroke={STONE_DARK} strokeWidth="1.5" />
      <path d="M-34 -128 h8 v-8 h10 v8 h10 v-8 h10 v8 h10 v-8 h10 v8 h8 v6 h-68Z" fill={STONE_DARK} />
      {up && <ellipse cy="-90" rx="44" ry="56" fill="url(#gold-glow)" opacity="0.6" />}
      {windows.map(([x, y], i) => (
        <rect key={i} x={x - 4} y={y - 6} width="8" height="12" rx="3" fill={up ? LAMP : DARK_LAMP} />
      ))}
      <path d="M-8 0 V-22 a8 8 0 0 1 16 0 V0Z" fill={ROOF} />
      {!up && <path d="M-30 -100 l14 6 l-4 14 l12 8" stroke={INK} strokeWidth="1.6" fill="none" />}
      {level >= 2 && <circle cy="-146" r="5" fill={GOLD} />}
      {level >= 3 && <path d="M-30 -128 H30" stroke={GOLD} strokeWidth="2.4" />}
      {!up && <circle cy="-70" r="50" fill="url(#chaos-glow)" opacity="0.5" />}
    </g>
  );
}

/** The Chart Hall: a long hall with a great sea chart hung on its front. */
function Hall({ level }: { level: number }) {
  const up = level > 0;
  return (
    <g>
      <ellipse cx="4" cy="4" rx="74" ry="11" fill={INK} opacity="0.25" />
      <path d="M-66 0 V-50 H66 V0Z" fill={STONE} stroke={STONE_DARK} strokeWidth="1.5" />
      <path d="M-74 -50 L0 -86 L74 -50Z" fill={up ? ROOF : shade(ROOF, 0.2)} />
      <rect x="-34" y="-44" width="68" height="34" fill={up ? '#efe2c2' : '#a49c8a'} stroke="#8f6a2c" strokeWidth="1.5" />
      {up && <path d="M-26 -18 q12 -16 22 -4 t24 -8" stroke="#3f6f8a" strokeWidth="2" fill="none" />}
      {up && <circle cx="14" cy="-30" r="3" fill="#a4493d" />}
      {!up && <path d="M-34 -44 l20 18 l-6 6" stroke={INK} strokeWidth="1.6" fill="none" />}
      {level >= 2 && <circle cy="-96" r="5" fill={GOLD} />}
      {level >= 3 && <path d="M-74 -50 L0 -86 L74 -50" stroke={GOLD} strokeWidth="2.4" fill="none" />}
      {!up && <circle cy="-40" r="50" fill="url(#chaos-glow)" opacity="0.5" />}
    </g>
  );
}

/** The Great Lighthouse, capital of Codeholm: a tall striped tower whose lamp sweeps the sea. */
function Great({ level }: { level: number }) {
  const up = level > 0;
  return (
    <g>
      <ellipse cx="6" cy="4" rx="64" ry="11" fill={INK} opacity="0.28" />
      <path d="M-56 0 H56 L48 -16 H-48Z" fill={STONE_DARK} />
      {up && (
        <g opacity="0.55">
          <path d="M0 -168 L-240 -210 L-240 -130Z" fill="url(#gold-glow)" />
          <path d="M0 -168 L240 -210 L240 -130Z" fill="url(#gold-glow)" />
        </g>
      )}
      <path d="M-30 -16 L-18 -150 H18 L30 -16Z" fill="#efe6d2" stroke="#6e5f48" strokeWidth="1.5" />
      <path d="M-26.4 -56 L-24 -84 H24 L26.4 -56Z M-21.6 -110 L-20 -128 H20 L21.6 -110Z" fill={up ? '#a4493d' : '#7d6a62'} />
      <rect x="-22" y="-156" width="44" height="8" fill={STONE_DARK} />
      {up && <circle cy="-168" r="34" fill="url(#gold-glow)" className="anim-pulse" />}
      <rect x="-14" y="-182" width="28" height="26" rx="3" fill={up ? LAMP : DARK_LAMP} stroke="#6e5f48" strokeWidth="1.5" />
      <path d="M-18 -182 L0 -200 L18 -182Z" fill={ROOF} />
      {up ? (
        <>
          {level >= 2 && <circle cy="-208" r="6" fill={GOLD} />}
          {level >= 3 && <path d="M-48 -16 H48" stroke={GOLD} strokeWidth="2.4" />}
        </>
      ) : (
        <>
          <path d="M-14 -170 l10 6 l-6 8 l10 6" stroke={INK} strokeWidth="1.8" fill="none" />
          <circle cy="-110" r="64" fill="url(#chaos-glow)" opacity="0.55" />
        </>
      )}
    </g>
  );
}

const SPRITES: Record<string, (p: { level: number }) => JSX.Element> = {
  beacon: Beacon,
  harbour: Harbour,
  tower: Tower,
  hall: Hall,
  lighthouse: Great,
};

function CodeholmArt({ level, rising }: SceneArtProps) {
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

export const CODEHOLM_SCENE: RegionScene = {
  background: SEA,
  Art: CodeholmArt,
  banners: {
    'c1-lanterns': [380, 520],
    'c2-distance': [370, 236],
    'c3-tower': [630, 236],
    'c4-chart': [640, 520],
  },
  anchors: {
    'parity-beacon': [250, 440],
    'word-harbour': [262, 210],
    'hamming-tower': [742, 180],
    'chart-hall': [752, 430],
    'great-lighthouse': [500, 230],
  },
};
