import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../art/icons';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { useGame } from '../../game/store';
import { dihedral, parseDihedral } from '../../math/group';

/* ------------------------------------------------------------------ */
/* The square's moves                                                  */
/* ------------------------------------------------------------------ */

const D4 = dihedral(4);
/** The two moves the player has: a quarter turn clockwise, and a left–right flip. */
const TURN = 'r1';
const FLIP = 'm0';

export const MOVE_NAME: Record<string, string> = {
  r0: 'Rest',
  r1: 'Turn ¼',
  r2: 'Turn ½',
  r3: 'Turn ¾',
  m0: 'Flip ↔',
  m1: 'Flip ⟋',
  m2: 'Flip ↕',
  m3: 'Flip ⟍',
};
const MOVE_SPOKEN: Record<string, string> = {
  r0: 'rest, as the seal was set',
  r1: 'turned a quarter clockwise',
  r2: 'turned half way round',
  r3: 'turned three quarters clockwise',
  m0: 'flipped left to right',
  m1: 'flipped across the rising diagonal',
  m2: 'flipped top to bottom',
  m3: 'flipped across the falling diagonal',
};
const TURNS = ['r0', 'r1', 'r2', 'r3'];
const FLIPS = ['m0', 'm1', 'm2', 'm3'];
/** The fewest moves that visit all eight positions (a Hamiltonian path of the square's move graph). */
const FEWEST = 7;

/* ------------------------------------------------------------------ */
/* The board                                                           */
/* ------------------------------------------------------------------ */

const CX = 500,
  CY = 300;
const PHONE_VIEW = '110 -50 780 680';
/** Ledger slots, in the order positions are found: four down the left, four down the right. */
const SLOTS = [150, 265, 380, 495].map((y) => ({ x: 175, y })).concat([150, 265, 380, 495].map((y) => ({ x: 825, y })));

/** SVG transform for a position: turn k quarters after mirroring (Rᵏ∘Mᶠ). */
export const pose = (el: string) => {
  const [k, f] = parseDihedral(el);
  return `rotate(${90 * k}) scale(${f ? -1 : 1} 1)`;
};

/** The seal's carving: a sun and a moon in adjacent corners, so all eight positions look different. */
export function SealStone({ size = 180 }: { size?: number }) {
  const h = size / 2;
  return (
    <g>
      <rect x={-h} y={-h} width={size} height={size} rx={size * 0.03} fill="#d9cfe6" stroke="#5d5470" strokeWidth={size * 0.02} />
      <rect x={-h * 0.86} y={-h * 0.86} width={h * 1.72} height={h * 1.72} fill="none" stroke="#7b6f8c" strokeWidth={size * 0.008} />
      <g transform={`translate(${-h * 0.48} ${-h * 0.48})`}>
        {Array.from({ length: 8 }, (_, i) => (
          <line key={i} x1="0" y1={-h * 0.2} x2="0" y2={-h * 0.3} stroke="#a3772c" strokeWidth={size * 0.018} strokeLinecap="round" transform={`rotate(${i * 45})`} />
        ))}
        <circle r={h * 0.15} fill="#e2bf78" stroke="#a3772c" strokeWidth={size * 0.012} />
      </g>
      <g transform={`translate(${h * 0.48} ${-h * 0.48})`}>
        <path d={`M${h * 0.06} ${-h * 0.2} a${h * 0.2} ${h * 0.2} 0 1 0 ${h * 0.1} ${h * 0.38} a${h * 0.15} ${h * 0.15} 0 1 1 ${-h * 0.1} ${-h * 0.38}Z`} fill="#59466d" />
      </g>
      <circle r={h * 0.13} fill="none" stroke="#7b6f8c" strokeWidth={size * 0.01} />
      <path d={`M0 ${-h * 0.13} V${h * 0.55} M${-h * 0.25} ${h * 0.4} H${h * 0.25}`} stroke="#7b6f8c" strokeWidth={size * 0.01} />
    </g>
  );
}

