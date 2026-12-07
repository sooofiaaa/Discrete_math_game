import { memo } from 'react';
import { buildingById, type BuildingId } from '../game/content';
import { Cloud, Crystal, Mountain, Pine, shade } from '../art/sprites';
import { NamePlate } from './GraphoriaScene';
import type { RegionScene, SceneArtProps } from './types';

/*
 * The Fieldlands, the Crystal Kingdom: a high meadow where crystals grow out
 * of the ground. Lattice paths join four shrines at the corners to the
 * Crystal Throne in the middle, and the crystals glow only where every
 * non-zero element has an inverse.
 */

const STONE = '#c9cdc4';
const STONE_DARK = '#a2a89c';
const ICE = '#9fd0e3';
const GOLD = '#c69b52';
const INK = '#2f3a3a';
const DULL = '#8a9aa3';

export const PLACES: Record<string, { x: number; y: number; s: number; building: BuildingId; star: number }> = {
  garden: { x: 250, y: 488, s: 1.1, building: 'crystal-garden', star: -104 },
  mirror: { x: 258, y: 250, s: 1.05, building: 'mirror-pool', star: -110 },
  prism: { x: 742, y: 250, s: 1.05, building: 'turning-prism', star: -136 },
  spire: { x: 752, y: 492, s: 1.1, building: 'fourfold-spire', star: -134 },
  throne: { x: 500, y: 372, s: 1.15, building: 'crystal-throne', star: -186 },
};

const Terrain = memo(function Terrain() {
  return (
    <g>
      <rect x="-400" y="-300" width="1800" height="1240" fill="#b7c8b2" />
      <path d="M-400 70 Q 200 30 500 58 Q 800 24 1400 70 V -300 H -400Z" fill="#dbe6ea" />
      <Mountain x={70} y={98} s={1.25} snow tone={1} />
      <Mountain x={250} y={84} s={0.95} snow tone={0} />
      <Mountain x={760} y={90} s={1.3} snow tone={1} />
      <Mountain x={940} y={102} s={1} snow tone={0} />
      <path d="M-400 92 Q 300 62 700 88 Q 1000 72 1400 98 V 140 H -400Z" fill="#a4b8a2" />
      <Cloud x={440} y={32} s={0.9} />
      <Cloud x={630} y={50} s={0.7} />
      {/* Frosted hollows */}
      {[
        [120, 380, 150, 70, '#c4d4c6'],
        [880, 380, 150, 70, '#c2d3c8'],
        [500, 595, 240, 56, '#cad8cc'],
        [500, 168, 210, 40, '#c6d6c9'],
      ].map(([x, y, rx, ry, c], i) => (
        <ellipse key={i} cx={x as number} cy={y as number} rx={rx as number} ry={ry as number} fill={c as string} opacity="0.8" />
      ))}
      {/* The lattice: a diamond of paths round the throne, and a spoke to each shrine */}
      {['M250 488 L 500 600 L 752 492', 'M258 250 L 500 150 L 742 250', 'M258 250 L 250 488', 'M742 250 L 752 492', 'M300 460 L 455 392', 'M700 466 L 545 392', 'M300 272 L 452 340', 'M700 272 L 548 340', 'M500 600 V 700'].map((d) => (
        <g key={d}>
          <path d={d} stroke="#8fa39a" strokeWidth="16" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d={d} stroke="#e4ece6" strokeWidth="11" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d={d} stroke="#c9d8d2" strokeWidth="11" strokeDasharray="10 10" fill="none" />
        </g>
      ))}
      {/* Crystals growing wild in the meadow */}
      {[
        [80, 300, 0.7, '#b9a6e0'],
        [130, 580, 0.8, ICE],
        [400, 190, 0.55, '#a8e0cf'],
        [610, 196, 0.55, ICE],
        [920, 300, 0.75, '#a8e0cf'],
        [930, 560, 0.7, '#b9a6e0'],
        [380, 630, 0.6, ICE],
        [640, 640, 0.6, '#a8e0cf'],
        [410, 488, 0.45, '#b9a6e0'],
        [600, 492, 0.45, ICE],
      ].map(([x, y, s, c], i) => (
        <Crystal key={i} x={x as number} y={y as number} s={s as number} color={c as string} />
      ))}
      {[
        [30, 450, 0.9],
        [170, 150, 0.8],
        [350, 112, 0.7],
        [670, 120, 0.75],
        [840, 160, 0.8],
        [985, 430, 0.9],
        [290, 650, 0.8],
        [720, 650, 0.85],
        [965, 650, 0.9],
        [20, 650, 0.9],
      ].map(([x, y, s], i) => (
        <Pine key={i} x={x} y={y} s={s} snow={i % 3 === 0} />
      ))}
    </g>
  );
});

