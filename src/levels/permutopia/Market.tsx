import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { Bunting, Cobbles, Skyline } from './scenery';
import { useNarrow } from '../../components/useNarrow';
import { useGame } from '../../game/store';
import { cycles, parity, type Perm } from '../../math/perm';
import { pressable } from '../pressable';

/* ------------------------------------------------------------------ */
/* The rows of stalls                                                  */
/* ------------------------------------------------------------------ */

/** The market row: stall p holds the goods ROW[p - 1]. Rings (1 3 6 2)(4 7)(5). */
export const ROW: Perm = [3, 1, 6, 7, 5, 2, 4];
/** The fewest swaps that sort it: one fewer than each ring's length, added up. */
export const FEWEST = ROW.length - cycles(ROW).length;
/** The guild's three rows, to judge even or odd. */
export const GUILD_ROWS: Perm[] = [
  [2, 1, 3, 4, 5],
  [3, 1, 2, 4, 5],
  [2, 3, 4, 1, 5],
];

const GOODS = ['#c0473a', '#e0a83c', '#4f8a5b', '#3f6fa6', '#8a5aa8', '#d98c3a', '#2f6f73'];
const GOOD_NAME = ['apples', 'cheese', 'herbs', 'cloth', 'plums', 'bread', 'fish'];
const rings = (p: Perm) => cycles(p).filter((c) => c.length > 1);
const ringText = (p: Perm) =>
  rings(p)
    .map((c) => `(${c.join(' ')})`)
    .join('');
/** "ring (1 2)" or "rings (1 2)(3 4)". */
const ringsNamed = (p: Perm) => `${rings(p).length > 1 ? 'rings' : 'ring'} ${ringText(p)}`;
const isSorted = (p: Perm) => p.every((x, i) => x === i + 1);
const word = (n: number) => (n % 2 ? 'odd' : 'even');

/* ------------------------------------------------------------------ */
/* The board                                                           */
/* ------------------------------------------------------------------ */

const STEP = 124;
const stallX = (n: number, p: number) => 500 + (p - (n + 1) / 2) * STEP;
const STALL_Y = 330;
const LANTERN = { x: 500, y: 92 };
const PHONE_VIEW = '40 36 920 440';

function Street() {
  return (
    <g>
      <rect x="-400" y="-300" width="1800" height="1240" fill="#d9e0d8" />
      <Skyline y={196} />
      <path d="M-400 190 Q 500 150 1400 190 V 940 H -400Z" fill="#c8b37a" />
      <rect x="-400" y={STALL_Y + 4} width="1800" height="600" fill="#c2a96e" />
      <Cobbles y={STALL_Y + 8} />
      <path d={`M-400 ${STALL_Y + 4} H1400`} stroke="#a58e5a" strokeWidth="3" />
      <Bunting y={18} sag={LANTERN.y - 48} />
    </g>
  );
}

/** The guild's lantern: it changes colour with every swap. */
function Lantern({ swaps, focus }: { swaps: number; focus: boolean }) {
  const odd = swaps % 2 === 1;
  return (
    <g transform={`translate(${LANTERN.x} ${LANTERN.y})`}>
      {focus && <rect x="-90" y="-52" width="180" height="104" rx="14" className="focus-place" />}
      <line x1="0" x2="0" y1="-48" y2="-30" stroke="#3e3022" strokeWidth="2" />
      <path d="M-18 -30 H18 L24 -20 V22 L18 30 H-18 L-24 22 V-20Z" fill={odd ? '#7fb3c8' : '#f3d27a'} stroke="#3e3022" strokeWidth="2" style={{ transition: 'fill 0.4s' }} />
      <path d="M-24 -20 H24 M-24 22 H24 M0 -30 V30" stroke="#3e3022" strokeWidth="1.4" opacity="0.6" />
      <circle r="9" fill={odd ? '#e6f3f7' : '#fff6d8'} opacity="0.9" />
      <text x="44" y="-4" fontFamily="Cinzel" fontWeight="700" fontSize="15" fill="#3e3022">
        {swaps} {swaps === 1 ? 'swap' : 'swaps'}
      </text>
      <text x="44" y="16" fontFamily="Cinzel" fontWeight="700" fontSize="15" fill={odd ? '#2f5f74' : '#8f6a2c'}>
        {odd ? 'odd' : 'even'}
      </text>
    </g>
  );
}

