import { useContext, useEffect, useRef, useState } from 'react';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { fewestSteps, ladderExponents } from '../../math/cipher';
import { powMod } from '../../math/ring';
import { BLUE, Backdrop, CARD, Card, GOLD, GREEN, INK, PHONE_VIEW, SOFT_INK, SidePanel, WAX } from './scenery';

/* ------------------------------------------------------------------ */
/* The gates                                                            */
/* ------------------------------------------------------------------ */

/** Each gatekeeper asks for 2ⁿ⁻¹ on a clock of n, Fermat's test for the gate's number n. */
export const BASE = 2;
export const GATES = [13, 91, 341];
export const target = (n: number) => n - 1;
/** What the climb reaches at each gate: 1 at 13 and 341, 64 at 91. */
export const reading = (n: number) => powMod(BASE, n - 1, n);
/** The prediction: the fewest squarings and multiplications from 2¹ to 2¹². */
export const PREDICTED = fewestSteps(12);
/** The riddle: 3⁹⁰ = 1 on a clock of 91, though 91 = 7 × 13. */
export const RIDDLE_POWER = powMod(3, 90, 91);

const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
const sup = (k: number) => String(k).replace(/\d/g, (d) => SUP[Number(d)]);

type Verdict = 'maybe' | 'composite';
const truth = (n: number): Verdict => (reading(n) === 1 ? 'maybe' : 'composite');

/* ------------------------------------------------------------------ */
/* The board                                                            */
/* ------------------------------------------------------------------ */

const RUNG_X = (i: number) => CARD.x + 50 + i * 54;
const RUNG_TOP = (i: number) => 540 - i * 30;
const MAX_RUNGS = 12;

interface BoardProps {
  gate: number;
  ops: string;
  verdicts: (Verdict | null)[];
  miss: string | null;
  lit: boolean;
}

