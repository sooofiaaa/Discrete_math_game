import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { useGame } from '../../game/store';
import { closestPair, distance, flip, type Bits } from '../../math/code';
import { pressable } from '../pressable';
import { Sea, Tower } from './Lanterns';

/* ------------------------------------------------------------------ */
/* The signal book                                                      */
/* ------------------------------------------------------------------ */

/** The four things a ship may need to say. Calm is every lantern dark, and stays so. */
export const MEANINGS = ['Calm', 'Anchor', 'Sail', 'Help'];
export const LENGTH = 5;
/** Every two signals of the book must differ in at least this many lanterns. */
export const NEEDED = 3;
/** The answer to the prediction. */
export const PREDICTED = NEEDED;
/** One book that works (the third hint gives it). */
export const SOLUTION: Bits[] = [
  [0, 0, 0, 0, 0],
  [1, 1, 1, 0, 0],
  [0, 0, 1, 1, 1],
  [1, 1, 0, 1, 1],
];

/** The ships' signals: which word of the book each one sends, and the lantern the storm flips (null: none). */
export const SHIPS: { word: number; flipped: number | null }[] = [
  { word: 2, flipped: 1 },
  { word: 1, flipped: null },
  { word: 3, flipped: 4 },
  { word: 0, flipped: 2 },
];

/** What arrives, for a given book. */
export const arrivals = (book: Bits[]) => SHIPS.map((s) => (s.flipped === null ? book[s.word] : flip(book[s.word], s.flipped)));

/** The riddle's answer: with minimum distance 3, two flips are always caught, though not mended. */
export const RIDDLE_ANSWER = 2;

const blankBook = (): Bits[] => MEANINGS.map(() => Array(LENGTH).fill(0));

/* ------------------------------------------------------------------ */
/* The board                                                            */
/* ------------------------------------------------------------------ */

const PARCH_INK = '#3e3022';
const GOLD = '#c69b52';
const LAMP = '#f3d27a';
const DARK = '#6d6a63';
const GOOD = '#2f5a2c';
const BAD = '#a4493d';
const CARD_X = 228;
const CARD_Y = 30;
const CARD_W = 744;
const CARD_H = 584;
const BOOK_Y = (i: number) => 168 + i * 60;
const IN_Y = (i: number) => 452 + i * 42;
const LAMP_X = (k: number) => 410 + k * 52;
const CELL_X = (j: number) => 738 + j * 54;
const PHONE_VIEW = '214 20 772 600';

type Stage = 'build' | 'mend';

function Lamp({ x, y, r, on, focus, ring, onPress, label }: { x: number; y: number; r: number; on: boolean; focus?: boolean; ring?: boolean; onPress?: () => void; label: string }) {
  const body = (
    <g>
      {focus && <circle cx={x} cy={y} r={r + 10} className="focus-place" />}
      {on && <circle cx={x} cy={y} r={r + 7} fill="url(#gold-glow)" />}
      <circle cx={x} cy={y} r={r} fill={on ? LAMP : DARK} stroke="#4a463f" strokeWidth="1.5" />
      {ring && <circle cx={x} cy={y} r={r + 5} fill="none" stroke={GOOD} strokeWidth="2.5" />}
    </g>
  );
  return onPress ? <g {...pressable(label, onPress)}>{body}</g> : <g aria-label={label}>{body}</g>;
}

interface BoardProps {
  stage: Stage;
  book: Bits[];
  arrived: Bits[];
  /** The book word each ship's signal was read as, once read. */
  read: (number | null)[];
  active: number | null;
  editable: boolean;
  miss: string | null;
  lit: boolean;
  onToggle: (row: number, k: number) => void;
  onPick: (row: number) => void;
}