function Stall({ n, p, good, sel, focus, onPick }: { n: number; p: number; good: number; sel: boolean; focus: boolean; onPick: () => void }) {
  const x = stallX(n, p);
  const home = good === p;
  return (
    <g {...pressable(`Stall ${p}, holding ${GOOD_NAME[good - 1]} (goods ${good})${home ? ', in place' : ''}${sel ? ', chosen' : ''}`, onPick)}>
      {focus && <rect x={x - 58} y={STALL_Y - 196} width="116" height="210" rx="12" className="focus-place" />}
      {/* the sign: which goods belong here */}
      <line x1={x} x2={x} y1={STALL_Y - 188} y2={STALL_Y - 168} stroke="#3e3022" strokeWidth="1.6" />
      <rect x={x - 20} y={STALL_Y - 176} width="40" height="28" rx="4" fill={GOODS[p - 1]} stroke="#3e3022" strokeWidth="1.2" />
      <text x={x} y={STALL_Y - 156} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="16" fill="#fff" stroke="#3e3022" strokeWidth="2.5" paintOrder="stroke">
        {p}
      </text>
      {/* the stall */}
      <path d={`M${x - 50} ${STALL_Y - 110} L${x - 42} ${STALL_Y - 138} H${x + 42} L${x + 50} ${STALL_Y - 110}Z`} fill={GOODS[p - 1]} opacity="0.85" />
      {[-30, -10, 10, 30].map((dx) => (
        <rect key={dx} x={x + dx - 4} y={STALL_Y - 136} width="8" height="24" fill="#fff" opacity="0.3" />
      ))}
      <rect x={x - 44} y={STALL_Y - 110} width="6" height="110" fill="#9a6438" />
      <rect x={x + 38} y={STALL_Y - 110} width="6" height="110" fill="#9a6438" />
      <rect x={x - 48} y={STALL_Y - 46} width="96" height="46" fill="#e9d6b2" stroke={sel ? '#c69b52' : '#9a6438'} strokeWidth={sel ? 5 : 1.5} />
      {sel && <rect x={x - 54} y={STALL_Y - 144} width="108" height="150" rx="8" fill="none" stroke="#c69b52" strokeWidth="3" strokeDasharray="6 5" />}
    </g>
  );
}

/** A crate of goods, which slides when its stall swaps. */
function Crate({ n, good, at, focus }: { n: number; good: number; at: number; focus: boolean }) {
  const x = stallX(n, at);
  return (
    <g style={{ transform: `translate(${x}px, ${STALL_Y - 74}px)`, transition: 'transform 0.55s cubic-bezier(.4,0,.3,1)' }} pointerEvents="none">
      {focus && <circle r="34" className="focus-place" />}
      <rect x="-26" y="-22" width="52" height="44" rx="5" fill={GOODS[good - 1]} stroke="#3e3022" strokeWidth="1.6" />
      <path d="M-26 -8 H26 M-26 8 H26" stroke="#3e3022" strokeWidth="1" opacity="0.4" />
      <circle r="13" fill="#f6eedc" stroke="#3e3022" strokeWidth="1" />
      <text y="5.5" textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="16" fill="#3e3022">
        {good}
      </text>
      {good === at && (
        <text y="44" textAnchor="middle" fontSize="16" fill="#4f8a5b" fontWeight="700">
          ✓
        </text>
      )}
    </g>
  );
}