function StairBoard(p: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const n = GATES[p.gate];
  const exps = ladderExponents(p.ops);
  const top = exps.length - 1;
  const shown = exps.slice(-MAX_RUNGS);
  const offset = exps.length - shown.length;
  const goal = target(n);
  const anchors: Record<string, { x: number; y: number; below?: boolean }> = {
    keep: { x: 110, y: 120 },
    card: { x: CARD.x + CARD.w / 2, y: CARD.y + 40 },
    stair: { x: RUNG_X(top - offset) + 25, y: RUNG_TOP(top - offset) - 14 },
    target: { x: CARD.x + CARD.w - 120, y: 150 },
    start: narrow ? { x: CARD.x + CARD.w / 2, y: CARD.y + 40 } : { x: CARD.x + 300, y: 250, below: true },
    open: narrow ? { x: CARD.x + CARD.w / 2, y: CARD.y + 40 } : { x: CARD.x + 190, y: 226, below: true },
  };
  GATES.forEach((_, i) => (anchors[`gate-${i}`] = { x: CARD.x + CARD.w - 330 + i * 110, y: CARD.y + 22 }));

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label={`The Doubling Stair, gate of ${n}`}>
        <ArtDefs />
        <Backdrop lit={p.lit} focus={focused.has('keep')} />
        <Card title={`Gate of ${n}`} sub={`square doubles the power · × 2 adds one to it · every value read on a clock of ${n}`} focus={focused.has('card')} />
        {/* The three gates, their verdicts once given */}
        {GATES.map((g, i) => {
          const v = p.verdicts[i];
          const x = CARD.x + CARD.w - 380 + i * 110;
          return (
            <g key={g}>
              {focused.has(`gate-${i}`) && <rect x={x - 6} y={CARD.y + 16} width={112} height={48} rx="10" className="focus-place" />}
              <rect x={x} y={CARD.y + 22} width={100} height={36} rx="7" fill={i === p.gate ? '#f6deb0' : '#fbf3e1'} stroke={i === p.gate ? GOLD : '#b9a57c'} strokeWidth={i === p.gate ? 2.5 : 1.2} />
              <text x={x + 50} y={CARD.y + 40} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="14" fill={INK}>
                {g}
              </text>
              <text x={x + 50} y={CARD.y + 53} textAnchor="middle" fontFamily="Cinzel" fontSize="10" fill={v === 'composite' ? WAX : v ? GREEN : SOFT_INK}>
                {v === 'composite' ? 'not prime' : v ? 'may be prime' : 'waiting'}
              </text>
            </g>
          );
        })}
        {/* The target */}
        <g>
          {focused.has('target') && <rect x={CARD.x + CARD.w - 230} y={112} width={210} height={54} rx="10" className="focus-place" />}
          <text x={CARD.x + CARD.w - 30} y={134} textAnchor="end" fontFamily="Cinzel" fontSize="13" fill={SOFT_INK}>
            the gatekeeper asks for
          </text>
          <text x={CARD.x + CARD.w - 30} y={158} textAnchor="end" fontFamily="Cinzel" fontWeight="700" fontSize="22" fill={BLUE}>
            {`2${sup(goal)} on a clock of ${n}`}
          </text>
        </g>
        {/* The stair */}
        <g key={p.miss ?? 'stair'} className={p.miss ? 'cell-miss' : undefined}>
          {shown.map((e, i) => {
            const k = offset + i;
            const last = k === top;
            const reached = e === goal;
            const value = powMod(BASE, e, n);
            return (
              <g key={k} aria-label={`2 to the ${e}: ${value} on a clock of ${n}`}>
                {last && reached && <rect x={RUNG_X(i) - 10} y={RUNG_TOP(i) - 30} width={70} height={600 - RUNG_TOP(i)} fill="url(#gold-glow)" />}
                <rect x={RUNG_X(i)} y={RUNG_TOP(i)} width={50} height={588 - RUNG_TOP(i)} rx="3" fill={last ? '#efe2c2' : '#e3d6b8'} stroke={last ? GOLD : '#a58e5a'} strokeWidth={last ? 2.5 : 1.2} />
                <text x={RUNG_X(i) + 25} y={RUNG_TOP(i) + 20} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="14" fill={INK}>
                  {`2${sup(e)}`}
                </text>
                <text x={RUNG_X(i) + 25} y={RUNG_TOP(i) + 40} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="15" fill={reached ? (value === 1 ? GREEN : WAX) : BLUE}>
                  {value}
                </text>
                {k > 0 && (
                  <text x={RUNG_X(i) + 25} y={576} textAnchor="middle" fontFamily="Cinzel" fontSize="11" fill={SOFT_INK}>
                    {p.ops[k - 1] === 'S' ? 'square' : '× 2'}
                  </text>
                )}
              </g>
            );
          })}
        </g>
        {offset > 0 && (
          <text x={CARD.x + 40} y={604} fontFamily="Cinzel" fontSize="12" fill={SOFT_INK}>
            {`… ${offset} lower ${offset === 1 ? 'step' : 'steps'}`}
          </text>
        )}
        <text x={CARD.x + 30} y={140} fontFamily="Cinzel" fontSize="13" fill={SOFT_INK}>
          {`${top} ${top === 1 ? 'step' : 'steps'} so far`}
        </text>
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
  const [gate, setGate] = useState(0);
  const [ops, setOps] = useState('');
  const [verdicts, setVerdicts] = useState<(Verdict | null)[]>(GATES.map(() => null));
  const [quick, setQuick] = useState(true);
  const [miss, setMiss] = useState(0);
  const live = api.active && !api.done;
  const n = GATES[gate];
  const goal = target(n);
  const exps = ladderExponents(ops);
  const e = exps[exps.length - 1];
  const atGoal = e === goal;

  useEffect(() => {
    if (api.phase === 'experiment' && live && gate === 0 && ops === '') {
      api.setFeedback({
        tone: 'info',
        at: 'start',
        title: 'Climb to 2¹²',
        body: 'You stand on 2¹ = 2. Square to double the power, or multiply by 2 to add one to it. Every value is read on a clock of 13. Reach exactly 2¹², then judge the gate.',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const slip = (title: string, body: string) => {
    api.attempt();
    setMiss((m) => m + 1);
    api.setFeedback({ tone: 'warn', at: 'stair', title, body });
  };

  const step = (op: 'S' | 'M') => {
    if (!live || atGoal) return;
    const next = op === 'S' ? e * 2 : e + 1;
    if (next > goal) {
      slip('Past the gate', `${op === 'S' ? 'Squaring' : 'Multiplying by 2'} would climb to 2${sup(next)}, above 2${sup(goal)}, and powers never come back down. Step down, or try the other move.`);
      return;
    }
    const nextOps = ops + op;
    setOps(nextOps);
    if (next === goal) {
      api.setFeedback({
        tone: 'info',
        at: 'stair',
        title: `The gate reads ${powMod(BASE, goal, n)}`,
        body: `2${sup(goal)} = ${powMod(BASE, goal, n)} on a clock of ${n}, reached in ${nextOps.length} steps. If ${n} is prime, Fermat’s little theorem says this must be 1. Judge the gate.`,
      });
    } else api.setFeedback(null);
  };

  const down = () => {
    if (!live || !ops) return;
    setOps(ops.slice(0, -1));
    api.setFeedback(null);
  };

  const judge = (v: Verdict) => {
    if (!live || !atGoal) return;
    const value = powMod(BASE, goal, n);
    if (v !== truth(n)) {
      slip(
        v === 'composite' ? 'It reads 1' : `It reads ${value}`,
        v === 'composite'
          ? `2${sup(goal)} = 1, exactly as for a prime. The test has found nothing against ${n}, so it may be prime.`
          : `A prime would give 1. Since 2${sup(goal)} = ${value}, ${n} cannot be prime, though the test names no factor.`,
      );
      return;
    }
    const nextVerdicts = verdicts.map((x, i) => (i === gate ? v : x));
    setVerdicts(nextVerdicts);
    const fast = ops.length === fewestSteps(goal);
    const stillQuick = quick && fast;
    if (!fast) setQuick(false);
    if (gate < GATES.length - 1) {
      setGate(gate + 1);
      setOps('');
      api.setFeedback({
        tone: 'success',
        at: `gate-${gate}`,
        title: v === 'composite' ? `${n} is not prime` : `${n} passes`,
        body:
          (v === 'composite' ? `2${sup(goal)} = ${value}, not 1: a witness that ${n} is composite. ` : `2${sup(goal)} = 1, as Fermat’s little theorem promises for a prime. `) +
          (fast ? `And in the fewest steps, ${ops.length}. ` : `It can be done in ${fewestSteps(goal)} steps. `) +
          `Next, the gate of ${GATES[gate + 1]}: climb to 2${sup(target(GATES[gate + 1]))}.`,
      });
      return;
    }
    if (stillQuick) api.addBonus({ id: 'quick', label: 'Bonus: every gate climbed in the fewest steps', knowledge: 12 });
    api.complete({});
    api.setFeedback({
      tone: 'success',
      at: 'open',
      title: 'The Doubling Stair stands',
      body: '341 passes the test too. But the keeper smiles: 341 = 11 × 31. A composite number that reads 1 has fooled the test, and base 2 is a lying witness. The Doubling Stair is restored.',
    });
  };

  // Keyboard: S squares, M multiplies, Backspace steps down; P and C judge.
  useEffect(() => {
    if (!live) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.target instanceof HTMLInputElement || ev.metaKey || ev.ctrlKey) return;
      const k = ev.key.toLowerCase();
      if (k === 's') step('S');
      else if (k === 'm') step('M');
      else if (k === 'backspace') down();
      else if (k === 'p') judge('maybe');
      else if (k === 'c') judge('composite');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const finished = api.phase === 'discover';
  const showGate = finished ? 1 : gate;
  const showOps = finished ? 'SSMSMSSMS' : ops;
  const showVerdicts = finished ? GATES.map(truth) : verdicts;

  return (
    <>
      <StairBoard gate={showGate} ops={showOps} verdicts={showVerdicts} miss={miss ? `m${miss}` : null} lit={finished || api.done} />
      {api.phase === 'experiment' && (
        <div className="board-status forest-panel seal-bar">
          {live && !atGoal ? (
            <>
              <button className="btn small ghost" onClick={() => step('S')} aria-keyshortcuts="S">
                Square: power × 2
              </button>
              <button className="btn small ghost" onClick={() => step('M')} aria-keyshortcuts="M">
                Multiply by 2: power + 1
              </button>
              <button className="btn small ghost" onClick={down} disabled={!ops} aria-keyshortcuts="Backspace">
                Step down
              </button>
            </>
          ) : live ? (
            <>
              <button className="btn small ghost" onClick={() => judge('maybe')} aria-keyshortcuts="P">
                It reads 1: may be prime
              </button>
              <button className="btn small ghost" onClick={() => judge('composite')} aria-keyshortcuts="C">
                It is not 1: not prime
              </button>
              <button className="btn small ghost" onClick={down} aria-keyshortcuts="Backspace">
                Step down
              </button>
            </>
          ) : (
            <span>{api.done ? 'The stair stands' : 'Watch the stair'}</span>
          )}
        </div>
      )}
      <SidePanel
        api={api}
        levelId="a1-stair"
        question={`A traveller tries base 3 at the gate of 91 and finds 3⁹⁰ = ${RIDDLE_POWER} on a clock of 91. What does that prove?`}
        options={[
          { id: 'prime', text: '91 is prime after all' },
          { id: 'nothing', text: 'Nothing: 3 is a lying witness for 91' },
          { id: 'composite', text: '91 is composite' },
        ]}
        answer="nothing"
        explain={
          <>
            A reading of 1 proves nothing, so 3 cannot settle it. But 2 already gave 64, and one failing base is enough: 91 = 7 × 13 is composite, and 3 is a <b>lying witness</b>.
          </>
        }
        replay="You have climbed the stair before. Try to reach every gate in the fewest steps."
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The challenge                                                        */
/* ------------------------------------------------------------------ */

export const stair: LevelConfig = {
  id: 'a1-stair',
  story: [
    {
      text: 'Arcanum keeps the kingdom’s secrets, and its gates open only to numbers that might be prime. The Chaos has jammed them, and the gatekeepers can no longer tell a prime from a fake.',
      at: 'keep',
      focus: { vertices: ['keep'] },
    },
    {
      text: 'Each gatekeeper asks for the same thing: 2 raised to one less than the gate’s number, read on a clock of that number. If the number is prime, Fermat’s little theorem says the answer is 1.',
      at: 'target',
      focus: { vertices: ['target'] },
    },
    {
      text: 'Multiplying by 2 hundreds of times would take all night. The Doubling Stair is faster: squaring doubles the power in a single step.',
      at: 'stair',
      focus: { vertices: ['stair'] },
    },
  ],
  objective: 'Climb from 2¹ to the power each gatekeeper asks for, by squaring and multiplying by 2. Then judge from the reading whether the gate’s number may be prime.',
  predict: {
    kind: 'count',
    prompt: 'Squaring doubles the power; multiplying by 2 adds one to it. Starting on 2¹, how few steps can reach 2¹²?',
    max: 12,
    unit: ['step', 'steps'],
    token: 'candle',
    correct: (k) => k === PREDICTED,
    explain: (
      <>
        <b>Four.</b> Square to 2², multiply to 2³, square to 2⁶, square to 2¹². Read backwards, every even power is a square and every odd one is a multiplication: that is 12 = 1100 in binary.
      </>
    ),
  },
  hints: [
    'Work backwards from the target: an even power is the square of half of it, and an odd power is one more than an even one.',
    'Write the target in binary. After the first 1, square once for every digit, and multiply by 2 as well wherever the digit is 1. Then a reading other than 1 proves the number composite.',
    '12 = 1100₂: square, multiply, square, square. 90 = 1011010₂ and 340 = 101010100₂ take 9 and 11 steps. Only the gate of 91 does not read 1.',
  ],
  exam: {
    prompt: 'On a clock of 561, every base b that shares no factor with 561 gives b⁵⁶⁰ = 1. What follows?',
    options: [
      { id: 'prime', text: '561 is prime' },
      { id: 'nothing', text: 'Nothing certain: the test finds no witness' },
      { id: 'composite', text: '561 is composite, because the test says so' },
    ],
    correct: 'nothing',
    explain: (
      <>
        Fermat’s test can only ever prove a number <b>composite</b>. A reading of 1 is what a prime gives, but liars give it too. 561 = 3 × 11 × 17 fools every such base: it is a Carmichael number, and stronger tests are needed to catch it.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'Fast powers, and a test that can only say no',
    steps: [
      {
        text: (
          <>
            <b>Square-and-multiply</b> reads the exponent in binary. 90 = 1011010₂: after the first 1, square for every digit and multiply as well for every 1. Nine steps instead of 89, and every value stays below the clock’s size.
          </>
        ),
        focus: { vertices: ['stair'] },
      },
      {
        text: (
          <>
            <b>Fermat’s little theorem</b>: if p is prime and p does not divide b, then bᵖ⁻¹ = 1 on a clock of p. So when 2⁹⁰ = 64 on a clock of 91, 91 cannot be prime. The test proves it without finding the factors 7 and 13.
          </>
        ),
        focus: { vertices: ['gate-1'] },
      },
      {
        text: (
          <>
            The other way round fails. 341 = 11 × 31, yet 2³⁴⁰ = 1: base 2 is a <b>lying witness</b>. A reading of 1 only says the number may be prime. Trying other bases catches most liars: 3³⁴⁰ is not 1 on a clock of 341.
          </>
        ),
        focus: { vertices: ['gate-2'] },
      },
      {
        text: <>Fast powers make the test quick even for numbers with hundreds of digits: about two steps per binary digit. The keepers of Arcanum use it to find the huge primes their seals are built from.</>,
        focus: { vertices: ['keep'] },
      },
    ],
  }),
};
