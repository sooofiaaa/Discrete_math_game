import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { useGame } from '../../game/store';
import { brewMarks, gcd, inverseOf, isDomain, isZeroDivisor, mod, mul } from '../../math/ring';
import { pressable } from '../pressable';

/* ------------------------------------------------------------------ */
/* The crucibles                                                       */
/* ------------------------------------------------------------------ */

/** The crucibles on trial: they hold 4 … 12 measures, arithmetic in ℤₙ. */
export const CRUCIBLES = [4, 5, 6, 7, 8, 9, 10, 11, 12];
/** The pure ones: no two non-empty measures brew to empty. Exactly the primes. */
export const PURE = CRUCIBLES.filter(isDomain);
/** The prediction: how many of the crucibles are pure. */
export const PREDICTED = PURE.length;
/** The Seven-Crucible, whose keys the player forges in the second part. */
export const SEVEN = 7;
export const SEVEN_FLASKS = [1, 2, 3, 4, 5, 6];
/** The partner b that brews with a zero divisor a to empty: n ÷ gcd(a, n). */
export const partnerIn = (a: number, n: number) => n / gcd(a, n);
/** The smallest factor of n, for naming an impurity. */
const smallestFactor = (n: number) => [2, 3, 5, 7, 11].find((p) => n % p === 0 && p < n) ?? null;

/* ------------------------------------------------------------------ */
/* The board                                                           */
/* ------------------------------------------------------------------ */

const INK = '#3e3022';
const GOLD = '#c69b52';
const CX = 270;
const CY = 300;
const RIM = 178;
const DIAL = 148;
const CARD_X = 540;
const CARD_W = 420;
const CARD_Y = 70;
const CARD_H = 470;
const POT_X = (i: number) => CARD_X + 80 + (i % 3) * 130;
const POT_Y = (i: number) => CARD_Y + 156 + Math.floor(i / 3) * 112;
const KEY_X = (i: number) => CARD_X + 112 + i * 54;
const PHONE_VIEW = '60 60 910 490';

const markAt = (m: number, n: number, r: number) => {
  const a = -Math.PI / 2 + (m * 2 * Math.PI) / n;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)] as const;
};

