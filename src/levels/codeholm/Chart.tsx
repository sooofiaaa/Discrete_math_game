import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { useGame } from '../../game/store';
import { mod } from '../../math/ring';
import { evalAt, polyText, type Poly } from '../../math/poly';
import { pressable } from '../pressable';
import { Sea, Tower } from './Lanterns';

/* ------------------------------------------------------------------ */
/* The charts                                                           */
/* ------------------------------------------------------------------ */

/** Every chart lives in 𝔽₇: seven strips, x = 0 … 6, each showing a value from 0 to 6. */
export const P = 7;
export const XS = [0, 1, 2, 3, 4, 5, 6];

export interface ChartDef {
  /** The polynomial that writes the chart, coefficients from the constant up. */
  poly: Poly;
  /** The strips that survived the storm (the rest are torn away). Null: every strip survived. */
  kept: number[] | null;
  /** A strip the Chaos forged, and the false value it shows. */
  forged?: { x: number; shows: number };
}

export const CHARTS: ChartDef[] = [
  { poly: [2, 3], kept: [0, 1] }, // a line: 2, 5, 1, 4, 0, 3, 6
  { poly: [1, 1, 2], kept: [1, 2, 3] }, // a curve: 1, 4, 4, 1, 2, 0, 2
  { poly: [4, 2], kept: null, forged: { x: 4, shows: 2 } }, // a line, 4, 6, 1, 3, 5, 0, 2, with strip 4 forged
];

export const truth = (c: ChartDef) => XS.map((x) => evalAt(c.poly, x, P));
/** What the chart shows before the player touches it: null for a torn strip. */
export const shown = (c: ChartDef): (number | null)[] => truth(c).map((v, x) => (c.forged?.x === x ? c.forged.shows : c.kept === null || c.kept.includes(x) ? v : null));
export const steps = (vals: (number | null)[]) => vals.slice(1).map((v, i) => (v === null || vals[i] === null ? null : mod(v - vals[i]!, P)));

/** The prediction: a line is fixed by two of its strips. */
export const PREDICTED = 2;
/** The riddle: a curve of degree 2 on seven strips survives the loss of any 7 − 3 = 4. */
export const RIDDLE_ANSWER = 4;

/* ------------------------------------------------------------------ */
/* The board                                                            */
/* ------------------------------------------------------------------ */

const PARCH_INK = '#3e3022';
const GOLD = '#c69b52';
const INK = '#1f4a5a';
const GOOD = '#2f5a2c';
const CARD_X = 228;
const CARD_Y = 30;
const CARD_W = 744;
const CARD_H = 584;
const COL_X = (x: number) => 420 + x * 84;
const ROW_Y = (v: number) => 152 + (6 - v) * 42;
const VALUES_Y = 448;
const STEPS_Y = 492;
const GROWTH_Y = 536;
const PHONE_VIEW = '214 20 772 600';

interface BoardProps {
  chart: ChartDef;
  vals: (number | null)[];
  heading: string;
  /** Strips the player may set: press a cell to place the star. */
  editable: (x: number) => boolean;
  /** In the forged chart: press a strip to accuse it. */
  accuse: boolean;
  mended: number | null;
  miss: string | null;
  lit: boolean;
  onSet: (x: number, v: number) => void;
  onAccuse: (x: number) => void;
}

