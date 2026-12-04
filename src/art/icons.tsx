/**
 * Hand-drawn interface icons. They share the map's ink line weight and
 * gold/forest fills so the UI reads as part of the same illustrated world.
 * All icons inherit `currentColor` for the ink and use the palette for fills.
 */
import type { CSSProperties, ReactNode } from 'react';

export type IconName =
  | 'gold'
  | 'knowledge'
  | 'prosperity'
  | 'xp'
  | 'codex'
  | 'hint'
  | 'objective'
  | 'check'
  | 'cross'
  | 'lock'
  | 'main'
  | 'side'
  | 'discovery'
  | 'achievement'
  | 'building'
  | 'upgrade'
  | 'star'
  | 'back'
  | 'undo'
  | 'restart'
  | 'build'
  | 'erase'
  | 'path'
  | 'road'
  | 'spark';

const GOLD = '#c69b52';
const GOLD_LIGHT = '#e8c983';
const FOREST = '#315c46';
const PARCH = '#f3e8d0';
const RED = '#a4493d';

const paths: Record<IconName, ReactNode> = {
  gold: (
    <>
      <ellipse cx="12" cy="15.5" rx="7.5" ry="3" fill={GOLD} />
      <path d="M4.5 15.5v-3c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v3" fill={GOLD} />
      <ellipse cx="12" cy="12.5" rx="7.5" ry="3" fill={GOLD_LIGHT} />
      <path d="M4.5 12.5v-3c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v3" fill={GOLD} />
      <ellipse cx="12" cy="9.5" rx="7.5" ry="3" fill={GOLD_LIGHT} />
      <path d="M9.5 9.5h5" strokeWidth="1.2" />
    </>
  ),
  knowledge: (
    <>
      <path d="M12 6.5C9.5 5 6.5 4.6 3.5 5v13c3-.4 6 0 8.5 1.5C14.5 18 17.5 17.6 20.5 18V5c-3-.4-6 0-8.5 1.5z" fill={PARCH} />
      <path d="M12 6.5v13" />
      <path d="M6 8.5c1.5-.1 3 .1 4 .6M6 11.5c1.5-.1 3 .1 4 .6M14 9.1c1-.5 2.5-.7 4-.6M14 12.1c1-.5 2.5-.7 4-.6" strokeWidth="1" />
      <path d="M16 4v5l1.2-1 1.2 1V4" fill={RED} strokeWidth="1" />
    </>
  ),
  prosperity: (
    <>
      <path d="M12 21V8" />
      <path d="M12 9c-2.5-.3-3.8-2-3.8-4.2 2.4.2 3.8 1.9 3.8 4.2zM12 9c2.5-.3 3.8-2 3.8-4.2-2.4.2-3.8 1.9-3.8 4.2z" fill={GOLD} />
      <path d="M12 13c-2.7-.3-4.2-2.1-4.2-4.4 2.6.2 4.2 2 4.2 4.4zM12 13c2.7-.3 4.2-2.1 4.2-4.4-2.6.2-4.2 2-4.2 4.4z" fill={GOLD_LIGHT} />
      <path d="M12 17c-2.9-.3-4.5-2.2-4.5-4.6 2.8.2 4.5 2.1 4.5 4.6zM12 17c2.9-.3 4.5-2.2 4.5-4.6-2.8.2-4.5 2.1-4.5 4.6z" fill={GOLD} />
    </>
  ),
  xp: (
    <>
      <path d="M12 3l2.2 5.6 5.8.4-4.5 3.8 1.5 5.8L12 15.4l-5 3.2 1.5-5.8L4 9l5.8-.4z" fill={GOLD_LIGHT} />
    </>
  ),
  codex: (
    <>
      <path d="M6 4h10.5a2 2 0 012 2v12.5" fill="none" />
      <path d="M5.5 6.5A2.5 2.5 0 018 4h8v13.5H8a2.5 2.5 0 00-2.5 2.5V6.5z" fill={PARCH} />
      <path d="M5.5 20A2.5 2.5 0 018 17.5h10.5V20H8" fill={GOLD_LIGHT} />
      <path d="M9 8h5M9 11h5" strokeWidth="1.1" />
    </>
  ),
  hint: (
    <>
      {/* quill */}
      <path d="M19.5 3.5C13 4.5 8.5 9.5 6.5 16.5l2 .5c1.6-1.4 3-2.2 5-2.6-1.4-.3-2.3-.3-3.3 0 1.6-1.6 3.3-2.5 5.6-3-1.5-.2-2.6-.1-3.6.3 3-3 5.5-5.5 7.3-8.2z" fill={PARCH} />
      <path d="M6.5 16.5L4 20.5" />
      <path d="M8.5 17c1-3.5 4-8.5 9-12" strokeWidth="1" />
    </>
  ),
  objective: (
    <>
      <path d="M6 21V3.5" />
      <path d="M6 4h12l-2.6 3.5L18 11H6z" fill={RED} />
    </>
  ),
  check: <path d="M5 12.5l4.2 4.2L19 7" strokeWidth="2.2" />,
  cross: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" strokeWidth="2" />,
  lock: (
    <>
      <path d="M8 11V8a4 4 0 018 0v3" />
      <rect x="5.5" y="11" width="13" height="9.5" rx="1.5" fill={GOLD} />
      <path d="M12 14.5v2.5" strokeWidth="1.8" />
    </>
  ),
  main: (
    <>
      {/* crossed swords */}
      <path d="M5 4l9.5 9.5M19 4L9.5 13.5" strokeWidth="1.8" />
      <path d="M12.5 15.5l3-3M11.5 15.5l-3-3" />
      <path d="M15.5 15.5l3.5 3.5M8.5 15.5L5 19" strokeWidth="2.2" stroke={FOREST} />
    </>
  ),
  side: (
    <>
      {/* compass rose */}
      <circle cx="12" cy="12" r="8.5" fill={PARCH} />
      <path d="M12 4.5l2 7.5-2 7.5-2-7.5z" fill={FOREST} />
      <path d="M4.5 12l7.5-1.6 7.5 1.6-7.5 1.6z" fill={GOLD} />
    </>
  ),
  discovery: (
    <>
      {/* spyglass */}
      <path d="M3.5 15.5l11-6.5 2 3.4-11 6.5z" fill={GOLD} />
      <path d="M14.5 9l3.5-2 2 3.4-3.5 2z" fill={FOREST} />
      <path d="M8 16.5l1.5 4M10 16l3 4.5" />
    </>
  ),
  achievement: (
    <>
      {/* laurel */}
      <path d="M12 20c-4.5-1.5-7-5-7-10M12 20c4.5-1.5 7-5 7-10" />
      <path d="M5.2 13c-1.4-.4-2.2-1.4-2.4-2.8 1.4.2 2.4 1.2 2.4 2.8zM6.5 16.5c-1.5 0-2.6-.8-3.1-2.1 1.4-.1 2.6.8 3.1 2.1zM5 9.5c-1-.9-1.4-2.1-1-3.4 1.2.7 1.6 2 1 3.4zM18.8 13c1.4-.4 2.2-1.4 2.4-2.8-1.4.2-2.4 1.2-2.4 2.8zM17.5 16.5c1.5 0 2.6-.8 3.1-2.1-1.4-.1-2.6.8-3.1 2.1zM19 9.5c1-.9 1.4-2.1 1-3.4-1.2.7-1.6 2-1 3.4z" fill={FOREST} />
      <circle cx="12" cy="9" r="3.5" fill={GOLD_LIGHT} />
    </>
  ),
  building: (
    <>
      <path d="M4 20.5h16" />
      <path d="M6 20.5v-9h12v9" fill={PARCH} />
      <path d="M4.5 11.5L12 5l7.5 6.5z" fill={RED} />
      <path d="M10.5 20.5v-4.5h3v4.5" fill={GOLD} />
    </>
  ),
  upgrade: (
    <>
      <path d="M12 19V6M7 11l5-5 5 5" strokeWidth="1.8" />
      <path d="M7 19.5h10" />
    </>
  ),
  star: <path d="M12 3.5l2.4 5.2 5.6.6-4.2 3.8 1.2 5.6L12 15.9l-5 2.8 1.2-5.6L4 9.3l5.6-.6z" fill={GOLD_LIGHT} />,
  back: <path d="M14.5 6l-6 6 6 6" strokeWidth="1.9" />,
  undo: (
    <>
      <path d="M8 8.5H14a4.5 4.5 0 010 9H9" />
      <path d="M10.5 5.5l-3 3 3 3" />
    </>
  ),
  restart: (
    <>
      <path d="M18.5 12a6.5 6.5 0 11-2.1-4.8" />
      <path d="M17.5 3.5v4h-4" />
    </>
  ),
  build: (
    <>
      {/* hammer */}
      <path d="M13 9.5L5 17.5l1.5 1.5 8-8" fill={GOLD} />
      <path d="M11 6.5l3-3 6 6-3 3z" fill={FOREST} />
    </>
  ),
  erase: (
    <>
      <path d="M5 19.5h14" />
      <path d="M7 16l7.5-9.5 4 3.2L12 18H8.5z" fill={PARCH} />
      <path d="M10.6 11.4l4 3.2" />
    </>
  ),
  path: (
    <>
      <circle cx="5.5" cy="17.5" r="2" fill={GOLD} />
      <circle cx="18.5" cy="6.5" r="2" fill={GOLD} />
      <path d="M7.3 16.3c3-1 2-4.5 5-5s3.4-2.4 4.6-3.2" strokeDasharray="2 2" />
    </>
  ),
  road: (
    <>
      <path d="M3 17.5l18-4" stroke="#7c5f3c" strokeWidth="5" />
      <path d="M3 17.5l18-4" stroke="#d2b585" strokeWidth="2.5" />
    </>
  ),
  spark: (
    <>
      <path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18" />
      <circle cx="12" cy="12" r="2" fill={GOLD} />
    </>
  ),
};

export function Icon({ name, size = 18, style, title }: { name: IconName; size?: number; style?: CSSProperties; title?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      style={{ flexShrink: 0, verticalAlign: '-0.2em', ...style }}
    >
      {title && <title>{title}</title>}
      {paths[name]}
    </svg>
  );
}

/** "+60 gold" style amount with a drawn icon. */
export function Amount({ icon, value, sign = true }: { icon: IconName; value: number; sign?: boolean }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}>
      <Icon name={icon} size={15} />
      {sign && value > 0 ? '+' : ''}
      {value}
    </span>
  );
}
