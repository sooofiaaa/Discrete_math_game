import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { useGame } from '../../game/store';
import { brewMarks, gcd, inverseOf, mod, mul, units } from '../../math/ring';
import { pressable } from '../pressable';

/* ------------------------------------------------------------------ */
/* The forge, its locks and the vault                                  */
/* ------------------------------------------------------------------ */

/** The Key Forge's wheel has nine marks: arithmetic in ℤ₉. */
export const FORGE = 9;
const MARKS = Array.from({ length: FORGE }, (_, i) => i);
/** The locks on the rack: 1 … 8. */
export const LOCKS = Array.from({ length: FORGE - 1 }, (_, i) => i + 1);
/** The key of lock a: the b with a × b = 1, or null when no key exists. */
export const keyOf = (a: number) => inverseOf(a, FORGE);
/** The prediction: how many locks have a key. */
export const PREDICTED = units(FORGE).length;

export interface VaultLine {
  a: number;
  c: number;
  /** The x with a × x = c, or null when there is none. */
  answer: number | null;
  why: string;
}

const solve = (a: number, c: number) => {
  const k = keyOf(a);
  return k === null ? null : mul(k, c, FORGE);
};

/** The vault door: equations a × x = c, opened by multiplying by a's key. */
export const VAULT: VaultLine[] = [
  { a: 7, c: 4, answer: solve(7, 4), why: 'Lock 7’s key is 4. Multiply both sides by 4: x = 4 × 4 = 16, which leaves 7. Check: 7 × 7 = 49 leaves 4.' },
  { a: 2, c: 7, answer: solve(2, 7), why: 'Lock 2’s key is 5. Multiply both sides by 5: x = 5 × 7 = 35, which leaves 8. Check: 2 × 8 = 16 leaves 7.' },
  { a: 3, c: 5, answer: solve(3, 5), why: '3 has no key. Strikes of 3 only ever land on 0, 3 and 6, so 3 × x is never 5: no x opens this line.' },
];

/* ------------------------------------------------------------------ */
/* The board                                                           */
/* ------------------------------------------------------------------ */

const INK = '#3e3022';
const GOLD = '#c69b52';
const CX = 260;
const CY = 300;
const RIM = 178;
const DIAL = 148;
const CARD_X = 520;
const CARD_W = 440;
const CARD_Y = 70;
const CARD_H = 470;
const LOCK_X = (i: number) => CARD_X + 70 + (i % 4) * 100;
const LOCK_Y = (i: number) => CARD_Y + 168 + Math.floor(i / 4) * 150;
const LINE_Y = (i: number) => CARD_Y + 140 + i * 82;
const CELL = 54;
const CELL_X = CARD_X + CARD_W - 110;
const PHONE_VIEW = '40 60 930 490';

const markAt = (m: number, r: number) => {
  const a = -Math.PI / 2 + (m * 2 * Math.PI) / FORGE;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)] as const;
};