/** A crystal shard for the buildings: dull grey while asleep, lit once restored. */
function Shard({ x, y, h, w = 12, color, lit }: { x: number; y: number; h: number; w?: number; color: string; lit: boolean }) {
  const c = lit ? color : DULL;
  return (
    <g>
      <path d={`M${x - w} ${y} L${x - w * 0.8} ${y - h * 0.7} L${x} ${y - h} L${x + w * 0.8} ${y - h * 0.7} L${x + w} ${y}Z`} fill={c} />
      <path d={`M${x} ${y - h} L${x + w * 0.8} ${y - h * 0.7} L${x + w} ${y} L${x} ${y}Z`} fill={shade(c, -0.18)} />
      {lit && <path d={`M${x - w * 0.5} ${y - h * 0.2} L${x - w * 0.4} ${y - h * 0.7} L${x - w * 0.1} ${y - h * 0.85}`} stroke="#fff" strokeWidth="2" opacity="0.6" fill="none" />}
    </g>
  );
}

/** The Crystal Garden: a ring of stones round a cluster of crystals. */
function Garden({ level }: { level: number }) {
  const up = level > 0;
  return (
    <g>
      <ellipse cx="4" cy="4" rx="66" ry="12" fill={INK} opacity="0.25" />
      {up && <ellipse cy="-34" rx="58" ry="52" fill="url(#crystal-glow)" className="anim-shimmer" />}
      <ellipse cy="0" rx="60" ry="14" fill={STONE_DARK} />
      <ellipse cy="-3" rx="52" ry="10" fill="#9fb3a4" />
      <Shard x={-28} y={0} h={46} w={11} color="#b9a6e0" lit={up} />
      <Shard x={26} y={0} h={52} w={12} color="#a8e0cf" lit={up} />
      <Shard x={0} y={2} h={78} w={16} color={ICE} lit={up} />
      {[-54, -30, 30, 54].map((x, i) => (
        <rect key={x} x={x - 6} y={-14 + (i % 2) * 4} width="12" height="16" rx="3" fill={STONE} stroke={STONE_DARK} />
      ))}
      {level >= 2 && <circle cy="-90" r="5" fill={GOLD} />}
      {level >= 3 && <ellipse cy="0" rx="60" ry="14" fill="none" stroke={GOLD} strokeWidth="2" />}
      {!up && <circle cy="-34" r="46" fill="url(#chaos-glow)" opacity="0.5" />}
    </g>
  );
}

/** The Mirror Pool: a still pool before a standing mirror in an arch. */
function Mirror({ level }: { level: number }) {
  const up = level > 0;
  return (
    <g>
      <ellipse cx="4" cy="4" rx="60" ry="10" fill={INK} opacity="0.25" />
      <ellipse cy="-2" rx="56" ry="12" fill={STONE_DARK} />
      <ellipse cy="-4" rx="48" ry="8" fill={up ? '#9fd0e3' : '#7d8a8f'} />
      <path d="M-26 -10 V-70 a26 26 0 0 1 52 0 V-10Z" fill={STONE} />
      <path d="M-18 -12 V-68 a18 18 0 0 1 36 0 V-12Z" fill={up ? '#dff1f6' : '#8a9499'} />
      {up && <path d="M-10 -20 L -4 -60 M4 -24 L 8 -50" stroke="#fff" strokeWidth="3" opacity="0.7" />}
      {!up && <path d="M-6 -66 l6 14 l-8 8 l10 14" stroke={INK} strokeWidth="1.6" fill="none" />}
      {level >= 2 && <circle cy="-102" r="5" fill={GOLD} />}
      {level >= 3 && <path d="M-26 -70 a26 26 0 0 1 52 0" stroke={GOLD} strokeWidth="2.4" fill="none" />}
      {!up && <circle cy="-44" r="44" fill="url(#chaos-glow)" opacity="0.5" />}
    </g>
  );
}

