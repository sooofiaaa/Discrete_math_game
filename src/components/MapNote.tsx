import { useContext, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { Icon } from '../art/icons';
import { BoardNoteContext } from './boardNote';

const NOTE_ICON = { info: 'hint', warn: 'objective', success: 'check' } as const;

/**
 * The current feedback, drawn as a parchment slip pinned beside the place it concerns.
 * `anchors` maps the ids a note can point at to board coordinates; each region's board passes its own.
 * A note opens above its anchor, or below it near the top of the board; an anchor marked `below` always opens
 * just under that point, for notes that would otherwise cover what they talk about.
 */
export function BoardNote({ svgRef, anchors }: { svgRef: RefObject<SVGSVGElement>; anchors: Record<string, { x: number; y: number; below?: boolean }> }) {
  const { note, dismiss } = useContext(BoardNoteContext);
  const [pos, setPos] = useState<{ x: number; y: number; below: boolean } | null>(null);
  const self = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg || !note) return;
    const place = () => {
      const rect = svg.getBoundingClientRect();
      if (!note.at || !anchors[note.at]) return setPos(null);
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const loc = anchors[note.at];
      const pt = svg.createSVGPoint();
      pt.x = loc.x;
      pt.y = loc.y;
      const p = pt.matrixTransform(ctm);
      const x = p.x - rect.left;
      const y = p.y - rect.top;
      const below = loc.below ?? y < 230;
      const top = loc.below ? y + 14 : below ? y + 58 : y - 52;
      // A note opening downwards stays clear of the status bar at the foot of the board.
      const room = rect.height - 70 - (self.current?.offsetHeight ?? 0);
      setPos({ x: Math.max(170, Math.min(rect.width - 170, x)), y: below ? Math.max(8, Math.min(room, top)) : top, below });
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(svg);
    return () => ro.disconnect();
  }, [note, svgRef, anchors]);

  if (!note) return null;
  const anchored = !!(note.at && pos);
  const story = note.kind === 'story';
  return (
    <div
      ref={self}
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
