import { useContext, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { useNarrow } from './useNarrow';
import { Icon } from '../art/icons';
import { BoardNoteContext, BoardOverlayContext } from './boardNote';
import { ArtDefs, Castle, Village } from '../art/sprites';
import { BOARD_H, BOARD_W, GraphoriaTerrain, LOCATIONS, riverCrossings } from '../art/GraphoriaTerrain';

export const BANNER_COLORS = ['#a4493d', '#3f6f8a', '#c69b52', '#59466d', '#4f7f4a', '#b0703a'];

export type EdgeStyle = 'road' | 'ghost' | 'trail' | 'golden' | 'warn' | 'hint' | 'faded';

export interface BoardEdge {
  id: string;
  u: string;
  v: string;
  style: EdgeStyle;
  label?: string;
  /** How a screen reader should say the label, e.g. "4 gold" for a cost. */
  labelSpoken?: string;
  labelTone?: 'gold' | 'plain' | 'muted';
  onClick?: () => void;
  order?: number;
}

export interface BoardVertex {
  id: string;
  ring?: 'select' | 'start' | 'current' | 'visited' | 'hint' | 'warn';
  banner?: string;
  badge?: string | number;
  badgeTone?: 'odd' | 'even' | 'plain';
  order?: number;
  dim?: boolean;
}

interface Props {
  vertices: BoardVertex[];
  edges: BoardEdge[];
  restored: boolean;
  castleRestored?: boolean;
  onVertexClick?: (id: string) => void;
  /** Extra overlay drawn above roads, below villages. */
  overlay?: ReactNode;
  /** Extra overlay drawn on top of everything. */
  top?: ReactNode;
  hoverable?: boolean;
}

const pt = (id: string): [number, number] => [LOCATIONS[id].x, LOCATIONS[id].y];

function Road({ e }: { e: BoardEdge }) {
  const [x1, y1] = pt(e.u);
  const [x2, y2] = pt(e.v);
  const d = `M${x1} ${y1} L${x2} ${y2}`;
  const crossings = e.style === 'ghost' || e.style === 'faded' ? [] : riverCrossings([x1, y1], [x2, y2]);
  const mx = (x1 + x2) / 2,
    my = (y1 + y2) / 2;
  const clickable = !!e.onClick;
  const state = e.style === 'ghost' || e.style === 'faded' ? 'not built' : e.style === 'hint' ? 'marked' : 'built';
  return (
    <g
      onClick={e.onClick}
      style={{ cursor: clickable ? 'pointer' : undefined }}
      className={clickable ? 'road-click' : undefined}
      {...(clickable && {
        tabIndex: 0,
        role: 'button',
        'aria-label': `Road ${LOCATIONS[e.u].name} – ${LOCATIONS[e.v].name}${e.label !== undefined ? `, ${e.labelSpoken ?? e.label}` : ''}, ${state}`,
        onKeyDown: (k: KeyboardEvent<SVGGElement>) => onActivateKey(k, e.onClick!),
      })}
    >
      {clickable && <path d={d} stroke="transparent" strokeWidth="26" />}
      {clickable && <path d={d} className="kbd-ring" strokeWidth="30" strokeLinecap="round" fill="none" />}
      {e.style === 'ghost' && (
        <path d={d} stroke="#4b3a22" strokeWidth="2" strokeDasharray="3 9" strokeLinecap="round" opacity="0.5" fill="none" />
      )}
      {e.style === 'faded' && (
        <path d={d} stroke="#6e5a3a" strokeWidth="6" strokeLinecap="round" opacity="0.25" fill="none" />
      )}
      {e.style !== 'ghost' && e.style !== 'faded' && (
        <>
          <path d={d} stroke="#4a3923" strokeWidth="13" strokeLinecap="round" opacity="0.35" transform="translate(1.5 2.5)" fill="none" />
          <path
            d={d}
            stroke={e.style === 'warn' ? '#8a3a30' : e.style === 'golden' ? '#9c742d' : '#7c5f3c'}
            strokeWidth="11"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={d}
            stroke={e.style === 'warn' ? '#d98b7d' : e.style === 'golden' ? '#ecd08d' : '#c8a979'}
            strokeWidth="6.5"
            strokeLinecap="round"
            fill="none"
          />
          <path d={d} stroke="#9a7b52" strokeWidth="1" strokeDasharray="2 7" fill="none" opacity="0.7" />
          {crossings.map((c, i) => (
            <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.angle})`}>
              <rect x="-22" y="-10" width="44" height="20" rx="3" fill="#6b4c33" />
              <rect x="-20" y="-8" width="40" height="16" fill="#a07a50" />
              {[-15, -9, -3, 3, 9, 15].map((px) => (
                <line key={px} x1={px} y1="-8" x2={px} y2="8" stroke="#6b4c33" strokeWidth="1" />
              ))}
              <line x1="-22" y1="-10" x2="22" y2="-10" stroke="#4e3a2a" strokeWidth="2" />
              <line x1="-22" y1="10" x2="22" y2="10" stroke="#4e3a2a" strokeWidth="2" />
            </g>
          ))}
        </>
      )}
      {e.style === 'trail' && (
        <path d={d} stroke="#f6e3a8" strokeWidth="3" strokeDasharray="8 8" className="march" fill="none" style={{ animation: 'march 1s linear infinite' }} />
      )}
      {e.style === 'hint' && (
        <path d={d} stroke="#8a6aa8" strokeWidth="16" strokeLinecap="round" opacity="0.45" fill="none" className="anim-shimmer" />
      )}
      {e.style === 'golden' && <path d={d} stroke="#ffe6a8" strokeWidth="18" strokeLinecap="round" opacity="0.25" fill="none" />}
      {e.label !== undefined && (
        <g transform={`translate(${mx} ${my})`}>
          <circle
            r="14"
            fill={e.labelTone === 'muted' ? '#d9ccb0' : e.labelTone === 'plain' ? '#f3e8d0' : '#f1dca6'}
            stroke={e.labelTone === 'muted' ? '#9d8c6c' : '#8f6a2c'}
            strokeWidth="1.5"
          />
          <text textAnchor="middle" y="4.5" fontSize="13" fontWeight="700" fontFamily="Inter, sans-serif" fill={e.labelTone === 'muted' ? '#7a6c52' : '#4a3410'}>
            {e.label}
          </text>
        </g>
      )}
      {e.order !== undefined && (
        <g transform={`translate(${mx} ${my - 18})`}>
          <rect x="-11" y="-9" width="22" height="16" rx="8" fill="#203d32" stroke="#c69b52" />
          <text textAnchor="middle" y="3.5" fontSize="10.5" fontWeight="700" fontFamily="Inter, sans-serif" fill="#f3e8d0">
            {e.order}
          </text>
        </g>
      )}
    </g>
  );
}

/** Enter and Space act like a click on a focused place or road. */
function onActivateKey(k: KeyboardEvent<SVGGElement>, act: () => void) {
  if (k.key === 'Enter' || k.key === ' ') {
    k.preventDefault();
    act();
  }
}

const RING_WORDS: Record<NonNullable<BoardVertex['ring']>, string> = {
  select: 'selected',
  start: 'start',
  current: 'you are here',
  visited: 'visited',
  hint: 'hinted',
  warn: 'needs attention',
};

/** What a screen reader hears for a place: its name, its state and any number shown on it. */
function vertexLabel(v: BoardVertex, name: string) {
  const parts = [name];
  if (v.ring) parts.push(RING_WORDS[v.ring]);
  if (v.badge !== undefined) parts.push(`${v.badge} ${v.badge === 1 ? 'road' : 'roads'}`);
  if (v.order !== undefined) parts.push(`stop ${v.order}`);
  return parts.join(', ');
}

function VertexSprite({ v, restored, castleRestored, onClick }: { v: BoardVertex; restored: boolean; castleRestored: boolean; onClick?: () => void }) {
  const loc = LOCATIONS[v.id];
  const isCastle = loc.kind === 'castle';
  const ringColor =
    v.ring === 'select' || v.ring === 'current'
      ? '#e2bf78'
      : v.ring === 'start'
        ? '#4f7f4a'
        : v.ring === 'visited'
          ? '#315c46'
          : v.ring === 'hint'
            ? '#8a6aa8'
            : v.ring === 'warn'
              ? '#a4493d'
              : null;
  return (
    <g
      transform={`translate(${loc.x} ${loc.y})`}
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : undefined, opacity: v.dim ? 0.55 : 1, transition: 'opacity .3s' }}
      className="vertex"
      {...(onClick && {
        tabIndex: 0,
        role: 'button',
        'aria-label': vertexLabel(v, loc.name),
        onKeyDown: (k: KeyboardEvent<SVGGElement>) => onActivateKey(k, onClick),
      })}
    >
      <circle r="46" fill="transparent" />
      {onClick && <ellipse rx="56" ry="32" cy="6" className="kbd-ring" strokeWidth="3" fill="none" />}
      {ringColor && (
        <>
          <ellipse rx="48" ry="26" cy="6" fill={ringColor} opacity="0.22" className={v.ring === 'current' || v.ring === 'hint' ? 'anim-pulse' : undefined} />
          <ellipse rx="48" ry="26" cy="6" fill="none" stroke={ringColor} strokeWidth="3" strokeDasharray={v.ring === 'visited' ? '0' : '7 5'} />
        </>
      )}
      <g filter="url(#shadow)">
        {isCastle ? (
          <Castle x={0} y={14} s={0.62} ruined={!castleRestored} />
        ) : (
          <Village x={0} y={4} s={1} roof={loc.roof} ruined={!restored} seed={loc.id.charCodeAt(0)} />
        )}
      </g>
      {v.banner && (
        <g transform={`translate(${isCastle ? 34 : 28} -14)`}>
          <line x1="0" y1="0" x2="0" y2="-34" stroke="#3e2f20" strokeWidth="2" />
          <path className="flag" d="M0 -34 H18 L14 -27 L18 -20 H0Z" fill={v.banner} stroke="#2c241a" strokeWidth="0.8" />
        </g>
      )}
      {v.badge !== undefined && (
        <g transform={`translate(${isCastle ? -40 : -34} -18)`}>
          <path
            d="M-12 -12 H12 V2 Q12 12 0 16 Q-12 12 -12 2Z"
            fill={v.badgeTone === 'odd' ? '#a4493d' : v.badgeTone === 'even' ? '#315c46' : '#59466d'}
            stroke="#e2bf78"
            strokeWidth="1.5"
          />
          <text textAnchor="middle" y="4" fontSize="13" fontWeight="700" fontFamily="Inter, sans-serif" fill="#f3e8d0">
            {v.badge}
          </text>
        </g>
      )}
      {v.order !== undefined && (
        <g transform="translate(0 -44)" style={{ animation: 'pop .35s ease both' }}>
          <circle r="11" fill="#c69b52" stroke="#203d32" strokeWidth="2" />
          <text textAnchor="middle" y="4.5" fontSize="12" fontWeight="700" fontFamily="Cinzel, serif" fill="#203d32">
            {v.order}
          </text>
        </g>
      )}
      <g transform={`translate(0 ${isCastle ? 36 : 34})`}>
        <path d={`M${-loc.name.length * 4 - 12} -9 H${loc.name.length * 4 + 12} l-5 9 l5 9 H${-loc.name.length * 4 - 12} l5 -9Z`} fill="#e8d8b8" stroke="#8f6a2c" strokeWidth="1" />
        <text textAnchor="middle" y="4.5" fontSize="12" fontFamily="Cinzel, serif" fontWeight="700" fill="#2c241a" letterSpacing="0.5">
          {loc.name}
        </text>
      </g>
    </g>
  );
}

export function GraphBoard({ vertices, edges, restored, castleRestored = false, onVertexClick, overlay, top }: Props) {
  const ghosts = edges.filter((e) => e.style === 'ghost' || e.style === 'faded');
  const roads = edges.filter((e) => e.style !== 'ghost' && e.style !== 'faded');
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : `0 0 ${BOARD_W} ${BOARD_H}`} preserveAspectRatio="xMidYMid meet" role="group" aria-label="Graphoria road network">
        <ArtDefs />
        <GraphoriaTerrain />
        {ghosts.map((e) => (
          <Road key={e.id} e={e} />
        ))}
        {roads.map((e) => (
          <Road key={e.id} e={e} />
        ))}
        {overlay}
        <FocusUnder />
        {[...vertices]
          .sort((a, b) => LOCATIONS[a.id].y - LOCATIONS[b.id].y)
          .map((v) => (
            <VertexSprite
              key={v.id}
              v={v}
              restored={restored}
              castleRestored={castleRestored}
              onClick={onVertexClick ? () => onVertexClick(v.id) : undefined}
            />
          ))}
        <GuessMarks />
        {top}
        <rect x="-500" y="-300" width={BOARD_W + 1000} height={BOARD_H + 600} fill="url(#vignette)" pointerEvents="none" />
      </svg>
      <BoardNote svgRef={svgRef} />
    </>
  );
}

/** Glow under the places and roads the story or the explanation is talking about. */
function FocusUnder() {
  const { focus } = useContext(BoardOverlayContext);
  if (!focus) return null;
  return (
    <g pointerEvents="none" className="focus-layer">
      {focus.edges?.map(([a, b]) => {
        const p = LOCATIONS[a],
          q = LOCATIONS[b];
        if (!p || !q) return null;
        return <line key={a + b} x1={p.x} y1={p.y} x2={q.x} y2={q.y} className="focus-road" />;
      })}
      {focus.vertices?.map((id) => {
        const l = LOCATIONS[id];
        if (!l) return null;
        return (
          <g key={id} transform={`translate(${l.x} ${l.y})`}>
            <ellipse rx="62" ry="34" cy="6" className="focus-place" />
          </g>
        );
      })}
    </g>
  );
}

/** The player's prediction, kept on the map as small violet pennants and a dashed line. */
function GuessMarks() {
  const { guess } = useContext(BoardOverlayContext);
  if (!guess) return null;
  return (
    <g pointerEvents="none" className="guess-layer">
      {guess.edges?.map(([a, b]) => {
        const p = LOCATIONS[a],
          q = LOCATIONS[b];
        if (!p || !q) return null;
        return <line key={a + b} x1={p.x} y1={p.y} x2={q.x} y2={q.y} className="guess-road" />;
      })}
      {guess.vertices?.map((id) => {
        const l = LOCATIONS[id];
        if (!l) return null;
        const left = l.kind === 'castle' ? -44 : -36;
        return (
          <g key={id} transform={`translate(${l.x + left} ${l.y - 8})`}>
            <title>Your prediction</title>
            <line x1="0" y1="0" x2="0" y2="-34" stroke="#3e2f20" strokeWidth="2" />
            <path d="M0 -34 H-18 L-14 -27 L-18 -20 H0Z" fill="#59466d" stroke="#2c241a" strokeWidth="0.8" />
            <circle cx="-8" cy="-27" r="2" fill="#e2bf78" />
          </g>
        );
      })}
    </g>
  );
}

/** On phones, crop to the villages and leave room for the top buttons and the status bar. */
const PHONE_VIEW = '110 -50 780 680';

const NOTE_ICON = { info: 'hint', warn: 'objective', success: 'check' } as const;

/** The current feedback, drawn as a parchment slip pinned beside the place it concerns. */
function BoardNote({ svgRef }: { svgRef: RefObject<SVGSVGElement> }) {
  const { note, dismiss } = useContext(BoardNoteContext);
  const [pos, setPos] = useState<{ x: number; y: number; below: boolean } | null>(null);

  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg || !note) return;
    const place = () => {
      const rect = svg.getBoundingClientRect();
      if (!note.at || !LOCATIONS[note.at]) return setPos(null);
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const loc = LOCATIONS[note.at];
      const pt = svg.createSVGPoint();
      pt.x = loc.x;
      pt.y = loc.y;
      const p = pt.matrixTransform(ctm);
      const x = p.x - rect.left;
      const y = p.y - rect.top;
      const below = y < 230;
      setPos({ x: Math.max(170, Math.min(rect.width - 170, x)), y: below ? y + 58 : y - 52, below });
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(svg);
    return () => ro.disconnect();
  }, [note, svgRef]);

  if (!note) return null;
  const anchored = !!(note.at && pos);
  const story = note.kind === 'story';
  return (
    <div
      key={note.key ?? (note.title ?? '') + (note.at ?? '')}
      className={`board-note tone-${note.tone} ${story ? 'story-note' : ''} ${anchored ? (pos!.below ? 'below' : 'above') : 'floating'}`}
      style={anchored ? { left: pos!.x, top: pos!.y } : undefined}
      role="status"
    >
      {!story && (
        <button className="board-note-close" onClick={dismiss} aria-label="Dismiss note">
          <Icon name="cross" size={11} />
        </button>
      )}
      {note.title && (
        <div className="board-note-title">
          <Icon name={NOTE_ICON[note.tone]} size={16} />
          {note.title}
        </div>
      )}
      {note.body && <div className="board-note-body">{note.body}</div>}
    </div>
  );
}

export { LOCATIONS };