/** The Turning Prism: a tall three-sided prism on a turntable. */
function Prism({ level }: { level: number }) {
  const up = level > 0;
  return (
    <g>
      <ellipse cx="4" cy="4" rx="48" ry="9" fill={INK} opacity="0.25" />
      <ellipse cy="-2" rx="44" ry="10" fill={STONE_DARK} />
      <ellipse cy="-8" rx="38" ry="8" fill={STONE} />
      {up && <ellipse cy="-70" rx="40" ry="70" fill="url(#crystal-glow)" className="anim-shimmer" />}
      <path d="M-20 -10 L-14 -120 L4 -128 L20 -10Z" fill={up ? '#c9b8ec' : DULL} />
      <path d="M4 -128 L20 -10 L8 -6Z" fill={up ? '#9f8ad0' : '#77868f'} />
      {up && <path d="M-10 -100 L-6 -30" stroke="#fff" strokeWidth="3" opacity="0.55" />}
      {level >= 2 && <circle cx="4" cy="-136" r="5" fill={GOLD} />}
      {level >= 3 && <ellipse cy="-8" rx="38" ry="8" fill="none" stroke={GOLD} strokeWidth="2.4" />}
      {!up && <circle cy="-60" r="44" fill="url(#chaos-glow)" opacity="0.5" />}
    </g>
  );
}

/** The Four-Fold Spire: four crystal spires standing in a square. */
function Spire({ level }: { level: number }) {
  const up = level > 0;
  const colors = [ICE, '#a8e0cf', '#b9a6e0', '#f0d9a0'];
  return (
    <g>
      <ellipse cx="4" cy="4" rx="58" ry="10" fill={INK} opacity="0.25" />
      <path d="M-54 0 H54 L44 -12 H-44Z" fill={STONE_DARK} />
      {up && <ellipse cy="-60" rx="50" ry="62" fill="url(#crystal-glow)" className="anim-shimmer" />}
      {[
        [-24, -12, 96],
        [24, -12, 104],
        [-36, 0, 70],
        [36, 0, 76],
      ].map(([x, y, h], i) => (
        <Shard key={i} x={x} y={y} h={h} w={11} color={colors[i]} lit={up} />
      ))}
      {level >= 2 && <circle cy="-120" r="5" fill={GOLD} />}
      {level >= 3 && <path d="M-54 0 H54" stroke={GOLD} strokeWidth="2.4" />}
      {!up && <circle cy="-54" r="46" fill="url(#chaos-glow)" opacity="0.5" />}
    </g>
  );
}

/** The Crystal Throne, capital of the Fieldlands: a great crystal on a stepped dais. */
function Throne({ level }: { level: number }) {
  const up = level > 0;
  return (
    <g>
      <ellipse cx="6" cy="4" rx="74" ry="12" fill={INK} opacity="0.28" />
      <path d="M-70 0 H70 L62 -14 H-62Z" fill={STONE_DARK} />
      <path d="M-56 -14 H56 L48 -28 H-48Z" fill={STONE} />
      <path d="M-42 -28 H42 L36 -40 H-36Z" fill={STONE_DARK} />
      {up && <ellipse cy="-110" rx="72" ry="96" fill="url(#crystal-glow)" className="anim-shimmer" />}
      <Shard x={-26} y={-40} h={70} w={12} color="#a8e0cf" lit={up} />
      <Shard x={28} y={-40} h={76} w={12} color="#b9a6e0" lit={up} />
      <Shard x={0} y={-38} h={140} w={22} color={ICE} lit={up} />
      {up ? (
        <>
          {level >= 2 && <circle cy="-190" r="6" fill={GOLD} />}
          {level >= 3 && <path d="M-42 -28 H42" stroke={GOLD} strokeWidth="2.4" />}
        </>
      ) : (
        <>
          <path d="M-22 -40 l8 -40 l10 16 l6 -30 l12 54Z" fill="#7d8a8f" />
          <circle cy="-90" r="60" fill="url(#chaos-glow)" opacity="0.55" />
        </>
      )}
    </g>
  );
}

const SPRITES: Record<string, (p: { level: number }) => JSX.Element> = {
  garden: Garden,
  mirror: Mirror,
  prism: Prism,
  spire: Spire,
  throne: Throne,
};

function FieldlandsArt({ level, rising }: SceneArtProps) {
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

export const FIELDLANDS_SCENE: RegionScene = {
  background: '#b7c8b2',
  Art: FieldlandsArt,
  banners: {
    'f1-crystals': [352, 520],
    'f2-mirror': [355, 232],
    'f3-prism': [640, 232],
    'f4-spire': [650, 520],
  },
  anchors: {
    'crystal-garden': [250, 430],
    'mirror-pool': [258, 190],
    'turning-prism': [742, 170],
    'fourfold-spire': [752, 420],
    'crystal-throne': [500, 250],
  },
};
