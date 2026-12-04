import { memo } from 'react';
import { buildingById, type BuildingId } from '../game/content';
import { Cloud, Mountain, Tree } from '../art/sprites';
import { NamePlate } from './GraphoriaScene';
import type { RegionScene, SceneArtProps } from './types';

/*
 * Symmetria, the Land of Temples: a terraced plateau laid out in mirror
 * symmetry about its processional way (x = 500).
 */

const STONE = '#ece3cf';
const STONE_SHADE = '#c9bea6';
const STONE_DARK = '#9c907a';
const LAVENDER = '#9b86b8';
const GOLD = '#c69b52';

/** Where each temple stands, and how large it is drawn. */
export const TEMPLES: Record<string, { x: number; y: number; s: number; building: BuildingId }> = {
  gate: { x: 500, y: 598, s: 1.15, building: 'temple-gate' },
  oracle: { x: 215, y: 372, s: 1.3, building: 'oracle-hall' },
  bells: { x: 785, y: 372, s: 1.2, building: 'bell-tower' },
  sanctum: { x: 500, y: 382, s: 1.3, building: 'inner-sanctum' },
  great: { x: 500, y: 214, s: 1.25, building: 'great-temple' },
};

/** Mirror pairs: draw something at x and at 1000 − x. */
const mirror = (x: number) => [x, 1000 - x];

/** A stone platform: a flat top and a darker front face, narrower at the top like a stepped terrace. */
function Platform({ x0, x1, top, bottom, inset = 0 }: { x0: number; x1: number; top: number; bottom: number; inset?: number }) {
  return (
    <g>
      <path d={`M${x0 + inset} ${top} H${x1 - inset} L${x1} ${bottom} H${x0}Z`} fill="#e0d0a6" />
      <path d={`M${x0} ${bottom} H${x1} V${bottom + 12} H${x0}Z`} fill="#b29f74" />
      <path d={`M${x0} ${bottom + 12} H${x1}`} stroke="#8f7f58" strokeWidth="1.5" />
      <path d={`M${x0 + inset} ${top} H${x1 - inset}`} stroke="#f1e6c8" strokeWidth="2" />
    </g>
  );
}

const Terrain = memo(function Terrain() {
  return (
    <g>
      {/* Meadow and sky */}
      <rect x="-400" y="-300" width="1800" height="1240" fill="#b4b47a" />
      <path d="M-400 70 Q 0 20 250 60 Q 500 10 750 60 Q 1000 20 1400 70 V -300 H -400Z" fill="#c3cfd6" />
      {mirror(80).map((x, i) => (
        <Mountain key={`m1-${i}`} x={x} y={92} s={1.4} snow tone={1} />
      ))}
      {mirror(215).map((x, i) => (
        <Mountain key={`m2-${i}`} x={x} y={80} s={1} snow tone={0} />
      ))}
      <path d="M-400 88 Q 500 60 1400 88 V 130 H -400Z" fill="#a9ab70" />
      <Cloud x={170} y={30} s={1} />
      <Cloud x={830} y={30} s={1} />
      {/* Meadow texture */}
      {Array.from({ length: 40 }, (_, i) => {
        const x = (i * 157) % 1000;
        const y = 150 + ((i * 89) % 470);
        return <path key={i} d={`M${x} ${y} q4 -6 8 0`} stroke="#9a9c63" strokeWidth="1.4" fill="none" />;
      })}

      {/* Terraces, stepping up towards the Great Temple */}
      <Platform x0={300} x1={700} top={128} bottom={240} inset={14} />
      <Platform x0={95} x1={905} top={292} bottom={410} inset={22} />
      <Platform x0={330} x1={670} top={478} bottom={612} inset={16} />
      {/* Stairs where the processional way crosses each terrace edge */}
      {[240, 410].map((y) => (
        <g key={y}>
          {[0, 1, 2].map((k) => (
            <rect key={k} x={466 - k * 2} y={y + k * 4} width={68 + k * 4} height="4" fill={k % 2 ? '#c4b286' : '#ece0bd'} />
          ))}
        </g>
      ))}

      {/* The processional way, and the cross path to the side temples */}
      <path d="M472 640 L478 240 H522 L528 640Z" fill="#ece0bd" stroke="#c3b289" strokeWidth="1" />
      <path d="M478 300 V 240 M522 300 V240" stroke="#c3b289" />
      {Array.from({ length: 19 }, (_, i) => 252 + i * 20).map((y) => (
        <line key={y} x1="478" x2="522" y1={y} y2={y} stroke="#d3c49b" strokeWidth="0.8" />
      ))}
      <path d="M240 386 H 760 V 398 H 240Z" fill="#ece0bd" stroke="#c3b289" strokeWidth="0.8" />

      {/* Twin reflecting pools beside the gate */}
      {mirror(375).map((x, i) => (
        <g key={`pool-${i}`}>
          <rect x={x - 46} y="500" width="92" height="44" rx="5" fill="#86aebb" stroke="#d9cba3" strokeWidth="5" />
          <path d={`M${x - 30} 514 h22 M${x - 4} 528 h30`} stroke="#c4dde3" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
        </g>
      ))}

      {/* Cypresses lining the way and the terraces, in mirrored pairs */}
      {[150, 196].map((y) => mirror(452).map((x, i) => <Cypress key={`w${y}-${i}`} x={x} y={y + 90} s={0.85} />))}
      {mirror(452).map((x, i) => (
        <Cypress key={`w3-${i}`} x={x} y={470} s={0.9} />
      ))}
      {mirror(320).map((x, i) => (
        <Cypress key={`t1-${i}`} x={x} y={232} s={0.9} />
      ))}
      {mirror(120).map((x, i) => (
        <Cypress key={`t2-${i}`} x={x} y={404} s={1} />
      ))}
      {mirror(345).map((x, i) => (
        <Cypress key={`t3-${i}`} x={x} y={404} s={0.9} />
      ))}
      {/* Olive groves on the meadow */}
      {[
        [60, 470, 1],
        [150, 520, 0.85],
        [95, 590, 1.1],
        [220, 600, 0.9],
        [260, 500, 0.8],
        [40, 250, 0.9],
        [210, 200, 0.85],
        [130, 170, 0.75],
      ].map(([x, y, sc], i) =>
        mirror(x).map((mx, j) => <Tree key={`o${i}-${j}`} x={mx} y={y} s={sc} hue={20} />),
      )}
    </g>
  );
});