function TempleWall() {
  return (
    <g>
      <rect x="-400" y="-300" width="1800" height="1240" fill="#cdbb90" />
      <rect x="-400" y="-300" width="1800" height="830" fill="#ddcfa9" />
      {Array.from({ length: 16 }, (_, r) => (
        <line key={r} x1="-400" x2="1400" y1={-280 + r * 50} y2={-280 + r * 50} stroke="#c8b88f" strokeWidth="1.2" />
      ))}
      {Array.from({ length: 16 }, (_, r) =>
        Array.from({ length: 19 }, (_, c) => <line key={`${r}-${c}`} x1={-400 + c * 100 + (r % 2) * 50} x2={-400 + c * 100 + (r % 2) * 50} y1={-280 + r * 50} y2={-230 + r * 50} stroke="#c8b88f" strokeWidth="1" />),
      )}
      <rect x="-400" y="530" width="1800" height="14" fill="#b3a074" />
      <rect x="-400" y="544" width="1800" height="400" fill="#c2ad7f" />
      {/* Columns framing the ledger niches */}
      {[60, 290, 710, 940].map((x) => (
        <g key={x}>
          <rect x={x - 16} y="40" width="32" height="490" fill="#ece3cf" />
          <rect x={x + 4} y="40" width="12" height="490" fill="#d0c5ad" />
          <rect x={x - 22} y="28" width="44" height="14" fill="#e3d8bf" />
          <rect x={x - 22} y="518" width="44" height="14" fill="#e3d8bf" />
        </g>
      ))}
      <rect x="40" y="10" width="920" height="22" fill="#e6dcc6" />
      <path d="M40 10 H960 L930 -10 H70Z" fill="#d6cbb3" />
    </g>
  );
}

function GateFrame() {
  return (
    <g>
      <rect x={CX - 150} y={CY - 160} width="300" height="320" fill="#e6dcc6" stroke="#b6a57c" strokeWidth="2" />
      <rect x={CX - 165} y={CY - 190} width="330" height="34" fill="#efe6d2" stroke="#b6a57c" strokeWidth="2" />
      <text x={CX} y={CY - 166} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="15" letterSpacing="4" fill="#7b6f8c">
        TEMPLE OF SYMMETRIA
      </text>
      <rect x={CX - 108} y={CY - 108} width="216" height="216" fill="#4a4258" stroke="#8e8370" strokeWidth="4" />
      {[-1, 1].map((sx) =>
        [-1, 1].map((sy) => <circle key={`${sx}${sy}`} cx={CX + sx * 128} cy={CY + sy * 128} r="5" fill="#c9bea6" stroke="#8e8370" />),
      )}
    </g>
  );
}

function Slot({ i, el, focus, missing }: { i: number; el?: string; focus: boolean; missing?: string }) {
  const { x, y } = SLOTS[i];
  const shown = el ?? missing;
  return (
    <g transform={`translate(${x} ${y})`} className={el && focus ? 'slot-focus' : undefined}>
      {focus && el && <rect x="-60" y="-50" width="120" height="112" rx="10" className="focus-place" />}
      <rect x="-46" y="-46" width="92" height="92" rx="4" fill={el ? '#4a4258' : 'rgba(74,66,88,.18)'} stroke={el ? '#8e8370' : '#9b8f78'} strokeWidth="2" strokeDasharray={el ? undefined : '6 5'} />
      {shown ? (
        <g transform={pose(shown)} opacity={el ? 1 : 0.35}>
          <SealStone size={80} />
        </g>
      ) : (
        <text y="10" textAnchor="middle" fontFamily="Cinzel" fontSize="28" fill="#9b8f78">
          ?
        </text>
      )}
      <text y="66" textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="13" fill={el ? '#2c241a' : '#8e8370'}>
        {el ? MOVE_NAME[el] : missing ? MOVE_NAME[missing] : `Position ${i + 1}`}
      </text>
    </g>
  );
}

interface BoardProps {
  current: string;
  found: string[];
  showLedger: boolean;
  /** Positions to show faintly in empty slots (the Scholar's reveal). */
  reveal: string[];
  /** Incremented on every move, with the move just made, to animate it. */
  lastMove: { n: number; move: string } | null;
}

