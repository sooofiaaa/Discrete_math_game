import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { useGame } from '../../game/store';
import { inverseOf, mul } from '../../math/ring';
import { pressable } from '../pressable';

/* ------------------------------------------------------------------ */
/* The field of four                                                   */
/* ------------------------------------------------------------------ */

/** The elements 0, 1, α, α + 1, numbered 0 to 3 so that adding is flipping bits (xor). */
export const NAMES = ['0', '1', 'α', 'α+1'];
const ALPHA = 2;
const BETA = 3;
export const add4 = (x: number, y: number) => x ^ y;

/** The cells the player fills: α × α, α × (α + 1) (and its mirror), (α + 1) × (α + 1). */
export type Guess = [number, number, number];
export const SOLUTION: Guess = [BETA, 1, ALPHA];

/** The whole multiplication table a guess makes. Rows 0 and 1 are fixed. */
export const table = ([aa, ab, bb]: Guess) => [
  [0, 0, 0, 0],
  [0, 1, ALPHA, BETA],
  [0, ALPHA, aa, ab],
  [0, BETA, ab, bb],
];

export type Flaw = { kind: 'zero'; x: number; y: number } | { kind: 'inverse'; x: number } | { kind: 'spread'; x: number; y: number; z: number } | { kind: 'assoc'; x: number; y: number; z: number };

/** The first field axiom a guess breaks, or null if the table makes a field. */
export const flaw = (g: Guess): Flaw | null => {
  const m = table(g);
  for (const x of [ALPHA, BETA]) for (const y of [ALPHA, BETA]) if (m[x][y] === 0) return { kind: 'zero', x, y };
  for (const x of [ALPHA, BETA]) if (!m[x].includes(1)) return { kind: 'inverse', x };
  for (const x of [ALPHA, BETA])
    for (const [y, z] of [
      [ALPHA, 1],
      [BETA, 1],
      [ALPHA, BETA],
    ])
      if (m[x][add4(y, z)] !== add4(m[x][y], m[x][z])) return { kind: 'spread', x, y, z };
  for (let x = 1; x < 4; x++) for (let y = 1; y < 4; y++) for (let z = 1; z < 4; z++) if (m[m[x][y]][z] !== m[x][m[y][z]]) return { kind: 'assoc', x, y, z };
  return null;
};

/** In the clock of four, the non-zero elements that have an inverse: the prediction. */
export const Z4_UNITS = [1, 2, 3].filter((x) => inverseOf(x, 4) !== null);

/* ------------------------------------------------------------------ */
/* The board                                                           */
/* ------------------------------------------------------------------ */

const PARCH_INK = '#3e3022';
const GOLD = '#c69b52';
const CELL = 52;
const T_Y = 196;
const Z4_X = 40;
const ADD_X = 370;
const MUL_X = 700;
const READ_Y = 548;
const SPIRE_X = (i: number) => 230 + i * 180;
const PHONE_VIEW = '20 10 960 610';

const cellXY = (tx: number, r: number, c: number) => ({ x: tx + CELL * (c + 1), y: T_Y + CELL * (r + 1) });

function Meadow() {
  return (
    <g>
      <defs>
        <linearGradient id="fs-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d6e0ea" />
          <stop offset="1" stopColor="#aebfb0" />
        </linearGradient>
      </defs>
      <rect x="-400" y="-300" width="1800" height="1240" fill="url(#fs-sky)" />
      <path d="M-400 150 Q 300 128 500 138 Q 760 126 1400 150 V 940 H -400Z" fill="#a4b8a2" />
    </g>
  );
}