function ChartBoard(p: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const st = steps(p.vals);
  const growth = steps(st);
  const curve = p.chart.poly.length > 2;
  const anchors: Record<string, { x: number; y: number }> = {
    tower: { x: 110, y: 120 },
    grid: { x: COL_X(3), y: ROW_Y(6) - 30 },
    steps: { x: COL_X(3), y: STEPS_Y - 20 },
    heading: { x: 860, y: CARD_Y + 54 },
  };
  XS.forEach((x) => (anchors[`strip-${x}`] = { x: COL_X(x), y: ROW_Y(6) - 28 }));

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The sea chart, cut into seven strips">
        <ArtDefs />
        <Sea />
        <Tower lit={p.lit} focus={focused.has('tower')} />
        <rect x={CARD_X} y={CARD_Y} width={CARD_W} height={CARD_H} rx="8" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="2" />
        <rect x={CARD_X + 8} y={CARD_Y + 8} width={CARD_W - 16} height={CARD_H - 16} rx="5" fill="none" stroke="#d6c39c" />
        <text x={CARD_X + 26} y={CARD_Y + 40} fontFamily="Cinzel" fontWeight="700" fontSize="20" fill={PARCH_INK}>
          The sea chart
        </text>
        <text x={CARD_X + 26} y={CARD_Y + 62} fontFamily="Cinzel" fontSize="12" fill="#7a6648">
          seven strips · each star stands at a height from 0 to 6 · heights wrap round at 7
        </text>
        {focused.has('heading') && <rect x={740} y={CARD_Y + 14} width={216} height={40} rx="10" className="focus-place" />}
        <text x={CARD_X + CARD_W - 24} y={CARD_Y + 40} textAnchor="end" fontFamily="Cinzel" fontWeight="700" fontSize="18" fill={INK} style={p.heading.includes('=') ? { fontFamily: 'var(--font-story)', fontSize: 22 } : undefined}>
          {p.heading}
        </text>

        {/* Heights */}
        {XS.map((v) => (
          <text key={v} x={COL_X(0) - 56} y={ROW_Y(v) + 5} textAnchor="middle" fontFamily="Cinzel" fontSize="13" fill="#7a6648">
            {v}
          </text>
        ))}
        {focused.has('grid') && <rect x={COL_X(0) - 46} y={ROW_Y(6) - 30} width={COL_X(6) - COL_X(0) + 92} height={ROW_Y(0) - ROW_Y(6) + 60} rx="12" className="focus-place" />}

        {/* The strips */}
        {XS.map((x) => {
          const v = p.vals[x];
          const torn = p.chart.kept !== null && !p.chart.kept.includes(x);
          const edit = p.editable(x);
          const miss = p.miss?.startsWith(`${x}#`);
          const top = ROW_Y(6) - 22;
          const h = ROW_Y(0) - ROW_Y(6) + 44;
          return (
            <g key={x} className={miss ? 'cell-miss' : undefined}>
              {focused.has(`strip-${x}`) && <rect x={COL_X(x) - 40} y={top - 8} width={80} height={h + 16} rx="10" className="focus-place" />}
              <rect x={COL_X(x) - 34} y={top} width={68} height={h} rx="4" fill={torn ? (v === null ? '#d9ccb0' : '#ece3cf') : '#f8efdc'} stroke={torn ? '#a58e5a' : '#c9b48a'} strokeDasharray={torn ? '6 5' : undefined} strokeWidth="1.5" />
              {torn && v === null && <path d={`M${COL_X(x) - 34} ${top + h * 0.45} l12 -8 l10 10 l12 -9 l10 9 l12 -8 l12 8`} stroke="#a58e5a" strokeWidth="1.5" fill="none" />}
              {XS.map((row) => (
                <line key={row} x1={COL_X(x) - 28} x2={COL_X(x) + 28} y1={ROW_Y(row)} y2={ROW_Y(row)} stroke="#e2d4b4" strokeWidth="1" />
              ))}
              {edit && XS.map((row) => <rect key={row} x={COL_X(x) - 34} y={ROW_Y(row) - 21} width={68} height={42} fill="transparent" {...pressable(`Strip ${x}: place the star at height ${row}`, () => p.onSet(x, row))} />)}
              {p.accuse && <rect x={COL_X(x) - 34} y={top} width={68} height={h} fill="transparent" {...pressable(`Strip ${x}: accuse it of being forged`, () => p.onAccuse(x))} />}
              {v !== null && (
                <g pointerEvents="none">
                  <circle cx={COL_X(x)} cy={ROW_Y(v)} r="22" fill="url(#gold-glow)" opacity={torn ? 0.5 : 1} />
                  <path d={star(COL_X(x), ROW_Y(v), 13)} fill={torn ? INK : GOLD} stroke={torn ? '#123240' : '#8f6a2c'} strokeWidth="1.2" />
                </g>
              )}
              {p.mended === x && <circle cx={COL_X(x)} cy={ROW_Y(v ?? 0)} r="20" fill="none" stroke={GOOD} strokeWidth="3" pointerEvents="none" />}
              <text x={COL_X(x)} y={top - 8} textAnchor="middle" fontFamily="Cinzel" fontSize="12" fill="#7a6648">
                x = {x}
              </text>
            </g>
          );
        })}

        {/* Heights, steps and how the steps grow */}
        {focused.has('steps') && <rect x={COL_X(0) - 112} y={VALUES_Y - 26} width={COL_X(6) - COL_X(0) + 160} height={(curve ? GROWTH_Y : STEPS_Y) - VALUES_Y + 44} rx="10" className="focus-place" />}
        <text x={COL_X(0) - 104} y={VALUES_Y + 5} fontFamily="Cinzel" fontSize="12" fill="#7a6648">
          height
        </text>
        <text x={COL_X(0) - 104} y={STEPS_Y + 5} fontFamily="Cinzel" fontSize="12" fill="#7a6648">
          step
        </text>
        {curve && (
          <text x={COL_X(0) - 104} y={GROWTH_Y + 5} fontFamily="Cinzel" fontSize="12" fill="#7a6648">
            growth
          </text>
        )}
        {p.vals.map((v, x) => (
          <text key={x} x={COL_X(x)} y={VALUES_Y + 6} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="18" fill={v === null ? '#b9a780' : PARCH_INK}>
            {v ?? '?'}
          </text>
        ))}
        {st.map((d, i) => (
          <text key={i} x={(COL_X(i) + COL_X(i + 1)) / 2} y={STEPS_Y + 6} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="16" fill={d === null ? '#b9a780' : INK}>
            {d === null ? '·' : `+${d}`}
          </text>
        ))}
        {curve &&
          growth.map((d, i) => (
            <text key={i} x={COL_X(i + 1)} y={GROWTH_Y + 6} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="16" fill={d === null ? '#b9a780' : '#5d7f3a'}>
              {d === null ? '·' : `+${d}`}
            </text>
          ))}
        <rect x="-500" y="-300" width="2000" height="1240" fill="url(#vignette)" pointerEvents="none" />
      </svg>
      <BoardNote svgRef={svgRef} anchors={anchors} />
    </>
  );
}

