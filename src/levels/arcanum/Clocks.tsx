import { useContext, useEffect, useRef, useState } from 'react';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { crtSolutions } from '../../math/cipher';
import { pressable } from '../pressable';
import { BLUE, Backdrop, CARD, Card, Dial, GOLD, GREEN, INK, PHONE_VIEW, SOFT_INK, SidePanel, WAX } from './scenery';

/* ------------------------------------------------------------------ */
/* The messages                                                         */
/* ------------------------------------------------------------------ */

/** Each message names an hour of the long day only by what the two clocks read then. */
export const ROUNDS = [
  { m1: 5, m2: 7, r1: 3, r2: 4 },
  { m1: 4, m2: 9, r1: 3, r2: 5 },
  { m1: 4, m2: 6, r1: 1, r2: 2 },
];
export const answersOf = (r: (typeof ROUNDS)[number]) => crtSolutions(r.m1, r.m2, r.r1, r.r2);
/** The prediction: how many of the 35 hours read 3 and 4 on clocks of 5 and 7. */
export const PREDICTED = answersOf(ROUNDS[0]).length;
/** The riddle: hours below 36 reading 1 on a clock of 4 and 7 on a clock of 9. */
export const RIDDLE_ANSWER = crtSolutions(4, 9, 1, 7);
const NAMES: Record<number, string> = { 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 9: 'nine' };

/* ------------------------------------------------------------------ */
/* The board                                                            */
/* ------------------------------------------------------------------ */

const DIAL_X = CARD.x + 128;
const DIAL_Y = [236, 456];
const DIAL_R = 86;
const GRID_X = CARD.x + 290;
const GRID_W = CARD.w - 320;
const GRID_Y = 132;
const GRID_H = 456;

interface BoardProps {
  round: number;
  picked: number | null;
  wrong: number[];
  found: number | null;
  miss: string | null;
  lit: boolean;
  onPick?: (x: number) => void;
}