function Spires({ risen, focus }: { risen: boolean; focus: boolean }) {
  return (
    <g>
      {focus && <rect x={SPIRE_X(0) - 70} y={6} width={SPIRE_X(3) - SPIRE_X(0) + 140} height={168} rx="14" className="focus-place" />}
      {NAMES.map((n, i) => {
        const x = SPIRE_X(i);
        const h = risen ? 96 : 52;
        const top = 128 - h;
        const c = risen ? '#c9d6e6' : '#9aa4ae';
        return (
          <g key={n} aria-hidden="true">
            {risen && <ellipse cx={x} cy={top + 40} rx="46" ry="70" fill="url(#crystal-glow)" className="anim-shimmer" />}
            <path d={`M${x - 22} 128 L${x - 16} ${top + 16} L${x} ${top - 14} L${x + 16} ${top + 16} L${x + 22} 128Z`} fill={c} stroke="#6f7f90" strokeWidth="2" />
            {[0, 1].map((b) => {
              const on = (i >> (1 - b)) & 1;
              return <circle key={b} cx={x - 8 + b * 16} cy={top + 34} r="6" fill={on ? '#f6d77a' : '#4c5664'} stroke="#3a4350" strokeWidth="1.5" />;
            })}
            <rect x={x - 34} y={136} width="68" height="28" rx="6" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="1.5" />
            <text x={x} y={156} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="18" fill={PARCH_INK}>
              {n}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function Table({ x, title, labels, cell, focus, children }: { x: number; title: string; labels: string[]; cell: (r: number, c: number) => React.ReactNode; focus: boolean; children?: React.ReactNode }) {
  return (
    <g>
      {focus && <rect x={x - 12} y={T_Y - 40} width={CELL * 5 + 24} height={CELL * 5 + 52} rx="14" className="focus-place" />}
      <text x={x + (CELL * 5) / 2} y={T_Y - 12} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="16" fill={PARCH_INK}>
        {title}
      </text>
      <rect x={x} y={T_Y} width={CELL * 5} height={CELL * 5} rx="8" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="2" />
      {labels.map((l, i) => (
        <g key={i}>
          <text x={x + CELL * (i + 1) + CELL / 2} y={T_Y + 33} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="17" fill="#7a6648">
            {l}
          </text>
          <text x={x + CELL / 2} y={T_Y + CELL * (i + 1) + 33} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="17" fill="#7a6648">
            {l}
          </text>
        </g>
      ))}
      <path d={`M${x + CELL} ${T_Y + 8} V${T_Y + CELL * 5 - 8} M${x + 8} ${T_Y + CELL} H${x + CELL * 5 - 8}`} stroke="#cbb88f" strokeWidth="1.5" />
      {labels.map((_, r) => labels.map((__, c) => <g key={`${r}-${c}`}>{cell(r, c)}</g>))}
      {children}
    </g>
  );
}

function CellText({ x, y, text, fill = PARCH_INK }: { x: number; y: number; text: string; fill?: string }) {
  return (
    <text x={x + CELL / 2} y={y + 33} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize={text.length > 2 ? 16 : 19} fill={fill}>
      {text}
    </text>
  );
}

const SLOT: Record<string, number> = { '2-2': 0, '2-3': 1, '3-2': 1, '3-3': 2 };
const SLOT_ID = ['aa', 'ab', 'bb'];

interface BoardProps {
  guess: (number | null)[];
  risen: boolean;
  bad: string | null;
  miss: string | null;
  reveal: boolean;
  reading: string;
  onCell: (slot: number) => void;
}

function SpireBoard(p: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const anchors: Record<string, { x: number; y: number }> = {
    spires: { x: 500, y: 20 },
    z4: { x: Z4_X + CELL * 2.5, y: T_Y - 30 },
    add: { x: ADD_X + CELL * 2.5, y: T_Y - 30 },
    mul: { x: MUL_X + CELL * 2.5, y: T_Y - 30 },
    reading: { x: 500, y: READ_Y },
  };
  SLOT_ID.forEach((id, i) => {
    const [r, c] = [
      [2, 2],
      [2, 3],
      [3, 3],
    ][i];
    const q = cellXY(MUL_X, r, c);
    anchors[`cell-${id}`] = { x: q.x + CELL / 2, y: q.y };
  });

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The four spires and their tables">
        <ArtDefs />
        <Meadow />
        <Spires risen={p.risen} focus={focused.has('spires')} />
        <Table
          x={Z4_X}
          title="ℤ₄ · the fallen spire"
          labels={['0', '1', '2', '3']}
          focus={focused.has('z4')}
          cell={(r, c) => {
            const q = cellXY(Z4_X, r, c);
            const v = mul(r, c, 4);
            const zero = r === 2 && c === 2;
            return (
              <>
                {zero && <rect x={q.x + 4} y={q.y + 4} width={CELL - 8} height={CELL - 8} rx="6" fill="#ecc6bc" stroke="#a8453a" strokeWidth="2" />}
                <CellText x={q.x} y={q.y} text={String(v)} fill={zero ? '#7d3128' : '#7a6a58'} />
              </>
            );
          }}
        >
          <text x={Z4_X + (CELL * 5) / 2} y={T_Y + CELL * 5 + 26} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="14" fill="#7d3128">
            2 × 2 = 0: 2 has no inverse
          </text>
        </Table>
        <Table
          x={ADD_X}
          title="𝔽₄ · adding flips the lights"
          labels={NAMES}
          focus={focused.has('add')}
          cell={(r, c) => {
            const q = cellXY(ADD_X, r, c);
            return <CellText x={q.x} y={q.y} text={NAMES[add4(r, c)]} />;
          }}
        >
          <text x={ADD_X + (CELL * 5) / 2} y={T_Y + CELL * 5 + 26} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="14" fill="#4a5a4a">
            every x + x = 0
          </text>
        </Table>
        <Table
          x={MUL_X}
          title="𝔽₄ · multiplying"
          labels={NAMES}
          focus={focused.has('mul')}
          cell={(r, c) => {
            const q = cellXY(MUL_X, r, c);
            const slot = SLOT[`${r}-${c}`];
            if (slot === undefined) return <CellText x={q.x} y={q.y} text={NAMES[table(SOLUTION)[r][c]]} fill="#7a6a58" />;
            const v = p.guess[slot];
            const isBad = p.bad === `${r}-${c}` || p.bad === `${c}-${r}`;
            const mirror = r === 3 && c === 2;
            const shake = p.miss !== null;
            return (
              <g {...pressable(`${NAMES[r]} × ${NAMES[c]}${v === null ? ', not yet chosen' : ` = ${NAMES[v]}`}`, () => p.onCell(slot))}>
                {focused.has(`cell-${SLOT_ID[slot]}`) && <rect x={q.x - 2} y={q.y - 2} width={CELL + 4} height={CELL + 4} rx="8" className="focus-place" />}
                {p.reveal && !p.risen && v !== SOLUTION[slot] && <rect x={q.x + 1} y={q.y + 1} width={CELL - 2} height={CELL - 2} rx="7" fill="none" stroke={GOLD} strokeWidth="2.5" strokeDasharray="5 4" />}
                <g key={shake ? p.miss! : 'cell'} className={shake && isBad ? 'cell-miss' : undefined}>
                  <rect
                    x={q.x + 4}
                    y={q.y + 4}
                    width={CELL - 8}
                    height={CELL - 8}
                    rx="6"
                    fill={p.risen ? '#d3e6c6' : isBad ? '#ecc6bc' : mirror ? '#f7f0de' : '#fff8e6'}
                    stroke={p.risen ? '#3f7f4a' : isBad ? '#a8453a' : GOLD}
                    strokeWidth="2"
                    strokeDasharray={v === null ? '4 4' : undefined}
                  />
                  <CellText x={q.x} y={q.y} text={v === null ? '?' : NAMES[v]} fill={v === null ? '#a58e5a' : PARCH_INK} />
                </g>
              </g>
            );
          }}
        >
          <text x={MUL_X + (CELL * 5) / 2} y={T_Y + CELL * 5 + 26} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="14" fill="#7a6648">
            {p.risen ? 'every non-zero element has an inverse' : 'press a ? to choose its product'}
          </text>
        </Table>
        <rect x={60} y={READ_Y} width={880} height={52} rx="8" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="2" />
        {focused.has('reading') && <rect x={48} y={READ_Y - 12} width={904} height={76} rx="14" className="focus-place" />}
        <text x={500} y={READ_Y + 33} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="17" fill={PARCH_INK}>
          {p.reading}
        </text>
        <rect x="-500" y="-300" width="2000" height="1240" fill="url(#vignette)" pointerEvents="none" />
      </svg>
      <BoardNote svgRef={svgRef} anchors={anchors} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The experiment                                                      */
/* ------------------------------------------------------------------ */

const N = (x: number) => NAMES[x];
const P = (x: number) => (x === BETA ? '(α+1)' : N(x));

/** Why a flawed table cannot be a field, in words, and the cell to blame. */
const explain = (g: Guess, f: Flaw): { title: string; body: string; cell: string } => {
  const m = table(g);
  switch (f.kind) {
    case 'zero':
      return { title: `${P(f.x)} × ${P(f.y)} = 0`, body: `Two non-zero elements multiply to 0: a zero divisor, like 2 × 2 in ℤ₄. A zero divisor never has an inverse, so this is no field.`, cell: `${f.x}-${f.y}` };
    case 'inverse':
      return { title: `${N(f.x)} has no inverse`, body: `Nothing in the row of ${N(f.x)} gives 1: ${N(f.x)} × ? = 1 has no answer. In a field every non-zero element needs one.`, cell: `${f.x}-${f.x}` };
    case 'spread': {
      const s = add4(f.y, f.z);
      const lhs = m[f.x][s];
      const rhs = add4(m[f.x][f.y], m[f.x][f.z]);
      return {
        title: 'Multiplying does not spread over adding',
        body: `${P(f.x)} × ${P(s)} should be ${P(f.x)} × ${P(f.y)} + ${P(f.x)} × ${P(f.z)} = ${P(m[f.x][f.y])} + ${P(m[f.x][f.z])} = ${N(rhs)}${s === BETA ? '' : `, since ${N(f.y)} + ${P(f.z)} = ${N(s)}`}. Your table says ${N(lhs)}.`,
        cell: `${Math.min(f.x, s)}-${Math.max(f.x, s)}`,
      };
    }
    case 'assoc':
      return { title: 'Grouping changes the answer', body: `(${P(f.x)} × ${P(f.y)}) × ${P(f.z)} and ${P(f.x)} × (${P(f.y)} × ${P(f.z)}) differ. In a field the grouping never matters.`, cell: '2-2' };
  }
};

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const [guess, setGuess] = useState<(number | null)[]>([null, null, null]);
  const [bad, setBad] = useState<string | null>(null);
  const [miss, setMiss] = useState(0);
  const [tries, setTries] = useState(0);
  const [riddle, setRiddle] = useState<string | null>(null);
  const [riddleShown, setRiddleShown] = useState(false);
  const live = api.active && !api.done;
  const discover = api.phase === 'discover';
  const filled = guess.filter((v) => v !== null).length;

  useEffect(() => {
    if (api.phase === 'experiment' && live && !filled && !tries) {
      api.setFeedback({
        tone: 'info',
        at: 'mul',
        title: 'Fill in the field of four',
        body: 'Adding is fixed: flip the lights, so α + α = 0 and α + 1 is the fourth spire. Multiplying by 0 and 1 is fixed too. Choose the three products marked ?, then raise the spire. It rises only if the table makes a field.',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const onCell = (slot: number) => {
    if (!live) return;
    setGuess((g) => g.map((v, i) => (i === slot ? ((v ?? -1) + 1) % 4 : v)));
    setBad(null);
  };

  const raise = () => {
    if (!live || filled < 3) return;
    const g = guess as Guess;
    const f = flaw(g);
    setTries((t) => t + 1);
    if (!f) {
      if (tries === 0) api.addBonus({ id: 'first-try', label: 'Bonus: raised the spire at the first attempt', knowledge: 12 });
      api.complete({});
      api.setFeedback({
        tone: 'success',
        at: 'spires',
        title: 'The Four-Fold Spire rises',
        body: 'α × α = α + 1, α × (α + 1) = 1 and (α + 1) × (α + 1) = α. Every non-zero element has an inverse and every rule holds: a field of four, though four is not prime. The Fieldlands are whole again.',
      });
      return;
    }
    api.attempt();
    const e = explain(g, f);
    setBad(e.cell);
    setMiss((n) => n + 1);
    api.setFeedback({ tone: 'warn', at: 'mul', title: e.title, body: `${e.body} The spire will not rise.` });
  };

  // Keyboard: R raises the spire.
  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (e.key.toLowerCase() === 'r') raise();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const RIDDLE = [
    { id: 'a', text: 'Only α' },
    { id: 'both', text: 'Both α and α + 1' },
    { id: 'none', text: 'Neither: x² = x + 1 has no answer' },
  ];
  const side = api.side
    ? createPortal(
        <div>
          {api.done && (
            <section className="scholar">
              <h3>Optional: the apprentice’s riddle</h3>
              <p className="lead">In the field of four, which elements x satisfy x × x = x + 1?</p>
              {!riddleShown && (
                <>
                  {RIDDLE.map((o) => (
                    <button key={o.id} className={`choice ${riddle === o.id ? 'sel' : ''}`} onClick={() => setRiddle(o.id)}>
                      {o.text}
                    </button>
                  ))}
                  <button
                    className="btn small ghost"
                    style={{ marginTop: 10 }}
                    disabled={!riddle}
                    onClick={() => {
                      setRiddleShown(true);
                      if (riddle === 'both') api.addBonus({ id: 'riddle', label: "Bonus: solved the apprentice's riddle", knowledge: 10 });
                    }}
                  >
                    Answer the riddle
                  </button>
                </>
              )}
              {riddleShown && (
                <p>
                  <b>{riddle === 'both' ? 'The apprentice grins.' : 'Not quite.'}</b> α × α = α + 1 by the rule the spire is built on. And (α + 1) × (α + 1) = α, which is (α + 1) + 1. So <b>both</b> work: x² + x + 1 has no root in 𝔽₂, but
                  two in 𝔽₄.
                </p>
              )}
            </section>
          )}
          {state.levels['f4-spire'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have raised the spire before. Try to raise it at the first attempt.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  const shown = discover || api.done ? SOLUTION : guess;
  let reading: string;
  if (discover || api.done) reading = 'α¹ = α,  α² = α+1,  α³ = 1: α turns through every non-zero element';
  else if (filled < 3) reading = `choose the three products marked ? · ${filled} / 3 chosen`;
  else reading = 'every product chosen: raise the spire to test the table';

  return (
    <>
      <SpireBoard guess={shown} risen={api.done || discover} bad={api.phase === 'experiment' && !api.done ? bad : null} miss={miss ? `m${miss}` : null} reveal={api.revealed && !api.done} reading={reading} onCell={onCell} />
      {api.phase === 'experiment' && (
        <div className="board-status forest-panel seal-bar">
          {live ? (
            <>
              <button className="btn small ghost" onClick={raise} disabled={filled < 3} aria-keyshortcuts="R">
                ✦ Raise the spire
              </button>
              <span>
                <span className="wide-only">Attempts </span>
                <b>{tries}</b>
              </span>
            </>
          ) : (
            <span>{api.done ? 'The Four-Fold Spire stands' : 'Fill in the table'}</span>
          )}
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {reading}
      </p>
      {side}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The challenge                                                       */
/* ------------------------------------------------------------------ */

export const spire: LevelConfig = {
  id: 'f4-spire',
  story: [
    {
      text: 'The last tower of the Fieldlands once had four spires. The Chaos rebuilt it as ℤ₄, the clock of four, and it fell: in ℤ₄, 2 × 2 = 0.',
      at: 'z4',
      focus: { vertices: ['z4'] },
    },
    {
      text: 'The old spires were never a clock. Each holds two lights, and adding flips them: every element added to itself gives 0. Call the third spire α; the fourth is α + 1.',
      at: 'add',
      focus: { vertices: ['add', 'spires'] },
    },
    {
      text: 'Choose how α and α + 1 multiply. If your table makes a field, where every non-zero element has an inverse, the Four-Fold Spire will rise.',
      at: 'mul',
      focus: { vertices: ['mul'] },
    },
  ],
  objective: 'Choose the products α × α, α × (α + 1) and (α + 1) × (α + 1) so that the four spires make a field, and raise the Four-Fold Spire.',
  predict: {
    kind: 'count',
    prompt: 'First, the fallen spire. In the clock of four, ℤ₄, how many of the elements 1, 2 and 3 have an inverse?',
    max: 3,
    unit: ['element', 'elements'],
    token: 'candle',
    correct: (n) => n === Z4_UNITS.length,
    explain: (
      <>
        <b>Two</b>: 1 × 1 = 1 and 3 × 3 = 9, which leaves 1. But 2 × 2 = 4 leaves 0, so 2 has no inverse and ℤ₄ is no field. A field of four needs a different multiplication.
      </>
    ),
  },
  hints: [
    'Multiplying must spread over adding. So α × (α + 1) = α × α + α, and (α + 1) × (α + 1) = α × α + 1, since α + α = 0.',
    'Everything follows from α × α. It cannot be 0. If it were α, then α × (α + 1) would be α + α = 0. If it were 1, then (α + 1) × (α + 1) would be 1 + 1 = 0.',
    'α × α = α + 1, α × (α + 1) = 1 and (α + 1) × (α + 1) = α.',
  ],
  exam: {
    prompt: 'Which numbers of elements can a finite field have?',
    options: [
      { id: 'any', text: 'Any number from 2 up' },
      { id: 'primes', text: 'Only primes: 2, 3, 5, 7, 11, …' },
      { id: 'powers', text: 'Exactly the prime powers: 2, 3, 4, 5, 7, 8, 9, …' },
    ],
    correct: 'powers',
    explain: (
      <>
        A finite field has <b>pⁿ</b> elements for a prime p, and there is one of every such size: 𝔽₄ = 𝔽₂², 𝔽₈, 𝔽₉ = 𝔽₃², and so on. There is no field of 6 or 10 elements, and the field of four is not ℤ₄.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'The field of four',
    steps: [
      {
        text: (
          <>
            There <b>is</b> a field with four elements, but it is not ℤ₄. In ℤ₄, 2 × 2 = 0. The field of four, <b>𝔽₄</b>, adds by flipping lights, so x + x = 0 for every x.
          </>
        ),
        focus: { vertices: ['z4', 'add'] },
      },
      {
        text: (
          <>
            One rule decides all of multiplying: <b>α² = α + 1</b>. The rest follows because multiplying spreads over adding: α(α + 1) = α² + α = 1, and (α + 1)² = α² + 1 = α.
          </>
        ),
        focus: { vertices: ['mul'] },
      },
      {
        text: <>α is a generator, as in the Turning Prism: α, α² = α + 1, α³ = 1. The three non-zero elements are its powers.</>,
        focus: { vertices: ['reading'] },
      },
      {
        text: (
          <>
            𝔽₄ is the polynomials a + bα with a, b in 𝔽₂, multiplied <b>modulo α² + α + 1</b>, a polynomial with no root in 𝔽₂. Using a longer such polynomial over 𝔽ₚ builds a field of pⁿ elements, for every prime power.
          </>
        ),
        focus: { vertices: ['spires'] },
      },
      {
        text: <>The field of 2⁸ = 256 elements treats every byte as a number you can divide by. It runs inside AES encryption and the error-correcting codes of QR codes.</>,
        focus: { vertices: ['spires'] },
      },
    ],
  }),
};