function MarketBoard({ row, swaps, sel, onPick, title }: { row: Perm; swaps: number; sel: number | null; onPick: (p: number) => void; title: string | null }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const n = row.length;
  const anchors: Record<string, { x: number; y: number; below?: boolean }> = {
    lantern: { x: LANTERN.x, y: LANTERN.y - 40 },
    row: { x: 500, y: STALL_Y - 190 },
    // On the cobbles under the stalls, so the opening note leaves the signs, crates and lantern in view.
    start: narrow ? { x: 500, y: STALL_Y - 190 } : { x: 500, y: STALL_Y + 30, below: true },
  };
  row.forEach((good, i) => {
    anchors[`s${i + 1}`] = { x: stallX(n, i + 1), y: STALL_Y - 190 };
    anchors[`g${good}`] = { x: stallX(n, i + 1), y: STALL_Y - 100 };
  });
  /** Where each good stands now. */
  const posOf = (good: number) => row.indexOf(good) + 1;
  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The Swap Market: a row of stalls and the guild's lantern">
        <ArtDefs />
        <Street />
        <Lantern swaps={swaps} focus={focused.has('lantern')} />
        {title && (
          <text x={LANTERN.x - 120} y={LANTERN.y + 6} textAnchor="end" fontFamily="Cinzel" fontWeight="700" fontSize="17" fill="#3e3022">
            {title}
          </text>
        )}
        {focused.has('row') && <rect x={stallX(n, 1) - 68} y={STALL_Y - 206} width={(n - 1) * STEP + 136} height="230" rx="16" className="focus-place" />}
        {Array.from({ length: n }, (_, i) => i + 1).map((p) => (
          <Stall key={p} n={n} p={p} good={row[p - 1]} sel={sel === p} focus={focused.has(`s${p}`)} onPick={() => onPick(p)} />
        ))}
        {/* Crates are keyed by their goods, so a swap slides them past each other */}
        {Array.from({ length: n }, (_, i) => i + 1).map((good) => (
          <Crate key={`${n}-${good}`} n={n} good={good} at={posOf(good)} focus={focused.has(`g${good}`)} />
        ))}
        <rect x="-500" y="-300" width="2000" height="1240" fill="url(#vignette)" pointerEvents="none" />
      </svg>
      <BoardNote svgRef={svgRef} anchors={anchors} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The experiment                                                      */
/* ------------------------------------------------------------------ */

type Stage = 'sort' | 'guild' | 'done';

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const [stage, setStage] = useState<Stage>('sort');
  const [row, setRow] = useState<Perm>(ROW);
  const [swaps, setSwaps] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const [g, setG] = useState(0);
  const [verdicts, setVerdicts] = useState<('even' | 'odd')[]>([]);
  const [wrong, setWrong] = useState(0);
  const [firstSwaps, setFirstSwaps] = useState<number | null>(null);
  const live = api.active && !api.done;
  const inPlay = api.phase === 'experiment' || api.phase === 'discover';

  useEffect(() => {
    if (api.phase === 'experiment' && live && stage === 'sort' && swaps === 0)
      api.setFeedback({
        tone: 'info',
        at: 'start',
        title: 'Put every crate under its sign',
        body: 'The sign above each stall shows the goods that belong there. Press two stalls to swap their crates. The guild lantern counts your swaps.',
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const onPick = (p: number) => {
    if (!live || stage === 'done') return;
    if (sel === null) return setSel(p);
    if (sel === p) return setSel(null);
    const next = [...row];
    [next[sel - 1], next[p - 1]] = [next[p - 1], next[sel - 1]];
    const k = swaps + 1;
    setRow(next);
    setSwaps(k);
    setSel(null);
    if (stage === 'sort') {
      if (isSorted(next)) {
        setFirstSwaps(k);
        if (k <= FEWEST) api.addBonus({ id: 'fewest', label: 'Bonus: sorted the market in the fewest swaps', knowledge: 15 });
        setStage('guild');
        setG(0);
        setRow(GUILD_ROWS[0]);
        setSwaps(0);
        api.setFeedback({
          tone: 'success',
          at: 'lantern',
          title: `Sorted in ${k} swaps: ${word(k)}`,
          body: (
            <>
              {k <= FEWEST ? `${FEWEST} is the fewest possible.` : `It can be done in ${FEWEST}.`} Now the guild has three rows of its own. For each, judge: does sorting it take an <b>even</b> or an <b>odd</b> number of swaps? You may try
              swaps first.
            </>
          ),
        });
        return;
      }
      const fixedNow = next.filter((x, i) => x === i + 1).length - row.filter((x, i) => x === i + 1).length;
      if (fixedNow <= 0) {
        api.attempt();
        return api.setFeedback({ tone: 'warn', at: `s${p}`, title: 'No crate reached its sign', body: 'A swap can put one crate in place, or even two. Swap a crate straight to the stall whose sign matches it.' });
      }
      return api.setFeedback(fixedNow === 2 ? { tone: 'info', at: `s${p}`, title: 'Two crates in place with one swap', body: 'Those two crates simply traded stalls: a ring of two.' } : null);
    }
    if (isSorted(next))
      api.setFeedback({ tone: 'info', at: 'lantern', title: `Sorted in ${k} ${k === 1 ? 'swap' : 'swaps'}`, body: `The lantern says ${word(k)}. Would another way of sorting it say the same? Judge the row below the board.` });
    else api.setFeedback(null);
  };

  const resetRow = () => {
    if (!live || stage !== 'guild') return;
    setRow(GUILD_ROWS[g]);
    setSwaps(0);
    setSel(null);
    api.setFeedback(null);
  };

  const judge = (v: 'even' | 'odd') => {
    if (!live || stage !== 'guild') return;
    const r = GUILD_ROWS[g];
    const truth = parity(r) ? 'odd' : 'even';
    const need = r.length - cycles(r).length;
    if (v !== truth) {
      api.attempt();
      setWrong((n) => n + 1);
      return api.setFeedback({
        tone: 'warn',
        at: 'row',
        title: `Not ${v}`,
        body: `Its crates form the ${ringsNamed(r)}. A ring of k crates needs k − 1 swaps, so ${need} ${need === 1 ? 'swap sorts' : 'swaps sort'} it. Any other way of sorting it takes ${need} plus an even number.`,
      });
    }
    const vs = [...verdicts, v];
    setVerdicts(vs);
    if (g + 1 < GUILD_ROWS.length) {
      setG(g + 1);
      setRow(GUILD_ROWS[g + 1]);
      setSwaps(0);
      setSel(null);
      return api.setFeedback({
        tone: 'success',
        at: 'lantern',
        title: `Right: ${truth}`,
        body: `The ${ringsNamed(r)} ${rings(r).length > 1 ? 'take' : 'takes'} ${need} ${need === 1 ? 'swap' : 'swaps'}, and every way of sorting takes an ${truth} number. Next row.`,
      });
    }
    setStage('done');
    if (!wrong) api.addBonus({ id: 'judge', label: 'Bonus: judged every guild row right first time', knowledge: 10 });
    api.complete({});
    api.setFeedback({
      tone: 'success',
      at: 'lantern',
      title: 'The guild is satisfied',
      body: (
        <>
          A single swap is <b>odd</b>, a ring of three is <b>even</b>, a ring of four is <b>odd</b>. However a row is sorted, the lantern always ends the same way: every arrangement is either even or odd.
        </>
      ),
    });
  };

  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (e.key === 'Escape') setSel(null);
      if (stage === 'guild' && e.key.toLowerCase() === 'e') judge('even');
      if (stage === 'guild' && e.key.toLowerCase() === 'o') judge('odd');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const side = api.side
    ? createPortal(
        <div>
          {stage === 'guild' && live && (
            <section className="scholar">
              <h3>
                Guild row {g + 1} of {GUILD_ROWS.length}
              </h3>
              <p className="lead">Does sorting this row take an even or an odd number of swaps? Try some swaps if you like, then answer below the board.</p>
            </section>
          )}
          {state.levels['p4-market'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have sorted the market before. Try it in {FEWEST} swaps.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  const discover = api.phase === 'discover';
  const shown = discover ? ROW : row;
  const placed = shown.filter((x, i) => x === i + 1).length;

  return (
    <>
      <MarketBoard row={shown} swaps={discover ? 0 : swaps} sel={live ? sel : null} onPick={onPick} title={inPlay && stage !== 'sort' && !discover ? `Guild row ${Math.min(g + 1, GUILD_ROWS.length)}` : null} />
      {inPlay && (
        <div className="board-status forest-panel seal-bar">
          {stage === 'sort' || discover ? (
            <>
              <span>
                <span className="wide-only">In place </span>
                <b>{placed}</b> / {shown.length}
              </span>
              <span>
                <b>{discover ? (firstSwaps ?? FEWEST) : swaps}</b>
                <span> swaps</span>
              </span>
              {sel !== null && <span className="wide-only">Now press the stall to swap with</span>}
            </>
          ) : (
            <>
              <span>
                <b>
                  Row {Math.min(g + 1, GUILD_ROWS.length)} / {GUILD_ROWS.length}
                </b>
              </span>
              {live && (
                <>
                  <button className="btn small ghost" onClick={() => judge('even')} aria-keyshortcuts="E">
                    Even
                  </button>
                  <button className="btn small ghost" onClick={() => judge('odd')} aria-keyshortcuts="O">
                    Odd
                  </button>
                  <button className="text-btn" onClick={resetRow} disabled={!swaps}>
                    Reset row
                  </button>
                </>
              )}
            </>
          )}
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {`${swaps} swaps, ${word(swaps)}. Stalls hold, in order: ${row.join(', ')}.`}
      </p>
      {side}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The challenge                                                       */
/* ------------------------------------------------------------------ */

export const market: LevelConfig = {
  id: 'p4-market',
  story: [
    {
      text: 'In the Swap Market, every crate of goods has its own stall, marked by a sign. The Chaos has left them all in the wrong places.',
      at: 'row',
      focus: { vertices: ['row'] },
    },
    {
      text: 'By the old law of the market, stalls may only trade places two at a time: a swap.',
    },
    {
      text: "The guild keeps a lantern that changes colour with every swap. Sort the market, then answer the guild's question about its lantern.",
      at: 'lantern',
      focus: { vertices: ['lantern'] },
    },
  ],
  objective: 'Sort the market row by swapping two stalls at a time, then judge whether each guild row takes an even or an odd number of swaps.',
  predict: {
    kind: 'count',
    prompt: 'Six of the seven crates are in the wrong place. What is the fewest swaps that puts every crate under its sign?',
    max: 8,
    unit: ['swap', 'swaps'],
    token: 'candle',
    correct: (n) => n === FEWEST,
    explain: (
      <>
        <b>{FEWEST}</b>, not 6. The crates form rings: (1 3 6 2) and (4 7), with crate 5 already home. A ring of k crates needs k − 1 swaps, because the last swap puts two crates in place at once: 3 + 1 = {FEWEST}.
      </>
    ),
  },
  hints: [
    'Swap each crate straight to the stall whose sign matches it. Sometimes one swap puts two crates in place.',
    'Stalls 4 and 7 hold each other’s crates: one swap fixes both. Stalls 1, 3, 6 and 2 form a ring of four, which takes three swaps.',
    'For the guild: a ring of k crates takes k − 1 swaps. One swap is odd, a ring of three takes 2 (even), a ring of four takes 3 (odd).',
  ],
  exam: {
    prompt: 'A row reads 2 1 3 4 5. Can it be sorted in exactly 4 swaps?',
    options: [
      { id: 'yes', text: 'Yes: swap 1 and 2, then swap any two stalls back and forth' },
      { id: 'no', text: 'No: sorting it always takes an odd number of swaps' },
      { id: 'one', text: 'No: it can only be sorted with exactly one swap' },
    ],
    correct: 'no',
    explain: (
      <>
        One swap sorts it, so it is <b>odd</b>. Swapping two stalls back and forth adds 2 each time: 1, 3, 5, … swaps. Every way of sorting it takes an odd number, never 4.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'Transpositions and parity',
    steps: [
      {
        text: (
          <>
            A swap of two places is a <b>transposition</b>, written (a b). Any row can be sorted by swaps, so every permutation is a product of transpositions.
          </>
        ),
        focus: { vertices: ['row'] },
      },
      {
        text: (
          <>
            The market row was (1 3 6 2)(4 7). A ring of k crates needs k − 1 swaps, so the fewest is 3 + 1 = <b>{FEWEST}</b>: the number of crates minus the number of rings, counting crate 5 as a ring of one.
          </>
        ),
        focus: { vertices: ['g1', 'g3', 'g6', 'g2', 'g4', 'g7'] },
      },
      {
        text: (
          <>
            There are many ways to sort a row, with different numbers of swaps. But they are either all <b>even</b> or all <b>odd</b>. This is the <b>parity</b> of the permutation.
          </>
        ),
        focus: { vertices: ['lantern'] },
      },
      {
        text: <>So a ring of three is even and a single swap is odd, and no amount of swapping changes that. Of all the arrangements of a row, exactly half are even. The even ones form a group of their own.</>,
        focus: { vertices: ['lantern', 'row'] },
      },
    ],
  }),
};