function ClocksBoard(p: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const r = ROUNDS[p.round];
  const hours = r.m1 * r.m2;
  const cols = r.m1;
  const rows = r.m2;
  const cw = GRID_W / cols;
  const ch = Math.min(56, GRID_H / rows);
  const cell = (x: number) => ({ x: GRID_X + (x % cols) * cw, y: GRID_Y + Math.floor(x / cols) * ch });
  const show = p.found ?? p.picked;
  const anchors: Record<string, { x: number; y: number; below?: boolean }> = {
    keep: { x: 110, y: 120 },
    card: { x: CARD.x + CARD.w / 2, y: CARD.y + 40 },
    'clock-1': { x: DIAL_X, y: DIAL_Y[0] - DIAL_R - 6 },
    'clock-2': { x: DIAL_X, y: DIAL_Y[1] - DIAL_R - 6 },
    hours: { x: GRID_X + GRID_W / 2, y: GRID_Y - 10 },
    start: narrow ? { x: CARD.x + CARD.w / 2, y: CARD.y + 40 } : { x: GRID_X + GRID_W / 2, y: GRID_Y + rows * ch + 6, below: true },
  };
  for (let x = 0; x < hours; x++) anchors[`hour-${x}`] = { x: cell(x).x + cw / 2, y: cell(x).y + 4 };

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label={`Clocks of ${r.m1} and ${r.m2}`}>
        <ArtDefs />
        <Backdrop lit={p.lit} focus={focused.has('keep')} />
        <Card
          title={`Message ${p.round + 1}: ${r.r1} on the ${NAMES[r.m1]}-clock, ${r.r2} on the ${NAMES[r.m2]}-clock`}
          sub={`the long day has ${hours} hours, 0 to ${hours - 1} · press the hour the message means`}
          focus={focused.has('card')}
        />
        {/* The two clock towers */}
        {[0, 1].map((k) => {
          const m = k ? r.m2 : r.m1;
          const want = k ? r.r2 : r.r1;
          const id = `clock-${k + 1}`;
          return (
            <g key={k}>
              {focused.has(id) && <circle cx={DIAL_X} cy={DIAL_Y[k]} r={DIAL_R + 12} className="focus-place" />}
              <Dial
                cx={DIAL_X}
                cy={DIAL_Y[k]}
                r={DIAL_R}
                n={m}
                hand={show === null ? null : show % m}
                mark={want}
                glow={p.found !== null}
                label={`The ${NAMES[m]}-clock: the message asks for ${want}${show === null ? '' : `, hour ${show} reads ${show % m}`}`}
              />
              <text x={DIAL_X} y={DIAL_Y[k] + DIAL_R + 20} textAnchor="middle" fontFamily="Cinzel" fontSize="12" fill={SOFT_INK}>
                {`${NAMES[m]}-clock · wants ${want}`}
              </text>
            </g>
          );
        })}
        {/* The hours of the long day, in rows as long as the first clock */}
        {focused.has('hours') && <rect x={GRID_X - 10} y={GRID_Y - 30} width={GRID_W + 20} height={rows * ch + 40} rx="12" className="focus-place" />}
        {Array.from({ length: cols }, (_, c) => (
          <text key={c} x={GRID_X + c * cw + cw / 2} y={GRID_Y - 8} textAnchor="middle" fontFamily="Cinzel" fontSize="11" fill={c === r.r1 ? GREEN : SOFT_INK} fontWeight={c === r.r1 ? 700 : 400}>
            {`reads ${c}`}
          </text>
        ))}
        <g key={p.miss ?? 'grid'}>
          {Array.from({ length: hours }, (_, x) => {
            const { x: cx, y: cy } = cell(x);
            const isFound = p.found === x;
            const isWrong = p.wrong.includes(x);
            const isPicked = p.picked === x;
            const missNow = isPicked && p.miss !== null && isWrong;
            const body = (
              <g className={missNow ? 'cell-miss' : undefined}>
                {focused.has(`hour-${x}`) && <rect x={cx + 1} y={cy + 1} width={cw - 2} height={ch - 2} rx="6" className="focus-place" />}
                <rect
                  x={cx + 3}
                  y={cy + 3}
                  width={cw - 6}
                  height={ch - 6}
                  rx="6"
                  fill={isFound ? '#f6deb0' : isWrong ? '#eadfd0' : '#fbf3e1'}
                  stroke={isFound ? GOLD : isPicked ? BLUE : '#cdb88c'}
                  strokeWidth={isFound ? 3 : isPicked ? 2 : 1}
                />
                <text x={cx + cw / 2} y={cy + ch / 2 + 6} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="17" fill={isWrong ? '#a8998a' : isFound ? GREEN : INK}>
                  {x}
                </text>
                {isWrong && <path d={`M${cx + 12} ${cy + ch - 12} L${cx + cw - 12} ${cy + 12}`} stroke={WAX} strokeWidth="1.5" opacity="0.6" />}
              </g>
            );
            return p.onPick ? (
              <g key={x} {...pressable(`Hour ${x}`, () => p.onPick!(x))}>
                {body}
              </g>
            ) : (
              <g key={x} aria-label={`Hour ${x}`}>
                {body}
              </g>
            );
          })}
        </g>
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
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [wrong, setWrong] = useState<number[]>([]);
  const [found, setFound] = useState<number | null>(null);
  const [slips, setSlips] = useState(0);
  const live = api.active && !api.done;
  const r = ROUNDS[round];
  const answers = answersOf(r);

  useEffect(() => {
    if (api.phase === 'experiment' && live && round === 0 && picked === null) {
      api.setFeedback({
        tone: 'info',
        at: 'start',
        title: 'Which hour is meant?',
        body: 'The message says the five-clock read 3 and the seven-clock read 4. Every hour in the column marked “reads 3” fits the five-clock. Press the one that fits the seven-clock too.',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const slip = (at: string, title: string, body: string) => {
    api.attempt();
    setSlips((s) => s + 1);
    api.setFeedback({ tone: 'warn', at, title, body });
  };

  const advance = (title: string, body: string, at: string) => {
    if (round < ROUNDS.length - 1) {
      api.setFeedback({ tone: 'success', at, title, body });
      return;
    }
    if (!slips) api.addBonus({ id: 'no-slips', label: 'Bonus: every hour found without a slip', knowledge: 12 });
    api.complete({});
    api.setFeedback({ tone: 'success', at, title, body: `${body} The Clock Court is restored.` });
  };

  const pick = (x: number) => {
    if (!live || found !== null) return;
    setPicked(x);
    const a = x % r.m1;
    const b = x % r.m2;
    if (a === r.r1 && b === r.r2) {
      setFound(x);
      advance(`Hour ${x}`, `${x} reads ${a} on the ${NAMES[r.m1]}-clock and ${b} on the ${NAMES[r.m2]}-clock, and it is the only hour of the ${r.m1 * r.m2} that does.`, `hour-${x}`);
      return;
    }
    setWrong((w) => (w.includes(x) ? w : [...w, x]));
    slip(
      `hour-${x}`,
      `Hour ${x} reads ${a} and ${b}`,
      a !== r.r1
        ? `On the ${NAMES[r.m1]}-clock, ${x} reads ${a}, not ${r.r1}. Every hour that does sits in the column marked “reads ${r.r1}”.`
        : `It fits the ${NAMES[r.m1]}-clock, but reads ${b} on the ${NAMES[r.m2]}-clock, not ${r.r2}. Try another hour in the same column.`,
    );
  };

  const none = () => {
    if (!live || found !== null) return;
    if (answers.length) {
      slip('hours', 'One hour fits', `There is an hour that reads ${r.r1} and ${r.r2}. Look down the column marked “reads ${r.r1}”.`);
      return;
    }
    setFound(-1);
    advance(
      'No hour can fit',
      `Reading ${r.r1} on the ${NAMES[r.m1]}-clock makes an hour odd, and reading ${r.r2} on the ${NAMES[r.m2]}-clock makes it even. Clocks whose sizes share a factor can contradict each other: the message was forged by the Chaos.`,
      'start',
    );
  };

  const next = () => {
    if (!live || found === null || round >= ROUNDS.length - 1) return;
    setRound(round + 1);
    setPicked(null);
    setWrong([]);
    setFound(null);
    api.setFeedback(null);
  };

  const finished = api.phase === 'discover';
  const showRound = finished ? 0 : round;
  const showFound = finished ? answersOf(ROUNDS[0])[0] : found === -1 ? null : found;

  return (
    <>
      <ClocksBoard round={showRound} picked={finished ? null : picked} wrong={finished ? [] : wrong} found={showFound} miss={slips ? `s${slips}` : null} lit={finished || api.done} onPick={live && found === null ? pick : undefined} />
      {api.phase === 'experiment' && (
        <div className="board-status forest-panel seal-bar">
          {live && found === null ? (
            <>
              <span>{picked === null ? 'Press an hour' : `Hour ${picked}: ${picked % r.m1} and ${picked % r.m2}`}</span>
              <button className="btn small ghost" onClick={none}>
                No hour fits
              </button>
            </>
          ) : live ? (
            <button className="btn small ghost" onClick={next}>
              Next message
            </button>
          ) : (
            <span>{api.done ? 'The clocks agree' : 'Watch the clocks'}</span>
          )}
        </div>
      )}
      <SidePanel
        api={api}
        levelId="a2-clocks"
        question="On clocks of 4 and 9, the long day has 36 hours. How many of them read 1 on the four-clock and 7 on the nine-clock?"
        options={[
          { id: '0', text: 'None' },
          { id: '1', text: 'Exactly one' },
          { id: '2', text: 'Two' },
        ]}
        answer={String(RIDDLE_ANSWER.length)}
        explain={
          <>
            4 and 9 share no factor, so every pair of readings is met by <b>exactly one</b> hour: here {RIDDLE_ANSWER[0]}, which leaves 1 when divided by 4 and 7 when divided by 9.
          </>
        }
        replay="You have set the clocks before. Try to find every hour without a slip."
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The challenge                                                        */
/* ------------------------------------------------------------------ */

export const clocks: LevelConfig = {
  id: 'a2-clocks',
  story: [
    {
      text: 'Arcanum’s spies never write down the hour of a meeting. They write only what the two clock towers will read then, so a stolen note tells the Chaos nothing it can use.',
      at: 'keep',
      focus: { vertices: ['keep'] },
    },
    {
      text: 'One tower’s clock has five marks and the other’s seven. Both start at 0 together and tick once an hour.',
      at: 'clock-1',
      focus: { vertices: ['clock-1', 'clock-2'] },
    },
    {
      text: 'Their long day lasts 5 × 7 = 35 hours before both read 0 again. The Chaos has scrambled the keepers’ tables: find each hour again from the clocks alone.',
      at: 'hours',
      focus: { vertices: ['hours'] },
    },
  ],
  objective: 'For each message, press the hour of the long day at which both clocks show the readings it names, or declare that no hour can.',
  predict: {
    kind: 'count',
    prompt: 'The long day has 35 hours, 0 to 34. At how many of them does the five-clock read 3 and the seven-clock read 4?',
    max: 7,
    unit: ['hour', 'hours'],
    token: 'candle',
    correct: (k) => k === PREDICTED,
    explain: (
      <>
        <b>Exactly one.</b> Seven hours fit the five-clock: 3, 8, 13, 18, 23, 28, 33. On the seven-clock they read 3, 1, 6, 4, 2, 0, 5: every reading once, so just one of them, 18, reads 4.
      </>
    ),
  },
  hints: [
    'The hours in one column all read the same on the first clock. Only the second clock has to be checked.',
    'Go down the column of the first reading and divide each hour by the second clock’s size. Clocks that share a factor may contradict each other: if one reading makes the hour odd and the other even, no hour fits.',
    'The hours are 18 and 23. The third message is forged: 1 on the four-clock is odd and 2 on the six-clock is even.',
  ],
  exam: {
    prompt: 'Clocks of 6 and 10 share the factor 2, so their long day is 60 hours. How many of the 60 read 1 on the six-clock and 3 on the ten-clock?',
    options: [
      { id: '0', text: 'None' },
      { id: '1', text: 'Exactly one' },
      { id: '2', text: 'Two' },
    ],
    correct: '2',
    explain: (
      <>
        Both readings are odd, so they do not contradict each other, and the hours that fit are 13 and 43: <b>two</b>. The clocks repeat together every 30 hours, the least common multiple of 6 and 10, so each matching pair of readings comes
        round twice in 60.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'Two small clocks are one big clock',
    steps: [
      {
        text: (
          <>
            <b>The Chinese Remainder Theorem</b>: if m and n share no factor, then for any readings r and s exactly one x among 0, …, mn − 1 has x ≡ r (mod m) and x ≡ s (mod n). Hour 18 is that x for 3 and 4 on clocks of 5 and 7.
          </>
        ),
        focus: { vertices: ['hour-18'] },
      },
      {
        text: <>Why only one? If two hours x and y gave the same readings, both 5 and 7 would divide x − y, so 35 would too. Below 35 that forces x = y. So 35 hours give 35 different pairs, and every pair of readings is met once.</>,
        focus: { vertices: ['clock-1', 'clock-2'] },
      },
      {
        text: (
          <>
            Clocks that share a factor are different. On clocks of 4 and 6, both readings tell whether the hour is odd or even, so a pair like 1 and 2 contradicts itself. Only half the pairs are ever met, and those that are come round twice
            in 24 hours.
          </>
        ),
        focus: { vertices: ['hours'] },
      },
      {
        text: <>In the language of rings, ℤ₃₅ ≅ ℤ₅ × ℤ₇: adding or multiplying hours is the same as doing it on both small clocks at once. The Seal House will need this: it works on a clock of p × q.</>,
        focus: { vertices: ['keep'] },
      },
    ],
  }),
};