function DistanceBoard(p: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const closest = closestPair(p.book);
  const anchors: Record<string, { x: number; y: number }> = {
    tower: { x: 110, y: 120 },
    book: { x: LAMP_X(2), y: BOOK_Y(0) - 34 },
    table: { x: CELL_X(1.5), y: BOOK_Y(0) - 34 },
    incoming: { x: LAMP_X(2), y: IN_Y(0) - 30 },
  };
  p.book.forEach((_, i) => (anchors[`row-${i}`] = { x: LAMP_X(2), y: BOOK_Y(i) - 24 }));
  p.arrived.forEach((_, i) => (anchors[`in-${i}`] = { x: LAMP_X(2), y: IN_Y(i) - 20 }));
  const picking = p.stage === 'mend' && p.active !== null;

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The harbour's signal book">
        <ArtDefs />
        <Sea />
        <Tower lit={p.lit} focus={focused.has('tower')} />
        <rect x={CARD_X} y={CARD_Y} width={CARD_W} height={CARD_H} rx="8" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="2" />
        <rect x={CARD_X + 8} y={CARD_Y + 8} width={CARD_W - 16} height={CARD_H - 16} rx="5" fill="none" stroke="#d6c39c" />
        <text x={CARD_X + 30} y={CARD_Y + 46} fontFamily="Cinzel" fontWeight="700" fontSize="22" fill={PARCH_INK}>
          The signal book
        </text>
        <text x={CARD_X + 30} y={CARD_Y + 72} fontFamily="Cinzel" fontSize="13" fill="#7a6648">
          five lanterns a signal · every two signals must differ in at least {NEEDED} lanterns
        </text>

        {/* The book */}
        {focused.has('book') && <rect x={CARD_X + 16} y={BOOK_Y(0) - 30} width={460} height={BOOK_Y(3) - BOOK_Y(0) + 60} rx="10" className="focus-place" />}
        {Array.from({ length: LENGTH }, (_, k) => (
          <text key={k} x={LAMP_X(k)} y={BOOK_Y(0) - 34} textAnchor="middle" fontFamily="Cinzel" fontSize="12" fill="#7a6648">
            {k + 1}
          </text>
        ))}
        {p.book.map((bits, i) => {
          const pair = closest.d < NEEDED && (closest.i === i || closest.j === i) && p.editable;
          const miss = p.miss?.startsWith(`${i}#`);
          const y = BOOK_Y(i);
          return (
            <g key={i}>
              {(focused.has(`row-${i}`) || (picking && p.read[p.active!] === null)) && (
                <rect
                  x={CARD_X + 16}
                  y={y - 26}
                  width={460}
                  height={52}
                  rx="8"
                  fill={picking ? 'rgba(255, 236, 190, 0.35)' : 'none'}
                  stroke={picking ? GOLD : 'none'}
                  strokeDasharray="5 5"
                  className={focused.has(`row-${i}`) ? 'focus-place' : undefined}
                />
              )}
              {picking && <rect x={CARD_X + 16} y={y - 26} width={460} height={52} rx="8" fill="transparent" {...pressable(`Read the signal as ${MEANINGS[i]}`, () => p.onPick(i))} />}
              <text x={CARD_X + 30} y={y + 7} fontFamily="Cinzel" fontWeight="700" fontSize="20" fill={pair ? BAD : PARCH_INK} pointerEvents="none">
                {MEANINGS[i]}
              </text>
              <g key={miss ? p.miss : 'row'} className={miss ? 'cell-miss' : undefined} pointerEvents={picking ? 'none' : undefined}>
                {bits.map((b, k) => (
                  <Lamp
                    key={k}
                    x={LAMP_X(k)}
                    y={y}
                    r={16}
                    on={b === 1}
                    onPress={p.editable && i > 0 ? () => p.onToggle(i, k) : undefined}
                    label={`${MEANINGS[i]}, lantern ${k + 1}: ${b ? 'lit' : 'dark'}${p.editable && i > 0 ? '. Press to switch it' : ''}`}
                  />
                ))}
              </g>
            </g>
          );
        })}

        {/* The distances */}
        {focused.has('table') && <rect x={CELL_X(0) - 46} y={BOOK_Y(0) - 64} width={CELL_X(3) - CELL_X(0) + 92} height={BOOK_Y(3) - BOOK_Y(0) + 96} rx="10" className="focus-place" />}
        <text x={CELL_X(1.5)} y={BOOK_Y(0) - 52} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="12" fill={GOLD}>
          lanterns apart
        </text>
        {MEANINGS.map((m, j) => (
          <text key={m} x={CELL_X(j)} y={BOOK_Y(0) - 32} textAnchor="middle" fontFamily="Cinzel" fontSize="12" fill="#7a6648">
            {m.slice(0, 2)}
          </text>
        ))}
        {p.book.map((a, i) =>
          p.book.map((b, j) => {
            const d = distance(a, b);
            const x = CELL_X(j);
            const y = BOOK_Y(i);
            return i === j ? (
              <text key={`${i}-${j}`} x={x} y={y + 6} textAnchor="middle" fill="#b9a780" fontSize="16">
                ·
              </text>
            ) : (
              <g key={`${i}-${j}`}>
                <rect x={x - 20} y={y - 18} width={40} height={36} rx="6" fill={d < NEEDED ? 'rgba(164, 73, 61, 0.14)' : 'rgba(47, 90, 44, 0.10)'} stroke={d < NEEDED ? BAD : '#9fb08c'} strokeWidth="1" />
                <text x={x} y={y + 6} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="17" fill={d < NEEDED ? BAD : GOOD}>
                  {d}
                </text>
              </g>
            );
          }),
        )}

        {/* The ships */}
        <line x1={CARD_X + 24} x2={CARD_X + CARD_W - 24} y1={IN_Y(0) - 50} y2={IN_Y(0) - 50} stroke="#d6c39c" />
        {focused.has('incoming') && <rect x={CARD_X + 16} y={IN_Y(0) - 44} width={CARD_W - 32} height={IN_Y(3) - IN_Y(0) + 70} rx="10" className="focus-place" />}
        <text x={CARD_X + 30} y={IN_Y(0) - 26} fontFamily="Cinzel" fontWeight="700" fontSize="14" fill={PARCH_INK}>
          {p.stage === 'mend' ? 'Signals from the ships' : 'The ships wait for the book'}
        </text>
        {p.arrived.map((bits, i) => {
          const y = IN_Y(i);
          const shown = p.stage === 'mend' && (p.read[i] !== null || p.active === i);
          const on = p.active === i;
          const r = p.read[i];
          const flipped = r !== null ? bits.findIndex((b, k) => b !== p.book[r][k]) : -1;
          return (
            <g key={i}>
              {(on || focused.has(`in-${i}`)) && (
                <rect
                  x={CARD_X + 16}
                  y={y - 19}
                  width={CARD_W - 32}
                  height={38}
                  rx="8"
                  fill={on ? 'rgba(255, 236, 190, 0.55)' : 'none'}
                  stroke={GOLD}
                  strokeWidth={on ? 2 : 0}
                  className={focused.has(`in-${i}`) ? 'focus-place' : undefined}
                />
              )}
              <text x={CARD_X + 30} y={y + 5} fontFamily="Cinzel" fontSize="14" fill="#7a6648">
                Ship {i + 1}
              </text>
              {shown ? (
                bits.map((b, k) => <Lamp key={k} x={LAMP_X(k)} y={y} r={12} on={b === 1} ring={k === flipped} label={`Ship ${i + 1}, lantern ${k + 1}: ${b ? 'lit' : 'dark'}`} />)
              ) : (
                <text x={LAMP_X(2)} y={y + 5} textAnchor="middle" fontFamily="Cinzel" fontSize="14" fill="#b9a780">
                  · · · · ·
                </text>
              )}
              {r !== null && (
                <text x={CELL_X(0) - 30} y={y + 5} fontFamily="Cinzel" fontWeight="700" fontSize="14" fill={GOOD}>
                  {MEANINGS[r]}
                  {flipped >= 0 ? ` · lantern ${flipped + 1} mended` : ' · clean'}
                </text>
              )}
            </g>
          );
        })}
        <rect x="-500" y="-300" width="2000" height="1240" fill="url(#vignette)" pointerEvents="none" />
      </svg>
      <BoardNote svgRef={svgRef} anchors={anchors} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The experiment                                                       */
/* ------------------------------------------------------------------ */

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const [stage, setStage] = useState<Stage>('build');
  const [book, setBook] = useState<Bits[]>(blankBook);
  const [read, setRead] = useState<(number | null)[]>(() => SHIPS.map(() => null));
  const [active, setActive] = useState<number | null>(null);
  const [miss, setMiss] = useState<{ row: number; n: number } | null>(null);
  const [slips, setSlips] = useState(0);
  const [riddle, setRiddle] = useState<number | null>(null);
  const [riddleShown, setRiddleShown] = useState(false);
  const live = api.active && !api.done;
  const arrived = arrivals(book);

  useEffect(() => {
    if (api.phase === 'experiment' && live && stage === 'build') {
      api.setFeedback({
        tone: 'info',
        at: 'book',
        title: 'Write the signal book',
        body: `Calm is every lantern dark. Light lanterns to give Anchor, Sail and Help their signals. The table counts how many lanterns each two signals differ in: make every count at least ${NEEDED}, then seal the book.`,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const slip = (row: number, at: string, title: string, body: string) => {
    api.attempt();
    setSlips((s) => s + 1);
    setMiss({ row, n: (miss?.n ?? 0) + 1 });
    api.setFeedback({ tone: 'warn', at, title, body });
  };

  const onToggle = (row: number, k: number) => {
    if (!live || stage !== 'build' || row === 0) return;
    setBook((b) => b.map((w, i) => (i === row ? flip(w, k) : w)));
  };

  const seal = () => {
    if (!live || stage !== 'build') return;
    const { d, i, j } = closestPair(book);
    if (d < NEEDED) {
      const a = MEANINGS[i];
      const b = MEANINGS[j];
      slip(
        j,
        `row-${j}`,
        d === 0 ? `${a} and ${b} are the same` : `${a} and ${b}: only ${d} apart`,
        d === 0
          ? `Both signals show the same lanterns, so no ship could tell them apart even on a calm night.`
          : d === 1
            ? `They differ in a single lantern. One flip turns ${a} into ${b}, and the keeper reads the wrong word without a doubt.`
            : `They differ in two lanterns. One flip can land exactly halfway, one lantern from each, and the keeper cannot say which was sent.`,
      );
      return;
    }
    setStage('mend');
    setActive(0);
    api.setFeedback({
      tone: 'info',
      at: 'table',
      title: 'The book is sealed, and the ships call in',
      body: 'The storm may flip one lantern of each signal. Read each signal as the word of the book it is closest to: the one it differs from in at most one lantern. Press that word in the book.',
    });
  };

  const onPick = (pick: number) => {
    if (!live || stage !== 'mend' || active === null) return;
    const got = arrived[active];
    const d = distance(got, book[pick]);
    const want = SHIPS[active].word;
    if (pick !== want) {
      slip(pick, 'table', `${MEANINGS[pick]} is ${d} away`, `This signal differs from ${MEANINGS[pick]} in ${d} lanterns. One flip moves a signal by one lantern, so look for the word it is at most one lantern from.`);
      return;
    }
    const next = read.map((r, i) => (i === active ? pick : r));
    setRead(next);
    const k = SHIPS[active].flipped;
    const body =
      k === null ? `It matches ${MEANINGS[pick]} lantern for lantern: no flip at all.` : `It differs from ${MEANINGS[pick]} in lantern ${k + 1} alone, and from every other word in at least two. The storm flipped lantern ${k + 1}: mended.`;
    if (active < SHIPS.length - 1) {
      setActive(active + 1);
      api.setFeedback({ tone: 'success', at: 'table', title: `Ship ${active + 1}: ${MEANINGS[pick]}`, body });
      return;
    }
    setActive(null);
    if (!slips) api.addBonus({ id: 'no-slips', label: 'Bonus: a book sealed and every signal read without a slip', knowledge: 12 });
    api.complete({});
    api.setFeedback({
      tone: 'success',
      at: 'incoming',
      title: 'Every ship understood',
      body: `${body} Three of the four signals were struck, and every one was mended without asking again. The Harbour of Words is restored.`,
    });
  };

  // Keyboard: Enter seals the book; 1–4 read a signal as that word.
  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (stage === 'build' && e.key === 'Enter' && !(e.target instanceof SVGElement)) seal();
      else if (stage === 'mend' && /^[1-4]$/.test(e.key)) onPick(Number(e.key) - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const RIDDLE = [1, 2, 3];
  const side = api.side
    ? createPortal(
        <div>
          {api.done && (
            <section className="scholar">
              <h3>Optional: the harbourmaster’s riddle</h3>
              <p className="lead">The keepers stop mending and only ask again whenever a signal is not in the book. With your book, how many flipped lanterns in one signal are they always sure to catch?</p>
              {!riddleShown && (
                <>
                  {RIDDLE.map((n) => (
                    <button key={n} className={`choice ${riddle === n ? 'sel' : ''}`} onClick={() => setRiddle(n)}>
                      {n === 1 ? 'Only one' : `Any number up to ${n}`}
                    </button>
                  ))}
                  <button
                    className="btn small ghost"
                    style={{ marginTop: 10 }}
                    disabled={riddle === null}
                    onClick={() => {
                      setRiddleShown(true);
                      if (riddle === RIDDLE_ANSWER) api.addBonus({ id: 'riddle', label: "Bonus: solved the harbourmaster's riddle", knowledge: 10 });
                    }}
                  >
                    Answer the riddle
                  </button>
                </>
              )}
              {riddleShown && (
                <p>
                  <b>{riddle === RIDDLE_ANSWER ? 'The harbourmaster smiles.' : 'Not quite.'}</b> Every two words differ in at least 3 lanterns, so one or two flips can never turn a word into another word: the signal lands outside the book
                  and is caught. Three flips can reach another word, and slip through. A book whose words are <b>d</b> apart catches up to <b>d − 1</b> flips, and mends up to half as many.
                </p>
              )}
            </section>
          )}
          {state.levels['c2-distance'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have written the book before. Try a different book this time, and read every signal without a slip.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  const discover = api.phase === 'discover';
  const finished = discover || api.done;
  const shownBook = finished && stage === 'build' ? SOLUTION : book;
  const shownRead = finished ? SHIPS.map((s) => s.word) : read;

  return (
    <>
      <DistanceBoard
        stage={finished ? 'mend' : stage}
        book={shownBook}
        arrived={arrivals(shownBook)}
        read={shownRead}
        active={api.phase === 'experiment' && !api.done ? active : null}
        editable={live && stage === 'build'}
        miss={miss ? `${miss.row}#${miss.n}` : null}
        lit={finished}
        onToggle={onToggle}
        onPick={onPick}
      />
      {api.phase === 'experiment' && (
        <div className="board-status forest-panel seal-bar">
          {live && stage === 'build' ? (
            <>
              <span>Closest two: {closestPair(book).d} apart</span>
              <button className="btn small ghost" onClick={seal} aria-keyshortcuts="Enter">
                Seal the book
              </button>
            </>
          ) : live && stage === 'mend' ? (
            MEANINGS.map((m, i) => (
              <button key={m} className="btn small ghost" onClick={() => onPick(i)} aria-keyshortcuts={String(i + 1)}>
                {m}
              </button>
            ))
          ) : (
            <span>{api.done ? 'Every ship understood' : 'Watch the signals'}</span>
          )}
        </div>
      )}
      {side}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The challenge                                                        */
/* ------------------------------------------------------------------ */

export const distanceLevel: LevelConfig = {
  id: 'c2-distance',
  story: [
    {
      text: 'The parity lantern catches a struck signal, but every catch means asking again, and in a storm a ship may not hear the second call.',
      at: 'tower',
      focus: { vertices: ['tower'] },
    },
    {
      text: 'The Harbour of Words keeps a smaller signal book: only four signals, Calm, Anchor, Sail and Help, five lanterns each. With so few words, they can be chosen far apart.',
      at: 'book',
      focus: { vertices: ['book'] },
    },
    {
      text: 'The distance between two signals is the number of lanterns in which they differ. If every two signals are far enough apart, a signal with one flipped lantern is still closest to the one that was sent, and the keeper can mend it without asking.',
      at: 'table',
      focus: { vertices: ['table'] },
    },
  ],
  objective: `Choose signals for Anchor, Sail and Help so that every two signals in the book differ in at least ${NEEDED} lanterns, then read each ship's signal as the word it is closest to.`,
  predict: {
    kind: 'count',
    prompt: 'A ship sends one of two signals, and the storm may flip one lantern. The keeper must still tell for certain which was sent. In how many lanterns, at least, must the two signals differ?',
    max: LENGTH,
    unit: ['lantern', 'lanterns'],
    token: 'candle',
    correct: (n) => n === PREDICTED,
    explain: (
      <>
        <b>Three.</b> One flip moves a signal one lantern away. If two signals differ in only two lanterns, one flip can land exactly between them. With three, a flipped signal is one lantern from the word that was sent and at least two
        from any other.
      </>
    ),
  },
  hints: [
    'Calm is every lantern dark, so the distance from Calm to another signal is just its number of lit lanterns. Give Anchor, Sail and Help at least three lit lanterns each.',
    'Two signals with three lit lanterns each must share at most one of them, or they differ in fewer than three places. A signal with four lit lanterns gives you more room.',
    'One book that works: Anchor lights lanterns 1, 2 and 3; Sail lights 3, 4 and 5; Help lights 1, 2, 4 and 5. Then read the ships as Sail, Anchor, Help and Calm.',
  ],
  exam: {
    prompt: 'In another harbour’s book, the two closest signals differ in 5 lanterns. How many flipped lanterns in one signal can its keepers always mend?',
    options: [
      { id: 'one', text: 'One' },
      { id: 'two', text: 'Two' },
      { id: 'four', text: 'Four' },
    ],
    correct: 'two',
    explain: (
      <>
        <b>Two.</b> After two flips, a signal is 2 lanterns from the word that was sent and at least 5 − 2 = 3 from any other, so the closest word is the right one. Three flips could land 3 from the sent word and 2 from another. Four is how
        many the keepers could <b>catch</b>, not mend.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'Distance: how far apart signals must stand',
    steps: [
      {
        text: (
          <>
            The <b>Hamming distance</b> between two words of the same length is the number of places where they differ. One flipped bit moves a word exactly one step away.
          </>
        ),
        focus: { vertices: ['table'] },
      },
      {
        text: (
          <>
            The smallest distance between two words of a code is its <b>minimum distance</b>, d. Your book has d = 3: every two signals differ in at least three lanterns.
          </>
        ),
        focus: { vertices: ['book'] },
      },
      {
        text: (
          <>
            Picture each word with the five signals one flip away from it: six signals in all. Because d = 3, these groups never overlap, so each struck signal belongs to exactly one word. Four groups of six fill 24 of the 2⁵ = 32 possible
            rows.
          </>
        ),
        focus: { vertices: ['incoming'] },
      },
      {
        text: (
          <>
            In general a code of minimum distance d <b>catches</b> up to d − 1 flips and <b>mends</b> up to ⌊(d − 1)/2⌋. The parity code has d = 2: it catches one flip and mends none. Next, the Seven-Lantern Tower finds the flipped lantern
            with a few checks, instead of comparing it with every word.
          </>
        ),
        focus: { vertices: ['tower'] },
      },
    ],
  }),
};