function Smithy() {
  return (
    <g>
      <defs>
        <pattern id="rh-bricks" width="120" height="60" patternUnits="userSpaceOnUse">
          <rect width="120" height="60" fill="#a9a08a" />
          <path d="M0 0 H120 M0 30 H120 M30 0 V30 M90 0 V30 M0 30 V60 M60 30 V60" stroke="#958b73" strokeWidth="3" />
        </pattern>
        <radialGradient id="rh-coals">
          <stop offset="0.5" stopColor="#e8803a" stopOpacity="0.5" />
          <stop offset="1" stopColor="#e8803a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="-400" y="-300" width="1800" height="1240" fill="url(#rh-bricks)" />
      <circle cx={CX} cy={CY} r={RIM + 64} fill="url(#rh-coals)" />
    </g>
  );
}

interface WheelProps {
  /** Measures struck so far, never wrapped: the hammer turns one mark per measure. */
  turn: number;
  instant: boolean;
  /** Marks the strikes of the current lock have landed on. */
  trail: number[];
  lock: number | null;
  fits: boolean;
  caption: string | null;
  focus: boolean;
}

function ForgeWheel({ turn, instant, trail, lock, fits, caption, focus }: WheelProps) {
  const mark = mod(turn, FORGE);
  return (
    <g>
      {focus && <circle cx={CX} cy={CY} r={RIM + 16} className="focus-place" />}
      <circle cx={CX} cy={CY + 8} r={RIM + 4} fill={INK} opacity="0.25" />
      <circle cx={CX} cy={CY} r={RIM} fill="#4a4440" />
      <circle cx={CX} cy={CY} r={RIM - 8} fill="none" stroke="#6a615a" strokeWidth="4" />
      <circle cx={CX} cy={CY} r={DIAL - 24} fill="#3a2f2a" />
      <circle cx={CX} cy={CY} r={DIAL - 40} fill="none" stroke="#e8803a" strokeOpacity="0.35" strokeWidth="10" />
      {MARKS.map((m) => {
        const [x, y] = markAt(m, DIAL);
        const on = m === mark && lock !== null;
        const struck = trail.includes(m);
        const one = m === 1;
        return (
          <g key={m}>
            <circle cx={x} cy={y} r="19" fill={on ? (fits ? '#f3d27a' : '#f0b48a') : struck ? '#f6dcb8' : '#e9dcc0'} stroke={one ? GOLD : struck ? '#b06a3a' : '#a58e5a'} strokeWidth={one ? 3.5 : on ? 3 : 1.5} />
            <text x={x} y={y + 7} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="20" fill={INK}>
              {m}
            </text>
          </g>
        );
      })}
      {/* The hammer, pointing at the mark the strikes have reached */}
      <g style={{ transform: `translate(${CX}px, ${CY}px) rotate(${turn * (360 / FORGE)}deg)`, transition: instant ? 'none' : 'transform 0.32s cubic-bezier(.4,0,.3,1)' }}>
        <path d="M-4 0 L-3 -112 H3 L4 0Z" fill="#6b4a2c" stroke={INK} strokeWidth="1" />
        <rect x="-14" y="-126" width="28" height="16" rx="3" fill="#8f8a84" stroke={INK} strokeWidth="1.2" />
        <circle r="12" fill="#6b4a2c" stroke={INK} strokeWidth="1.5" />
      </g>
      <text x={CX} y={CY + 54} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="40" fill="#f6eedc" stroke="#3a2f2a" strokeWidth="5" paintOrder="stroke">
        {lock !== null ? mark : ''}
      </text>
      {lock !== null && (
        <text x={CX} y={CY - 18} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="17" fill="#f3d9b0">
          lock {lock}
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

type Answer = number | 'none';

function Lock({ a, x, y, answer, active, ghost, miss, focus, onPress }: { a: number; x: number; y: number; answer: Answer | undefined; active: boolean; ghost: boolean; miss: string | null; focus: boolean; onPress: () => void }) {
  const open = typeof answer === 'number';
  const keyless = answer === 'none';
  const key = keyOf(a);
  return (
    <g {...pressable(`Lock ${a}: ${open ? `opened by key ${answer}` : keyless ? 'has no key' : 'not answered yet'}`, onPress)}>
      <rect x={x - 46} y={y - 76} width="92" height="134" rx="10" fill={active ? '#fff3d6' : 'transparent'} stroke={active ? GOLD : 'none'} strokeWidth="3" />
      {focus && <rect x={x - 50} y={y - 80} width="100" height="142" rx="12" className="focus-place" />}
      <path d={open ? `M${x - 16} ${y - 34} v-22 a16 16 0 0 1 32 0 v-6` : `M${x - 16} ${y - 20} v-20 a16 16 0 0 1 32 0 v20`} stroke={keyless ? '#7d3128' : '#7a7066'} strokeWidth="7" fill="none" strokeLinecap="round" />
      <rect key={miss ?? 'body'} className={miss ? 'cell-miss' : undefined} x={x - 28} y={y - 22} width="56" height="46" rx="7" fill={keyless ? '#b8877a' : open ? '#d9b86a' : '#a89a80'} stroke={INK} strokeWidth="1.5" />
      <text x={x} y={y + 9} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="24" fill={INK}>
        {a}
      </text>
      {open && (
        <g>
          <circle cx={x - 18} cy={y + 44} r="7" fill="none" stroke={GOLD} strokeWidth="3.5" />
          <path d={`M${x - 11} ${y + 44} h18 m-5 0 v6 m-5 -6 v5`} stroke={GOLD} strokeWidth="3.5" fill="none" />
          <text x={x + 18} y={y + 50} fontFamily="Cinzel" fontWeight="700" fontSize="18" fill="#7a5a1c">
            {answer}
          </text>
        </g>
      )}
      {keyless && (
        <text x={x} y={y + 50} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="13" fill="#7d3128">
          no key
        </text>
      )}
      {answer === undefined && (
        <text x={x} y={y + 50} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="16" fill="#a99c80" opacity={ghost ? 0.6 : 1}>
          {ghost ? (key === null ? 'no key' : `key ${key}`) : '?'}
        </text>
      )}
    </g>
  );
}

function Rack({
  answers,
  active,
  ghost,
  miss,
  focus,
  focusLock,
  onLock,
}: {
  answers: Record<number, Answer>;
  active: number | null;
  ghost: boolean;
  miss: string | null;
  focus: boolean;
  focusLock: (a: number) => boolean;
  onLock: (a: number) => void;
}) {
  const done = LOCKS.filter((a) => answers[a] !== undefined).length;
  return (
    <g>
      {card('The Lock Rack', 'nine marks to the forge wheel', focus)}
      {LOCKS.map((a, i) => (
        <Lock key={a} a={a} x={LOCK_X(i)} y={LOCK_Y(i)} answer={answers[a]} active={active === a} ghost={ghost} miss={miss?.split('#')[0] === String(a) ? miss : null} focus={focusLock(a)} onPress={() => onLock(a)} />
      ))}
      <text x={CARD_X + CARD_W / 2} y={CARD_Y + 440} textAnchor="middle" fontFamily="Cinzel" fontSize="14" fill="#7a6648">
        locks answered · {done} of {LOCKS.length}
      </text>
    </g>
  );
}

function Vault({
  written,
  active,
  missed,
  reveal,
  focus,
  focusLine,
  onCell,
}: {
  written: (Answer | null)[];
  active: number | null;
  missed: string | null;
  reveal: boolean;
  focus: boolean;
  focusLine: (i: number) => boolean;
  onCell: (i: number) => void;
}) {
  return (
    <g>
      {card('The Vault Door', 'a key undoes its lock: use it to divide', focus)}
      {VAULT.map((line, i) => {
        const y = LINE_Y(i);
        const v = written[i];
        const on = active === i;
        const miss = missed?.split('#')[0] === String(i);
        const shown = v ?? (reveal ? (line.answer ?? 'none') : null);
        return (
          <g key={i}>
            {focusLine(i) && <rect x={CARD_X + 14} y={y - 34} width={CARD_W - 28} height="60" rx="10" className="focus-place" />}
            <text x={CARD_X + 30} y={y + 8} fontFamily="Cinzel" fontWeight="700" fontSize="15" fill="#a58e5a">
              {i + 1}.
            </text>
            <text x={CARD_X + 64} y={y + 9} fontFamily="Cinzel" fontWeight="700" fontSize="26" fill={INK}>
              {line.a} × x = {line.c}
            </text>
            <text x={CELL_X - 22} y={y + 9} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="22" fill={INK}>
              x =
            </text>
            <g {...pressable(`Line ${i + 1}, ${line.a} times x is ${line.c}: ${v ?? (on ? 'enter x' : 'not solved yet')}`, () => onCell(i))}>
              <rect
                key={miss ? missed! : 'cell'}
                className={miss ? 'cell-miss' : undefined}
                x={CELL_X + 8}
                y={y - CELL / 2}
                width={CELL + 12}
                height={CELL}
                rx="6"
                fill={v !== null ? '#fbf6ea' : on ? '#fff3d6' : 'rgba(74,66,88,.08)'}
                stroke={on ? GOLD : '#cbbd9c'}
                strokeWidth={on ? 4 : 1.5}
              />
              <text
                x={CELL_X + 14 + CELL / 2}
                y={y + (shown === 'none' ? 6 : 9)}
                textAnchor="middle"
                fontFamily="Cinzel"
                fontWeight="700"
                fontSize={shown === 'none' ? 15 : v !== null ? 26 : 20}
                fill={v !== null ? (v === 'none' ? '#7d3128' : INK) : on ? '#7a5a1c' : '#a99c80'}
                opacity={v === null && reveal ? 0.45 : 1}
              >
                {shown === 'none' ? 'none' : (shown ?? '?')}
              </text>
            </g>
            {v !== null && <path d={`M${CELL_X + CELL + 30} ${y} l6 7 l12 -14`} stroke="#4f7f4a" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
          </g>
        );
      })}
      <text x={CARD_X + CARD_W / 2} y={CARD_Y + 398} textAnchor="middle" fontFamily="Cinzel" fontSize="14" fill="#7a6648">
        the keys you forged
      </text>
      <text x={CARD_X + CARD_W / 2} y={CARD_Y + 430} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="17" fill={INK}>
        {LOCKS.filter((a) => keyOf(a) !== null && a <= keyOf(a)!)
          .map((a) => `${a} ↔ ${keyOf(a)}`)
          .join('    ')}
      </text>
    </g>
  );
}

interface BoardProps {
  stage: 'rack' | 'vault';
  turn: number;
  instant: boolean;
  trail: number[];
  lock: number | null;
  fits: boolean;
  caption: string | null;
  answers: Record<number, Answer>;
  activeLock: number | null;
  lockMiss: string | null;
  written: (Answer | null)[];
  activeLine: number | null;
  lineMiss: string | null;
  reveal: boolean;
  onLock: (a: number) => void;
  onCell: (i: number) => void;
}

function KeysBoard(p: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const anchors: Record<string, { x: number; y: number; below?: boolean }> = {
    forge: { x: CX + 130, y: CY - RIM + 30 },
    // Under the lock rack, so the opening note leaves the locks in view.
    start: narrow ? { x: CARD_X + CARD_W / 2, y: CARD_Y + 40 } : { x: CARD_X + CARD_W / 2, y: CARD_Y + CARD_H, below: true },
    one: (() => {
      const [x, y] = markAt(1, DIAL);
      return { x, y: y - 20 };
    })(),
    rack: { x: CARD_X + CARD_W / 2, y: CARD_Y + 40 },
    vault: { x: CARD_X + CARD_W / 2, y: CARD_Y + 40 },
  };
  LOCKS.forEach((a, i) => (anchors[`k${a}`] = { x: LOCK_X(i), y: LOCK_Y(i) - 70 }));
  VAULT.forEach((_, i) => (anchors[`v${i + 1}`] = { x: CELL_X + 14 + CELL / 2, y: LINE_Y(i) - 20 }));

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The forge wheel and the lock rack">
        <ArtDefs />
        <Smithy />
        <ForgeWheel turn={p.turn} instant={p.instant} trail={p.trail} lock={p.lock} fits={p.fits} caption={p.caption} focus={focused.has('forge')} />
        {p.stage === 'rack' ? (
          <Rack answers={p.answers} active={p.activeLock} ghost={p.reveal} miss={p.lockMiss} focus={focused.has('rack')} focusLock={(a) => focused.has(`k${a}`)} onLock={p.onLock} />
        ) : (
          <Vault written={p.written} active={p.activeLine} missed={p.lineMiss} reveal={p.reveal} focus={focused.has('vault')} focusLine={(i) => focused.has(`v${i + 1}`)} onCell={p.onCell} />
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

const STRIKE_MS = 380;

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [activeLock, setActiveLock] = useState<number | null>(null);
  const [lockMiss, setLockMiss] = useState<{ a: number; n: number } | null>(null);
  const [turn, setTurn] = useState(0);
  const [instant, setInstant] = useState(true);
  const [trail, setTrail] = useState<number[]>([]);
  const [wheelLock, setWheelLock] = useState<number | null>(null);
  const [fits, setFits] = useState(false);
  const [caption, setCaption] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [slips, setSlips] = useState(0);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [written, setWritten] = useState<(Answer | null)[]>(VAULT.map(() => null));
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const [lineMiss, setLineMiss] = useState<{ i: number; n: number } | null>(null);
  const [riddle, setRiddle] = useState<string | null>(null);
  const [riddleShown, setRiddleShown] = useState(false);
  const timers = useRef<number[]>([]);
  const live = api.active && !api.done;
  const rackDone = LOCKS.every((a) => answers[a] !== undefined);
  const stage: 'rack' | 'vault' = rackDone && vaultOpen && api.phase === 'experiment' ? 'vault' : 'rack';

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  useEffect(() => {
    if (api.phase === 'experiment' && live && !Object.keys(answers).length) {
      setActiveLock(1);
      setWheelLock(1);
      api.setFeedback({
        tone: 'info',
        at: 'start',
        title: 'Forge a key for every lock',
        body: 'A key k opens lock a when a × k leaves exactly 1 on the nine-mark wheel. Choose a key for the lock: the hammer strikes a, k times over, to test it. If no key can ever reach 1, say so.',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  /** Strike a, k times from 0, lighting each mark the hammer lands on. */
  const strike = (a: number, k: number, then: () => void) => {
    clear();
    setBusy(true);
    setInstant(true);
    setTurn(0);
    setFits(false);
    setCaption(null);
    const marks = brewMarks(a, k, FORGE);
    marks.forEach((m, i) => {
      timers.current.push(
        window.setTimeout(
          () => {
            setInstant(false);
            setTurn((i + 1) * a);
            setTrail((t) => (t.includes(m) ? t : [...t, m]));
            setCaption(`Strike ${i + 1}: ${a} × ${i + 1} = ${(i + 1) * a}${(i + 1) * a >= FORGE ? ` → ${m}` : ''}`);
          },
          100 + i * STRIKE_MS,
        ),
      );
    });
    timers.current.push(
      window.setTimeout(
        () => {
          setBusy(false);
          then();
        },
        100 + k * STRIKE_MS + 160,
      ),
    );
  };

  const onLock = (a: number) => {
    if (!live || busy || stage !== 'rack' || answers[a] !== undefined) return;
    setActiveLock(a);
    if (wheelLock !== a) {
      setWheelLock(a);
      setTrail([]);
      setInstant(true);
      setTurn(0);
      setCaption(null);
    }
    api.setFeedback(null);
  };

  const tryKey = (k: Answer) => {
    if (!live || busy || activeLock === null) return;
    const a = activeLock;
    const key = keyOf(a);
    const miss = () => {
      api.attempt();
      setSlips((s) => s + 1);
      setLockMiss({ a, n: (lockMiss?.n ?? 0) + 1 });
    };
    const answered = (v: Answer) => {
      const next = { ...answers, [a]: v };
      setAnswers(next);
      setActiveLock(LOCKS.find((b) => next[b] === undefined) ?? null);
      return next;
    };
    const finish = (next: Record<number, Answer>, fb: Parameters<ExperimentApi['setFeedback']>[0]) => {
      if (LOCKS.every((b) => next[b] !== undefined))
        api.setFeedback({
          tone: 'success',
          at: 'rack',
          title: 'Every lock answered',
          body: 'Six locks have keys: 1, 2, 4, 5, 7 and 8, the numbers that share no factor with 9. 3 and 6 have none. Now use the keys on the vault door: press Open the vault.',
        });
      else api.setFeedback(fb);
    };
    if (k === 'none') {
      if (key !== null) {
        miss();
        api.setFeedback({ tone: 'warn', at: `k${a}`, title: `Lock ${a} has a key`, body: `${a} shares no factor with 9, so its strikes land on every mark in turn, 1 among them. Try keys until the hammer stops on 1.` });
        return;
      }
      const next = answered('none');
      setWheelLock(a);
      setTrail(brewMarks(a, FORGE, FORGE));
      setInstant(true);
      setTurn(0);
      setCaption(`Strikes of ${a}: only ${[...new Set(brewMarks(a, FORGE, FORGE))].sort((p, q) => p - q).join(', ')}`);
      finish(next, {
        tone: 'success',
        at: `k${a}`,
        title: `Lock ${a} has no key`,
        body: `${a} shares the factor ${gcd(a, FORGE)} with 9, so every strike of ${a} lands on 0, 3 or 6. The hammer can never reach 1.`,
      });
      return;
    }
    if (wheelLock !== a) {
      setWheelLock(a);
      setTrail([]);
    }
    strike(a, k, () => {
      const left = mul(a, k, FORGE);
      if (left !== 1) {
        miss();
        api.setFeedback({
          tone: 'warn',
          at: 'one',
          title: `Key ${k} stops on ${left}`,
          body:
            key === null
              ? `${a} × ${k} = ${a * k} leaves ${left}, not 1. Look at the marks lit so far: does any strike of ${a} ever land on 1?`
              : `${a} × ${k} = ${a * k} leaves ${left}, not 1. Count on ${a} marks at a time from 0, and see after how many strikes the hammer stops on 1.`,
        });
        return;
      }
      setFits(true);
      const next = answered(k);
      const partner = k === a ? `${a} is its own key.` : `Keys come in pairs: lock ${k}’s key is ${a}.`;
      finish(next, { tone: 'success', at: 'one', title: `Key ${k} opens lock ${a}`, body: `${a} × ${k} = ${a * k}, which leaves exactly 1. ${partner}` });
    });
  };

  const onCell = (i: number) => {
    if (!live || busy || stage !== 'vault' || written[i] !== null) return;
    const first = written.indexOf(null);
    setActiveLine(first);
    if (i !== first) api.setFeedback({ tone: 'info', at: `v${first + 1}`, title: `Line ${first + 1} first`, body: 'Open the vault door one line at a time, from the top.' });
  };

  const solveLine = (v: Answer) => {
    if (!live || busy || activeLine === null) return;
    const i = activeLine;
    const line = VAULT[i];
    if (v !== (line.answer ?? 'none')) {
      api.attempt();
      setSlips((s) => s + 1);
      setLineMiss({ i, n: (lineMiss?.n ?? 0) + 1 });
      api.setFeedback({
        tone: 'warn',
        at: `v${i + 1}`,
        title: v === 'none' ? 'There is an x' : `Not ${v}`,
        body: v === 'none' || line.answer === null ? line.why : `${line.a} × ${v} = ${line.a * v} leaves ${mul(line.a, v, FORGE)}, not ${line.c}. ${line.why}`,
      });
      return;
    }
    const w = written.map((x, k) => (k === i ? v : x));
    setWritten(w);
    setLineMiss(null);
    const next = w.indexOf(null);
    setActiveLine(next === -1 ? null : next);
    // Show the check on the wheel.
    if (v !== 'none') {
      setWheelLock(line.a);
      setTrail([]);
      strike(line.a, v, () => setFits(true));
    } else {
      setWheelLock(line.a);
      setTrail(brewMarks(line.a, FORGE, FORGE));
      setInstant(true);
      setTurn(0);
      setCaption(`${line.a} × x only lands on 0, 3, 6`);
    }
    if (next !== -1) {
      api.setFeedback({ tone: 'success', at: `v${i + 1}`, title: i === 0 ? 'Divided by 7' : 'Divided by 2', body: line.why });
      return;
    }
    if (!slips) api.addBonus({ id: 'no-slips', label: 'Bonus: forged every key without a slip', knowledge: 12 });
    api.complete({});
    api.setFeedback({
      tone: 'success',
      at: 'vault',
      title: 'The vault opens',
      body: 'Where a has a key, a × x = c has exactly one answer: x = key × c. Where it has none, the equation may have no answer at all. The Key Forge is restored.',
    });
  };

  // Keyboard: digits answer the lock or the vault line; N says there is none.
  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || busy) return;
      const act = stage === 'rack' ? (activeLock !== null ? tryKey : null) : activeLine !== null ? solveLine : null;
      if (!act) return;
      if (/^[0-8]$/.test(e.key) && !(stage === 'rack' && e.key === '0')) {
        e.preventDefault();
        act(Number(e.key));
      } else if (e.key.toLowerCase() === 'n') act('none');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const RIDDLE = [
    { id: '1', text: 'Only 1' },
    { id: '1-11', text: '1 and 11' },
    { id: 'all', text: 'Every one of 1, 5, 7 and 11' },
  ];
  const side = api.side
    ? createPortal(
        <div>
          {api.done && (
            <section className="scholar">
              <h3>Optional: the apprentice’s riddle</h3>
              <p className="lead">
                On a twelve-mark wheel the locks with keys are 1, 5, 7 and 11. Which of them are their <b>own</b> key?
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
                      if (riddle === 'all') api.addBonus({ id: 'riddle', label: "Bonus: solved the apprentice's riddle", knowledge: 10 });
                    }}
                  >
                    Answer the riddle
                  </button>
                </>
              )}
              {riddleShown && (
                <p>
                  <b>{riddle === 'all' ? 'The apprentice grins.' : 'Not quite.'}</b> 5 × 5 = 25, 7 × 7 = 49 and 11 × 11 = 121 each leave 1 on twelve marks, and so does 1 × 1. <b>Every</b> key of twelve is its own key.
                </p>
              )}
            </section>
          )}
          {state.levels['r3-keys'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have restored the forge before. Try to forge every key without a single slip.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  const discover = api.phase === 'discover';
  const shownAnswers: Record<number, Answer> = discover ? Object.fromEntries(LOCKS.map((a) => [a, keyOf(a) ?? 'none'])) : answers;
  const padLock = stage === 'rack' && api.phase === 'experiment' && !busy ? activeLock : null;
  const padLine = stage === 'vault' && !busy && activeLine !== null ? VAULT[activeLine] : null;

  return (
    <>
      <KeysBoard
        stage={stage}
        turn={turn}
        instant={instant}
        trail={trail}
        lock={api.phase === 'experiment' ? wheelLock : null}
        fits={fits}
        caption={api.phase === 'experiment' ? caption : null}
        answers={shownAnswers}
        activeLock={padLock}
        lockMiss={lockMiss ? `${lockMiss.a}#${lockMiss.n}` : null}
        written={written}
        activeLine={padLine ? activeLine : null}
        lineMiss={lineMiss ? `${lineMiss.i}#${lineMiss.n}` : null}
        reveal={api.revealed && !api.done}
        onLock={onLock}
        onCell={onCell}
      />
      {api.phase === 'experiment' && (
        <div className="board-status forest-panel seal-bar">
          {busy ? (
            <span>The hammer is striking…</span>
          ) : live && padLock !== null ? (
            <span className="altar-pad" role="group" aria-label={`Key for lock ${padLock}`}>
              <b>{padLock} ×</b>
              {LOCKS.map((v) => (
                <button key={v} className="pad-key" onClick={() => tryKey(v)}>
                  {v}
                </button>
              ))}
              <button className="pad-key" style={{ width: 'auto', padding: '0 10px' }} onClick={() => tryKey('none')} aria-keyshortcuts="N">
                none
              </button>
            </span>
          ) : live && padLine ? (
            <span className="altar-pad" role="group" aria-label={`Solve ${padLine.a} times x equals ${padLine.c}`}>
              <b>x =</b>
              {MARKS.map((v) => (
                <button key={v} className="pad-key" onClick={() => solveLine(v)}>
                  {v}
                </button>
              ))}
              <button className="pad-key" style={{ width: 'auto', padding: '0 10px' }} onClick={() => solveLine('none')} aria-keyshortcuts="N">
                none
              </button>
            </span>
          ) : stage === 'rack' && rackDone ? (
            <button className="btn small ghost" onClick={() => (setVaultOpen(true), setActiveLine(0), setWheelLock(null), setTrail([]), setCaption(null), api.setFeedback(null))} disabled={!live}>
              ⚿ Open the vault
            </button>
          ) : (
            <span>{api.done ? 'The vault stands open' : stage === 'rack' ? 'Press a lock on the rack to forge its key' : 'Press the next line of the vault door'}</span>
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

export const keys: LevelConfig = {
  id: 'r3-keys',
  story: [
    {
      text: 'The Key Forge turns a wheel of nine marks. Every brew the alchemists lock away has a number, and its key is the number that brings it back to exactly 1: lock a opens when a × key leaves 1.',
      at: 'forge',
      focus: { vertices: ['forge', 'one'] },
    },
    {
      text: 'The hammer tests a key by striking: key 5 on lock 2 strikes 2 five times, landing on 2, 4, 6, 8 and then 10, which wraps round to 1. The lock opens.',
      at: 'one',
    },
    {
      text: 'The Chaos scattered the keys. Forge one for every lock on the rack, or show that a lock has none. Then use the keys to open the vault.',
      at: 'rack',
      focus: { vertices: ['rack'] },
    },
  ],
  objective: 'Forge a key for every lock that has one, name the locks that have none, then use the keys to open the vault door.',
  predict: {
    kind: 'count',
    prompt: 'The forge wheel has nine marks. Of the locks 1 to 8, how many have a key: some k with a × k leaving exactly 1?',
    max: FORGE - 1,
    unit: ['lock', 'locks'],
    token: 'candle',
    correct: (n) => n === PREDICTED,
    explain: (
      <>
        <b>Six</b>: 1, 2, 4, 5, 7 and 8, the numbers that share no factor with 9. Strikes of 3 or 6 only ever land on 0, 3 and 6, so they never reach 1.
      </>
    ),
  },
  hints: [
    'To test key k on lock a, count round the nine marks a at a time, k times. The key fits if you stop on 1.',
    'Keys come in pairs: if k opens a, then a opens k. A lock that shares a factor with 9 has no key. To solve a × x = c, multiply c by a’s key.',
    'The keys come in pairs, 2 ↔ 5 and 4 ↔ 7, while 1 and 8 open themselves; 3 and 6 have none. The vault reads 7, 8 and none.',
  ],
  exam: {
    prompt: 'A forge wheel has eleven marks. Which key opens lock 3?',
    options: [
      { id: '4', text: '4: three times it makes twelve, a step past eleven' },
      { id: '8', text: '8: 3 + 8 = 11 brings it back to 0' },
      { id: 'none', text: 'None: 1 ÷ 3 is not a whole number' },
    ],
    correct: '4',
    explain: (
      <>
        A key must <b>multiply</b> back to 1: 3 × 4 = 12 leaves <b>1</b> on eleven marks. 8 undoes 3 by adding, which brings it to 0, not 1. And 1 ÷ 3 need not be a whole number: on the wheel, dividing by 3 is multiplying by its key, 4.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'Units: the elements that can be undone',
    steps: [
      {
        text: (
          <>
            A key undoes its lock: a × b = 1. Such an a is a <b>unit</b>, and b is its <b>inverse</b>, written a⁻¹. In ℤ₉ the units are 1, 2, 4, 5, 7 and 8: 2 and 5 are each other’s keys, 4 and 7 too, while 1 and 8 open themselves.
          </>
        ),
        focus: { vertices: ['k2', 'k5', 'k4', 'k7'] },
      },
      {
        text: <>3 and 6 share the factor 3 with 9. Their strikes land only on 0, 3 and 6, never on 1. They are the zero divisors of ℤ₉, and a zero divisor is never a unit.</>,
        focus: { vertices: ['k3', 'k6'] },
      },
      {
        text: (
          <>
            Keys let you divide. To solve 7 × x = 4, multiply both sides by 7’s key, 4: x = 4 × 4 = 16, which leaves <b>7</b>. With a key, a × x = c always has exactly one answer.
          </>
        ),
        focus: { vertices: ['k7'] },
      },
      {
        text: <>Without a key, division breaks: 3 × x = 5 has no answer, and 3 × x = 6 has three, x = 2, 5 or 8.</>,
        focus: { vertices: ['k3'] },
      },
      {
        text: (
          <>
            The units form a group under ×: 2 × 4 = 8 is a unit again, 1 is the identity, and every unit has its key. It is written ℤ₉<sup>×</sup>, and its size, here 6, is <b>Euler’s φ(9)</b>.
          </>
        ),
        focus: { vertices: ['rack'] },
      },
    ],
  }),
};
