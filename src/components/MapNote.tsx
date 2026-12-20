import { useContext, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { Icon } from '../art/icons';
import { BoardNoteContext, type Feedback } from './boardNote';

const NOTE_ICON = { info: 'hint', warn: 'objective', success: 'check' } as const;

type Side = 'above' | 'below' | 'left' | 'right' | 'free';
interface Placement {
  left: number;
  top: number;
  side: Side;
  /** Where the pointer sits along the note's edge, in px from its left (above/below) or top (left/right). */
  arrow: number;
}
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Room kept clear for the buttons along the top of the board; the status bar at its foot is an obstacle. */
const TOP = 56;
const FOOT = 8;
const EDGE = 8;

/**
 * What a note should not cover: the board's text and its controls, in board coordinates.
 * Controls weigh more than labels, since a covered control can no longer be pressed.
 */
function obstacles(board: HTMLElement, svg: SVGSVGElement, note: HTMLElement | null): (Box & { weight: number })[] {
  const origin = board.getBoundingClientRect();
  const out: (Box & { weight: number })[] = [];
  const add = (el: Element, weight: number) => {
    if (note?.contains(el)) return;
    const r = el.getBoundingClientRect();
    if (r.width * r.height > 0) out.push({ x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height, weight });
  };
  svg.querySelectorAll('text').forEach((t) => t.textContent?.trim() && add(t, 1.5));
  svg.querySelectorAll('[role=button], [tabindex]').forEach((c) => add(c, 2));
  board.querySelectorAll('button, .prediction-tag, .board-status').forEach((c) => add(c, 2));
  return out;
}

/** How much a box at this spot would hide, plus a heavy charge for any part of it off the board. */
function cost(box: Box, things: (Box & { weight: number })[], width: number, height: number) {
  let c = 0;
  for (const t of things) {
    const ox = Math.min(box.x + box.w, t.x + t.w) - Math.max(box.x, t.x);
    const oy = Math.min(box.y + box.h, t.y + t.h) - Math.max(box.y, t.y);
    // A label cut in half is as unreadable as one hidden whole, so any real overlap costs at least half.
    if (ox > 2 && oy > 2) c += t.weight * (0.5 + (ox * oy) / (2 * t.w * t.h));
  }
  const off = Math.max(0, -box.x) + Math.max(0, box.x + box.w - width) + Math.max(0, TOP - box.y) + Math.max(0, box.y + box.h - (height - EDGE));
  return c + off / 10;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(Math.max(lo, hi), v));

/**
 * The current feedback, drawn as a parchment slip pinned beside the place it concerns.
 * `anchors` maps the ids a note can point at to board coordinates; each region's board passes its own.
 *
 * The note tries a few spots around its anchor (above, below, then to either side), or along the top and foot
 * of the board when it has none, and takes the first one that hides the least of the board's labels and controls.
 * An anchor marked `below` prefers to open just under its point.
 */
export function BoardNote({ svgRef, anchors }: { svgRef: RefObject<SVGSVGElement>; anchors: Record<string, { x: number; y: number; below?: boolean }> }) {
  const { note, dismiss } = useContext(BoardNoteContext);
  const [pos, setPos] = useState<Placement | null>(null);
  const self = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const svg = svgRef.current;
    const board = (self.current?.offsetParent as HTMLElement | null) ?? svg?.parentElement ?? null;
    if (!svg || !board || !note) return;
    const place = () => {
      const el = self.current;
      if (!el) return;
      const area = board.getBoundingClientRect();
      const W = area.width;
      const H = area.height;
      const loc = note.at ? anchors[note.at] : undefined;
      // Measure the note at the width it will have once placed.
      const story = note.kind === 'story';
      const w = Math.min(loc ? (story ? 340 : 300) : story ? 460 : 420, W - 2 * EDGE);
      const prev = el.style.width;
      el.style.width = `${w}px`;
      const h = el.offsetHeight;
      el.style.width = prev;

      const things = obstacles(board, svg, el);
      // Each spot is [placement, penalty]: the spots beside the anchor come first, then the rest of the board,
      // charged for distance so the note only wanders off when nothing nearby is clear.
      const options: [Placement, number][] = [];
      const fitX = (x: number) => clamp(x, EDGE, W - w - EDGE);
      const fitY = (y: number) => clamp(y, TOP, H - FOOT - h);
      const grid = (visit: (x: number, y: number) => void) => {
        for (let y = TOP; y <= H - FOOT - h; y += 24) for (let x = EDGE; x <= W - w - EDGE; x += 24) visit(x, y);
      };

      if (loc) {
        const ctm = svg.getScreenCTM();
        if (!ctm) return;
        const pt = svg.createSVGPoint();
        pt.x = loc.x;
        pt.y = loc.y;
        const p = pt.matrixTransform(ctm);
        const ax = p.x - area.left;
        const ay = p.y - area.top;
        // The place the note talks about must stay in view.
        things.push({ x: ax - 22, y: ay - 22, w: 44, h: 44, weight: 3 });
        const above: Placement = { left: fitX(ax - w / 2), top: ay - 52 - h, side: 'above', arrow: 0 };
        const below: Placement = { left: fitX(ax - w / 2), top: fitY(ay + (loc.below ? 14 : 58)), side: 'below', arrow: 0 };
        const right: Placement = { left: ax + 44, top: fitY(ay - h / 2), side: 'right', arrow: 0 };
        const left: Placement = { left: ax - 44 - w, top: fitY(ay - h / 2), side: 'left', arrow: 0 };
        const downFirst = loc.below ?? ay < 230;
        [...(downFirst ? [below, above] : [above, below]), right, left].forEach((o, i) => {
          o.arrow = o.side === 'above' || o.side === 'below' ? clamp(ax - o.left, 18, w - 18) : clamp(ay - o.top, 18, h - 18);
          options.push([o, i * 0.25]);
        });
        grid((x, y) => {
          const gap = Math.hypot(Math.max(0, x - ax, ax - x - w), Math.max(0, y - ay, ay - y - h));
          options.push([{ left: x, top: y, side: 'free', arrow: 0 }, 1 + gap / 400]);
        });
      } else {
        const mid = (W - w) / 2;
        options.push([{ left: mid, top: 64, side: 'free', arrow: 0 }, 0]);
        grid((x, y) => options.push([{ left: x, top: y, side: 'free', arrow: 0 }, 0.5 + Math.hypot(x - mid, y - 64) / 300]));
      }
      let best = options[0][0];
      let bestCost = Infinity;
      for (const [o, penalty] of options) {
        const c = cost({ x: o.left, y: o.top, w, h }, things, W, H) + penalty;
        if (c < bestCost) [best, bestCost] = [o, c];
      }
      setPos(best);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(svg);
    return () => ro.disconnect();
  }, [note, svgRef, anchors]);

  if (!note) return null;
  const story = note.kind === 'story';
  const pointer = pos && pos.side !== 'free' ? { ['--arrow' as string]: `${pos.arrow}px` } : {};
  return (
    <div
      ref={self}
      key={note.key ?? (note.title ?? '') + (note.at ?? '')}
      className={`board-note tone-${note.tone} ${story ? 'story-note' : ''} ${pos ? `placed ${pos.side}` : 'floating'} ${note.at ? '' : 'wide'}`}
      style={pos ? { left: pos.left, top: pos.top, ...pointer } : undefined}
      role="status"
    >
      <NoteContent note={note} dismiss={dismiss} />
    </div>
  );
}

/** Title, body and close button: shared by the note on the board and the slip below it on phones. */
export function NoteContent({ note, dismiss }: { note: Feedback; dismiss: () => void }) {
  return (
    <>
      {note.kind !== 'story' && (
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
    </>
  );
}

/** On phones the board is too small to write on, so feedback is shown in a slip just below it instead. */
export function NoteSlip() {
  const { note, dismiss } = useContext(BoardNoteContext);
  if (!note) return null;
  return (
    <div key={note.key ?? (note.title ?? '') + (note.at ?? '')} className={`board-note note-slip tone-${note.tone}`} role="status">
      <NoteContent note={note} dismiss={dismiss} />
    </div>
  );
}