function Cypress({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="2" cy="1" rx="8" ry="3" fill="#3d3524" opacity="0.3" />
      <path d="M0 0 C-9 -10 -8 -34 0 -52 C8 -34 9 -10 0 0Z" fill="#3f5a3a" />
      <path d="M0 -52 C8 -34 9 -10 0 0 C3 -16 3 -34 0 -52Z" fill="#2f4630" />
    </g>
  );
}

/** Columns along a temple front. */
function Columns({ xs, top, bottom, broken = [] }: { xs: number[]; top: number; bottom: number; broken?: number[] }) {
  return (
    <>
      {xs.map((cx, i) => {
        const t = broken.includes(i) ? bottom - (bottom - top) * 0.4 : top;
        return (
          <g key={cx}>
            <rect x={cx - 4} y={t} width="8" height={bottom - t} fill={STONE} />
            <rect x={cx + 1} y={t} width="3" height={bottom - t} fill={STONE_SHADE} />
            {broken.includes(i) && <path d={`M${cx - 4} ${t} l3 -4 l3 3 l2 -2 v3Z`} fill={STONE} />}
          </g>
        );
      })}
    </>
  );
}

function Rubble({ w }: { w: number }) {
  return (
    <g>
      {Array.from({ length: Math.round(w / 9) }, (_, i) => (
        <rect key={i} x={-w / 2 + i * 9 + ((i * 7) % 4)} y={-6 - ((i * 5) % 4)} width="8" height="6" rx="1" fill={i % 2 ? STONE_SHADE : STONE} transform={`rotate(${((i * 37) % 30) - 15} ${-w / 2 + i * 9} -3)`} />
      ))}
    </g>
  );
}

function Base({ w, steps = 2 }: { w: number; steps?: number }) {
  return (
    <>
      <ellipse cx="4" cy="3" rx={w / 2 + 6} ry="7" fill="#3d3524" opacity="0.25" />
      {Array.from({ length: steps }, (_, i) => (
        <rect key={i} x={-w / 2 + i * 4} y={-5 * (i + 1)} width={w - i * 8} height="5" fill={i % 2 ? '#ddd2bb' : '#cfc4ae'} />
      ))}
    </>
  );
}

