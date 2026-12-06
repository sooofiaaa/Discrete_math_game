import { memo } from 'react';
import { buildingById, type BuildingId } from '../game/content';
import { Cloud, Mountain, Tree } from '../art/sprites';
import { NamePlate } from './GraphoriaScene';
import type { RegionScene, SceneArtProps } from './types';

/*
 * Permutopia, the Shifting Towers: a river town of brick and timber whose
 * towers lean, swap and wander. The river winds down the board from the hills.
 */

const BRICK = '#c98f5c';
const BRICK_DARK = '#9a6438';
const TIMBER = '#e9d6b2';
const TIMBER_SHADE = '#cdb48a';
const ROOF = '#a4493d';
const ROOF_DARK = '#7d3128';
const GOLD = '#c69b52';
const INK = '#3e3022';

/** The banner colours of the six watchtowers, shared with the challenge. */
export const BANNER_COLORS = ['#c0473a', '#e0a83c', '#4f8a5b', '#3f6fa6', '#8a5aa8', '#d9d2c2'];

export const PLACES: Record<string, { x: number; y: number; s: number; building: BuildingId; star: number }> = {
  towers: { x: 245, y: 548, s: 1.15, building: 'banner-towers', star: -132 },
  bridge: { x: 530, y: 432, s: 1.1, building: 'clock-bridge', star: -70 },
  dance: { x: 790, y: 545, s: 1.1, building: 'dance-square', star: -92 },
  market: { x: 225, y: 310, s: 1.1, building: 'swap-market', star: -88 },
  still: { x: 650, y: 215, s: 1.2, building: 'still-tower', star: -176 },
};

/** The river's centre line, from the hills at the top right to the bottom edge. */
const RIVER = 'M 880 80 C 820 190 700 250 610 330 S 520 470 470 540 S 400 640 380 700';

const Terrain = memo(function Terrain() {
  return (
    <g>
      <rect x="-400" y="-300" width="1800" height="1240" fill="#c8b37a" />
      {/* Patches of meadow and dry ground, so the plain is not one flat colour */}
      {[
        [130, 470, 190, 90, '#bdb377'],
        [420, 520, 150, 70, '#d2bd86'],
        [870, 470, 170, 80, '#bfb479'],
        [330, 160, 180, 60, '#d1bd86'],
        [760, 330, 120, 60, '#c2b67b'],
        [60, 300, 120, 70, '#c0b57a'],
        [980, 230, 140, 70, '#d0bb84'],
      ].map(([x, y, rx, ry, c], i) => (
        <ellipse key={i} cx={x as number} cy={y as number} rx={rx as number} ry={ry as number} fill={c as string} opacity="0.7" />
      ))}
      <path d="M-400 70 Q 200 30 500 62 Q 800 26 1400 70 V -300 H -400Z" fill="#cfd8d6" />
      <Mountain x={90} y={92} s={1.3} tone={1} />
      <Mountain x={250} y={82} s={0.9} tone={0} />
      <Mountain x={820} y={86} s={1.2} snow tone={0} />
      <Mountain x={960} y={96} s={1} tone={1} />
      <path d="M-400 86 Q 500 56 1400 90 V 128 H -400Z" fill="#b9a46a" />
      <Cloud x={420} y={30} s={0.9} />
      <Cloud x={690} y={40} s={0.8} />
      {/* Fields in strips, a little askew, as everything here is */}
      {[
        [80, 170, 120, 46, -8, '#d6bd80'],
        [360, 150, 110, 40, 6, '#cdb26f'],
        [880, 300, 120, 44, -12, '#d8c28a'],
        [900, 420, 90, 40, 9, '#cbb06e'],
        [60, 430, 100, 40, 12, '#d4bb7c'],
      ].map(([x, y, w, h, r, c], i) => (
        <g key={i} transform={`rotate(${r} ${x} ${y})`}>
          <rect x={x as number} y={y as number} width={w as number} height={h as number} rx="3" fill={c as string} />
          {Array.from({ length: 4 }, (_, k) => (
            <line key={k} x1={(x as number) + 6} x2={(x as number) + (w as number) - 6} y1={(y as number) + 8 + k * 9} y2={(y as number) + 8 + k * 9} stroke="#b89c5c" strokeWidth="1" />
          ))}
        </g>
      ))}
      {/* The river, with its banks */}
      <path d={RIVER} stroke="#a58e5a" strokeWidth="62" fill="none" strokeLinecap="round" />
      <path d={RIVER} stroke="#7fa7b2" strokeWidth="50" fill="none" strokeLinecap="round" />
      <path d={RIVER} stroke="#a9cbd1" strokeWidth="3" strokeDasharray="18 30" fill="none" opacity="0.8" />
      {/* Cobbled lanes linking the five places */}
      {[
        'M245 560 Q 340 470 446 382',
        'M614 482 Q 720 480 790 545',
        'M225 322 Q 260 440 245 548',
        'M225 310 Q 420 240 650 222',
        'M640 230 Q 540 300 452 378',
      ].map((d) => (
        <g key={d}>
          <path d={d} stroke="#b59b67" strokeWidth="16" fill="none" strokeLinecap="round" />
          <path d={d} stroke="#e5d3a6" strokeWidth="11" fill="none" strokeLinecap="round" />
          <path d={d} stroke="#cdb684" strokeWidth="11" strokeDasharray="2 7" fill="none" />
        </g>
      ))}
      {/* Houses of the town, gathered along its lanes */}
      {[
        [120, 250, 0.8],
        [330, 380, 0.75],
        [380, 300, 0.7],
        [700, 330, 0.8],
        [880, 210, 0.7],
        [650, 560, 0.75],
        [930, 600, 0.8],
        [100, 600, 0.7],
        [600, 630, 0.7],
        [760, 140, 0.65],
        [330, 238, 0.62],
        [432, 214, 0.6],
        [522, 204, 0.58],
        [368, 500, 0.62],
        [690, 452, 0.62],
        [735, 430, 0.58],
        [165, 400, 0.6],
        [596, 566, 0.58],
      ].map(([x, y, s], i) => (
        <House key={i} x={x} y={y} s={s} tilt={((i * 7) % 9) - 4} />
      ))}
      {[
        [40, 330, 1],
        [150, 380, 0.85],
        [320, 220, 0.8],
        [980, 520, 0.9],
        [940, 360, 0.8],
        [560, 600, 0.8],
        [870, 620, 0.9],
        [30, 520, 0.9],
        [470, 200, 0.75],
      ].map(([x, y, s], i) => (
        <Tree key={i} x={x} y={y} s={s} hue={2} />
      ))}
    </g>
  );
});

