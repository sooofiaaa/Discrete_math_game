import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { Cobbles } from './scenery';
import { useNarrow } from '../../components/useNarrow';
import { useGame } from '../../game/store';
import { cycles, inverse, order, type Perm } from '../../math/perm';
import { pressable } from '../pressable';

/* ------------------------------------------------------------------ */
/* The two figures of the dance                                        */
/* ------------------------------------------------------------------ */

/** The first figure, on the dance-master's card: (1 5 2 8)(3 6 7)(4). */
export const FIGURE_ONE: Perm = [5, 8, 6, 4, 2, 7, 3, 1];
/** The second figure, written in cycles: (1 2 3)(4 8)(5 7), with 6 standing still. */
export const FIGURE_TWO_CYCLES = [
  [1, 2, 3],
  [4, 8],
  [5, 7],
];
export const FIGURE_TWO: Perm = [2, 3, 1, 8, 7, 6, 5, 4];
const BACK_ONE = inverse(FIGURE_ONE);
const BACK_TWO = inverse(FIGURE_TWO);
/** How many rings the first figure has, counting the dancer who stays put. */
export const RINGS = cycles(FIGURE_ONE).length;
/** Times the first figure is danced before everyone is home. */
export const FIGURE_ORDER = order(FIGURE_ONE);

const N = 8;
const SPOTS = Array.from({ length: N }, (_, i) => i + 1);
export const cycleText = (cs: number[][]) => cs.map((c) => `(${c.join(' ')})`).join('');

/* ------------------------------------------------------------------ */
/* The board                                                           */
/* ------------------------------------------------------------------ */

const CX = 270;
const CY = 250;
const R = 150;
const spot = (s: number) => {
  const a = -Math.PI / 2 + ((s - 1) / N) * Math.PI * 2;
  return { x: CX + Math.cos(a) * R, y: CY + Math.sin(a) * R };
};
const RING_COLORS = ['#c0473a', '#3f6fa6', '#4f8a5b', '#8a5aa8', '#e0a83c', '#7d3128', '#2f6f73', '#9a6438'];
const DANCER_COLORS = ['#c0473a', '#e0a83c', '#4f8a5b', '#3f6fa6', '#8a5aa8', '#d98c3a', '#2f6f73', '#b5577f'];
const CARD_X = 520;
const COL = 52;
const CELL = 42;
const colX = (s: number) => CARD_X + 50 + (s - 1) * COL;
const CARD1_Y = 74;
const RINGS_Y = 246;
const CARD2_Y = 314;
const PHONE_VIEW = '96 50 900 480';

function Square() {
  return (
    <g>
      <rect x="-400" y="-300" width="1800" height="1240" fill="#c8b37a" />
      <Cobbles y={-300} fade={false} opacity={0.55} />
      <circle cx={CX} cy={CY} r={R + 64} fill="#b59b67" opacity="0.35" />
      <circle cx={CX} cy={CY} r={R + 52} fill="#d9c49a" stroke="#b59b67" strokeWidth="5" />
      <circle cx={CX} cy={CY} r={R + 40} fill="none" stroke="#c6ad7b" strokeWidth="1.5" strokeDasharray="3 6" />
      {Array.from({ length: 16 }, (_, i) => (
        <line key={i} x1={CX} y1={CY} x2={CX + Math.cos((i / 16) * Math.PI * 2) * (R + 40)} y2={CY + Math.sin((i / 16) * Math.PI * 2) * (R + 40)} stroke="#cdb684" strokeWidth="1" />
      ))}
      <circle cx={CX} cy={CY} r="16" fill="#9a6438" />
    </g>
  );
}

