import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { useGame } from '../../game/store';
import { add, brewMarks, mod, mul } from '../../math/ring';
import { pressable } from '../pressable';

/* ------------------------------------------------------------------ */
/* The cauldron and its ledger                                          */
/* ------------------------------------------------------------------ */

/** The Great Cauldron holds six measures: arithmetic in ℤ₆. */
const N = 6;
const MARKS = Array.from({ length: N }, (_, i) => i);

export interface LedgerLine {
  /** The recipe as the alchemists wrote it. */
  recipe: string;
  answer: number;
  /** What the cauldron pours, from empty, to brew it. */
  pours: number[];
  /** How the cauldron works it out, shown after a slip. */
  why: string;
}

const helpings = (a: number, k: number) =>
  brewMarks(a, k, N)
    .map((m, i) => ((i + 1) * a >= N ? `${(i + 1) * a} → ${m}` : `${m}`))
    .join(', ');

/** The ledger: two routes to the same brew, and a surprise on the way. */
export const LEDGER: LedgerLine[] = [
  { recipe: '5 + 3', answer: add(5, 3, N), pours: [5, 3], why: 'Pour 5, then 3 more. Past 5 the cauldron overflows and starts again from empty: 6 is 0, 7 is 1, 8 is 2.' },
  { recipe: '4 × (5 + 3)', answer: mul(4, add(5, 3, N), N), pours: [2, 2, 2, 2], why: `Line 1 left 2 measures. Brewing × 4 pours that much four times from empty: ${helpings(2, 4)}.` },
  { recipe: '4 × 5', answer: mul(4, 5, N), pours: [5, 5, 5, 5], why: `Brewing × 4 pours 5 four times from empty: ${helpings(5, 4)}.` },
  { recipe: '4 × 3', answer: mul(4, 3, N), pours: [3, 3, 3, 3], why: `Brewing × 4 pours 3 four times from empty: ${helpings(3, 4)}.` },
  { recipe: '4 × 5 + 4 × 3', answer: add(mul(4, 5, N), mul(4, 3, N), N), pours: [mul(4, 5, N), mul(4, 3, N)], why: 'Add what lines 3 and 4 left in the cauldron: 2 and 0.' },
];
/** The prediction: 4 × (5 + 3) in the six-measure cauldron. */
export const PREDICTED = LEDGER[1].answer;
/** Recipes of their own the player brews both ways. */
const OWN_RECIPES = 3;

/* ------------------------------------------------------------------ */
/* The board                                                           */
/* ------------------------------------------------------------------ */

const CX = 270;
const CY = 300;
const RIM = 176;
const DIAL = 146;
const BREW_R = 112;
const CARD_X = 540;
const CARD_W = 420;
const CARD_Y = 70;
const CARD_H = 450;
const LINE_Y = (i: number) => CARD_Y + 120 + i * 68;
const CELL = 54;
const CELL_X = CARD_X + CARD_W - 96;
const PHONE_VIEW = '64 60 910 470';
const INK = '#3e3022';

const markAt = (m: number, r: number) => {
  const a = -Math.PI / 2 + (m * 2 * Math.PI) / N;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)] as const;
};