function House({ x, y, s = 1, tilt = 0 }: { x: number; y: number; s?: number; tilt?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) skewX(${tilt})`}>
      <ellipse cx="3" cy="2" rx="20" ry="4" fill={INK} opacity="0.25" />
      <rect x="-16" y="-22" width="32" height="22" fill={TIMBER} />
      <rect x="4" y="-22" width="12" height="22" fill={TIMBER_SHADE} />
      <path d="M-16 -22 L-16 0 M16 -22 L16 0 M-16 -11 H16" stroke={BRICK_DARK} strokeWidth="1.4" />
      <path d="M-20 -22 L0 -38 L20 -22Z" fill={ROOF} />
      <path d="M0 -38 L20 -22 H6Z" fill={ROOF_DARK} />
      <rect x="-6" y="-10" width="6" height="10" fill={INK} />
    </g>
  );
}

/** Six slim watchtowers in a crescent, each flying a coloured banner. */
function Towers({ level }: { level: number }) {
  const up = level > 0;
  const xs = [-70, -42, -14, 14, 42, 70];
  return (
    <g>
      <ellipse cx="4" cy="3" rx="92" ry="9" fill={INK} opacity="0.25" />
      <path d="M-88 0 H88 L80 -8 H-80Z" fill="#b59b67" />
      {xs.map((x, i) => {
        const h = up ? 70 + (i % 2) * 14 : [30, 52, 18, 40, 24, 46][i];
        const tilt = up ? 0 : [-9, 6, -14, 10, -6, 12][i];
        return (
          <g key={x} transform={`translate(${x} -6) skewX(${tilt})`}>
            <rect x="-8" y={-h} width="16" height={h} fill={BRICK} />
            <rect x="2" y={-h} width="6" height={h} fill={BRICK_DARK} />
            <rect x="-10" y={-h - 6} width="20" height="6" fill={TIMBER} />
            {up ? (
              <>
                <path d={`M-10 ${-h - 6} L0 ${-h - 20} L10 ${-h - 6}Z`} fill={ROOF} />
                <line x1="0" x2="0" y1={-h - 20} y2={-h - 42} stroke={INK} strokeWidth="1.4" />
                <path d={`M0 ${-h - 42} h16 l-5 6 l5 6 h-16Z`} fill={BANNER_COLORS[i]} stroke={INK} strokeWidth="0.6" />
                {level >= 2 && <circle cy={-h - 44} r="2.4" fill={GOLD} />}
              </>
            ) : (
              <path d={`M-8 ${-h} l4 -5 l4 4 l4 -6 l4 7Z`} fill={BRICK} />
            )}
          </g>
        );
      })}
      {!up && (
        <g transform="translate(30 -4) rotate(70)">
          <path d="M0 0 h14 l-4 5 l4 5 h-14Z" fill="#8f7d64" />
        </g>
      )}
    </g>
  );
}

/** A timber bridge on gear wheels, spanning the river. */
/** The Clockwork Bridge, seen from above: a straight deck laid across the river, square to its flow. */
function Bridge({ level }: { level: number }) {
  const up = level > 0;
  const planks = (from: number, to: number) => Array.from({ length: Math.floor((to - from) / 9) }, (_, i) => from + 5 + i * 9);
  return (
    <g transform="rotate(31)">
      <rect x="-96" y="-10" width="192" height="30" rx="6" fill={INK} opacity="0.18" />
      {/* Stone piers standing in the river, showing either side of the deck */}
      {[-22, 22].map((x) => (
        <rect key={x} x={x - 7} y="-19" width="14" height="38" rx="3" fill="#a99a80" stroke="#7d705a" strokeWidth="1.2" />
      ))}
      {/* Stone landings on each bank */}
      {[-96, 76].map((x) => (
        <rect key={x} x={x} y="-17" width="20" height="34" rx="3" fill="#b9a98c" stroke="#7d705a" strokeWidth="1.2" />
      ))}
      {up ? (
        <>
          <rect x="-84" y="-12" width="168" height="24" fill={TIMBER} stroke={BRICK_DARK} strokeWidth="1.5" />
          {planks(-84, 84).map((x) => (
            <line key={x} x1={x} x2={x} y1="-12" y2="12" stroke={TIMBER_SHADE} strokeWidth="1.3" />
          ))}
          {/* Railings on both sides */}
          {[-13, 13].map((y) => (
            <g key={y}>
              <line x1="-84" x2="84" y1={y} y2={y} stroke={BRICK_DARK} strokeWidth="2.6" strokeLinecap="round" />
              {Array.from({ length: 8 }, (_, i) => -77 + i * 22).map((x) => (
                <circle key={x} cx={x} cy={y} r="2" fill={BRICK_DARK} />
              ))}
            </g>
          ))}
          {/* The two gears, one for each half of the crossing */}
          {[-42, 42].map((x) => (
            <Gear key={x} x={x} y={-19} r={10} color={level >= 2 ? GOLD : '#9a8a6a'} />
          ))}
        </>
      ) : (
        <>
          <path d="M-84 -12 H -30 L -24 -4 L -32 3 L -26 12 H -84Z" fill={TIMBER} stroke={BRICK_DARK} strokeWidth="1.5" />
          <path d="M84 -12 H 34 L 27 -3 L 33 5 L 28 12 H 84Z" fill={TIMBER} stroke={BRICK_DARK} strokeWidth="1.5" />
          <Gear x={4} y={22} r={10} color="#8a7a5c" />
        </>
      )}
    </g>
  );
}

function Gear({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={-2.5} y={-r - 4} width="5" height="6" fill={color} transform={`rotate(${i * 45})`} />
      ))}
      <circle r={r} fill={color} stroke={INK} strokeWidth="1" />
      <circle r={r * 0.35} fill={INK} opacity="0.6" />
    </g>
  );
}

/** A round paved square with a ring of dancers about a maypole. */
function Dance({ level }: { level: number }) {
  const up = level > 0;
  return (
    <g>
      <ellipse cx="0" cy="-14" rx="64" ry="24" fill="#d9c49a" stroke="#b59b67" strokeWidth="3" />
      <ellipse cx="0" cy="-14" rx="40" ry="14" fill="none" stroke="#c6ad7b" strokeWidth="1.5" />
      {up ? (
        <>
          <line x1="0" x2="0" y1="-14" y2="-84" stroke={BRICK_DARK} strokeWidth="3" />
          {BANNER_COLORS.slice(0, 5).map((c, i) => (
            <path key={c} d={`M0 -82 Q ${-40 + i * 20} -60 ${-44 + i * 22} -28`} stroke={c} strokeWidth="2" fill="none" />
          ))}
          <circle cy="-86" r="4" fill={level >= 2 ? GOLD : ROOF} />
          {Array.from({ length: 6 }, (_, i) => {
            const a = (i / 6) * Math.PI * 2;
            return <Dancer key={i} x={Math.cos(a) * 44} y={-14 + Math.sin(a) * 16} color={BANNER_COLORS[i]} />;
          })}
        </>
      ) : (
        <>
          <line x1="-8" x2="30" y1="-12" y2="-30" stroke={BRICK_DARK} strokeWidth="3" />
          <Dancer x={-30} y={-6} color="#8f7d64" />
        </>
      )}
    </g>
  );
}

function Dancer({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-5 0 L0 -14 L5 0Z" fill={color} stroke={INK} strokeWidth="0.6" />
      <circle cy="-17" r="3.4" fill="#e8c9a0" stroke={INK} strokeWidth="0.6" />
    </g>
  );
}

/** Market stalls under striped awnings. */
function Market({ level }: { level: number }) {
  const up = level > 0;
  const stalls = [-54, -18, 18, 54];
  return (
    <g>
      <ellipse cx="4" cy="3" rx="76" ry="8" fill={INK} opacity="0.22" />
      {stalls.map((x, i) => {
        const fallen = !up && i % 2 === 1;
        return (
          <g key={x} transform={`translate(${x} 0) ${fallen ? 'rotate(18)' : ''}`}>
            <rect x="-14" y="-18" width="28" height="18" fill={TIMBER} />
            <rect x="4" y="-18" width="10" height="18" fill={TIMBER_SHADE} />
            {up || !fallen ? (
              <path d="M-18 -18 L-14 -34 H14 L18 -18Z" fill={up ? BANNER_COLORS[i] : '#9b8c72'} />
            ) : null}
            {up && [-10, -2, 6].map((sx) => <rect key={sx} x={sx} y="-33" width="4" height="15" fill="#fff" opacity="0.35" />)}
            {up && <circle cx="-4" cy="-6" r="4" fill={i % 2 ? '#d98c3a' : '#9bb35a'} />}
          </g>
        );
      })}
      {up && level >= 2 && <path d="M-72 -40 Q 0 -58 72 -40" stroke={GOLD} strokeWidth="1.6" fill="none" strokeDasharray="3 4" />}
    </g>
  );
}

/** The Still Tower, capital of Permutopia: tall and straight when restored, twisted when not. */
function StillTower({ level }: { level: number }) {
  const up = level > 0;
  const twist = up ? 0 : 14;
  return (
    <g>
      <ellipse cx="4" cy="3" rx="46" ry="8" fill={INK} opacity="0.28" />
      <path d="M-40 0 H40 L34 -12 H-34Z" fill="#b59b67" />
      <g transform={`skewX(${twist})`}>
        <path d="M-24 -12 L-20 -122 H20 L24 -12Z" fill={BRICK} />
        <path d="M6 -12 L6 -122 H20 L24 -12Z" fill={BRICK_DARK} />
        {[-36, -64, -92].map((y) => (
          <rect key={y} x="-6" y={y - 10} width="10" height="14" rx="5" fill={INK} />
        ))}
        {up ? (
          <>
            <rect x="-28" y="-132" width="56" height="12" fill={TIMBER} />
            <rect x="-20" y="-160" width="40" height="28" fill={TIMBER} />
            <circle cy="-146" r="10" fill="#f3ead6" stroke={INK} strokeWidth="1.4" />
            <path d="M0 -146 V-153 M0 -146 L5 -143" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
            <path d="M-26 -160 L0 -192 L26 -160Z" fill={ROOF} />
            <path d="M0 -192 L26 -160 H8Z" fill={ROOF_DARK} />
            {level >= 2 && <path d="M0 -192 V-206" stroke={GOLD} strokeWidth="2" />}
            {level >= 3 && <circle cy="-208" r="4" fill={GOLD} />}
          </>
        ) : (
          <>
            <path d="M-20 -122 l8 -12 l6 8 l10 -14 l6 10 l10 8Z" fill={BRICK} />
            <circle cy="-90" r="34" fill="url(#chaos-glow)" opacity="0.5" />
          </>
        )}
      </g>
    </g>
  );
}

const SPRITES: Record<string, (p: { level: number }) => JSX.Element> = {
  towers: Towers,
  bridge: Bridge,
  dance: Dance,
  market: Market,
  still: StillTower,
};

function PermutopiaArt({ level, rising }: SceneArtProps) {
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
              <NamePlate name={buildingById(p.building).name} y={key === 'bridge' ? 74 : 18} dim={!lv} />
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

export const PERMUTOPIA_SCENE: RegionScene = {
  background: '#c8b37a',
  Art: PermutopiaArt,
  banners: {
    'p1-banners': [365, 545],
    'p2-bridge': [655, 425],
    'p3-dance': [905, 520],
    'p4-market': [340, 300],
  },
  anchors: {
    'banner-towers': [245, 470],
    'clock-bridge': [530, 370],
    'dance-square': [790, 480],
    'swap-market': [225, 260],
    'still-tower': [650, 110],
  },
};