/** A chord with an arrowhead from spot a to spot b, or a small loop for a dancer who stays put. */
function Step({ a, b, color, faint }: { a: number; b: number; color: string; faint?: boolean }) {
  const p = spot(a);
  if (a === b) {
    const ox = (p.x - CX) * 0.22;
    const oy = (p.y - CY) * 0.22;
    return <circle cx={p.x + ox} cy={p.y + oy} r="18" fill="none" stroke={color} strokeWidth="3" opacity={faint ? 0.35 : 0.9} strokeDasharray={faint ? '5 5' : undefined} />;
  }
  const q = spot(b);
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  // Bend each chord a little to the left, so a ring's two directions never overlap.
  const mx = (p.x + q.x) / 2 - uy * 18;
  const my = (p.y + q.y) / 2 + ux * 18;
  return (
    <path
      d={`M${p.x + ux * 26} ${p.y + uy * 26} Q ${mx} ${my} ${q.x - ux * 30} ${q.y - uy * 30}`}
      fill="none"
      stroke={color}
      strokeWidth="3.5"
      opacity={faint ? 0.35 : 0.9}
      strokeDasharray={faint ? '7 6' : undefined}
      markerEnd={`url(#dance-head-${color.slice(1)})`}
    />
  );
}

function Dancer({ d, at, focus }: { d: number; at: number; focus: boolean }) {
  const p = spot(at);
  return (
    <g style={{ transform: `translate(${p.x}px, ${p.y}px)`, transition: 'transform 0.9s cubic-bezier(.4,0,.3,1)' }} pointerEvents="none">
      {focus && <circle r="34" className="focus-place" />}
      <path d="M-13 12 L0 -14 L13 12Z" fill={DANCER_COLORS[d - 1]} stroke="#3e3022" strokeWidth="1" />
      <circle cy="-18" r="7" fill="#e8c9a0" stroke="#3e3022" strokeWidth="1" />
      <circle cy="3" r="9" fill="#f6eedc" stroke="#3e3022" strokeWidth="0.8" />
      <text y="7.5" textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="12" fill="#3e3022">
        {d}
      </text>
    </g>
  );
}

function Bracket({ x0, x1, top, bottom }: { x0: number; x1: number; top: number; bottom: number }) {
  return (
    <>
      <path d={`M${x0 + 10} ${top} q-10 0 -10 10 v${bottom - top - 20} q0 10 10 10`} fill="none" stroke="#3e3022" strokeWidth="2.2" />
      <path d={`M${x1 - 10} ${top} q10 0 10 10 v${bottom - top - 20} q0 10 -10 10`} fill="none" stroke="#3e3022" strokeWidth="2.2" />
    </>
  );
}

interface BoardProps {
  rings: number[][];
  open: number[];
  at: number[];
  showRings: boolean;
  revealRings: boolean;
  guide: number | null;
  two: (number | null)[] | null;
  active: number | null;
  missed: string | null;
  revealTwo: boolean;
  onSpot: (s: number) => void;
  onCell: (s: number) => void;
}