/** The Temple Gate: two pillars and a lintel framing the square seal. */
function Gate({ level }: { level: number }) {
  const up = level > 0;
  return (
    <g>
      <Base w={130} />
      {/* pillars */}
      <rect x="-56" y={up ? -96 : -52} width="20" height={up ? 86 : 42} fill={STONE} />
      <rect x="-44" y={up ? -96 : -52} width="8" height={up ? 86 : 42} fill={STONE_SHADE} />
      <rect x="36" y="-96" width="20" height="86" fill={STONE} />
      <rect x="48" y="-96" width="8" height="86" fill={STONE_SHADE} />
      {up ? (
        <>
          <rect x="-64" y="-110" width="128" height="14" fill="#e6dcc6" />
          <path d="M-64 -110 H64 L54 -122 H-54Z" fill="#d6cbb3" />
          {/* the seal in its frame */}
          <rect x="-30" y="-82" width="60" height="60" fill="#5d5470" stroke={STONE_DARK} strokeWidth="3" />
          <rect x="-25" y="-77" width="50" height="50" fill="#d9cfe6" stroke="#7b6f8c" strokeWidth="1.5" />
          <circle cx="-12" cy="-64" r="6" fill={GOLD} />
          <path d="M14 -70 a7 7 0 1 0 4 10 a5.5 5.5 0 1 1 -4 -10Z" fill="#7b6f8c" />
          {level >= 2 && <rect x="-64" y="-110" width="128" height="3" fill={GOLD} />}
          {level >= 3 && <path d="M-54 -122 L0 -138 L54 -122Z" fill={GOLD} opacity="0.85" />}
        </>
      ) : (
        <>
          <rect x="-26" y="-70" width="52" height="52" fill="#4a4258" stroke={STONE_DARK} strokeWidth="2" />
          <g transform="translate(-70 -6) rotate(-8)">
            <rect x="0" y="-12" width="120" height="12" fill="#d6cbb3" />
          </g>
          <g transform="translate(40 -6) rotate(22)">
            <rect x="0" y="-26" width="26" height="26" fill="#bdb2cc" stroke="#7b6f8c" />
            <circle cx="8" cy="-18" r="4" fill="#a3895a" />
          </g>
        </>
      )}
    </g>
  );
}

/** A columned hall with a pediment; the Oracle's Hall. */
function Hall({ level }: { level: number }) {
  const up = level > 0;
  const xs = [-40, -24, -8, 8, 24, 40];
  return (
    <g>
      <Base w={112} />
      <Columns xs={xs} top={-58} bottom={-10} broken={up ? [] : [0, 2, 3, 5]} />
      {up ? (
        <>
          <rect x="-52" y="-66" width="104" height="8" fill="#ddd2bb" />
          <path d="M-56 -66 L0 -94 L56 -66Z" fill="#e6dcc6" />
          <path d="M0 -94 L56 -66 L16 -66Z" fill="#c2b69c" />
          <circle cy="-75" r="6" fill="none" stroke={level >= 2 ? GOLD : LAVENDER} strokeWidth="1.6" />
          {level >= 3 && <path d="M-56 -66 L0 -94 L56 -66" fill="none" stroke={GOLD} strokeWidth="2" />}
        </>
      ) : (
        <g transform="translate(0 -4)">
          <Rubble w={90} />
        </g>
      )}
    </g>
  );
}

/** A slim tower with a bell in its open top. */
function Tower({ level }: { level: number }) {
  const up = level > 0;
  const h = up ? 128 : 56;
  return (
    <g>
      <Base w={64} />
      <path d={`M-20 -10 L-16 ${-10 - h} H16 L20 -10Z`} fill={STONE} />
      <path d={`M4 -10 L4 ${-10 - h} H16 L20 -10Z`} fill={STONE_SHADE} />
      {[0.3, 0.55].map((f) => (
        <rect key={f} x="-5" y={-10 - h * f - 8} width="10" height="12" rx="5" fill="#5d5470" />
      ))}
      {up ? (
        <>
          <rect x="-18" y={-10 - h - 30} width="36" height="30" fill="#e6dcc6" />
          <rect x="-11" y={-10 - h - 26} width="22" height="24" rx="10" fill="#5d5470" />
          <path d={`M-7 ${-10 - h - 6} q0 -14 7 -14 q7 0 7 14Z`} fill={GOLD} />
          <path d={`M-22 ${-10 - h - 30} L0 ${-10 - h - 54} L22 ${-10 - h - 30}Z`} fill={LAVENDER} />
          {level >= 2 && <circle cy={-10 - h - 58} r="4" fill={GOLD} />}
        </>
      ) : (
        <>
          <path d={`M-16 ${-10 - h} l6 -8 l5 6 l6 -9 l7 7 l8 4Z`} fill={STONE} />
          <g transform="translate(30 -6) rotate(30)">
            <path d="M-7 0 q0 -14 7 -14 q7 0 7 14Z" fill="#8a7650" />
          </g>
        </>
      )}
    </g>
  );
}