function SealBoard({ current, found, showLedger, reveal, lastMove }: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const anim = useRef<SVGGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);

  // Play the last move: start from where the seal was and finish where it is.
  useLayoutEffect(() => {
    const g = anim.current;
    if (!lastMove || !g || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const from = lastMove.move === TURN ? 'rotate(-90deg)' : 'scaleX(-1)';
    const a = g.animate([{ transform: from }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,.7,.3,1)' });
    return () => a.cancel();
  }, [lastMove]);

  const anchors: Record<string, { x: number; y: number }> = { seal: { x: CX, y: CY - 40 } };
  found.forEach((el, i) => (anchors[el] = SLOTS[i]));

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The temple gate and its seal">
        <ArtDefs />
        <TempleWall />
        <GateFrame />
        {focused.has('seal') && <rect x={CX - 124} y={CY - 124} width="248" height="248" rx="10" className="focus-place" />}
        <g transform={`translate(${CX} ${CY})`}>
          <g ref={anim} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
            <g transform={pose(current)}>
              <SealStone size={190} />
            </g>
          </g>
        </g>
        {showLedger &&
          SLOTS.map((_, i) => {
            const missing = reveal.filter((x) => !found.includes(x));
            return <Slot key={i} i={i} el={found[i]} focus={!!found[i] && focused.has(found[i])} missing={i >= found.length ? missing[i - found.length] : undefined} />;
          })}
        <rect x="-500" y="-300" width="2000" height="1240" fill="url(#vignette)" pointerEvents="none" />
      </svg>
      <BoardNote svgRef={svgRef} anchors={anchors} />
      <p className="sr-only" aria-live="polite">
        {`The seal is ${MOVE_SPOKEN[current]}. ${found.length} of 8 positions recorded.`}
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The experiment                                                      */
/* ------------------------------------------------------------------ */

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const [current, setCurrent] = useState('r0');
  const [found, setFound] = useState<string[]>(['r0']);
  const [history, setHistory] = useState<{ move: string; before: string }[]>([]);
  const [moves, setMoves] = useState(0);
  const [lastMove, setLastMove] = useState<{ n: number; move: string } | null>(null);
  // The priests' riddle, after every position is found
  const [riddle, setRiddle] = useState<string | null>(null);
  const [riddleShown, setRiddleShown] = useState(false);
  const live = api.active && !api.done;

  const move = (m: string) => {
    if (!live) return;
    const next = D4.op(current, m);
    const isNew = !found.includes(next);
    const n = moves + 1;
    setHistory((h) => [...h, { move: m, before: current }]);
    setCurrent(next);
    setMoves(n);
    setLastMove({ n, move: m });
    const nowFound = isNew ? [...found, next] : found;
    if (isNew) setFound(nowFound);

    if (nowFound.length === 8) {
      if (n <= FEWEST) api.addBonus({ id: 'fewest', label: 'Bonus: every position in the fewest moves', knowledge: 15 });
      api.complete({});
      api.setFeedback({
        tone: 'success',
        at: 'seal',
        title: 'Every position recorded',
        body: (
          <>
            The seal fits its frame in exactly <b>8 ways</b>: four turns, counting Rest, and four flips. You needed {n} moves{n <= FEWEST ? ', the fewest possible.' : '.'}
          </>
        ),
      });
      return;
    }
    const prev = history[history.length - 1]?.move;
    if (isNew) {
      api.setFeedback({
        tone: 'info',
        at: next,
        title: `New position: ${MOVE_NAME[next]}`,
        body: `Recorded in the priests' ledger. ${nowFound.length} found.`,
      });
    } else {
      api.attempt();
      const twoFlips = m === FLIP && prev === FLIP;
      const fourTurns = m === TURN && next === 'r0';
      api.setFeedback({
        tone: 'warn',
        at: next,
        title: `Already in the ledger: ${MOVE_NAME[next]}`,
        body: twoFlips
          ? 'Flipping twice puts the seal back as it was: a flip undoes itself.'
          : fourTurns
            ? 'Four quarter turns bring the seal home: the same as resting.'
            : `Different moves can land on the same position. Try a ${m === TURN ? 'flip' : 'turn'} next.`,
      });
    }
  };

  const undo = () => {
    if (!live || !history.length) return;
    const last = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setCurrent(last.before);
    setLastMove(null);
  };

  useEffect(() => {
    if (api.phase === 'experiment' && live && moves === 0)
      api.setFeedback({
        tone: 'info',
        at: 'seal',
        title: 'Turn and flip the seal',
        body: 'Use the buttons below the gate. Every new position you reach is recorded in the ledger at the sides.',
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  // Keyboard: T turns, F flips, U undoes.
  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      const k = e.key.toLowerCase();
      if (k === 't') move(TURN);
      else if (k === 'f') move(FLIP);
      else if (k === 'u') undo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const inPlay = api.phase === 'experiment' || api.phase === 'discover';
  const riddleAnswer = D4.op(FLIP, TURN); // m1
  const otherOrder = D4.op(TURN, FLIP); // m3

  const side = api.side
    ? createPortal(
        <div>
          {api.done && (
            <section className="scholar">
              <h3>Optional: the priests' riddle</h3>
              <p className="lead">
                <b>{MOVE_NAME[FLIP]}</b>, then <b>{MOVE_NAME[TURN]}</b>. Which single move does the same?
              </p>
              {!riddleShown && (
                <>
                  {[otherOrder, riddleAnswer, 'r1'].sort().map((o) => (
                    <button key={o} className={`choice ${riddle === o ? 'sel' : ''}`} onClick={() => setRiddle(o)}>
                      {MOVE_NAME[o]}
                    </button>
                  ))}
                  <button
                    className="btn small ghost"
                    style={{ marginTop: 10 }}
                    disabled={!riddle}
                    onClick={() => {
                      setRiddleShown(true);
                      if (riddle === riddleAnswer) api.addBonus({ id: 'riddle', label: "Bonus: solved the priests' riddle", knowledge: 10 });
                    }}
                  >
                    Answer the riddle
                  </button>
                </>
              )}
              {riddleShown && (
                <p>
                  <b>{riddle === riddleAnswer ? 'The priests bow.' : 'Not quite.'}</b> It is <b>{MOVE_NAME[riddleAnswer]}</b>. In the other order, {MOVE_NAME[TURN]} then {MOVE_NAME[FLIP]}, you get{' '}
                  <b>{MOVE_NAME[otherOrder]}</b>: for symmetries, the order of moves matters.
                </p>
              )}
            </section>
          )}
          {state.levels['s1-seal'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have restored the gate before. Try to record every position in just {FEWEST} moves.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  return (
    <>
      <SealBoard current={current} found={found} showLedger={inPlay} reveal={api.revealed && !api.done ? [...TURNS, ...FLIPS] : []} lastMove={lastMove} />
      {inPlay && (
        <div className="board-status forest-panel seal-bar">
          <button className="btn small ghost" onClick={() => move(TURN)} disabled={!live} aria-keyshortcuts="T">
            <Icon name="restart" size={14} /> Turn ¼
          </button>
          <button className="btn small ghost" onClick={() => move(FLIP)} disabled={!live} aria-keyshortcuts="F">
            ↔ Flip
          </button>
          <button className="text-btn" onClick={undo} disabled={!live || !history.length} aria-keyshortcuts="U">
            <Icon name="undo" size={13} /> Undo
          </button>
          <span>
            <span className="wide-only">Positions </span>
            <b>{found.length}</b> / 8
          </span>
          <span>
            <span className="wide-only">Moves </span>
            <b>{moves}</b>
            <span className="phone-only"> moves</span>
          </span>
        </div>
      )}
      {side}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The challenge                                                       */
/* ------------------------------------------------------------------ */

export const seal: LevelConfig = {
  id: 's1-seal',
  story: [
    {
      text: 'The gate of Symmetria was sealed by a square stone, carved with the sun and the moon.',
      at: 'seal',
      focus: { vertices: ['seal'] },
    },
    {
      text: "When the Chaos passed, it burned the priests' ledger: the record of every way the seal may sit in its frame.",
    },
    {
      text: 'A square fits a square frame in more than one way. Turn it, flip it, and record every position. Only then will the gate open.',
      at: 'seal',
      focus: { vertices: ['seal'] },
    },
  ],
  objective: 'Find every position the square seal can take in its frame, using turns and flips.',
  predict: {
    kind: 'count',
    prompt: 'In how many different ways can the square seal sit in its square frame?',
    max: 12,
    unit: ['way', 'ways'],
    token: 'candle',
    correct: (n) => n === 8,
    explain: (
      <>
        The sun can be brought to any of the <b>4</b> corners, and in each the stone can face out plainly or mirrored: 4 × 2 = <b>8</b>.
      </>
    ),
  },
  hints: [
    'Turn the seal and watch the sun: it visits each corner in turn.',
    'Turns alone give only four positions. Flip the seal, then turn it again.',
    'From the start: turn three times, flip once, then turn three more times.',
  ],
  exam: {
    prompt: 'A stone shaped like an equilateral triangle sits in a triangular frame. In how many ways can it fit?',
    options: [
      { id: '3', text: '3: one for each corner at the top' },
      { id: '6', text: '6: three turns and three flips' },
      { id: '9', text: '9: three corners times three sides' },
    ],
    correct: '6',
    explain: (
      <>
        The top corner can go to any of 3 corners, and the stone can be mirrored or not: 3 × 2 = <b>6</b>. A regular shape with n corners always has 2n symmetries, n turns and n flips.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'Symmetries and how they combine',
    steps: [
      {
        text: (
          <>
            Each position is one <b>symmetry</b> of the square, a move that puts it back in its frame. There are <b>4 turns</b> (counting Rest) and <b>4 flips</b>: 8 in all.
          </>
        ),
        focus: { vertices: [...TURNS, ...FLIPS] },
      },
      {
        text: (
          <>
            Do one move, then another, and you always land on one of the 8: {MOVE_NAME[FLIP]} then {MOVE_NAME[TURN]} is {MOVE_NAME[D4.op(FLIP, TURN)]}. Combining moves never leaves the set. This is <b>closure</b>.
          </>
        ),
        focus: { vertices: [FLIP, TURN, D4.op(FLIP, TURN)] },
      },
      {
        text: (
          <>
            <b>Rest</b> is a move too. Before or after any other move, it changes nothing. It is the <b>identity</b>.
          </>
        ),
        focus: { vertices: ['r0'] },
      },
      {
        text: (
          <>
            Every move can be undone by another: Turn ¼ by Turn ¾, and each flip by itself. These 8 moves, combined one after another, form the <b>symmetry group of the square</b>, written D₄.
          </>
        ),
        focus: { vertices: ['r1', 'r3', ...FLIPS] },
      },
    ],
  }),
};
