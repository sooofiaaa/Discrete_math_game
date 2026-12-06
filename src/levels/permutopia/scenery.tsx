/**
 * Scenery shared by Permutopia's boards: cobbled ground, the town on the horizon,
 * the bell that rules the towers, and bunting strung over the market.
 */
import { BANNER_COLORS } from '../../scenes/PermutopiaScene';

const INK = '#3e3022';

/** Cobblestones from y down to the bottom of the board. */
export function Cobbles({ y, x0 = -400, x1 = 1400, fade = true, opacity = 1 }: { y: number; x0?: number; x1?: number; fade?: boolean; opacity?: number }) {
  return (
    <g pointerEvents="none" opacity={opacity}>
      <defs>
        <pattern id="pm-cobble" width="84" height="44" patternUnits="userSpaceOnUse">
          {(
            [
              [3, 4, 22, 14, 0.3],
              [29, 2, 18, 15, 0.24],
              [52, 5, 27, 13, 0.3],
              [-8, 24, 19, 14, 0.24],
              [76, 24, 19, 14, 0.24],
              [15, 23, 25, 15, 0.3],
              [45, 25, 24, 13, 0.26],
            ] as const
          ).map(([x, y, w, h, o], i) => (
            <rect key={i} x={x} y={y} width={w} height={h} rx={h / 2 - 0.5} fill="#a58e5a" opacity={o} />
          ))}
        </pattern>
        <linearGradient id="pm-cobble-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c2a96e" stopOpacity="0.7" />
          <stop offset="0.35" stopColor="#c2a96e" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x={x0} y={y} width={x1 - x0} height={940 - y} fill="url(#pm-cobble)" />
      {fade && <rect x={x0} y={y} width={x1 - x0} height={940 - y} fill="url(#pm-cobble-fade)" />}
    </g>
  );
}

/** Rooftops of the town far off on the horizon, so the board sits inside Permutopia. */
export function Skyline({ y }: { y: number }) {
  const roofs: [number, number, number][] = [
    [-60, 46, 30],
    [-10, 34, 40],
    [40, 52, 28],
    [130, 30, 44],
    [180, 44, 34],
    [300, 38, 30],
    [350, 28, 50],
    [420, 42, 32],
    [560, 36, 36],
    [610, 50, 26],
    [700, 32, 44],
    [760, 44, 30],
    [880, 36, 34],
    [930, 48, 28],
    [990, 30, 42],
    [1050, 44, 30],
  ];
  return (
    <g opacity="0.55" pointerEvents="none">
      {roofs.map(([x, w, h], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${((i * 5) % 7) - 3})`}>
          <rect x={0} y={-h} width={w} height={h} fill="#c9b384" />
          <path d={`M-4 ${-h} L${w / 2} ${-h - 18} L${w + 4} ${-h}Z`} fill="#b88a6e" />
          {h > 34 && <rect x={w / 2 - 4} y={-h + 10} width="8" height="10" rx="4" fill="#a8946a" />}
        </g>
      ))}
      {/* A slender tower or two, leaning as everything here does */}
      <g transform={`translate(250 ${y}) rotate(4)`}>
        <rect x="-8" y="-86" width="16" height="86" fill="#c9b384" />
        <path d="M-11 -86 L0 -106 L11 -86Z" fill="#b88a6e" />
      </g>
      <g transform={`translate(830 ${y}) rotate(-5)`}>
        <rect x="-9" y="-74" width="18" height="74" fill="#c9b384" />
        <path d="M-12 -74 L0 -96 L12 -74Z" fill="#b88a6e" />
      </g>
    </g>
  );
}

/** The bell on its timber frame. It swings while `ringing` changes. */
export function BellFrame({ x, y, swing = 0, label }: { x: number; y: number; swing?: number; label?: string }) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <ellipse cx="0" cy="2" rx="46" ry="6" fill={INK} opacity="0.15" />
      <path d="M-34 0 L-26 -112 M34 0 L26 -112" stroke="#7a5634" strokeWidth="8" strokeLinecap="round" />
      <path d="M-40 -112 H40" stroke="#6a4a2c" strokeWidth="9" strokeLinecap="round" />
      <path d="M-44 -122 L0 -142 L44 -122Z" fill="#a4493d" stroke="#7d3128" strokeWidth="1.5" />
      <g key={swing} className={swing ? 'bell-swing' : undefined} style={{ transformBox: 'fill-box', transformOrigin: '50% 0%' }}>
        <path d="M0 -108 V -98" stroke={INK} strokeWidth="3" />
        <path d="M-20 -54 Q -20 -96 0 -98 Q 20 -96 20 -54 L 26 -46 H -26Z" fill="#d4a548" stroke="#8f6a2c" strokeWidth="2" />
        <path d="M-10 -86 Q -8 -66 -12 -56" stroke="#f3d27a" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
        <circle cy="-42" r="6" fill="#8f6a2c" />
      </g>
      {label && (
        <text y="22" textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="14" fill="#5a4a32">
          {label}
        </text>
      )}
    </g>
  );
}

/** A string of pennants from one side of the board to the other, sagging to `sag` in the middle. */
export function Bunting({ y, sag, x0 = -40, x1 = 1040 }: { y: number; sag: number; x0?: number; x1?: number }) {
  const mid = (x0 + x1) / 2;
  const at = (t: number) => {
    const x = x0 + (x1 - x0) * t;
    return [x, y + (sag - y) * (1 - ((x - mid) / (mid - x0)) ** 2)] as const;
  };
  const flags = Array.from({ length: 22 }, (_, i) => (i + 0.5) / 22).filter((t) => Math.abs(t - 0.5) > 0.06);
  return (
    <g pointerEvents="none">
      <path d={`M${x0} ${y} Q ${mid} ${2 * sag - y} ${x1} ${y}`} stroke="#6a4a2c" strokeWidth="2" fill="none" />
      {flags.map((t, i) => {
        const [x, fy] = at(t);
        return <path key={i} d={`M${x - 10} ${fy} L${x + 10} ${fy} L${x} ${fy + 20}Z`} fill={BANNER_COLORS[i % 5]} stroke={INK} strokeWidth="0.8" opacity="0.9" />;
      })}
    </g>
  );
}