/** A five-pointed star centred at (x, y). */
const star = (x: number, y: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    return `${i ? 'L' : 'M'}${(x + rr * Math.cos(a)).toFixed(1)} ${(y + rr * Math.sin(a)).toFixed(1)}`;
  }).join(' ') + 'Z';

/* ------------------------------------------------------------------ */
/* The experiment                                                       */
/* ------------------------------------------------------------------ */

const INTROS = [
  {
    title: 'Two strips survived',
    body: 'This chart was written by a line: every strip is one fixed step above the last, wrapping round at 7. Read the step between the two surviving strips, then press a height in each torn strip to place its star, and seal the chart.',
  },
  {
    title: 'A curve, and three strips',
    body: 'This chart was written by a curve: the steps are not equal, but they grow by the same amount each time (the green row). Use the three surviving strips to find the growth, then rebuild the four torn strips, the first one too.',
  },
  {
    title: 'Every strip came back, but one lies',
    body: 'This chart was written by a line, and all seven strips survived. But the Chaos forged one of them. Press the strip that breaks the line: without it, the other six step evenly.',
  },
];

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const [index, setIndex] = useState(0);
  const [vals, setVals] = useState<(number | null)[]>(() => shown(CHARTS[0]));
  const [mended, setMended] = useState<number | null>(null);
  const [miss, setMiss] = useState<{ x: number; n: number } | null>(null);
  const [slips, setSlips] = useState(0);
  const [riddle, setRiddle] = useState<number | null>(null);
  const [riddleShown, setRiddleShown] = useState(false);
  const live = api.active && !api.done;
  const chart = CHARTS[index];
  const want = truth(chart);

  useEffect(() => {
    if (api.phase === 'experiment' && live && index === 0) api.setFeedback({ tone: 'info', at: 'tower', ...INTROS[0] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const slip = (x: number, title: string, body: string) => {
    api.attempt();
    setSlips((s) => s + 1);
    setMiss({ x, n: (miss?.n ?? 0) + 1 });
    api.setFeedback({ tone: 'warn', at: 'tower', title, body });
  };

  const advance = (title: string, body: string) => {
    const i = index + 1;
    if (i < CHARTS.length) {
      setIndex(i);
      setVals(shown(CHARTS[i]));
      setMended(null);
      api.setFeedback({ tone: 'success', at: 'tower', title, body: `${body} Next: ${INTROS[i].body}` });
      return;
    }
    if (!slips) api.addBonus({ id: 'no-slips', label: 'Bonus: every chart rebuilt without a slip', knowledge: 12 });
    api.complete({});
    api.setFeedback({ tone: 'success', at: 'tower', title: 'The chart is whole', body: `${body} Torn strips rebuilt and a forged one unmasked: the Chart Hall is restored, and with it all of Codeholm.` });
  };

  const onSet = (x: number, v: number) => {
    if (!live || chart.forged) return;
    setVals((vs) => vs.map((old, i) => (i === x ? v : old)));
  };

  const seal = () => {
    if (!live || chart.forged) return;
    const empty = vals.findIndex((v) => v === null);
    if (empty >= 0) {
      slip(empty, `Strip ${empty} is still torn`, 'Place a star in every torn strip before sealing the chart.');
      return;
    }
    const wrong = XS.find((x) => vals[x] !== want[x]);
    if (wrong === undefined) {
      const curve = chart.poly.length > 2;
      advance(
        'The chart is rebuilt',
        curve ? `Every step grows by +${steps(steps(want))[0]}: three strips fixed the curve, and the curve fixed every strip.` : `Every step is +${steps(want)[0]}: two strips fixed the line, and the line fixed all seven.`,
      );
      return;
    }
    const curve = chart.poly.length > 2;
    slip(
      wrong,
      `Strip ${wrong} breaks the pattern`,
      curve
        ? `Between the surviving strips the steps grow by +${steps(steps(want))[0]} each time, wrapping round at 7. Make every step grow by that much, backwards from x = 1 as well as forwards.`
        : `The surviving strips step +${steps(want)[0]}. On a line every step is the same, wrapping round at 7, so each strip must be +${steps(want)[0]} above the one before.`,
    );
  };

  const onAccuse = (x: number) => {
    if (!live || !chart.forged || mended !== null) return;
    const f = chart.forged;
    if (x !== f.x) {
      slip(x, `Strip ${x} is honest`, `Leave strip ${x} out and the other six still do not step evenly. Look for the strip whose two steps disagree with all the rest.`);
      return;
    }
    setVals(want);
    setMended(x);
    advance(`Strip ${x} was forged`, `It showed ${f.shows}, but the other six all step +${steps(want)[0]}, so it must show ${want[x]}. Two lines share at most one point, so one false strip cannot hide among six true ones.`);
  };

  // Keyboard: Enter seals the chart.
  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (e.key === 'Enter' && !(e.target instanceof SVGElement)) seal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const RIDDLE = [3, 4, 5];
  const side = api.side
    ? createPortal(
        <div>
          {api.done && (
            <section className="scholar">
              <h3>Optional: the chart-keeper’s riddle</h3>
              <p className="lead">A chart written by a curve, like the second, is cut into seven strips. How many strips can the storm tear away, and the chart still be rebuilt?</p>
              {!riddleShown && (
                <>
                  {RIDDLE.map((n) => (
                    <button key={n} className={`choice ${riddle === n ? 'sel' : ''}`} onClick={() => setRiddle(n)}>
                      Any {n}
                    </button>
                  ))}
                  <button
                    className="btn small ghost"
                    style={{ marginTop: 10 }}
                    disabled={riddle === null}
                    onClick={() => {
                      setRiddleShown(true);
                      if (riddle === RIDDLE_ANSWER) api.addBonus({ id: 'riddle', label: "Bonus: solved the chart-keeper's riddle", knowledge: 10 });
                    }}
                  >
                    Answer the riddle
                  </button>
                </>
              )}
              {riddleShown && (
                <p>
                  <b>{riddle === RIDDLE_ANSWER ? 'The chart-keeper nods.' : 'Not quite.'}</b> A curve like 1 + x + 2x² has three numbers to find, so any <b>three</b> strips fix it. Seven strips can lose any 7 − 3 = <b>4</b>, whichever four
                  the storm picks.
                </p>
              )}
            </section>
          )}
          {state.levels['c4-chart'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have mended the chart before. Try to rebuild all three charts without a slip.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  const discover = api.phase === 'discover';
  const finished = discover || api.done;
  // Discovery is about the curve; until then the chart just mended stays on the board.
  const showChart = discover ? CHARTS[1] : chart;
  const showVals = discover ? truth(CHARTS[1]) : vals;
  const heading = discover ? `f(x) = ${polyText(CHARTS[1].poly)}` : api.done ? `f(x) = ${polyText(chart.poly)}` : `Chart ${index + 1} of ${CHARTS.length}`;

  return (
    <>
      <ChartBoard
        chart={showChart}
        vals={showVals}
        heading={heading}
        editable={(x) => live && !chart.forged && chart.kept !== null && !chart.kept.includes(x)}
        accuse={live && !!chart.forged && mended === null}
        mended={discover ? null : mended}
        miss={miss ? `${miss.x}#${miss.n}` : null}
        lit={finished}
        onSet={onSet}
        onAccuse={onAccuse}
      />
      {api.phase === 'experiment' && (
        <div className="board-status forest-panel seal-bar">
          {live && !chart.forged ? (
            <>
              <span>Torn strips left: {vals.filter((v) => v === null).length}</span>
              <button className="btn small ghost" onClick={seal} aria-keyshortcuts="Enter">
                Seal the chart
              </button>
            </>
          ) : live ? (
            <span>Press the forged strip</span>
          ) : (
            <span>{api.done ? 'The chart is whole' : 'Watch the chart'}</span>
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

export const chart: LevelConfig = {
  id: 'c4-chart',
  story: [
    {
      text: 'The Chart Hall keeps the sea chart that shows the one safe channel through the reefs. The Chaos tore it into strips and scattered them on the storm.',
      at: 'tower',
      focus: { vertices: ['tower'] },
    },
    {
      text: 'But the old keepers were wise. They never drew the chart freely: each chart is written by a rule, a line or a curve over 𝔽₇, with one star on each of seven strips. The rule needs fewer numbers than there are strips.',
      at: 'grid',
      focus: { vertices: ['grid'] },
    },
    {
      text: 'So the strips repeat each other. Find the rule from the strips that survived, and every torn strip can be drawn again. The steps between strips, shown beneath, are where the rule shows itself.',
      at: 'steps',
      focus: { vertices: ['steps'] },
    },
  ],
  objective: 'Rebuild the torn strips of two charts from the strips that survived, then find the strip the Chaos forged in the third.',
  predict: {
    kind: 'count',
    prompt: 'A chart is written by a line: every strip is the same step above the last, wrapping round at 7. How many of its seven strips must survive, at least, to rebuild all of them?',
    max: 7,
    unit: ['strip', 'strips'],
    token: 'candle',
    correct: (n) => n === PREDICTED,
    explain: (
      <>
        <b>Two.</b> A line has two numbers to find, where it starts and how far it steps. One strip gives a height but no step; two strips give both, and then the line fixes every other strip.
      </>
    ),
  },
  hints: [
    'The step row shows how far each strip is above the one before, wrapping round at 7 (from 5 up to 1 is a step of +3). On a line every step is the same; on a curve the steps grow by the same amount each time.',
    'Chart 1 steps +3 from its first strip to its second. Chart 2’s surviving strips step +0 and then +4, so its steps grow by +4. In chart 3, look for the strip whose two neighbouring steps disagree with the rest.',
    'Chart 1 reads 2, 5, 1, 4, 0, 3, 6. Chart 2 reads 1, 4, 4, 1, 2, 0, 2. In chart 3, strip 4 is the forgery: it should show 5.',
  ],
  exam: {
    prompt: 'The Chart Hall writes a message of k numbers as a polynomial of degree less than k, and sends its values on n strips. How many lost strips can it always survive?',
    options: [
      { id: 'n-k', text: 'n − k' },
      { id: 'k', text: 'k' },
      { id: 'n-k+1', text: 'n − k + 1' },
    ],
    correct: 'n-k',
    explain: (
      <>
        <b>n − k.</b> Any k values fix a polynomial of degree less than k, so as long as k strips remain, the rest can be rebuilt. Losing n − k + 1 leaves only k − 1, and then many polynomials fit.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'Reed–Solomon codes: messages written as polynomials',
    steps: [
      {
        text: (
          <>
            Each chart is the list of values of a polynomial over 𝔽₇: the first was 3x + 2, the second 2x² + x + 1, the third 2x + 4. A polynomial of degree less than k is fixed by any k of its values: the same fact that lets the Field Lab
            rebuild a polynomial from a few of its values.
          </>
        ),
        focus: { vertices: ['grid'] },
      },
      {
        text: (
          <>
            This is a <b>Reed–Solomon code</b>: a message of k numbers becomes a polynomial of degree less than k, sent as its values at n points. Any n − k values may be lost. The steps you used are the finite form of a derivative: a line
            has constant steps, a curve of degree 2 has constant growth.
          </>
        ),
        focus: { vertices: ['steps'] },
      },
      {
        text: (
          <>
            Two different polynomials of degree less than k agree in at most k − 1 places, so two codewords differ in at least n − k + 1: the <b>minimum distance</b> of the Harbour of Words. That is why a single forged strip stood out among
            six true ones: a Reed–Solomon code mends up to ⌊(n − k)/2⌋ lies.
          </>
        ),
        focus: { vertices: ['strip-4'] },
      },
      {
        text: (
          <>
            Reed–Solomon codes guard QR codes, CDs and the pictures sent home by space probes. Codeholm’s lanterns shine again: parity to catch a flip, distance to mend one, the Hamming tower to find it fast, and polynomials to rebuild
            whole lost pieces.
          </>
        ),
        focus: { vertices: ['tower'] },
      },
    ],
  }),
};