function Workshop() {
  return (
    <g>
      <defs>
        <pattern id="rh-flags" width="120" height="80" patternUnits="userSpaceOnUse">
          <rect width="120" height="80" fill="#b9ae8a" />
          <path d="M0 0 H120 M0 40 H120 M0 0 V40 M60 0 V40 M30 40 V80 M90 40 V80" stroke="#a39776" strokeWidth="3" />
        </pattern>
        <radialGradient id="rh-hearth">
          <stop offset="0.55" stopColor="#f0a24a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f0a24a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="-400" y="-300" width="1800" height="1240" fill="url(#rh-flags)" />
      <circle cx={CX} cy={CY} r={RIM + 60} fill="url(#rh-hearth)" />
    </g>
  );
}

interface CauldronProps {
  /** Measures poured so far, never wrapped: the ladle turns one mark per measure. */
  turn: number;
  /** Set while the cauldron is emptied, so the ladle jumps home instead of turning back. */
  instant: boolean;
  splash: number;
  caption: string | null;
  focus: boolean;
}

function GreatCauldron({ turn, instant, splash, caption, focus }: CauldronProps) {
  const mark = mod(turn, N);
  return (
    <g>
      {focus && <circle cx={CX} cy={CY} r={RIM + 16} className="focus-place" />}
      <circle cx={CX} cy={CY + 8} r={RIM + 4} fill={INK} opacity="0.25" />
      <circle cx={CX} cy={CY} r={RIM} fill="#3f3a36" />
      <circle cx={CX} cy={CY} r={RIM - 8} fill="none" stroke="#5a524b" strokeWidth="4" />
      {/* The brew: fuller the more measures it holds */}
      <circle cx={CX} cy={CY} r={DIAL - 22} fill="#2f4d44" />
      <circle cx={CX} cy={CY} r={mark === 0 ? 10 : 24 + (BREW_R - 24) * (mark / (N - 1))} fill="#7fc4a6" style={{ transition: 'r 0.45s' }} />
      {/* The dial of six marks round the rim; the spout overflows at 0 */}
      {MARKS.map((m) => {
        const [x, y] = markAt(m, DIAL);
        const on = m === mark;
        return (
          <g key={m}>
            <circle cx={x} cy={y} r="19" fill={on ? '#f3d27a' : '#e9dcc0'} stroke={on ? '#8f6a2c' : '#a58e5a'} strokeWidth={on ? 3 : 1.5} />
            <text x={x} y={y + 7} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="20" fill={INK}>
              {m}
            </text>
          </g>
        );
      })}
      {/* The ladle, pointing at the mark the cauldron has reached */}
      <g style={{ transform: `translate(${CX}px, ${CY}px) rotate(${turn * (360 / N)}deg)`, transition: instant ? 'none' : 'transform 0.6s cubic-bezier(.4,0,.3,1)' }}>
        <path d="M-5 0 L-3 -118 H3 L5 0Z" fill="#8a6a44" stroke={INK} strokeWidth="1" />
        <circle cy="-118" r="7" fill="#c69b52" stroke={INK} strokeWidth="1.2" />
        <circle r="12" fill="#8a6a44" stroke={INK} strokeWidth="1.5" />
      </g>
      <text x={CX} y={CY + 54} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="40" fill="#f6eedc" stroke="#2f4d44" strokeWidth="5" paintOrder="stroke">
        {mark}
      </text>
      {/* Overflow at the spout */}
      {splash > 0 && (
        <g key={splash} className="overflow-splash">
          {[-18, -6, 6, 18].map((dx, i) => (
            <circle key={dx} cx={CX + dx} cy={CY - RIM - 6 - (i % 2) * 8} r="5" fill="#7fc4a6" />
          ))}
        </g>
      )}
      {caption && (
        <text x={CX} y={CY + RIM + 40} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="17" fill={INK}>
          {caption}
        </text>
      )}
    </g>
  );
}

function Ledger({
  written,
  active,
  missed,
  reveal,
  focus,
  focusLine,
  onCell,
}: {
  written: (number | null)[];
  active: number | null;
  missed: string | null;
  reveal: boolean;
  focus: boolean;
  focusLine: (i: number) => boolean;
  onCell: (i: number) => void;
}) {
  return (
    <g>
      {focus && <rect x={CARD_X - 12} y={CARD_Y - 12} width={CARD_W + 24} height={CARD_H + 24} rx="14" className="focus-place" />}
      <rect x={CARD_X} y={CARD_Y} width={CARD_W} height={CARD_H} rx="8" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="2" />
      <rect x={CARD_X + 8} y={CARD_Y + 8} width={CARD_W - 16} height={CARD_H - 16} rx="5" fill="none" stroke="#d6c39c" />
      <text x={CARD_X + CARD_W / 2} y={CARD_Y + 46} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="22" fill={INK}>
        The Alchemists’ Ledger
      </text>
      <text x={CARD_X + CARD_W / 2} y={CARD_Y + 72} textAnchor="middle" fontFamily="Cinzel" fontSize="14" fill="#7a6648">
        six measures to the cauldron
      </text>
      {LEDGER.map((line, i) => {
        const y = LINE_Y(i);
        const v = written[i];
        const on = active === i;
        const miss = missed?.split('#')[0] === String(i);
        return (
          <g key={i}>
            {focusLine(i) && <rect x={CARD_X + 14} y={y - 34} width={CARD_W - 28} height="60" rx="10" className="focus-place" />}
            {i === 2 && <path d={`M${CARD_X + 24} ${y - 38} H${CARD_X + CARD_W - 24}`} stroke="#d6c39c" strokeDasharray="4 6" />}
            <text x={CARD_X + 30} y={y + 8} fontFamily="Cinzel" fontWeight="700" fontSize="15" fill="#a58e5a">
              {i + 1}.
            </text>
            <text x={CARD_X + 60} y={y + 9} fontFamily="Cinzel" fontWeight="700" fontSize="24" fill={INK}>
              {line.recipe}
            </text>
            <text x={CELL_X - 22} y={y + 9} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="24" fill={INK}>
              =
            </text>
            <g {...pressable(`Line ${i + 1}, ${line.recipe}: ${v ?? (on ? 'enter the measures' : 'not written yet')}`, () => onCell(i))}>
              <rect
                key={miss ? missed! : 'cell'}
                className={miss ? 'cell-miss' : undefined}
                x={CELL_X}
                y={y - CELL / 2}
                width={CELL}
                height={CELL}
                rx="6"
                fill={v !== null ? '#fbf6ea' : on ? '#fff3d6' : 'rgba(74,66,88,.08)'}
                stroke={on ? '#c69b52' : '#cbbd9c'}
                strokeWidth={on ? 4 : 1.5}
              />
              <text x={CELL_X + CELL / 2} y={y + 9} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize={v !== null ? 26 : 20} fill={v !== null ? INK : on ? '#7a5a1c' : '#a99c80'} opacity={v === null && reveal ? 0.45 : 1}>
                {v ?? (reveal ? line.answer : '?')}
              </text>
            </g>
            {v !== null && <path d={`M${CELL_X + CELL + 10} ${y} l6 7 l12 -14`} stroke="#4f7f4a" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
          </g>
        );
      })}
      {written[1] !== null && written[4] !== null && (
        <path d={`M${CARD_X + 18} ${LINE_Y(1)} C ${CARD_X - 10} ${LINE_Y(1) + 60} ${CARD_X - 10} ${LINE_Y(4) - 60} ${CARD_X + 18} ${LINE_Y(4)}`} stroke="#c69b52" strokeWidth="3" fill="none" strokeDasharray="5 5" />
      )}
    </g>
  );
}

interface Recipe {
  a: number;
  b: number;
  c: number;
}

function ShortcutCard({ r, brewed, tried, focus, onSlot }: { r: Recipe; brewed: boolean; tried: number; focus: boolean; onSlot: (k: keyof Recipe) => void }) {
  const left = mul(r.a, add(r.b, r.c, N), N);
  const ab = mul(r.a, r.b, N);
  const ac = mul(r.a, r.c, N);
  const right = add(ab, ac, N);
  const slot = (k: keyof Recipe, x: number, y: number) => (
    <g {...pressable(`${k} is ${r[k]}: press to change it`, () => onSlot(k))}>
      <rect x={x - 22} y={y - 30} width="44" height="44" rx="6" fill="#fff3d6" stroke="#c69b52" strokeWidth="2.5" />
      <text x={x} y={y + 2} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="24" fill={INK}>
        {r[k]}
      </text>
    </g>
  );
  const row = (y: number, label: string, parts: string, value: number) => (
    <g>
      <text x={CARD_X + 30} y={y} fontFamily="Cinzel" fontWeight="700" fontSize="15" fill="#7a6648">
        {label}
      </text>
      <text x={CARD_X + 30} y={y + 32} fontFamily="Cinzel" fontWeight="700" fontSize="20" fill={INK}>
        {brewed ? parts : '…'}
      </text>
      {brewed && (
        <text x={CARD_X + CARD_W - 40} y={y + 32} textAnchor="end" fontFamily="Cinzel" fontWeight="700" fontSize="26" fill="#2f5a2c">
          {value}
        </text>
      )}
    </g>
  );
  return (
    <g>
      {focus && <rect x={CARD_X - 12} y={CARD_Y - 12} width={CARD_W + 24} height={CARD_H + 24} rx="14" className="focus-place" />}
      <rect x={CARD_X} y={CARD_Y} width={CARD_W} height={CARD_H} rx="8" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="2" />
      <rect x={CARD_X + 8} y={CARD_Y + 8} width={CARD_W - 16} height={CARD_H - 16} rx="5" fill="none" stroke="#d6c39c" />
      <text x={CARD_X + CARD_W / 2} y={CARD_Y + 46} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="22" fill={INK}>
        The Alchemists’ Shortcut
      </text>
      <text x={CARD_X + CARD_W / 2} y={CARD_Y + 72} textAnchor="middle" fontFamily="Cinzel" fontSize="14" fill="#7a6648">
        recipes of your own · {Math.min(tried, OWN_RECIPES)} of {OWN_RECIPES} brewed
      </text>
      <text x={CARD_X + 40} y={CARD_Y + 134} fontFamily="Cinzel" fontWeight="700" fontSize="26" fill={INK}>
        a
      </text>
      {slot('a', CARD_X + 92, CARD_Y + 134)}
      <text x={CARD_X + 150} y={CARD_Y + 134} fontFamily="Cinzel" fontWeight="700" fontSize="26" fill={INK}>
        b
      </text>
      {slot('b', CARD_X + 202, CARD_Y + 134)}
      <text x={CARD_X + 260} y={CARD_Y + 134} fontFamily="Cinzel" fontWeight="700" fontSize="26" fill={INK}>
        c
      </text>
      {slot('c', CARD_X + 312, CARD_Y + 134)}
      {row(CARD_Y + 196, `One way: ${r.a} × (${r.b} + ${r.c})`, `${r.a} × ${add(r.b, r.c, N)}`, left)}
      {row(CARD_Y + 286, `Other way: ${r.a} × ${r.b} + ${r.a} × ${r.c}`, `${ab} + ${ac}`, right)}
      {brewed && (
        <text x={CARD_X + CARD_W / 2} y={CARD_Y + 410} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="18" fill={left === right ? '#2f5a2c' : '#7d3128'}>
          {left === right ? 'Both ways, the same brew' : 'The routes differ!'}
        </text>
      )}
    </g>
  );
}

interface BoardProps {
  turn: number;
  instant: boolean;
  splash: number;
  caption: string | null;
  stage: 'ledger' | 'shortcut';
  written: (number | null)[];
  active: number | null;
  missed: string | null;
  reveal: boolean;
  recipe: Recipe;
  brewed: boolean;
  tried: number;
  onCell: (i: number) => void;
  onSlot: (k: keyof Recipe) => void;
}

function CauldronBoard(p: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const anchors: Record<string, { x: number; y: number; below?: boolean }> = {
    cauldron: { x: CX + 130, y: CY - RIM + 30 },
    // Under the ledger card, so the opening note leaves the recipes in view.
    start: narrow ? { x: CARD_X + CARD_W / 2, y: CARD_Y + 40 } : { x: CARD_X + CARD_W / 2, y: CARD_Y + CARD_H, below: true },
    spout: { x: CX, y: CY - RIM },
    ledger: { x: CARD_X + CARD_W / 2, y: CARD_Y + 40 },
    recipe: { x: CARD_X + CARD_W / 2, y: CARD_Y + 110 },
  };
  LEDGER.forEach((_, i) => (anchors[`l${i + 1}`] = { x: CELL_X + CELL / 2, y: LINE_Y(i) - 20 }));

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The Great Cauldron and the alchemists' ledger">
        <ArtDefs />
        <Workshop />
        <GreatCauldron turn={p.turn} instant={p.instant} splash={p.splash} caption={p.caption} focus={focused.has('cauldron')} />
        {p.stage === 'ledger' ? (
          <Ledger written={p.written} active={p.active} missed={p.missed} reveal={p.reveal} focus={focused.has('ledger')} focusLine={(i) => focused.has(`l${i + 1}`)} onCell={p.onCell} />
        ) : (
          <ShortcutCard r={p.recipe} brewed={p.brewed} tried={p.tried} focus={focused.has('recipe')} onSlot={p.onSlot} />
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

const POUR_MS = 650;

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const [written, setWritten] = useState<(number | null)[]>(LEDGER.map(() => null));
  const [active, setActive] = useState<number | null>(null);
  const [missed, setMissed] = useState<{ i: number; n: number } | null>(null);
  const [slips, setSlips] = useState(0);
  const [turn, setTurn] = useState(0);
  const [instant, setInstant] = useState(true);
  const [splash, setSplash] = useState(0);
  const [caption, setCaption] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [recipe, setRecipe] = useState<Recipe>({ a: 2, b: 4, c: 5 });
  const [brewed, setBrewed] = useState(false);
  const [tried, setTried] = useState<string[]>([]);
  const [riddle, setRiddle] = useState<string | null>(null);
  const [riddleShown, setRiddleShown] = useState(false);
  const timers = useRef<number[]>([]);
  const live = api.active && !api.done;
  const inPlay = api.phase === 'experiment' || api.phase === 'discover';
  const ledgerDone = written.every((v) => v !== null);
  const [shortcutOpen, setShortcutOpen] = useState(false);
  const stage: 'ledger' | 'shortcut' = ledgerDone && shortcutOpen && api.phase === 'experiment' ? 'shortcut' : 'ledger';

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  useEffect(() => {
    if (api.phase === 'experiment' && live && !written.some((v) => v !== null)) {
      setActive(0);
      api.setFeedback({
        tone: 'info',
        at: 'start',
        title: 'Rewrite the ledger',
        body: 'For each recipe, work out where it leaves the cauldron’s dial and write that number of measures. Use the dial to count on: after 5 comes 0 again. The cauldron brews each line you write to check it.',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  /** Empty the cauldron, then pour each amount in turn, one helping every POUR_MS. */
  const brew = (pours: number[], label: (k: number, total: number) => string, then: () => void) => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setBusy(true);
    setInstant(true);
    setTurn(0);
    setCaption(null);
    let total = 0;
    pours.forEach((x, k) => {
      timers.current.push(
        window.setTimeout(
          () => {
            const before = total;
            total += x;
            setInstant(false);
            setTurn(total);
            if (Math.floor(total / N) > Math.floor(before / N)) setSplash((s) => s + 1);
            setCaption(label(k, total));
          },
          120 + k * POUR_MS,
        ),
      );
    });
    timers.current.push(
      window.setTimeout(
        () => {
          setBusy(false);
          then();
        },
        120 + pours.length * POUR_MS + 200,
      ),
    );
  };

  const onCell = (i: number) => {
    if (!live || busy || stage !== 'ledger' || written[i] !== null) return;
    // Lines are brewed in order: each builds on the ones before.
    const first = written.indexOf(null);
    setActive(first);
    if (i !== first) api.setFeedback({ tone: 'info', at: `l${first + 1}`, title: `Line ${first + 1} first`, body: 'Each line of the ledger builds on the ones above it, so they are written in order.' });
  };

  const answer = (v: number) => {
    if (!live || busy || active === null) return;
    const i = active;
    const line = LEDGER[i];
    if (v !== line.answer) {
      api.attempt();
      setSlips((n) => n + 1);
      setMissed({ i, n: (missed?.n ?? 0) + 1 });
      api.setFeedback({ tone: 'warn', at: `l${i + 1}`, title: `Not ${v}`, body: line.why });
      return;
    }
    const w = written.map((x, k) => (k === i ? v : x));
    setWritten(w);
    setMissed(null);
    setActive(null);
    const helping = (k: number, total: number) =>
      line.pours.length === 2 && i !== 4 ? `${k ? 'then' : 'Pour'} ${line.pours[k]}: ${total}${total >= N ? ` → ${mod(total, N)}` : ''}` : `Helping ${k + 1} of ${line.pours.length}: ${total}${total >= N ? ` → ${mod(total, N)}` : ''}`;
    const label = i === 4 ? (k: number, total: number) => (k ? `Then 4 × 3, which is 0: still ${mod(total, N)}` : `4 × 5 leaves ${line.pours[0]}`) : helping;
    api.setFeedback(null);
    brew(line.pours, label, () => {
      const next = i + 1 < LEDGER.length ? i + 1 : null;
      setActive(next);
      if (i === 0) api.setFeedback({ tone: 'success', at: 'spout', title: 'It overflowed', body: '5 + 3 is 8 measures, but the cauldron holds six: it overflowed once and kept counting, to 2. Next, brew that mixture four times over.' });
      else if (i === 1)
        api.setFeedback({ tone: 'success', at: 'l2', title: 'Four helpings of 2', body: 'Brewing × 4 is pouring the same amount four times from empty. Now the other route: brew 5 and 3 separately, then pour the two together.' });
      else if (i === 2) api.setFeedback({ tone: 'success', at: 'l3', title: 'Four helpings of 5', body: '20 measures overflow the cauldron three times, leaving 2. Now brew the 3 on its own, four times over.' });
      else if (i === 3)
        api.setFeedback({
          tone: 'warn',
          at: 'l4',
          title: 'The cauldron is empty!',
          body: 'Four helpings of 3 are 12 measures: exactly two whole overflows, so nothing is left. Neither 4 nor 3 is empty, yet together they brew to nothing. Ordinary numbers never do that.',
        });
      else if (i === 4) {
        api.setFeedback({
          tone: 'success',
          at: 'l5',
          title: 'Both routes agree',
          body: '4 × (5 + 3) and 4 × 5 + 4 × 3 both leave 2 measures. The alchemists trust this shortcut for every recipe. Test it on three recipes of your own: press Test the shortcut.',
        });
      } else api.setFeedback(null);
    });
  };

  const onSlot = (k: keyof Recipe) => {
    if (!live || busy || stage !== 'shortcut') return;
    setRecipe((r) => ({ ...r, [k]: mod(r[k] + 1, N) }));
    setBrewed(false);
  };

  const brewBoth = () => {
    if (!live || busy || stage !== 'shortcut') return;
    const { a, b, c } = recipe;
    const sum = add(b, c, N);
    brew(
      Array.from({ length: a }, () => sum),
      (k, total) => `Helping ${k + 1} of ${a}: ${b} + ${c} = ${sum}, so ${mod(total, N)}`,
      () => {
        setBrewed(true);
        const key = `${a},${b},${c}`;
        if (a < 2) {
          api.setFeedback({ tone: 'info', at: 'recipe', title: `Brewing × ${a} is too easy`, body: `× ${a} ${a ? 'just pours the mixture once' : 'pours nothing at all'}. Choose an a of at least 2 for a real test.` });
          return;
        }
        const t = tried.includes(key) ? tried : [...tried, key];
        setTried(t);
        const left = mul(a, sum, N);
        if (t.length >= OWN_RECIPES) {
          if (!slips) api.addBonus({ id: 'no-slips', label: 'Bonus: rewrote the ledger without a slip', knowledge: 12 });
          api.complete({});
          api.setFeedback({
            tone: 'success',
            at: 'recipe',
            title: 'The shortcut always holds',
            body: (
              <>
                Every recipe brewed the same both ways: here, both give <b>{left}</b>. Multiplying spreads over adding, even when the cauldron overflows. The Great Cauldron is restored.
              </>
            ),
          });
        } else
          api.setFeedback({
            tone: 'success',
            at: 'recipe',
            title: `Both ways: ${left}`,
            body: `${tried.includes(key) ? 'You brewed this recipe already. ' : ''}${OWN_RECIPES - t.length} more recipe${OWN_RECIPES - t.length > 1 ? 's' : ''} to go: change a, b or c and brew again.`,
          });
      },
    );
  };

  // Keyboard: digits 0–5 write the ledger; B brews both ways.
  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (stage === 'shortcut' && e.key.toLowerCase() === 'b') brewBoth();
      if (stage !== 'ledger' || active === null) return;
      if (/^[0-5]$/.test(e.key)) {
        e.preventDefault();
        answer(Number(e.key));
      } else if (e.key === 'Escape') setActive(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const RIDDLE = [
    { id: '3x5', text: '3 × 5' },
    { id: '4x6', text: '4 × 6' },
    { id: '5x7', text: '5 × 7' },
  ];
  const side = api.side
    ? createPortal(
        <div>
          {api.done && (
            <section className="scholar">
              <h3>Optional: the apprentice’s riddle</h3>
              <p className="lead">
                In the eight-measure cauldron next door, which of these brews leaves it <b>empty</b>?
              </p>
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
                      if (riddle === '4x6') api.addBonus({ id: 'riddle', label: "Bonus: solved the apprentice's riddle", knowledge: 10 });
                    }}
                  >
                    Answer the riddle
                  </button>
                </>
              )}
              {riddleShown && (
                <p>
                  <b>{riddle === '4x6' ? 'The apprentice grins.' : 'Not quite.'}</b> 3 × 5 = 15 leaves {mul(3, 5, 8)}, and 5 × 7 = 35 leaves {mul(5, 7, 8)}. But 4 × 6 = 24 is exactly three overflows of eight: the cauldron is <b>empty</b>,
                  though neither 4 nor 6 is.
                </p>
              )}
            </section>
          )}
          {state.levels['r1-cauldron'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have restored the cauldron before. Try to rewrite the ledger without a single slip.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  const shownWritten = api.phase === 'discover' ? LEDGER.map((l) => l.answer) : written;
  const padLine = active !== null ? LEDGER[active] : null;

  return (
    <>
      <CauldronBoard
        turn={turn}
        instant={instant}
        splash={splash}
        caption={inPlay ? caption : null}
        stage={stage}
        written={shownWritten}
        active={api.phase === 'experiment' && stage === 'ledger' && !busy ? active : null}
        missed={missed ? `${missed.i}#${missed.n}` : null}
        reveal={api.revealed && !api.done}
        recipe={recipe}
        brewed={brewed}
        tried={tried.length}
        onCell={onCell}
        onSlot={onSlot}
      />
      {inPlay && (
        <div className="board-status forest-panel seal-bar">
          {busy ? (
            <span>The cauldron is brewing…</span>
          ) : live && stage === 'ledger' && padLine ? (
            <span className="altar-pad" role="group" aria-label={`Measures left by ${padLine.recipe}`}>
              <b>{padLine.recipe} =</b>
              {MARKS.map((v) => (
                <button key={v} className="pad-key" onClick={() => answer(v)}>
                  {v}
                </button>
              ))}
              <button className="text-btn" aria-label="Stop writing this line" onClick={() => setActive(null)}>
                ✕
              </button>
            </span>
          ) : stage === 'ledger' && ledgerDone && api.phase === 'experiment' ? (
            <button className="btn small ghost" onClick={() => (setShortcutOpen(true), api.setFeedback(null))} disabled={!live}>
              ⚗ Test the shortcut
            </button>
          ) : stage === 'ledger' ? (
            <>
              <span>
                <span className="wide-only">Press the next line of the ledger to write it</span>
                <span className="phone-only">Press the next line</span>
              </span>
              <span>
                <span className="wide-only">Written </span>
                <b>{written.filter((v) => v !== null).length}</b> / {LEDGER.length}
              </span>
            </>
          ) : (
            <>
              <button className="btn small ghost" onClick={brewBoth} disabled={!live} aria-keyshortcuts="B">
                ⚗ Brew both ways
              </button>
              <span>
                <span className="wide-only">Press a, b or c to change it · </span>
                <b>{Math.min(tried.length, OWN_RECIPES)}</b> / {OWN_RECIPES}
              </span>
            </>
          )}
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {`The cauldron holds ${mod(turn, N)} measures.${caption ? ` ${caption}.` : ''}`}
      </p>
      {side}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The challenge                                                       */
/* ------------------------------------------------------------------ */

export const cauldron: LevelConfig = {
  id: 'r1-cauldron',
  story: [
    {
      text: 'The alchemists of Ringheim measure everything in the Great Cauldron. It holds six measures: pour in more, and it overflows back to empty and keeps counting.',
      at: 'cauldron',
      focus: { vertices: ['cauldron'] },
    },
    {
      text: 'They practise two arts. Pouring adds measures. Brewing repeats a mixture: brewing × 4 pours the same amount four times from empty.',
      at: 'cauldron',
    },
    {
      text: 'The Chaos smudged their ledger of recipes. Work out where each recipe leaves the cauldron, and the cauldron will brew it to check you.',
      at: 'ledger',
      focus: { vertices: ['ledger'] },
    },
  ],
  objective: 'Rewrite the alchemists’ ledger, then test their shortcut on three recipes of your own.',
  predict: {
    kind: 'count',
    prompt: 'Pour 5 measures and 3 more into the six-measure cauldron, then brew the mixture × 4. How many measures does it hold at the end?',
    max: 5,
    unit: ['measure', 'measures'],
    token: 'candle',
    correct: (n) => n === PREDICTED,
    explain: (
      <>
        5 + 3 = 8 overflows once, leaving 2. Four helpings of 2 make 8 again, which overflows to <b>2</b>.
      </>
    ),
  },
  hints: [
    'The cauldron holds 6 measures: count on round the dial, and after 5 comes 0 again.',
    'Brewing 4 × 5 means pouring 5 four times from empty: count on 5 marks, four times over.',
    'The ledger reads 2, 2, 2, 0, 2. Then choose any a of at least 2, and any b and c, and brew both ways.',
  ],
  exam: {
    prompt: 'An alchemist must brew 7 × 5 + 7 × 3 in an eight-measure cauldron. Her apprentice brews 7 × (5 + 3) instead. What does his cauldron hold?',
    options: [
      { id: '0', text: '0: 5 + 3 overflows to empty, and seven helpings of nothing are nothing' },
      { id: '56', text: '56: seven times eight' },
      { id: 'differs', text: 'Something different from hers: the shortcut fails when the cauldron overflows' },
    ],
    correct: '0',
    explain: (
      <>
        In eight measures, 5 + 3 = 8 overflows to 0, so 7 × (5 + 3) = 7 × 0 = <b>0</b>. Her way agrees: 7 × 5 = 35 leaves 3, 7 × 3 = 21 leaves 5, and 3 + 5 = 8 leaves 0. The distributive law survives the overflow.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'Rings: two operations that work together',
    steps: [
      {
        text: (
          <>
            The cauldron counts round a dial of six marks: 5 + 3 = 8 overflows to <b>2</b>. These are the numbers 0 to 5 with adding and multiplying done <b>modulo 6</b>, written ℤ₆.
          </>
        ),
        focus: { vertices: ['cauldron', 'l1'] },
      },
      {
        text: (
          <>
            Brewing is multiplying: 4 × 5 is four helpings of 5, which is 20 measures, and 20 overflows three times to leave <b>2</b>.
          </>
        ),
        focus: { vertices: ['l3'] },
      },
      {
        text: (
          <>
            Both routes agreed: 4 × (5 + 3) = 4 × 5 + 4 × 3. Multiplying <b>distributes</b> over adding, and it did for every recipe you tried, overflowing or not.
          </>
        ),
        focus: { vertices: ['l2', 'l5'] },
      },
      {
        text: (
          <>
            A collection with adding and multiplying like this is a <b>ring</b>: adding makes a group, as in Symmetria; multiplying is associative; and multiplying distributes over adding. ℤ₆ is a ring, and so is every ℤₙ.
          </>
        ),
        focus: { vertices: ['ledger'] },
      },
      {
        text: (
          <>
            But look at line 4: 4 × 3 = <b>0</b>, though neither 4 nor 3 is empty. In ordinary numbers that never happens. Such pairs are called <b>zero divisors</b>, and the Hall of Flasks is full of them.
          </>
        ),
        focus: { vertices: ['l4'] },
      },
    ],
  }),
};
