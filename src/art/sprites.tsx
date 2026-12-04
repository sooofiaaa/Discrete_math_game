/**
 * Hand-built SVG illustration kit. Every sprite is drawn with its origin at
 * the base-centre so it can be placed on the ground with translate(x, y).
 */
import type { ReactNode } from 'react';

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Shared filters & gradients. Render once per <svg>. */
export function ArtDefs({ id = '' }: { id?: string }) {
  return (
    <defs>
      <filter id={`paper${id}`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="n" />
        <feColorMatrix in="n" values="0 0 0 0 0.3  0 0 0 0 0.22  0 0 0 0 0.1  0 0 0 0.16 0" />
        <feComposite in2="SourceGraphic" operator="in" />
      </filter>
      <filter id={`wobble${id}`} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="7" result="t" />
        <feDisplacementMap in="SourceGraphic" in2="t" scale="16" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <filter id={`wobble-s${id}`} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="2" result="t" />
        <feDisplacementMap in="SourceGraphic" in2="t" scale="5" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <filter id={`shadow${id}`} x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="2" dy="4" stdDeviation="3" floodColor="#1b2a1f" floodOpacity="0.35" />
      </filter>
      <filter id={`glow${id}`} x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="6" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <filter id={`blur-l${id}`}>
        <feGaussianBlur stdDeviation="18" />
      </filter>
      <filter id={`blur-m${id}`}>
        <feGaussianBlur stdDeviation="6" />
      </filter>
      <filter id={`chaos${id}`}>
        <feColorMatrix type="saturate" values="0.18" />
        <feComponentTransfer>
          <feFuncR type="linear" slope="0.78" intercept="0.05" />
          <feFuncG type="linear" slope="0.72" intercept="0.03" />
          <feFuncB type="linear" slope="0.85" intercept="0.09" />
        </feComponentTransfer>
      </filter>
      <radialGradient id={`vignette${id}`} cx="50%" cy="50%" r="75%">
        <stop offset="60%" stopColor="#000" stopOpacity="0" />
        <stop offset="100%" stopColor="#1a120a" stopOpacity="0.55" />
      </radialGradient>
      <linearGradient id={`sea${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7fa6b6" />
        <stop offset="1" stopColor="#5f8797" />
      </linearGradient>
      <linearGradient id={`river${id}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#8fb8c6" />
        <stop offset="1" stopColor="#6f9cae" />
      </linearGradient>
      <radialGradient id={`crystal-glow${id}`}>
        <stop offset="0" stopColor="#d9f3ff" stopOpacity="0.9" />
        <stop offset="1" stopColor="#8bafc0" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`gold-glow${id}`}>
        <stop offset="0" stopColor="#ffe6a8" stopOpacity="0.95" />
        <stop offset="1" stopColor="#c69b52" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`chaos-glow${id}`}>
        <stop offset="0" stopColor="#8a6aa8" stopOpacity="0.75" />
        <stop offset="0.6" stopColor="#59466d" stopOpacity="0.35" />
        <stop offset="1" stopColor="#59466d" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

interface P {
  x: number;
  y: number;
  s?: number;
  children?: ReactNode;
}

const G = ({ x, y, s = 1, children }: P) => <g transform={`translate(${x} ${y}) scale(${s})`}>{children}</g>;

export function Tree({ x, y, s = 1, hue = 0 }: P & { hue?: number }) {
  const greens = [
    ['#3d6b45', '#4f8152', '#6f9c5e'],
    ['#365f40', '#46744a', '#679158'],
    ['#4a6f3c', '#5d8746', '#86a560'],
  ][hue % 3];
  return (
    <G x={x} y={y} s={s}>
      <ellipse cx="3" cy="1" rx="13" ry="4" fill="#1d2e20" opacity="0.28" />
      <path d="M-2 0 L-1.5 -14 L1.5 -14 L2 0Z" fill="#5b4330" />
      <circle cx="-6" cy="-18" r="9" fill={greens[0]} />
      <circle cx="6" cy="-19" r="9" fill={greens[0]} />
      <circle cx="0" cy="-26" r="10" fill={greens[1]} />
      <circle cx="-3" cy="-29" r="5" fill={greens[2]} opacity="0.8" />
      <circle cx="4" cy="-21" r="3.5" fill={greens[2]} opacity="0.55" />
    </G>
  );
}

export function Pine({ x, y, s = 1, snow = false }: P & { snow?: boolean }) {
  return (
    <G x={x} y={y} s={s}>
      <ellipse cx="3" cy="1" rx="9" ry="3" fill="#1d2e20" opacity="0.3" />
      <rect x="-1.5" y="-6" width="3" height="7" fill="#4e3a2a" />
      <path d="M0 -38 L11 -12 L-11 -12Z" fill="#2f5440" />
      <path d="M0 -30 L13 -4 L-13 -4Z" fill="#284a38" />
      <path d="M0 -38 L11 -12 L2 -12Z" fill="#3d6a50" opacity="0.7" />
      <path d="M0 -30 L13 -4 L3 -4Z" fill="#355f48" opacity="0.7" />
      {snow && <path d="M0 -38 L4 -29 L1 -30 L-1 -28 L-4 -30Z" fill="#f2efe6" />}
    </G>
  );
}

export function Mountain({ x, y, s = 1, snow = true, tone = 0 }: P & { snow?: boolean; tone?: number }) {
  const t = [
    ['#8d8a7c', '#6d6b60', '#a5a291'],
    ['#7b7088', '#5d5469', '#958aa3'],
    ['#9a8a6e', '#786a52', '#b3a383'],
  ][tone];
  return (
    <G x={x} y={y} s={s}>
      <ellipse cx="0" cy="2" rx="62" ry="8" fill="#1d2e20" opacity="0.22" />
      <path d="M-60 0 L-8 -84 L6 -70 L14 -78 L62 0Z" fill={t[1]} />
      <path d="M-8 -84 L-60 0 L-14 0 L-20 -40 L-6 -60Z" fill={t[2]} />
      <path d="M14 -78 L62 0 L36 0 L22 -40Z" fill={t[0]} opacity="0.55" />
      {snow && (
        <path d="M-8 -84 L6 -70 L14 -78 L24 -62 L14 -58 L6 -64 L-2 -56 L-10 -64 L-20 -58Z" fill="#f4f0e4" />
      )}
      <path d="M-30 -30 l8 4 M10 -36 l10 6 M30 -22 l6 3" stroke={t[1]} strokeWidth="1.5" opacity="0.6" />
    </G>
  );
}

export function Hill({ x, y, s = 1, color = '#7f9b5e' }: P & { color?: string }) {
  return (
    <G x={x} y={y} s={s}>
      <path d="M-50 0 C-30 -30 30 -30 50 0Z" fill={color} />
      <path d="M-50 0 C-36 -20 -10 -26 4 -24 C-14 -18 -30 -10 -36 0Z" fill="#fff" opacity="0.12" />
    </G>
  );
}

export function House({
  x,
  y,
  s = 1,
  roof = '#a4493d',
  ruined = false,
  smoke = false,
  flip = false,
}: P & { roof?: string; ruined?: boolean; smoke?: boolean; flip?: boolean }) {
  const wall = ruined ? '#a49d8c' : '#efe0bd';
  const side = ruined ? '#857f70' : '#cdb88f';
  return (
    <G x={x} y={y} s={s}>
      <g transform={flip ? 'scale(-1 1)' : undefined}>
        <ellipse cx="2" cy="1" rx="17" ry="4" fill="#1d2e20" opacity="0.3" />
        <path d="M-12 0 V-14 L0 -18 V-4Z" fill={wall} />
        <path d="M0 -4 V-18 L14 -14 V0Z" fill={side} />
        {!ruined && <path d="M-7 -1 V-7 a2 2 0 0 1 4 -1 V-2Z" fill="#5a4330" />}
        {!ruined && <rect x="5" y="-12" width="4" height="4" fill="#f6d77d" opacity="0.9" />}
        {ruined ? (
          <>
            <path d="M-13 -14 L-3 -26 L-1 -22 L1 -19 L-4 -17Z" fill="#6d665a" />
            <path d="M4 -22 L15 -14 L8 -15Z" fill="#5d574d" />
            <path d="M-10 -1 l3 -3 l2 2 M6 -3 l4 -2" stroke="#5d574d" strokeWidth="1" />
          </>
        ) : (
          <>
            <path d="M-14 -13 L-2 -29 L2 -18Z" fill={roof} />
            <path d="M-2 -29 L16 -14 L2 -18Z" fill={shade(roof, -0.22)} />
            <path d="M-14 -13 L-2 -29 L-4 -26 L-12 -14Z" fill="#fff" opacity="0.15" />
            <rect x="7" y="-27" width="3.5" height="8" fill="#7a6a58" />
          </>
        )}
        {smoke && !ruined && (
          <g>
            <circle className="smoke" cx="9" cy="-30" r="3" fill="#ece6da" />
            <circle className="smoke" cx="9" cy="-30" r="3" fill="#ece6da" style={{ animationDelay: '1.3s' }} />
            <circle className="smoke" cx="9" cy="-30" r="3" fill="#ece6da" style={{ animationDelay: '2.6s' }} />
          </g>
        )}
      </g>
    </G>
  );
}

export function Village({
  x,
  y,
  s = 1,
  roof = '#a4493d',
  ruined = false,
  seed = 1,
}: P & { roof?: string; ruined?: boolean; seed?: number }) {
  const r = rng(seed);
  const flip = r() > 0.5;
  return (
    <G x={x} y={y} s={s}>
      <ellipse cx="0" cy="2" rx="38" ry="14" fill={ruined ? '#8a8570' : '#a99b6a'} opacity="0.55" />
      <House x={-16} y={-4} s={0.95} roof={roof} ruined={ruined} flip={flip} />
      <House x={14} y={-6} s={0.85} roof={shade(roof, 0.12)} ruined={ruined} smoke={!ruined} flip={!flip} />
      <House x={0} y={8} s={1.05} roof={shade(roof, -0.08)} ruined={ruined} />
      {!ruined && <Tree x={-30} y={10} s={0.55} hue={seed} />}
      {!ruined && <Tree x={30} y={8} s={0.5} hue={seed + 1} />}
    </G>
  );
}

export function Castle({ x, y, s = 1, ruined = false, flags = true }: P & { ruined?: boolean; flags?: boolean }) {
  const stone = ruined ? '#8e8a7e' : '#d9cfb8';
  const stoneSide = ruined ? '#6e6a60' : '#b3a68a';
  const roof = ruined ? '#5c5850' : '#315c46';
  return (
    <G x={x} y={y} s={s}>
      <ellipse cx="4" cy="2" rx="52" ry="10" fill="#1d2e20" opacity="0.3" />
      {/* curtain wall */}
      <path d="M-44 0 V-22 H44 V0Z" fill={stoneSide} />
      <path d="M-44 -22 h6 v-5 h6 v5 h6 v-5 h6 v5 h6 v-5 h6 v5 h6 v-5 h6 v5 h6 v-5 h6 v5 h6 v-5 h6 v5 h4 v-5 h6 v5" fill="none" stroke={stoneSide} strokeWidth="0" />
      <path d="M-44 -22 V-27 h6 v5 h6 v-5 h6 v5 h6 v-5 h6 v5 h6 v-5 h6 v5 h6 v-5 h6 v5 h6 v-5 h6 v5 h6 v-5 h6 v5 h6 v-5 h4 V-22Z" fill={stone} />
      <path d="M-8 0 v-12 a8 8 0 0 1 16 0 v12Z" fill="#3e3022" />
      {/* keep */}
      <path d="M-18 -22 V-62 H18 V-22Z" fill={stone} />
      <path d="M4 -22 V-62 H18 V-22Z" fill={stoneSide} opacity="0.7" />
      <path d="M-20 -62 L0 -86 L20 -62Z" fill={roof} />
      <path d="M0 -86 L20 -62 L6 -62Z" fill={shade(roof, -0.25)} />
      <rect x="-6" y="-50" width="5" height="9" rx="2.5" fill={ruined ? '#3e3022' : '#f6d77d'} />
      <rect x="4" y="-50" width="5" height="9" rx="2.5" fill={ruined ? '#3e3022' : '#e9c46a'} />
      {/* towers */}
      {[-40, 40].map((tx) => (
        <g key={tx} transform={`translate(${tx} 0)`}>
          <path d="M-9 0 V-44 H9 V0Z" fill={stone} />
          <path d="M2 0 V-44 H9 V0Z" fill={stoneSide} opacity="0.8" />
          <path d="M-11 -44 L0 -66 L11 -44Z" fill={roof} />
          <path d="M0 -66 L11 -44 L3 -44Z" fill={shade(roof, -0.25)} />
          <rect x="-2" y="-34" width="4" height="7" rx="2" fill={ruined ? '#3e3022' : '#f6d77d'} />
          {flags && !ruined && (
            <g transform="translate(0 -66)">
              <line x1="0" y1="0" x2="0" y2="-14" stroke="#4e3a2a" strokeWidth="1.2" />
              <path className="flag" d="M0 -14 L12 -11 L0 -8Z" fill="#c69b52" />
            </g>
          )}
        </g>
      ))}
      {flags && !ruined && (
        <g transform="translate(0 -86)">
          <line x1="0" y1="0" x2="0" y2="-18" stroke="#4e3a2a" strokeWidth="1.4" />
          <path className="flag" d="M0 -18 L16 -14 L0 -10Z" fill="#a4493d" />
        </g>
      )}
      {ruined && <path d="M-18 -62 l8 6 l5 -9 l6 7 l6 -5 l11 1" stroke="#4d4a43" strokeWidth="1.5" fill="none" />}
    </G>
  );
}

export function Temple({ x, y, s = 1, glow = false }: P & { glow?: boolean }) {
  return (
    <G x={x} y={y} s={s}>
      <ellipse cx="3" cy="2" rx="40" ry="8" fill="#1d2e20" opacity="0.28" />
      <path d="M-36 0 h72 v-5 h-72Z" fill="#cfc4ae" />
      <path d="M-32 -5 h64 v-4 h-64Z" fill="#ddd2bb" />
      {[-24, -12, 0, 12, 24].map((cx) => (
        <g key={cx}>
          <rect x={cx - 3.5} y="-36" width="7" height="27" fill="#ebe2cd" />
          <rect x={cx + 0.5} y="-36" width="3" height="27" fill="#c9bea6" />
        </g>
      ))}
      <path d="M-34 -36 h68 v-5 h-68Z" fill="#ddd2bb" />
      <path d="M-36 -41 L0 -60 L36 -41Z" fill="#e6dcc6" />
      <path d="M0 -60 L36 -41 L10 -41Z" fill="#c2b69c" />
      <g transform="translate(0 -48)" opacity={glow ? 1 : 0.6}>
        <circle r="5.5" fill="none" stroke={glow ? '#c69b52' : '#7b6f8c'} strokeWidth="1.3" />
        <path d="M0 -5.5 L4.8 2.8 L-4.8 2.8Z" fill="none" stroke={glow ? '#c69b52' : '#7b6f8c'} strokeWidth="1.1" />
      </g>
    </G>
  );
}

export function Obelisk({ x, y, s = 1 }: P) {
  return (
    <G x={x} y={y} s={s}>
      <ellipse cx="2" cy="1" rx="10" ry="3" fill="#1d2e20" opacity="0.3" />
      <path d="M-6 0 L-4 -44 L0 -52 L4 -44 L6 0Z" fill="#cfc4ae" />
      <path d="M0 -52 L4 -44 L6 0 L1 0Z" fill="#a99e88" />
      <path d="M-2 -36 h4 M-2 -28 l4 4 M2 -28 l-4 4" stroke="#7b6f8c" strokeWidth="0.9" />
    </G>
  );
}

export function TwistTower({ x, y, s = 1, tilt = 0 }: P & { tilt?: number }) {
  return (
    <G x={x} y={y} s={s}>
      <ellipse cx="3" cy="2" rx="16" ry="4" fill="#1d2e20" opacity="0.3" />
      <g transform={`skewX(${tilt})`}>
        <path d="M-10 0 L-8 -50 H8 L10 0Z" fill="#d8b688" />
        <path d="M2 0 L2 -50 H8 L10 0Z" fill="#b48f60" />
        {[-12, -26, -40].map((yy) => (
          <path key={yy} d={`M-9 ${yy} L9 ${yy - 5}`} stroke="#8e6a42" strokeWidth="1.5" />
        ))}
        <path d="M-12 -50 L0 -72 L12 -50Z" fill="#a4493d" />
        <path d="M0 -72 L12 -50 L3 -50Z" fill="#7d3128" />
        <rect x="-3" y="-34" width="5" height="7" rx="2.5" fill="#3e3022" />
      </g>
    </G>
  );
}

export function Alchemy({ x, y, s = 1 }: P) {
  return (
    <G x={x} y={y} s={s}>
      <ellipse cx="3" cy="2" rx="34" ry="7" fill="#1d2e20" opacity="0.3" />
      <path d="M-26 0 V-26 H26 V0Z" fill="#cdbd94" />
      <path d="M6 0 V-26 H26 V0Z" fill="#a8996f" />
      <path d="M-28 -26 a28 24 0 0 1 56 0Z" fill="#5f8c86" />
      <path d="M0 -50 a28 24 0 0 1 28 24 H10 a20 24 0 0 0 -10 -24Z" fill="#46706b" />
      <rect x="14" y="-58" width="6" height="18" fill="#7a6a58" />
      <circle className="smoke" cx="17" cy="-60" r="3.5" fill="#b9e3c6" />
      <circle className="smoke" cx="17" cy="-60" r="3.5" fill="#d6c6ef" style={{ animationDelay: '2s' }} />
      <path d="M-6 0 v-10 a6 6 0 0 1 12 0 v10Z" fill="#3e3022" />
      <g transform="translate(-36 0)">
        <path d="M-5 0 L-2 -10 V-16 H2 V-10 L5 0Z" fill="#9fd3c7" opacity="0.85" />
        <path d="M-4 -3 h8" stroke="#6ab09e" strokeWidth="3" />
      </g>
    </G>
  );
}

export function Crystal({ x, y, s = 1, color = '#9fd0e3', dim = false }: P & { color?: string; dim?: boolean }) {
  return (
    <G x={x} y={y} s={s}>
      {!dim && <ellipse className="anim-shimmer" cx="0" cy="-30" rx="38" ry="44" fill="url(#crystal-glow)" />}
      <ellipse cx="3" cy="2" rx="22" ry="5" fill="#1d2e20" opacity="0.3" />
      <path d="M-10 0 L-14 -40 L-4 -66 L6 -40 L4 0Z" fill={dim ? '#8a9aa3' : color} />
      <path d="M-4 -66 L6 -40 L4 0 L-2 0 L-1 -42Z" fill="#ffffff" opacity="0.35" />
      <path d="M6 0 L10 -28 L18 -42 L22 -24 L16 0Z" fill={dim ? '#77868f' : shade(color, -0.15)} />
      <path d="M-14 0 L-20 -20 L-24 -30 L-18 -10 L-10 0Z" fill={dim ? '#77868f' : shade(color, -0.1)} />
      <path d="M18 -42 L22 -24 L18 -26Z" fill="#fff" opacity="0.4" />
    </G>
  );
}

export function Windmill({ x, y, s = 1 }: P) {
  return (
    <G x={x} y={y} s={s}>
      <ellipse cx="2" cy="1" rx="12" ry="3" fill="#1d2e20" opacity="0.3" />
      <path d="M-8 0 L-5 -30 H5 L8 0Z" fill="#e8dcc0" />
      <path d="M1 0 L1 -30 H5 L8 0Z" fill="#c4b38e" />
      <path d="M-7 -30 L0 -38 L7 -30Z" fill="#a4493d" />
      <g transform="translate(0 -32)">
        <g style={{ animation: 'chaos-swirl 9s linear infinite' }}>
          {[0, 90, 180, 270].map((a) => (
            <path key={a} transform={`rotate(${a})`} d="M0 0 L2 -20 L6 -20 L4 0Z" fill="#f3ead6" stroke="#7a6a58" strokeWidth="0.6" />
          ))}
        </g>
        <circle r="1.8" fill="#5b4330" />
      </g>
    </G>
  );
}

export function Field({ x, y, w = 50, h = 22, color = '#c9b56a', rot = 0 }: { x: number; y: number; w?: number; h?: number; color?: string; rot?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={color} opacity="0.75" rx="2" />
      {Array.from({ length: Math.floor(w / 6) }, (_, i) => (
        <line key={i} x1={-w / 2 + 3 + i * 6} y1={-h / 2 + 2} x2={-w / 2 + 3 + i * 6} y2={h / 2 - 2} stroke={shade(color, -0.2)} strokeWidth="1" opacity="0.6" />
      ))}
    </g>
  );
}

export function Cloud({ x, y, s = 1, opacity = 0.85 }: P & { opacity?: number }) {
  return (
    <G x={x} y={y} s={s}>
      <g opacity={opacity}>
        <ellipse cx="0" cy="0" rx="46" ry="14" fill="#f6efe0" />
        <circle cx="-18" cy="-8" r="14" fill="#f6efe0" />
        <circle cx="6" cy="-14" r="18" fill="#fbf6ea" />
        <circle cx="26" cy="-4" r="11" fill="#f6efe0" />
        <ellipse cx="2" cy="6" rx="40" ry="6" fill="#d9cfbd" opacity="0.6" />
      </g>
    </G>
  );
}

export function Bird({ x, y, s = 1, delay = 0 }: P & { delay?: number }) {
  return (
    <G x={x} y={y} s={s}>
      <path
        d="M-6 0 Q-3 -4 0 0 Q3 -4 6 0"
        fill="none"
        stroke="#2c241a"
        strokeWidth="1.3"
        style={{ animation: `wing 0.9s ease-in-out ${delay}s infinite`, transformBox: 'fill-box', transformOrigin: 'center' }}
      />
    </G>
  );
}

export function Ship({ x, y, s = 1 }: P) {
  return (
    <G x={x} y={y} s={s}>
      <g className="anim-bob">
        <path d="M-18 0 Q0 10 18 0 L14 -4 H-14Z" fill="#6b4c33" />
        <line x1="0" y1="-4" x2="0" y2="-34" stroke="#4e3a2a" strokeWidth="1.5" />
        <path d="M1 -32 Q14 -20 1 -8Z" fill="#efe4c9" />
        <path d="M-1 -30 Q-11 -20 -1 -10Z" fill="#e2d4b2" />
        <path className="flag" d="M0 -34 L8 -32 L0 -30Z" fill="#a4493d" />
      </g>
      <path d="M-24 4 q6 -3 12 0 t12 0 t12 0 t12 0" stroke="#e9f1f3" strokeWidth="1" fill="none" opacity="0.6" />
    </G>
  );
}

/** Small numbered quest banner on a pole. */
export function QuestBanner({ x, y, label, state }: { x: number; y: number; label: string; state: 'open' | 'done' | 'locked' }) {
  const fill = state === 'done' ? '#315c46' : state === 'open' ? '#a4493d' : '#77766c';
  return (
    <g transform={`translate(${x} ${y})`}>
      {state === 'open' && <circle className="anim-pulse" cx="0" cy="-36" r="22" fill="url(#gold-glow)" />}
      <line x1="0" y1="0" x2="0" y2="-54" stroke="#4e3a2a" strokeWidth="2" />
      <circle cx="0" cy="-55" r="2.5" fill="#c69b52" />
      <g className={state === 'open' ? 'anim-bob' : undefined}>
        <path d="M0 -50 H22 V-26 L11 -31 L0 -26Z" fill={fill} stroke="#c69b52" strokeWidth="1.2" />
        <text x="11" y="-34" textAnchor="middle" fontFamily="Cinzel, serif" fontWeight="700" fontSize="12" fill="#f3e8d0">
          {state === 'done' ? '✓' : state === 'locked' ? '·' : label}
        </text>
      </g>
    </g>
  );
}

export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255,
    g = (n >> 8) & 255,
    b = n & 255;
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
  r = f(r);
  g = f(g);
  b = f(b);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** Smooth path through points (Catmull–Rom → cubic Bézier). */
export function smoothPath(pts: [number, number][], closed = false): string {
  const p = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
  let d = `M${p[1][0]} ${p[1][1]}`;
  for (let i = 1; i < p.length - 2; i++) {
    const [x0, y0] = p[i - 1],
      [x1, y1] = p[i],
      [x2, y2] = p[i + 1],
      [x3, y3] = p[i + 2];
    d += ` C${x1 + (x2 - x0) / 6} ${y1 + (y2 - y0) / 6} ${x2 - (x3 - x1) / 6} ${y2 - (y3 - y1) / 6} ${x2} ${y2}`;
  }
  return closed ? d + 'Z' : d;
}