function Foundry() {
  return (
    <g>
      <defs>
        <pattern id="rh-slabs" width="140" height="90" patternUnits="userSpaceOnUse">
          <rect width="140" height="90" fill="#b4a98c" />
          <path d="M0 0 H140 M0 45 H140 M50 0 V45 M120 0 V45 M20 45 V90 M90 45 V90" stroke="#9e9376" strokeWidth="3" />
        </pattern>
        <radialGradient id="rh-white-heat">
          <stop offset="0.5" stopColor="#f6d27a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f6d27a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="-400" y="-300" width="1800" height="1240" fill="url(#rh-slabs)" />
      <circle cx={CX} cy={CY} r={RIM + 64} fill="url(#rh-white-heat)" />
    </g>
  );
}

interface DialProps {
  n: number | null;
  /** Measures brewed so far, never wrapped: the stirrer turns one mark per measure. */
  turn: number;
  instant: boolean;
  trail: number[];
  tone: 'empty' | 'one' | 'pure' | null;
  caption: string | null;
  focus: boolean;
}

function CrucibleDial({ n, turn, instant, trail, tone, caption, focus }: DialProps) {
  const size = n ?? 12;
  const mark = mod(turn, size);
  const small = size > 9;
  return (
    <g>
      {focus && <circle cx={CX} cy={CY} r={RIM + 16} className="focus-place" />}
      <circle cx={CX} cy={CY + 8} r={RIM + 4} fill={INK} opacity="0.25" />
      <circle cx={CX} cy={CY} r={RIM} fill="#5a5048" />
      <circle cx={CX} cy={CY} r={RIM - 8} fill="none" stroke="#7a6e62" strokeWidth="4" />
      <circle cx={CX} cy={CY} r={DIAL - 24} fill={tone === 'empty' ? '#3a3340' : '#6a3c22'} />
      <circle cx={CX} cy={CY} r={DIAL - 44} fill={tone === 'empty' ? '#4a4252' : tone === 'pure' ? '#f6e29a' : '#e9a65a'} opacity={tone === 'empty' ? 1 : 0.85} style={{ transition: 'fill 0.4s' }} />
      {n !== null &&
        Array.from({ length: n }, (_, m) => {
          const [x, y] = markAt(m, n, DIAL);
          const on = m === mark && turn > 0;
          const lit = trail.includes(m);
          return (
            <g key={`${n}-${m}`}>
              <circle
                cx={x}
                cy={y}
                r={small ? 16 : 19}
                fill={on ? (tone === 'empty' ? '#d9c3e0' : '#f3d27a') : lit ? '#f6dcb8' : '#e9dcc0'}
                stroke={m === 0 ? '#7d3128' : lit ? '#b06a3a' : '#a58e5a'}
                strokeWidth={m === 0 ? 3 : on ? 3 : 1.5}
              />
              <text x={x} y={y + (small ? 6 : 7)} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize={small ? 17 : 20} fill={INK}>
                {m}
              </text>
            </g>
          );
        })}
      {n !== null && (
        <g style={{ transform: `translate(${CX}px, ${CY}px) rotate(${turn * (360 / n)}deg)`, transition: instant ? 'none' : 'transform 0.32s cubic-bezier(.4,0,.3,1)' }}>
          <path d="M-4 0 L-3 -116 H3 L4 0Z" fill="#8a7a66" stroke={INK} strokeWidth="1" />
          <circle cy="-116" r="6" fill="#c8b89a" stroke={INK} strokeWidth="1.2" />
          <circle r="12" fill="#8a7a66" stroke={INK} strokeWidth="1.5" />
        </g>
      )}
      <text x={CX} y={CY + 56} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="36" fill="#f6eedc" stroke="#4a2a18" strokeWidth="5" paintOrder="stroke">
        {n === null ? '' : turn > 0 ? mark : tone === 'pure' ? '✦' : ''}
      </text>
      {n !== null && (
        <text x={CX} y={CY - 16} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="16" fill={tone === 'pure' ? '#5a3a10' : '#f6e6c6'}>
          {n} measures
        </text>
      )}
      {caption && (
        <text x={CX} y={CY + RIM + 40} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="17" fill={INK}>
          {caption}
        </text>
      )}
    </g>
  );
}

const card = (title: string, sub: string, focus: boolean) => (
  <g>
    {focus && <rect x={CARD_X - 12} y={CARD_Y - 12} width={CARD_W + 24} height={CARD_H + 24} rx="14" className="focus-place" />}
    <rect x={CARD_X} y={CARD_Y} width={CARD_W} height={CARD_H} rx="8" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="2" />
    <rect x={CARD_X + 8} y={CARD_Y + 8} width={CARD_W - 16} height={CARD_H - 16} rx="5" fill="none" stroke="#d6c39c" />
    <text x={CARD_X + CARD_W / 2} y={CARD_Y + 46} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="22" fill={INK}>
      {title}
    </text>
    <text x={CARD_X + CARD_W / 2} y={CARD_Y + 72} textAnchor="middle" fontFamily="Cinzel" fontSize="14" fill="#7a6648">
      {sub}
    </text>
  </g>
);

export type Verdict = { pure: true } | { pure: false; a: number; b: number };

function Pot({ n, x, y, verdict, active, ghost, miss, focus, onPress }: { n: number; x: number; y: number; verdict: Verdict | undefined; active: boolean; ghost: boolean; miss: string | null; focus: boolean; onPress: () => void }) {
  const pure = verdict?.pure === true;
  const impure = verdict && !verdict.pure;
  const f = smallestFactor(n);
  return (
    <g {...pressable(`Crucible of ${n} measures: ${pure ? 'pure' : impure ? `impure, ${verdict.a} × ${verdict.b} is empty` : 'not tested yet'}`, onPress)}>
      <rect x={x - 58} y={y - 62} width="116" height="104" rx="10" fill={active ? '#fff3d6' : 'transparent'} stroke={active ? GOLD : 'none'} strokeWidth="3" />
      {focus && <rect x={x - 62} y={y - 66} width="124" height="112" rx="12" className="focus-place" />}
      {pure && <circle cx={x} cy={y - 26} r="34" fill="#f6d27a" opacity="0.45" />}
      <g key={miss ?? 'pot'} className={miss ? 'cell-miss' : undefined}>
        <path d={`M${x - 30} ${y - 46} H${x + 30} L${x + 22} ${y - 4} H${x - 22}Z`} fill={impure ? '#8a8191' : pure ? '#d9b86a' : '#a89a80'} stroke={INK} strokeWidth="1.5" />
        <ellipse cx={x} cy={y - 46} rx="30" ry="7" fill={impure ? '#4a4252' : pure ? '#f6e29a' : '#e9a65a'} stroke={INK} strokeWidth="1.2" />
        {impure && <path d={`M${x + 22} ${y - 42} l-5 9 l6 5 l-4 10`} stroke="#2e2733" strokeWidth="2" fill="none" />}
      </g>
      <text x={x} y={y - 16} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="22" fill={INK}>
        {n}
      </text>
      <text x={x} y={y + 26} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize={verdict ? 15 : 16} fill={pure ? '#7a5a1c' : impure ? '#7d3128' : '#a99c80'} opacity={!verdict && ghost ? 0.6 : 1}>
        {pure ? 'pure' : impure ? `${verdict.a} × ${verdict.b} = 0` : ghost ? (f ? `${f} × ${n / f} = 0` : 'pure') : '?'}
      </text>
    </g>
  );
}

function Trial({
  verdicts,
  active,
  ghost,
  miss,
  focus,
  focusPot,
  onPot,
}: {
  verdicts: Record<number, Verdict>;
  active: number | null;
  ghost: boolean;
  miss: string | null;
  focus: boolean;
  focusPot: (n: number) => boolean;
  onPot: (n: number) => void;
}) {
  const done = CRUCIBLES.filter((n) => verdicts[n]).length;
  return (
    <g>
      {card('The Trial of Crucibles', 'find an impurity, or show it is pure', focus)}
      {CRUCIBLES.map((n, i) => (
        <Pot key={n} n={n} x={POT_X(i)} y={POT_Y(i)} verdict={verdicts[n]} active={active === n} ghost={ghost} miss={miss?.split('#')[0] === String(n) ? miss : null} focus={focusPot(n)} onPress={() => onPot(n)} />
      ))}
      <text x={CARD_X + CARD_W / 2} y={CARD_Y + 448} textAnchor="middle" fontFamily="Cinzel" fontSize="14" fill="#7a6648">
        crucibles tried · {done} of {CRUCIBLES.length}
      </text>
    </g>
  );
}

function KeyRow({ keys, active, missed, reveal, focus, onCell }: { keys: (number | null)[]; active: number | null; missed: string | null; reveal: boolean; focus: boolean; onCell: (i: number) => void }) {
  const done = keys.every((k) => k !== null);
  return (
    <g>
      {card('The Seven-Crucible’s Keys', 'in a pure crucible, does every flask have a key?', focus)}
      <text x={CARD_X + 28} y={CARD_Y + 150} fontFamily="Cinzel" fontWeight="700" fontSize="15" fill="#7a6648">
        flask
      </text>
      <text x={CARD_X + 28} y={CARD_Y + 236} fontFamily="Cinzel" fontWeight="700" fontSize="15" fill="#7a6648">
        key
      </text>
      {SEVEN_FLASKS.map((a, i) => {
        const x = KEY_X(i);
        const v = keys[i];
        const on = active === i;
        const miss = missed?.split('#')[0] === String(i);
        return (
          <g key={a}>
            <text x={x} y={CARD_Y + 152} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="26" fill={INK}>
              {a}
            </text>
            <path d={`M${x} ${CARD_Y + 166} V${CARD_Y + 196}`} stroke="#c9b48a" strokeWidth="2" strokeDasharray="3 4" />
            <g {...pressable(`Key of ${a}: ${v ?? (on ? 'enter the key' : 'not forged yet')}`, () => onCell(i))}>
              <rect
                key={miss ? missed! : 'cell'}
                className={miss ? 'cell-miss' : undefined}
                x={x - 23}
                y={CARD_Y + 202}
                width="46"
                height="50"
                rx="6"
                fill={v !== null ? '#fbf6ea' : on ? '#fff3d6' : 'rgba(74,66,88,.08)'}
                stroke={on ? GOLD : v !== null ? '#c69b52' : '#cbbd9c'}
                strokeWidth={on ? 4 : 1.5}
              />
              <text x={x} y={CARD_Y + 236} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize={v !== null ? 24 : 20} fill={v !== null ? '#7a5a1c' : on ? '#7a5a1c' : '#a99c80'} opacity={v === null && reveal ? 0.45 : 1}>
                {v ?? (reveal ? inverseOf(a, SEVEN) : '?')}
              </text>
            </g>
          </g>
        );
      })}
      <text x={CARD_X + CARD_W / 2} y={CARD_Y + 320} textAnchor="middle" fontFamily="Cinzel" fontSize="15" fill={INK}>
        a key k for flask a brews a × k to exactly 1
      </text>
      {done && (
        <text x={CARD_X + CARD_W / 2} y={CARD_Y + 400} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="18" fill="#2f5a2c">
          Every flask has a key: a field
        </text>
      )}
    </g>
  );
}

interface BoardProps {
  stage: 'trial' | 'keys';
  n: number | null;
  turn: number;
  instant: boolean;
  trail: number[];
  tone: DialProps['tone'];
  caption: string | null;
  verdicts: Record<number, Verdict>;
  activePot: number | null;
  potMiss: string | null;
  keys: (number | null)[];
  activeKey: number | null;
  keyMiss: string | null;
  reveal: boolean;
  onPot: (n: number) => void;
  onCell: (i: number) => void;
}

function CrucibleBoard(p: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const anchors: Record<string, { x: number; y: number; below?: boolean }> = {
    crucible: { x: CX + 130, y: CY - RIM + 30 },
    // Under the trial card, so the opening note leaves the crucibles in view.
    start: narrow ? { x: CARD_X + CARD_W / 2, y: CARD_Y + 40 } : { x: CARD_X + CARD_W / 2, y: CARD_Y + CARD_H, below: true },
    zero: { x: CX, y: CY - DIAL - 20 },
    trial: { x: CARD_X + CARD_W / 2, y: CARD_Y + 40 },
    keys: { x: CARD_X + CARD_W / 2, y: CARD_Y + 40 },
  };
  CRUCIBLES.forEach((n, i) => (anchors[`c${n}`] = { x: POT_X(i), y: POT_Y(i) - 60 }));
  SEVEN_FLASKS.forEach((_, i) => (anchors[`key${i + 1}`] = { x: KEY_X(i), y: CARD_Y + 200 }));

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The Pure Crucible and the trial of crucibles">
        <ArtDefs />
        <Foundry />
        <CrucibleDial n={p.n} turn={p.turn} instant={p.instant} trail={p.trail} tone={p.tone} caption={p.caption} focus={focused.has('crucible')} />
        {p.stage === 'trial' ? (
          <Trial verdicts={p.verdicts} active={p.activePot} ghost={p.reveal} miss={p.potMiss} focus={focused.has('trial')} focusPot={(n) => focused.has(`c${n}`)} onPot={p.onPot} />
        ) : (
          <KeyRow keys={p.keys} active={p.activeKey} missed={p.keyMiss} reveal={p.reveal} focus={focused.has('keys')} onCell={p.onCell} />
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

const STIR_MS = 380;

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const [verdicts, setVerdicts] = useState<Record<number, Verdict>>({});
  const [activePot, setActivePot] = useState<number | null>(null);
  const [potMiss, setPotMiss] = useState<{ n: number; k: number } | null>(null);
  const [dialN, setDialN] = useState<number | null>(null);
  const [turn, setTurn] = useState(0);
  const [instant, setInstant] = useState(true);
  const [trail, setTrail] = useState<number[]>([]);
  const [tone, setTone] = useState<DialProps['tone']>(null);
  const [caption, setCaption] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [slips, setSlips] = useState(0);
  const [keysOpen, setKeysOpen] = useState(false);
  const [keys, setKeys] = useState<(number | null)[]>(SEVEN_FLASKS.map(() => null));
  const [activeKey, setActiveKey] = useState<number | null>(null);
  const [keyMiss, setKeyMiss] = useState<{ i: number; k: number } | null>(null);
  const [riddle, setRiddle] = useState<string | null>(null);
  const [riddleShown, setRiddleShown] = useState(false);
  const timers = useRef<number[]>([]);
  const live = api.active && !api.done;
  const trialDone = CRUCIBLES.every((n) => verdicts[n]);
  const stage: 'trial' | 'keys' = trialDone && keysOpen && api.phase === 'experiment' ? 'keys' : 'trial';

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  useEffect(() => {
    if (api.phase === 'experiment' && live && !Object.keys(verdicts).length) {
      setActivePot(4);
      setDialN(4);
      api.setFeedback({
        tone: 'info',
        at: 'start',
        title: 'Try every crucible',
        body: 'A crucible is impure if two non-empty measures brew to exactly empty. For each crucible, name a measure that brews to empty with some partner, and the crucible will find the partner and brew them. If no such measure exists, declare it pure.',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const reset = (n: number) => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setDialN(n);
    setTurn(0);
    setInstant(true);
    setTrail([]);
    setTone(null);
    setCaption(null);
  };

  /** Brew a, k times, from empty in an n-measure crucible. */
  const stir = (a: number, k: number, n: number, then: () => void) => {
    reset(n);
    setBusy(true);
    brewMarks(a, k, n).forEach((m, i) => {
      timers.current.push(
        window.setTimeout(
          () => {
            setInstant(false);
            setTurn((i + 1) * a);
            setTrail((t) => (t.includes(m) ? t : [...t, m]));
            setCaption(`${i + 1} × ${a} = ${(i + 1) * a}${(i + 1) * a >= n ? ` → ${m}` : ''}`);
          },
          100 + i * STIR_MS,
        ),
      );
    });
    timers.current.push(
      window.setTimeout(
        () => {
          setBusy(false);
          then();
        },
        100 + k * STIR_MS + 160,
      ),
    );
  };

  const onPot = (n: number) => {
    if (!live || busy || stage !== 'trial' || verdicts[n]) return;
    setActivePot(n);
    if (dialN !== n) reset(n);
    api.setFeedback(null);
  };

  const judge = (v: number | 'pure') => {
    if (!live || busy || activePot === null) return;
    const n = activePot;
    const miss = () => {
      api.attempt();
      setSlips((s) => s + 1);
      setPotMiss({ n, k: (potMiss?.k ?? 0) + 1 });
    };
    const record = (verdict: Verdict) => {
      const next = { ...verdicts, [n]: verdict };
      setVerdicts(next);
      setActivePot(CRUCIBLES.find((m) => !next[m]) ?? null);
      return CRUCIBLES.every((m) => next[m]);
    };
    const allDone = () =>
      api.setFeedback({
        tone: 'success',
        at: 'trial',
        title: 'The trial is over',
        body: 'Only 5, 7 and 11 are pure: the primes. Every other crucible splits as a product of smaller measures, and those brew to empty. Now see what purity buys: press Forge the Seven’s keys.',
      });
    if (v === 'pure') {
      if (!isDomain(n)) {
        miss();
        const f = smallestFactor(n)!;
        api.setFeedback({ tone: 'warn', at: `c${n}`, title: `${n} is not pure`, body: `${n} = ${f} × ${n / f}. Brew ${f} measures ${n / f} times over and you get ${n}: exactly one full crucible, which overflows to empty.` });
        return;
      }
      reset(n);
      setTone('pure');
      setTrail(Array.from({ length: n }, (_, m) => m));
      setCaption(`no two measures of ${n} brew to empty`);
      if (record({ pure: true })) allDone();
      else api.setFeedback({ tone: 'success', at: `c${n}`, title: `${n} is pure`, body: `${n} is prime: it is no product of smaller measures, so no two non-empty measures can brew to a whole number of ${n}s.` });
      return;
    }
    if (!isZeroDivisor(v, n)) {
      miss();
      reset(n);
      setTrail(brewMarks(v, n, n));
      setCaption(`${v}, 2 × ${v}, … reach every mark before 0`);
      api.setFeedback({
        tone: 'warn',
        at: 'zero',
        title: `${v} never brews to empty`,
        body: `${v} shares no factor with ${n}: its multiples land on every mark, and only the ${n}th one is empty. ${isDomain(n) ? `Does any measure brew to empty in ${n}?` : `Try a measure that shares a factor with ${n}.`}`,
      });
      return;
    }
    const b = partnerIn(v, n);
    stir(v, b, n, () => {
      setTone('empty');
      if (record({ pure: false, a: v, b })) allDone();
      else
        api.setFeedback({
          tone: 'success',
          at: `c${n}`,
          title: `${n} is impure`,
          body: `${b} × ${v} = ${b * v}: exactly ${b * v === n ? 'one full crucible' : `${(b * v) / n} full crucibles`}, so it is left empty, though ${v === b ? `${v} itself is not` : `neither ${v} nor ${b} is`}.`,
        });
    });
  };

  const onCell = (i: number) => {
    if (!live || busy || stage !== 'keys' || keys[i] !== null) return;
    setActiveKey(i);
    api.setFeedback(null);
  };

  const forge = (k: number) => {
    if (!live || busy || activeKey === null) return;
    const i = activeKey;
    const a = SEVEN_FLASKS[i];
    stir(a, k, SEVEN, () => {
      const left = mul(a, k, SEVEN);
      if (left !== 1) {
        api.attempt();
        setSlips((s) => s + 1);
        setKeyMiss({ i, k: (keyMiss?.k ?? 0) + 1 });
        api.setFeedback({ tone: 'warn', at: `key${i + 1}`, title: `Key ${k} stops on ${left}`, body: `${a} × ${k} = ${a * k} leaves ${left} in seven measures, not 1. Count on ${a} marks at a time and see when you stop on 1.` });
        return;
      }
      setTone('one');
      const w = keys.map((x, j) => (j === i ? k : x));
      setKeys(w);
      setKeyMiss(null);
      const next = w.findIndex((x) => x === null);
      setActiveKey(next === -1 ? null : next);
      if (next !== -1) {
        api.setFeedback({
          tone: 'success',
          at: `key${i + 1}`,
          title: `${a} × ${k} leaves 1`,
          body: `${a} × ${k} = ${a * k}${a * k > SEVEN ? ', one more than a whole number of sevens' : ''}: the flask is undone. ${a === k ? `${a} is its own key.` : `And ${k}’s key is ${a}.`}`,
        });
        return;
      }
      if (!slips) api.addBonus({ id: 'no-slips', label: 'Bonus: tried every crucible without a slip', knowledge: 12 });
      api.complete({});
      api.setFeedback({
        tone: 'success',
        at: 'keys',
        title: 'Every flask has a key',
        body: 'In the Seven-Crucible, every non-empty measure can be undone: 1 ↔ 1, 2 ↔ 4, 3 ↔ 5, 6 ↔ 6. You can divide by anything but empty. The Pure Crucible is restored, and all of Ringheim with it.',
      });
    });
  };

  // Keyboard: digits answer, P declares a crucible pure.
  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || busy) return;
      if (stage === 'trial' && activePot !== null) {
        if (e.key.toLowerCase() === 'p') judge('pure');
        else if (/^[1-9]$/.test(e.key) && Number(e.key) < activePot) judge(Number(e.key));
      } else if (stage === 'keys' && activeKey !== null && /^[1-6]$/.test(e.key)) forge(Number(e.key));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const RIDDLE = [
    { id: '4', text: 'x = 4' },
    { id: '5', text: 'x = 5' },
    { id: 'none', text: 'No x works' },
  ];
  const side = api.side
    ? createPortal(
        <div>
          {api.done && (
            <section className="scholar">
              <h3>Optional: the apprentice’s riddle</h3>
              <p className="lead">
                In the Seven-Crucible, which x makes <b>3 × x = 5</b>?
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
                      if (riddle === '4') api.addBonus({ id: 'riddle', label: "Bonus: solved the apprentice's riddle", knowledge: 10 });
                    }}
                  >
                    Answer the riddle
                  </button>
                </>
              )}
              {riddleShown && (
                <p>
                  <b>{riddle === '4' ? 'The apprentice grins.' : 'Not quite.'}</b> 3’s key is 5, so multiply both sides by 5: x = 5 × 5 = 25, which leaves <b>4</b>. Check: 3 × 4 = 12 leaves 5. In the Key Forge’s nine-mark wheel this
                  equation had no answer; in a pure crucible every such equation has exactly one.
                </p>
              )}
            </section>
          )}
          {state.levels['r4-crucible'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have restored the crucible before. Try the whole trial without a slip.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  const discover = api.phase === 'discover';
  const shownVerdicts: Record<number, Verdict> = discover ? Object.fromEntries(CRUCIBLES.map((n) => [n, isDomain(n) ? { pure: true } : { pure: false, a: smallestFactor(n)!, b: n / smallestFactor(n)! }])) : verdicts;
  const padPot = stage === 'trial' && api.phase === 'experiment' && !busy ? activePot : null;
  const padKey = stage === 'keys' && !busy ? activeKey : null;

  return (
    <>
      <CrucibleBoard
        stage={stage}
        n={api.phase === 'experiment' ? dialN : null}
        turn={turn}
        instant={instant}
        trail={trail}
        tone={tone}
        caption={api.phase === 'experiment' ? caption : null}
        verdicts={shownVerdicts}
        activePot={padPot}
        potMiss={potMiss ? `${potMiss.n}#${potMiss.k}` : null}
        keys={keys}
        activeKey={padKey}
        keyMiss={keyMiss ? `${keyMiss.i}#${keyMiss.k}` : null}
        reveal={api.revealed && !api.done}
        onPot={onPot}
        onCell={onCell}
      />
      {api.phase === 'experiment' && (
        <div className="board-status forest-panel seal-bar">
          {busy ? (
            <span>The crucible is brewing…</span>
          ) : live && padPot !== null ? (
            <span className="altar-pad" role="group" aria-label={`A measure that brews to empty in ${padPot}`}>
              <b>{padPot}:</b>
              {Array.from({ length: padPot - 1 }, (_, i) => i + 1).map((v) => (
                <button key={v} className="pad-key" onClick={() => judge(v)}>
                  {v}
                </button>
              ))}
              <button className="pad-key" style={{ width: 'auto', padding: '0 10px' }} onClick={() => judge('pure')} aria-keyshortcuts="P">
                pure
              </button>
            </span>
          ) : live && padKey !== null ? (
            <span className="altar-pad" role="group" aria-label={`Key of ${SEVEN_FLASKS[padKey]}`}>
              <b>{SEVEN_FLASKS[padKey]} ×</b>
              {SEVEN_FLASKS.map((v) => (
                <button key={v} className="pad-key" onClick={() => forge(v)}>
                  {v}
                </button>
              ))}
            </span>
          ) : stage === 'trial' && trialDone && !api.done ? (
            <button className="btn small ghost" onClick={() => (setKeysOpen(true), setActiveKey(0), reset(SEVEN), api.setFeedback(null))} disabled={!live}>
              ✦ Forge the Seven’s keys
            </button>
          ) : (
            <span>{api.done ? 'The Pure Crucible burns bright' : stage === 'trial' ? 'Press a crucible to try it' : 'Press the next key'}</span>
          )}
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {caption ?? ''}
      </p>
      {side}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The challenge                                                       */
/* ------------------------------------------------------------------ */

export const crucible: LevelConfig = {
  id: 'r4-crucible',
  story: [
    {
      text: 'At the top of its tower burns the Pure Crucible. The alchemists want a crucible where nothing ever annihilates: no two non-empty measures may brew to exactly empty.',
      at: 'crucible',
      focus: { vertices: ['crucible'] },
    },
    {
      text: 'They cast crucibles of every size from 4 to 12 measures. In the crucible of 6, 2 × 3 fills it exactly once and leaves it empty: that crucible is impure.',
      at: 'trial',
      focus: { vertices: ['trial'] },
    },
    {
      text: 'Put every crucible to the trial: name a measure that brews to empty, or declare the crucible pure. Then see what a pure crucible can do.',
      at: 'trial',
    },
  ],
  objective: 'Find an impurity in every impure crucible from 4 to 12, name the pure ones, then forge a key for every flask of the Seven-Crucible.',
  predict: {
    kind: 'count',
    prompt: 'The crucibles hold 4, 5, 6, … up to 12 measures. How many of them are pure, with no two non-empty measures brewing to empty?',
    max: CRUCIBLES.length,
    unit: ['crucible', 'crucibles'],
    token: 'candle',
    correct: (n) => n === PREDICTED,
    explain: (
      <>
        <b>Three</b>: 5, 7 and 11, the primes. Every other size is a product of smaller measures, like 8 = 2 × 4, and those two brew to exactly one full crucible: empty.
      </>
    ),
  },
  hints: [
    'If n = a × b with a and b smaller than n, then brewing a, b times fills the crucible exactly: a is an impurity.',
    'Look for a factor of each size: 4 = 2 × 2, 6 = 2 × 3, 9 = 3 × 3. A size with no factors but 1 and itself is pure. For the keys, count on a marks at a time until you stop on 1.',
    'Impurities: 2 in 4, 6, 8, 10 and 12, and 3 in 9; 5, 7 and 11 are pure. The Seven’s keys are 1, 4, 5, 2, 3, 6.',
  ],
  exam: {
    prompt: 'The alchemists cast a crucible of 91 measures. Is it pure?',
    options: [
      { id: 'no', text: 'No: two of its measures brew to empty' },
      { id: 'odd', text: 'Yes: 91 is odd and not a multiple of 3' },
      { id: 'small', text: 'Yes: no measure from 2 to 6 divides it' },
    ],
    correct: 'no',
    explain: (
      <>
        91 = 7 × 13, so brewing 7 measures 13 times fills the crucible exactly: <b>empty</b>. 91 only looks prime. A crucible is pure exactly when its size is prime, and 91 is not.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'Domains and fields: the pure crucibles',
    steps: [
      {
        text: (
          <>
            The pure crucibles are 5, 7 and 11. A ring where no two non-zero elements multiply to 0 is an <b>integral domain</b>, and ℤₙ is a domain exactly when <b>n is prime</b>.
          </>
        ),
        focus: { vertices: ['c5', 'c7', 'c11'] },
      },
      {
        text: <>Every other size splits: n = a × b with a and b smaller, and then a × b = n leaves 0. The factors of n are exactly its impurities: 12 = 2 × 6 = 3 × 4.</>,
        focus: { vertices: ['c4', 'c6', 'c8', 'c9', 'c10', 'c12'] },
      },
      {
        text: (
          <>
            In the Seven-Crucible every non-zero flask had a key: 1 ↔ 1, 2 ↔ 4, 3 ↔ 5, 6 ↔ 6. A commutative ring where every non-zero element has an inverse is a <b>field</b>. ℤₚ is a field for every prime p, written 𝔽ₚ.
          </>
        ),
        focus: { vertices: ['c7'] },
      },
      {
        text: <>In a field you can divide by anything but 0, and cancelling works again: if a × b = a × c and a ≠ 0, then b = c. Equations like 3 × x = 5 always have exactly one answer.</>,
        focus: { vertices: ['crucible'] },
      },
      {
        text: (
          <>
            Why does purity give keys? Multiplying by a non-zero a never sends two measures to the same mark, or their difference would brew to empty. So a’s multiples fill every mark, 1 among them. Every finite domain is a field, and
            beyond Ringheim lie the <b>Fieldlands</b>.
          </>
        ),
        focus: { vertices: ['trial'] },
      },
    ],
  }),
};