/** A round sanctum under a dome. */
function Sanctum({ level }: { level: number }) {
  const up = level > 0;
  return (
    <g>
      <Base w={100} steps={3} />
      <Columns xs={[-34, -20, -6, 6, 20, 34]} top={-56} bottom={-15} broken={up ? [] : [1, 4]} />
      {up ? (
        <>
          <rect x="-44" y="-64" width="88" height="8" fill="#ddd2bb" />
          <path d="M-40 -64 A40 34 0 0 1 40 -64Z" fill={level >= 2 ? '#b8a6d3' : LAVENDER} />
          <path d="M8 -97 A40 34 0 0 1 40 -64 H20 A30 28 0 0 0 8 -97Z" fill="#7f6c9c" opacity="0.6" />
          <circle cy="-102" r="5" fill={GOLD} />
        </>
      ) : (
        <>
          <path d="M-40 -56 A40 34 0 0 1 -6 -88 L-2 -70 L-14 -64 L-22 -56Z" fill="#8a7b9e" />
          <g transform="translate(0 -6)">
            <Rubble w={70} />
          </g>
        </>
      )}
    </g>
  );
}

/** The Great Temple, the capital of Symmetria. */
function GreatTemple({ level }: { level: number }) {
  const up = level > 0;
  const xs = [-66, -44, -22, 0, 22, 44, 66];
  return (
    <g>
      <Base w={176} steps={3} />
      <Columns xs={xs} top={-90} bottom={-15} broken={up ? [] : [0, 1, 3, 5, 6]} />
      {up ? (
        <>
          <rect x="-82" y="-100" width="164" height="10" fill="#ddd2bb" />
          <path d="M-88 -100 L0 -142 L88 -100Z" fill="#e6dcc6" />
          <path d="M0 -142 L88 -100 L26 -100Z" fill="#c2b69c" />
          <g transform="translate(0 -114)">
            <circle r="10" fill="none" stroke={GOLD} strokeWidth="2" />
            <path d="M0 -10 L8.7 5 L-8.7 5Z" fill="none" stroke={GOLD} strokeWidth="1.6" />
          </g>
          {level >= 2 && <path d="M-88 -100 L0 -142 L88 -100" fill="none" stroke={GOLD} strokeWidth="2.5" />}
          {level >= 3 && <circle cy="-150" r="6" fill={GOLD} />}
        </>
      ) : (
        <>
          <path d="M-88 -64 L-30 -92 L-20 -80 L-50 -66Z" fill="#cfc4ae" />
          <g transform="translate(10 -6)">
            <Rubble w={150} />
          </g>
          <circle cy="-60" r="34" fill="url(#chaos-glow)" opacity="0.5" />
        </>
      )}
    </g>
  );
}

const SPRITES: Record<string, (p: { level: number }) => JSX.Element> = {
  gate: Gate,
  oracle: Hall,
  bells: Tower,
  sanctum: Sanctum,
  great: GreatTemple,
};

function SymmetriaArt({ level, rising }: SceneArtProps) {
  return (
    <>
      <Terrain />
      {Object.entries(TEMPLES)
        .sort(([, a], [, b]) => a.y - b.y)
        .map(([key, t]) => {
          const Sprite = SPRITES[key];
          const lv = level(t.building);
          return (
            <g key={key} transform={`translate(${t.x} ${t.y})`}>
              <g filter="url(#shadow)" className={rising(t.building) ? 'rising' : undefined}>
                <g transform={`scale(${t.s})`}>
                  <Sprite level={lv} />
                </g>
              </g>
              <NamePlate name={buildingById(t.building).name} y={18} dim={!lv} />
              {lv > 0 && (
                <text y={(key === 'great' ? -162 : key === 'bells' ? -206 : -136) * t.s} textAnchor="middle" fontSize="11" fill={GOLD}>
                  {'★'.repeat(lv)}
                </text>
              )}
            </g>
          );
        })}
    </>
  );
}

export const SYMMETRIA_SCENE: RegionScene = {
  background: '#cbb98c',
  Art: SymmetriaArt,
  banners: {
    's1-seal': [612, 585],
    's2-altars': [318, 360],
    's3-bells': [690, 360],
    's4-sanctum': [585, 352],
  },
  anchors: {
    'temple-gate': [500, 530],
    'oracle-hall': [215, 320],
    'bell-tower': [785, 290],
    'inner-sanctum': [500, 320],
    'great-temple': [500, 150],
  },
};