function DanceBoard({ rings, open, at, showRings, revealRings, guide, two, active, missed, revealTwo, onSpot, onCell }: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const anchors: Record<string, { x: number; y: number; below?: boolean }> = {
    square: { x: CX, y: CY - R - 30 },
    // Under the rings row, in the room the second card takes later, so the opening note leaves the spots in view.
    start: narrow ? { x: CX, y: CY - R - 30 } : { x: CARD_X + 230, y: RINGS_Y + 34, below: true },
    card1: { x: CARD_X + 230, y: CARD1_Y },
    rings: { x: CARD_X + 230, y: RINGS_Y - 18 },
    card2: { x: CARD_X + 230, y: CARD2_Y },
  };
  SPOTS.forEach((s) => {
    const p = spot(s);
    anchors[`s${s}`] = { x: p.x, y: p.y - 30 };
    anchors[`c${s}`] = { x: colX(s), y: CARD2_Y + 92 };
  });
  const ringOf = (s: number) => rings.findIndex((r) => r.includes(s));

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The Dancers' Square and the dance-master's cards">
        <ArtDefs />
        <defs>
          {RING_COLORS.map((c) => (
            <marker key={c} id={`dance-head-${c.slice(1)}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10Z" fill={c} />
            </marker>
          ))}
        </defs>
        <Square />
        {focused.has('square') && <circle cx={CX} cy={CY} r={R + 58} className="focus-place" />}

        {/* The rings found so far, the one being traced, and (for the Scholar) the rest, faintly */}
        {showRings && rings.map((r, i) => r.map((s, k) => <Step key={`${i}-${s}`} a={s} b={r[(k + 1) % r.length]} color={RING_COLORS[i % RING_COLORS.length]} />))}
        {showRings && open.slice(0, -1).map((s, k) => <Step key={`o${s}`} a={s} b={open[k + 1]} color={RING_COLORS[rings.length % RING_COLORS.length]} />)}
        {revealRings && SPOTS.filter((s) => ringOf(s) < 0 && !open.includes(s)).map((s) => <Step key={`f${s}`} a={s} b={FIGURE_ONE[s - 1]} color="#6b5a3c" faint />)}

        {SPOTS.map((s) => {
          const p = spot(s);
          const ri = ringOf(s);
          const inOpen = open.includes(s);
          const ring = ri >= 0 ? RING_COLORS[ri % RING_COLORS.length] : inOpen ? RING_COLORS[rings.length % RING_COLORS.length] : '#b59b67';
          return (
            <g key={s} {...pressable(`Spot ${s}${ri >= 0 ? ', in a ring' : inOpen ? ', in the ring being traced' : ''}`, () => onSpot(s))}>
              {focused.has(`s${s}`) && <circle cx={p.x} cy={p.y} r="38" className="focus-place" />}
              <circle cx={p.x} cy={p.y} r="28" fill="#efe2c2" stroke={ring} strokeWidth={ri >= 0 || inOpen ? 5 : 2.5} />
              <text x={p.x + (p.x - CX) * 0.3} y={p.y + (p.y - CY) * 0.3 + 5} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="15" fill="#7a6648">
                {s}
              </text>
            </g>
          );
        })}
        {SPOTS.map((d) => (
          <Dancer key={d} d={d} at={at[d - 1]} focus={focused.has(`d${d}`)} />
        ))}

        {/* The dance-master's card for the first figure */}
        <g>
          {focused.has('card1') && <rect x={CARD_X - 10} y={CARD1_Y - 10} width="480" height="160" rx="14" className="focus-place" />}
          <rect x={CARD_X} y={CARD1_Y} width="460" height="140" rx="8" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="2" />
          <text x={CARD_X + 230} y={CARD1_Y + 26} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="16" fill="#7a6648">
            First figure
          </text>
          <Bracket x0={CARD_X + 18} x1={CARD_X + 442} top={CARD1_Y + 40} bottom={CARD1_Y + 128} />
          {SPOTS.map((s) => (
            <g key={s}>
              {guide === s && <rect x={colX(s) - 22} y={CARD1_Y + 38} width="44" height="92" rx="8" fill="#fff3d6" stroke="#c69b52" strokeWidth="3" />}
              <text x={colX(s)} y={CARD1_Y + 70} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="21" fill="#3e3022">
                {s}
              </text>
              <text x={colX(s)} y={CARD1_Y + 114} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="21" fill="#3e3022">
                {FIGURE_ONE[s - 1]}
              </text>
            </g>
          ))}
        </g>

        {/* The rings written in cycle notation */}
        {showRings && (
          <g>
            {focused.has('rings') && <rect x={CARD_X - 10} y={RINGS_Y - 40} width="480" height="58" rx="12" className="focus-place" />}
            <text x={CARD_X} y={RINGS_Y} fontFamily="Cinzel" fontWeight="700" fontSize="15" fill="#5a4a30">
              Rings:
            </text>
            <text x={CARD_X + 70} y={RINGS_Y} fontFamily="Cinzel" fontWeight="700" fontSize="22" fill="#3e3022">
              {rings.map((r, i) => (
                <tspan key={i} fill={RING_COLORS[i % RING_COLORS.length]}>
                  ({r.join(' ')})
                </tspan>
              ))}
              {open.length > 0 && <tspan fill={RING_COLORS[rings.length % RING_COLORS.length]}>({open.join(' ')} …</tspan>}
              {!rings.length && !open.length && <tspan fill="#a99c80">none yet</tspan>}
            </text>
          </g>
        )}

        {/* The second figure: given in cycles, to be written in two lines */}
        {two && (
          <g>
            {focused.has('card2') && <rect x={CARD_X - 10} y={CARD2_Y - 10} width="480" height="190" rx="14" className="focus-place" />}
            <rect x={CARD_X} y={CARD2_Y} width="460" height="170" rx="8" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="2" />
            <text x={CARD_X + 230} y={CARD2_Y + 28} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="16" fill="#7a6648">
              Second figure:{' '}
              <tspan fontSize="20" fill="#3e3022">
                {cycleText(FIGURE_TWO_CYCLES)}
              </tspan>
            </text>
            <Bracket x0={CARD_X + 18} x1={CARD_X + 442} top={CARD2_Y + 46} bottom={CARD2_Y + 158} />
            {SPOTS.map((s) => {
              const v = two[s - 1];
              const on = active === s;
              const miss = missed?.split('#')[0] === String(s);
              return (
                <g key={s}>
                  <text x={colX(s)} y={CARD2_Y + 76} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="21" fill="#3e3022">
                    {s}
                  </text>
                  <g {...pressable(`Second figure, spot ${s} goes to: ${v ?? (on ? 'enter the spot' : 'not written yet')}`, () => onCell(s))}>
                    <rect
                      key={miss ? missed! : 'cell'}
                      className={miss ? 'cell-miss' : undefined}
                      x={colX(s) - CELL / 2}
                      y={CARD2_Y + 96}
                      width={CELL}
                      height={CELL}
                      rx="6"
                      fill={v ? '#fbf6ea' : on ? '#fff3d6' : 'rgba(74,66,88,.08)'}
                      stroke={on ? '#c69b52' : '#cbbd9c'}
                      strokeWidth={on ? 4 : 1.5}
                    />
                    <text x={colX(s)} y={CARD2_Y + 125} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize={v ? 22 : 18} fill={v ? '#3e3022' : on ? '#7a5a1c' : '#a99c80'} opacity={!v && revealTwo ? 0.45 : 1}>
                      {v ?? (revealTwo ? FIGURE_TWO[s - 1] : '?')}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>
        )}
        <rect x="-500" y="-300" width="2000" height="1240" fill="url(#vignette)" pointerEvents="none" />
      </svg>
      <BoardNote svgRef={svgRef} anchors={anchors} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The experiment                                                      */
/* ------------------------------------------------------------------ */

type Stage = 'rings' | 'dance' | 'dancing' | 'two' | 'done';

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const [stage, setStage] = useState<Stage>('rings');
  const [rings, setRings] = useState<number[][]>([]);
  const [open, setOpen] = useState<number[]>([]);
  const [at, setAt] = useState<number[]>(SPOTS);
  const [two, setTwo] = useState<(number | null)[]>(SPOTS.map(() => null));
  const [active, setActive] = useState<number | null>(null);
  const [missed, setMissed] = useState<{ s: number; n: number } | null>(null);
  const [slips, setSlips] = useState(0);
  const [riddle, setRiddle] = useState<number | null>(null);
  const [riddleShown, setRiddleShown] = useState(false);
  const timers = useRef<number[]>([]);
  const live = api.active && !api.done;
  const inPlay = api.phase === 'experiment' || api.phase === 'discover';
  const discover = api.phase === 'discover';

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (api.phase === 'experiment' && live && stage === 'rings' && !rings.length && !open.length)
      api.setFeedback({
        tone: 'info',
        at: 'start',
        title: 'Trace the rings of the first figure',
        body: 'Press any spot to start a ring. Then press the spot its dancer moves to, as the card says, and keep going until the ring comes back to where it started.',
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const slip = (at: string, title: string, body: string) => {
    api.attempt();
    setSlips((n) => n + 1);
    api.setFeedback({ tone: 'warn', at, title, body });
  };

  const onSpot = (s: number) => {
    if (!live || stage !== 'rings') return;
    const inRing = rings.find((r) => r.includes(s));
    if (!open.length) {
      if (inRing) return api.setFeedback({ tone: 'info', at: `s${s}`, title: `Spot ${s} is already in a ring`, body: `It belongs to (${inRing.join(' ')}). Start a new ring at a spot with no colour yet.` });
      setOpen([s]);
      return api.setFeedback({ tone: 'info', at: 'card1', title: `A ring starts at ${s}`, body: `The card says the dancer at ${s} moves to ${FIGURE_ONE[s - 1]}. Press that spot${FIGURE_ONE[s - 1] === s ? ' again' : ''}.` });
    }
    const last = open[open.length - 1];
    const want = FIGURE_ONE[last - 1];
    if (s !== want) {
      if (s === BACK_ONE[last - 1]) return slip(`s${s}`, `Not spot ${s}`, `The dancer at ${s} moves to ${last}: that is the arrow coming in. Follow the one going out of ${last}.`);
      if (inRing) return slip(`s${s}`, `Not spot ${s}`, `Spot ${s} is already in another ring. Rings never share a dancer. Read the card under ${last}.`);
      return slip(`s${s}`, `Not spot ${s}`, `Under ${last}, the card says ${want}. Each step follows the card.`);
    }
    if (s === open[0]) {
      const next = [...rings, open];
      setRings(next);
      setOpen([]);
      const left = SPOTS.filter((x) => !next.some((r) => r.includes(x)));
      if (!left.length) {
        setStage('dance');
        return api.setFeedback({
          tone: 'success',
          at: 'rings',
          title: 'Every dancer is in a ring',
          body: (
            <>
              The first figure is <b>{cycleText(next)}</b>. Dance it, and watch each ring turn on its own.
            </>
          ),
        });
      }
      return api.setFeedback({
        tone: 'success',
        at: 'rings',
        title: `Ring closed: (${open.join(' ')})`,
        body:
          open.length === 1
            ? `The dancer at ${s} stays put: a ring of one. Now start a ring at a spot with no colour yet.`
            : `Each dancer moves to the next spot in the ring, and the last back to the first. ${left.length} spots still have no ring.`,
      });
    }
    if (open.includes(s)) return;
    setOpen([...open, s]);
    api.setFeedback(null);
  };

  const cancelRing = () => {
    setOpen([]);
    api.setFeedback(null);
  };

  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

  const dance = () => {
    if (!live || stage !== 'dance') return;
    setStage('dancing');
    // Dancer d moves to the spot the card sends it to.
    setAt(SPOTS.map((d) => FIGURE_ONE[d - 1]));
    api.setFeedback(null);
    later(1500, () => setAt(SPOTS));
    later(2600, () => {
      setStage('two');
      setActive(1);
      api.setFeedback({
        tone: 'info',
        at: 'card2',
        title: 'Now the other way round',
        body: 'The second figure is written in cycles. Write its two-line card: under each spot, the spot its dancer moves to.',
      });
    });
  };

  const nextEmpty = (from: number, w: (number | null)[]) => {
    for (let k = 1; k <= N; k++) {
      const s = ((from - 1 + k) % N) + 1;
      if (!w[s - 1]) return s;
    }
    return null;
  };

  const answer = (v: number) => {
    if (!live || stage !== 'two' || !active) return;
    const s = active;
    const right = FIGURE_TWO[s - 1];
    if (v !== right) {
      setMissed({ s, n: (missed?.n ?? 0) + 1 });
      const cyc = FIGURE_TWO_CYCLES.find((c) => c.includes(s));
      const at = `c${s}`;
      if (!cyc) return slip(at, `Not spot ${v}`, `${s} is in no bracket, so its dancer stays put. Cycle notation leaves out the dancers who do not move.`);
      if (v === BACK_TWO[s - 1]) return slip(at, `Not spot ${v}`, `In (${cyc.join(' ')}), ${v} comes before ${s}: the dancer at ${v} moves to ${s}. Read the bracket left to right.`);
      if (s === cyc[cyc.length - 1]) return slip(at, `Not spot ${v}`, `${s} is the last in (${cyc.join(' ')}), so its dancer goes back to the first: ${cyc[0]}.`);
      return slip(at, `Not spot ${v}`, `Find ${s} in the brackets: its dancer moves to the number after it.`);
    }
    const w = two.map((x, i) => (i === s - 1 ? v : x));
    setTwo(w);
    setMissed(null);
    const next = nextEmpty(s, w);
    setActive(next);
    if (next) return api.setFeedback(null);
    setStage('done');
    if (!slips) api.addBonus({ id: 'no-slips', label: 'Bonus: both figures without a slip', knowledge: 12 });
    api.complete({});
    api.setFeedback({
      tone: 'success',
      at: 'card2',
      title: 'Both figures are written',
      body: <>Two lines and cycles say the same thing. Dancer 6 was in no bracket: it stays put, so the card says 6 under 6.</>,
    });
  };

  const move = (d: number) => setActive((a) => (((a ?? 1) - 1 + d + N) % N) + 1);
  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (stage === 'rings' && e.key === 'Escape') cancelRing();
      if (stage === 'dance' && e.key === 'Enter') dance();
      if (stage !== 'two' || !active) return;
      if (/^[1-8]$/.test(e.key)) {
        e.preventDefault();
        answer(Number(e.key));
      } else if (e.key === 'ArrowLeft') (e.preventDefault(), move(-1));
      else if (e.key === 'ArrowRight') (e.preventDefault(), move(1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const onCell = (s: number) => {
    if (!live || stage !== 'two' || two[s - 1]) return;
    setActive(s);
  };

  const side = api.side
    ? createPortal(
        <div>
          {api.done && (
            <section className="scholar">
              <h3>Optional: the dance-master's riddle</h3>
              <p className="lead">The first figure, {cycleText(cycles(FIGURE_ONE).filter((c) => c.length > 1))}, is danced again and again. After how many figures is every dancer back on their own spot?</p>
              {!riddleShown && (
                <>
                  {[7, 8, 12].map((o) => (
                    <button key={o} className={`choice ${riddle === o ? 'sel' : ''}`} onClick={() => setRiddle(o)}>
                      {o} figures
                    </button>
                  ))}
                  <button
                    className="btn small ghost"
                    style={{ marginTop: 10 }}
                    disabled={!riddle}
                    onClick={() => {
                      setRiddleShown(true);
                      if (riddle === FIGURE_ORDER) api.addBonus({ id: 'riddle', label: "Bonus: solved the dance-master's riddle", knowledge: 10 });
                    }}
                  >
                    Answer the riddle
                  </button>
                </>
              )}
              {riddleShown && (
                <p>
                  <b>{riddle === FIGURE_ORDER ? 'The dance-master bows.' : 'Not quite.'}</b> The ring of four is home every 4 figures and the ring of three every 3. All are home together after lcm(4, 3) = <b>{FIGURE_ORDER}</b> figures.
                  Cycle notation shows the ring lengths at a glance.
                </p>
              )}
            </section>
          )}
          {state.levels['p3-dance'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have danced here before. Try both figures without a single slip.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  const shownRings = discover ? cycles(FIGURE_ONE) : rings;
  const left = SPOTS.filter((x) => !rings.some((r) => r.includes(x))).length;

  return (
    <>
      <DanceBoard
        rings={shownRings}
        open={discover ? [] : open}
        at={at}
        showRings={inPlay}
        revealRings={api.revealed && !api.done && stage === 'rings'}
        guide={live && stage === 'rings' && open.length ? open[open.length - 1] : null}
        two={inPlay && (stage === 'two' || stage === 'done' || discover) ? (discover ? FIGURE_TWO : two) : null}
        active={live && stage === 'two' ? active : null}
        missed={missed ? `${missed.s}#${missed.n}` : null}
        revealTwo={api.revealed && !api.done && stage === 'two'}
        onSpot={onSpot}
        onCell={onCell}
      />
      {inPlay && (
        <div className="board-status forest-panel seal-bar">
          {live && stage === 'two' && active ? (
            <span className="altar-pad" role="group" aria-label={`Where does the dancer at spot ${active} move?`}>
              <b>{active} →</b>
              {SPOTS.map((v) => (
                <button key={v} className="pad-key" onClick={() => answer(v)}>
                  {v}
                </button>
              ))}
              <button className="text-btn" aria-label="Stop writing this square" onClick={() => setActive(null)}>
                ✕
              </button>
            </span>
          ) : live && stage === 'dance' ? (
            <button className="btn small ghost" onClick={dance}>
              Dance the figure
            </button>
          ) : live && stage === 'rings' ? (
            <>
              <span>
                <span className="wide-only">Rings </span>
                <b>{rings.length}</b>
                <span className="phone-only"> rings</span>
              </span>
              <span>
                <b>{N - left}</b> / {N}
                <span className="wide-only"> dancers placed</span>
              </span>
              {open.length > 0 && (
                <button className="text-btn" onClick={cancelRing} aria-keyshortcuts="Escape">
                  Start this ring again
                </button>
              )}
            </>
          ) : (
            <span>
              <b>{stage === 'dancing' ? 'The dancers turn…' : "The dance-master's cards"}</b>
            </span>
          )}
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {`Rings so far: ${rings.length ? cycleText(rings) : 'none'}${open.length ? `, tracing (${open.join(' ')}` : ''}.`}
      </p>
      {side}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The challenge                                                       */
/* ------------------------------------------------------------------ */

export const dance: LevelConfig = {
  id: 'p3-dance',
  story: [
    {
      text: "Eight dancers stand on the eight spots of the Dancers' Square, each on the spot of their own number.",
      at: 'square',
      focus: { vertices: ['square'] },
    },
    {
      text: "The dance-master's card says where each dancer moves in the first figure. But a card of two lines hides how the dance looks: in rings, each turning on its own.",
      at: 'card1',
      focus: { vertices: ['card1'] },
    },
    {
      text: 'Trace the rings of the first figure. Then the dance-master will show you a second figure, written the other way.',
      at: 'square',
    },
  ],
  objective: 'Trace the first figure as rings of dancers, then write the second figure, given in rings, as a two-line card.',
  predict: {
    kind: 'count',
    prompt: 'Follow the card from dancer to dancer. Into how many separate rings does the first figure split? A dancer who stays put counts as a ring of one.',
    max: 8,
    unit: ['ring', 'rings'],
    token: 'candle',
    correct: (n) => n === RINGS,
    explain: (
      <>
        <b>Three</b>: 1 → 5 → 2 → 8 → 1, then 3 → 6 → 7 → 3, and dancer 4, who stays put.
      </>
    ),
  },
  hints: [
    'Start at spot 1. The card says 1 goes to 5, so press 5. Under 5 the card says 2: press 2. Keep going until you come back to 1.',
    'The rings are (1 5 2 8), (3 6 7) and (4). For dancer 4, press spot 4 twice: it goes to itself.',
    'For the second figure, each number goes to the one after it in its bracket, the last back to the first, and 6 stays put: 2 3 1 8 7 6 5 4.',
  ],
  exam: {
    prompt: 'Which is the cycle notation of the permutation 1 2 3 4 5 over 3 4 1 5 2?',
    options: [
      { id: 'right', text: '(1 3)(2 4 5)' },
      { id: 'back', text: '(1 3)(2 5 4)' },
      { id: 'one', text: '(1 3 4 5 2)' },
    ],
    correct: 'right',
    explain: <>1 goes to 3 and 3 back to 1: (1 3). Then 2 goes to 4, 4 to 5, and 5 back to 2: (2 4 5). (2 5 4) runs the same ring backwards, which is the inverse.</>,
  },
  Experiment,
  discover: () => ({
    title: 'Cycle notation',
    steps: [
      {
        text: (
          <>
            Follow the card from 1: 1 → 5 → 2 → 8 → 1. A ring like this is a <b>cycle</b>, written <b>(1 5 2 8)</b>: each number goes to the next, and the last goes back to the first.
          </>
        ),
        focus: { vertices: ['s1', 's5', 's2', 's8', 'rings'] },
      },
      {
        text: (
          <>
            The whole figure is <b>(1 5 2 8)(3 6 7)(4)</b>. No dancer is in two rings: the cycles are <b>disjoint</b>. Every permutation splits into disjoint cycles, in exactly one way.
          </>
        ),
        focus: { vertices: ['square', 'rings'] },
      },
      {
        text: <>A cycle of one, like (4), changes nothing, so it is usually left out: (1 5 2 8)(3 6 7). That is why 6 was missing from the second figure: it stayed put.</>,
        focus: { vertices: ['s4', 'card2'] },
      },
      {
        text: <>(5 2 8 1) is the same cycle as (1 5 2 8), just started elsewhere. And disjoint cycles can be written in any order: they move different dancers, so they never get in each other's way.</>,
        focus: { vertices: ['rings'] },
      },
    ],
  }),
};
