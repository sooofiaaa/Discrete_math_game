import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArtDefs, shade } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { useGame } from '../../game/store';
import { gcd, multOrder, powMod } from '../../math/ring';
import { pressable } from '../pressable';
import { sup } from './Mirror';

/* ------------------------------------------------------------------ */
/* The two prisms                                                      */
/* ------------------------------------------------------------------ */

/** The prism of eleven: ten faces, the non-zero elements of 𝔽₁₁. */
export const ELEVEN = 11;
/** The prism of thirteen: twelve faces, laid out as the powers of 2. */
export const THIRTEEN = 13;
/** The generator the prism of thirteen is laid out by. */
export const BASE = 2;

const FACES = Array.from({ length: ELEVEN - 1 }, (_, i) => i + 1);
const EXPONENTS = Array.from({ length: THIRTEEN - 1 }, (_, i) => i + 1);

/** The faces a turn by g lights, in order: g, g², …, back to 1. */
export const cycle = (g: number, p: number) => Array.from({ length: multOrder(g, p)! }, (_, i) => powMod(g, i + 1, p));
/** The bright turns of a prism: those that light every face. */
export const brightTurns = (p: number) => Array.from({ length: p - 1 }, (_, i) => i + 1).filter((g) => multOrder(g, p) === p - 1);
/** The prism of thirteen: the faces 2ᵏ with k sharing no factor with 12. */
export const BRIGHT13 = EXPONENTS.filter((k) => gcd(k, THIRTEEN - 1) === 1).map((k) => powMod(BASE, k, THIRTEEN));
const BRIGHT11 = brightTurns(ELEVEN);

/* ------------------------------------------------------------------ */
/* The board                                                           */
/* ------------------------------------------------------------------ */

const PARCH_INK = '#3e3022';
const GOLD = '#c69b52';
const LIGHT = '#f6d77a';
const DIM = '#8d97a6';
const RING_X = 300;
const RING_Y = 300;
const RING_R = 200;
const R13_X = 500;
const R13_Y = 292;
const R13_R = 214;
const R13_RX = 330;
const TABLE_X = 600;
const TABLE_W = 350;
const TABLE_Y = 70;
const ROW_Y = (g: number) => TABLE_Y + 66 + (g - 1) * 40;
const READ_Y = 560;
const PHONE_VIEW = '20 30 960 590';

const at = (cx: number, cy: number, r: number, i: number, n: number) => {
  const t = (-90 + (i * 360) / n) * (Math.PI / 180);
  return { x: cx + r * Math.cos(t), y: cy + r * Math.sin(t) };
};
const facePos = (v: number) => at(RING_X, RING_Y, RING_R, v - 1, ELEVEN - 1);
const face13Pos = (k: number) => {
  const q = at(0, 0, 1, k - 1, THIRTEEN - 1);
  return { x: R13_X + q.x * R13_RX, y: R13_Y + q.y * R13_R };
};

function Meadow() {
  return (
    <g>
      <defs>
        <linearGradient id="tp-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9e2ec" />
          <stop offset="1" stopColor="#aebfb0" />
        </linearGradient>
        <radialGradient id="tp-glow">
          <stop offset="0" stopColor="#fff6d6" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff6d6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="-400" y="-300" width="1800" height="1240" fill="url(#tp-sky)" />
      <path d="M-400 380 Q 300 350 500 362 Q 760 350 1400 380 V 940 H -400Z" fill="#a4b8a2" />
    </g>
  );
}

function Face({
  x,
  y,
  r = 32,
  value,
  small,
  lit,
  mark,
  hint,
  focus,
  onPress,
  label,
}: {
  x: number;
  y: number;
  r?: number;
  value: number;
  small?: number;
  lit: boolean;
  mark: boolean;
  hint: boolean;
  focus: boolean;
  onPress?: () => void;
  label: string;
}) {
  const c = mark ? '#f0c862' : lit ? LIGHT : DIM;
  const pts = Array.from({ length: 6 }, (_, i) => {
    const t = ((i * 60 + 30) * Math.PI) / 180;
    return `${x + r * Math.cos(t)},${y + r * Math.sin(t)}`;
  }).join(' ');
  const body = (
    <>
      {focus && <circle cx={x} cy={y} r={r + 12} className="focus-place" />}
      {hint && <circle cx={x} cy={y} r={r + 8} fill="none" stroke={GOLD} strokeWidth="2.5" strokeDasharray="5 4" />}
      {lit && <circle cx={x} cy={y} r={r + 14} fill="url(#tp-glow)" />}
      <polygon points={pts} fill={c} stroke={mark ? '#8a5a12' : lit ? '#b8923a' : shade(DIM, -0.25)} strokeWidth={mark ? 4 : 2} />
      <text x={x} y={y + (small ? 3 : 8)} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="22" fill={lit || mark ? PARCH_INK : '#f1f3f6'}>
        {value}
      </text>
      {small && (
        <text x={x} y={y + 24} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="15" fill={lit || mark ? '#6a5530' : '#e4e8ee'}>
          2
          <tspan dy="-7" fontSize="14">
            {small}
          </tspan>
        </text>
      )}
    </>
  );
  return onPress ? <g {...pressable(label, onPress)}>{body}</g> : <g aria-label={label}>{body}</g>;
}

function Chain({ path, pos }: { path: number[]; pos: (v: number) => { x: number; y: number } }) {
  if (path.length < 2) return null;
  return <polyline points={path.map((v) => `${pos(v).x},${pos(v).y}`).join(' ')} fill="none" stroke={GOLD} strokeWidth="3" opacity="0.75" strokeLinejoin="round" />;
}

function Readout({ text, focus }: { text: string; focus: boolean }) {
  return (
    <g>
      {focus && <rect x={48} y={READ_Y - 12} width={904} height={76} rx="14" className="focus-place" />}
      <rect x={60} y={READ_Y} width={880} height={52} rx="8" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="2" />
      <text x={500} y={READ_Y + 33} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="17" fill={PARCH_INK}>
        {text}
      </text>
    </g>
  );
}

interface ElevenProps {
  turn: number | null;
  path: number[];
  orders: Record<number, number>;
  reveal: boolean;
  focused: Set<string>;
  onTurn: (g: number) => void;
}

function ElevenPrism(p: ElevenProps) {
  const lit = new Set(p.path);
  return (
    <g>
      {p.focused.has('ring') && <circle cx={RING_X} cy={RING_Y} r={RING_R + 52} className="focus-place" />}
      <circle cx={RING_X} cy={RING_Y} r={RING_R} fill="none" stroke="#8f9fae" strokeWidth="2" strokeDasharray="4 8" />
      <Chain path={p.path} pos={facePos} />
      <g aria-hidden="true">
        <polygon points={`${RING_X},${RING_Y - 74} ${RING_X + 46},${RING_Y - 20} ${RING_X + 30},${RING_Y + 60} ${RING_X - 30},${RING_Y + 60} ${RING_X - 46},${RING_Y - 20}`} fill="#c9d6e6" stroke="#7d8ea3" strokeWidth="2" />
        <path d={`M${RING_X} ${RING_Y - 74} L${RING_X} ${RING_Y + 60} M${RING_X - 46} ${RING_Y - 20} L${RING_X + 46} ${RING_Y - 20}`} stroke="#ffffff" strokeWidth="1.5" opacity="0.6" />
        <text x={RING_X} y={RING_Y + 2} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="24" fill={PARCH_INK}>
          {p.turn === null ? '×  ?' : `× ${p.turn}`}
        </text>
        <text x={RING_X} y={RING_Y + 34} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="14" fill="#4a5a6a">
          {p.path.length} / {ELEVEN - 1} lit
        </text>
      </g>
      {FACES.map((v) => {
        const q = facePos(v);
        return (
          <Face
            key={v}
            x={q.x}
            y={q.y}
            value={v}
            lit={lit.has(v)}
            mark={p.turn === v}
            hint={p.reveal && BRIGHT11.includes(v) && p.orders[v] === undefined}
            focus={p.focused.has(`face-${v}`)}
            label={`Turn the prism by ${v}`}
            onPress={() => p.onTurn(v)}
          />
        );
      })}
      {p.focused.has('table') && <rect x={TABLE_X - 12} y={TABLE_Y - 12} width={TABLE_W + 24} height={ROW_Y(10) - TABLE_Y + 50} rx="14" className="focus-place" />}
      <rect x={TABLE_X} y={TABLE_Y} width={TABLE_W} height={ROW_Y(10) - TABLE_Y + 26} rx="8" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="2" />
      <text x={TABLE_X + 24} y={TABLE_Y + 34} fontFamily="Cinzel" fontWeight="700" fontSize="17" fill={PARCH_INK}>
        Turns of the prism of eleven
      </text>
      {FACES.map((g) => {
        const k = p.orders[g];
        const y = ROW_Y(g);
        const bright = k === ELEVEN - 1;
        return (
          <g key={g} {...pressable(`Turn by ${g}${k ? `: lights ${k} faces` : ''}`, () => p.onTurn(g))}>
            {p.focused.has(`row-${g}`) && <rect x={TABLE_X + 6} y={y - 24} width={TABLE_W - 12} height={36} rx="8" className="focus-place" />}
            <rect x={TABLE_X + 10} y={y - 20} width={TABLE_W - 20} height={30} rx="6" fill={p.turn === g ? 'rgba(198, 155, 82, 0.28)' : bright ? 'rgba(246, 215, 122, 0.35)' : 'transparent'} />
            <text x={TABLE_X + 26} y={y} fontFamily="Cinzel" fontWeight="700" fontSize="17" fill={PARCH_INK}>
              × {g}
            </text>
            <text x={TABLE_X + 110} y={y} fontFamily="Cinzel" fontWeight="700" fontSize="15" fill={k ? (bright ? '#7a5a12' : '#4a5550') : '#a9997a'}>
              {k ? (bright ? 'lights all 10 ✦' : `lights ${k} face${k === 1 ? '' : 's'}`) : '—'}
            </text>
          </g>
        );
      })}
    </g>
  );
}

interface ThirteenProps {
  marked: number[];
  sealed: boolean;
  reveal: boolean;
  miss: string | null;
  focused: Set<string>;
  onFace: (v: number) => void;
}

function ThirteenPrism(p: ThirteenProps) {
  return (
    <g>
      {p.focused.has('ring13') && <ellipse cx={R13_X} cy={R13_Y} rx={R13_RX + 54} ry={R13_R + 54} className="focus-place" />}
      <ellipse cx={R13_X} cy={R13_Y} rx={R13_RX} ry={R13_R} fill="none" stroke="#8f9fae" strokeWidth="2" strokeDasharray="4 8" />
      <g aria-hidden="true">
        <polygon points={`${R13_X},${R13_Y - 84} ${R13_X + 52},${R13_Y - 24} ${R13_X + 34},${R13_Y + 66} ${R13_X - 34},${R13_Y + 66} ${R13_X - 52},${R13_Y - 24}`} fill="#c9d6e6" stroke="#7d8ea3" strokeWidth="2" />
        <text x={R13_X} y={R13_Y - 6} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="18" fill={PARCH_INK}>
          face k
        </text>
        <text x={R13_X} y={R13_Y + 22} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="18" fill={PARCH_INK}>
          shows 2ᵏ
        </text>
      </g>
      <g key={p.miss ?? 'ring'} className={p.miss ? 'cell-miss' : undefined}>
        {EXPONENTS.map((k) => {
          const v = powMod(BASE, k, THIRTEEN);
          const q = face13Pos(k);
          const on = p.marked.includes(v);
          return (
            <Face
              key={k}
              x={q.x}
              y={q.y}
              value={v}
              r={38}
              small={k}
              lit={p.sealed && on}
              mark={!p.sealed && on}
              hint={p.reveal && BRIGHT13.includes(v) && !on}
              focus={p.focused.has(`k-${k}`)}
              label={`Face ${v}, which is 2${sup(k)}${on ? ', marked bright' : ''}`}
              onPress={() => p.onFace(v)}
            />
          );
        })}
      </g>
    </g>
  );
}

interface BoardProps {
  stage: 'eleven' | 'thirteen';
  eleven: Omit<ElevenProps, 'focused'>;
  thirteen: Omit<ThirteenProps, 'focused'>;
  reading: string;
}

function PrismBoard(p: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const anchors: Record<string, { x: number; y: number }> = {
    ring: { x: RING_X, y: RING_Y - RING_R - 34 },
    prism: { x: RING_X, y: RING_Y - 80 },
    table: { x: TABLE_X + TABLE_W / 2, y: TABLE_Y },
    reading: { x: 500, y: READ_Y },
    ring13: { x: R13_X, y: R13_Y + 70 },
  };
  FACES.forEach((g) => (anchors[`row-${g}`] = { x: TABLE_X + TABLE_W / 2, y: ROW_Y(g) - 22 }));

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label={p.stage === 'eleven' ? 'The prism of eleven and its turns' : 'The prism of thirteen'}>
        <ArtDefs />
        <Meadow />
        {p.stage === 'eleven' ? <ElevenPrism {...p.eleven} focused={focused} /> : <ThirteenPrism {...p.thirteen} focused={focused} />}
        <Readout text={p.reading} focus={focused.has('reading')} />
        <rect x="-500" y="-300" width="2000" height="1240" fill="url(#vignette)" pointerEvents="none" />
      </svg>
      <BoardNote svgRef={svgRef} anchors={anchors} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The experiment                                                      */
/* ------------------------------------------------------------------ */

const STEP_MS = 230;
const ORDINAL: Record<number, string> = { 2: 'second', 3: 'third', 4: 'fourth', 6: 'sixth' };

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const [turn, setTurn] = useState<number | null>(null);
  const [path, setPath] = useState<number[]>([]);
  const [orders, setOrders] = useState<Record<number, number>>({});
  const [busy, setBusy] = useState(false);
  const [open13, setOpen13] = useState(false);
  const [marked, setMarked] = useState<number[]>([]);
  const [sealed, setSealed] = useState(false);
  const [miss, setMiss] = useState<number>(0);
  const [slips, setSlips] = useState(0);
  const [riddle, setRiddle] = useState<string | null>(null);
  const [riddleShown, setRiddleShown] = useState(false);
  const timer = useRef<number | null>(null);
  const live = api.active && !api.done;
  const discover = api.phase === 'discover';
  const stage: 'eleven' | 'thirteen' = open13 && api.phase === 'experiment' ? 'thirteen' : 'eleven';
  const found = BRIGHT11.filter((g) => orders[g] !== undefined);
  const elevenDone = found.length === BRIGHT11.length;

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  useEffect(() => {
    if (api.phase === 'experiment' && live && !Object.keys(orders).length && !busy) {
      api.setFeedback({
        tone: 'info',
        at: 'ring',
        title: 'Turn the prism',
        body: 'Press a face, or a row of the table, to turn the prism by it. A turn by g lights g, then g × g, then the next power, round and round eleven marks, until it comes back to 1. Find every turn that lights all ten faces.',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const onTurn = (g: number) => {
    if (!live || stage !== 'eleven' || busy) return;
    const faces = cycle(g, ELEVEN);
    setTurn(g);
    setPath([faces[0]]);
    setBusy(true);
    api.setFeedback(null);
    const step = (i: number) => {
      if (i >= faces.length) {
        setBusy(false);
        const next = { ...orders, [g]: faces.length };
        setOrders(next);
        const bright = faces.length === ELEVEN - 1;
        const all = BRIGHT11.every((b) => next[b] !== undefined);
        if (all) {
          api.setFeedback({
            tone: 'success',
            at: 'table',
            title: 'Four bright turns',
            body: '2, 6, 7 and 8 light every face: each is a generator of 𝔽₁₁, and every non-zero element is one of its powers. Every other turn stops early, and the number of faces it lights always divides 10. Now the prism of thirteen.',
          });
        } else if (bright) {
          api.setFeedback({ tone: 'success', at: `row-${g}`, title: `× ${g} lights every face`, body: `${faces.join(', ')}: all ten faces before ${g} comes back to 1. ${g} is a bright turn.` });
        } else {
          api.setFeedback({
            tone: 'info',
            at: `row-${g}`,
            title: `× ${g} lights ${faces.length} face${faces.length === 1 ? '' : 's'}`,
            body: g === 1 ? '1 × 1 = 1: the prism never moves.' : `${faces.join(', ')}, and then ${g}${sup(faces.length)} = 1, so the turn repeats. It misses ${ELEVEN - 1 - faces.length} faces.`,
          });
        }
        return;
      }
      setPath(faces.slice(0, i + 1));
      timer.current = window.setTimeout(() => step(i + 1), STEP_MS);
    };
    timer.current = window.setTimeout(() => step(1), STEP_MS);
  };

  const onFace = (v: number) => {
    if (!live || stage !== 'thirteen') return;
    setMarked((m) => (m.includes(v) ? m.filter((x) => x !== v) : [...m, v]));
    api.setFeedback(null);
  };

  const seal = () => {
    if (!live || stage !== 'thirteen' || !marked.length) return;
    const wrong = marked.find((v) => !BRIGHT13.includes(v));
    const missed = BRIGHT13.find((v) => !marked.includes(v));
    if (wrong === undefined && missed === undefined) {
      setSealed(true);
      if (!slips) api.addBonus({ id: 'no-slips', label: 'Bonus: named the bright turns of thirteen without a slip', knowledge: 12 });
      api.complete({});
      api.setFeedback({
        tone: 'success',
        at: 'ring13',
        title: 'The prism turns again',
        body: '2, 6, 11 and 7 are 2¹, 2⁵, 2⁷ and 2¹¹: the powers of 2 whose exponent shares no factor with 12. Each lights all twelve faces. The Turning Prism is restored.',
      });
      return;
    }
    api.attempt();
    setSlips((s) => s + 1);
    setMiss((n) => n + 1);
    if (wrong !== undefined) {
      const k = EXPONENTS.find((e) => powMod(BASE, e, THIRTEEN) === wrong)!;
      const d = gcd(k, THIRTEEN - 1);
      api.setFeedback({
        tone: 'warn',
        at: 'ring13',
        title: `${wrong} is not a bright turn`,
        body:
          k === THIRTEEN - 1
            ? '1 = 2¹² never moves the prism at all.'
            : `${wrong} = 2${sup(k)}, and ${k} shares the factor ${d} with 12. Its powers are 2${sup(k)}, 2${sup(2 * k)}, … only every ${ORDINAL[d]} face, so it lights ${(THIRTEEN - 1) / d} of the 12.`,
      });
    } else {
      api.setFeedback({ tone: 'warn', at: 'ring13', title: 'A bright turn is missing', body: 'Some power 2ᵏ with k sharing no factor with 12 is still unmarked. Check each exponent from 1 to 11.' });
    }
  };

  // Keyboard: S seals the prism of thirteen.
  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (stage === 'thirteen' && e.key.toLowerCase() === 's') seal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const RIDDLE = [
    { id: '4', text: '4' },
    { id: '8', text: '8' },
    { id: '16', text: '16' },
  ];
  const side = api.side
    ? createPortal(
        <div>
          {api.done && (
            <section className="scholar">
              <h3>Optional: the apprentice’s riddle</h3>
              <p className="lead">The prism of seventeen has sixteen faces. How many of its turns light every face?</p>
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
                      if (riddle === '8') api.addBonus({ id: 'riddle', label: "Bonus: solved the apprentice's riddle", knowledge: 10 });
                    }}
                  >
                    Answer the riddle
                  </button>
                </>
              )}
              {riddleShown && (
                <p>
                  <b>{riddle === '8' ? 'The apprentice grins.' : 'Not quite.'}</b> Take one bright turn g. Then gᵏ is bright exactly when k shares no factor with 16: when k is odd. That is <b>8</b> of the exponents 1 to 16.
                </p>
              )}
            </section>
          )}
          {state.levels['f3-prism'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have turned the prism before. Try to name the bright turns of thirteen without a slip.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  // In discovery: the whole table, with the bright turn 2 drawn round the prism.
  const shownOrders: Record<number, number> = discover ? Object.fromEntries(FACES.map((g) => [g, multOrder(g, ELEVEN)!])) : orders;
  const shownTurn = discover ? BASE : turn;
  const shownPath = discover ? cycle(BASE, ELEVEN) : path;

  let reading: string;
  if (discover) reading = 'bright turns: 2, 6, 7, 8 in 𝔽₁₁ and 2, 6, 7, 11 in 𝔽₁₃';
  else if (stage === 'thirteen') reading = sealed ? 'bright: 2¹, 2⁵, 2⁷, 2¹¹, the exponents sharing no factor with 12' : `face k shows 2ᵏ · mark every bright turn · ${marked.length} marked`;
  else if (turn === null) reading = 'press a face to turn the prism by it';
  else if (busy) reading = `× ${turn}: ${path.join(' → ')} → …`;
  else reading = `× ${turn}: ${path.join(' → ')}`;

  return (
    <>
      <PrismBoard
        stage={stage}
        eleven={{ turn: api.phase === 'experiment' || discover ? shownTurn : null, path: api.phase === 'experiment' || discover ? shownPath : [], orders: shownOrders, reveal: api.revealed && !api.done, onTurn }}
        thirteen={{ marked: sealed ? BRIGHT13 : marked, sealed, reveal: api.revealed && !api.done, miss: miss ? `m${miss}` : null, onFace }}
        reading={reading}
      />
      {api.phase === 'experiment' && (
        <div className="board-status forest-panel seal-bar">
          {!live ? (
            <span>{api.done ? 'The prism turns again' : 'Turn the prism'}</span>
          ) : stage === 'thirteen' ? (
            <>
              <button className="btn small ghost" onClick={seal} disabled={!marked.length} aria-keyshortcuts="S">
                ✦ Seal the bright turns
              </button>
              <span>
                <b>{marked.length}</b> marked
              </span>
            </>
          ) : elevenDone && !busy ? (
            <button
              className="btn small ghost"
              onClick={() => {
                setOpen13(true);
                api.setFeedback({
                  tone: 'info',
                  at: 'ring13',
                  title: 'The prism of thirteen',
                  body: 'Twelve faces, and this prism will not turn until it is sealed. Its faces are laid out as the powers of 2: face k shows 2ᵏ. Mark every face that would be a bright turn, by reasoning alone, then seal.',
                });
              }}
            >
              ✦ Go to the prism of thirteen
            </button>
          ) : (
            <>
              <span>{busy ? 'The prism is turning…' : 'Press a face to turn by it'}</span>
              <span>
                <span className="wide-only">Bright turns </span>
                <b>{found.length}</b> / {BRIGHT11.length}
              </span>
            </>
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

export const prism: LevelConfig = {
  id: 'f3-prism',
  story: [
    {
      text: 'At the far side of the Fieldlands stands a prism with ten faces: the non-zero elements of 𝔽₁₁. Once it turned and lit every face in turn, and its light ran through the whole region.',
      at: 'ring',
      focus: { vertices: ['ring'] },
    },
    {
      text: 'A turn by g multiplies by g: it lights g, g², g³, … until it comes back to 1. Some turns stop early. A bright turn lights every face before it returns.',
      at: 'prism',
    },
    {
      text: 'Find every bright turn of the prism of eleven. Then the prism of thirteen will ask you to name its bright turns without turning it at all.',
      at: 'table',
      focus: { vertices: ['table'] },
    },
  ],
  objective: 'Find every turn of the prism of eleven that lights all ten faces, then name the bright turns of the prism of thirteen by reasoning alone.',
  predict: {
    kind: 'count',
    prompt: 'The prism of eleven has ten faces, 1 to 10. Of the ten turns × 1 to × 10, how many light every face before coming back to 1?',
    max: ELEVEN - 1,
    unit: ['turn', 'turns'],
    token: 'candle',
    correct: (n) => n === BRIGHT11.length,
    explain: (
      <>
        <b>Four</b>: 2, 6, 7 and 8. A turn lights as many faces as its order, and the order divides 10, so it is 1, 2, 5 or 10. Exactly φ(10) = 4 turns have order 10.
      </>
    ),
  },
  hints: [
    'Turn the prism by each face and watch how many faces light before it comes back to 1.',
    'In the prism of thirteen, face k shows 2ᵏ. Its turns are 2ᵏ, 2²ᵏ, 2³ᵏ, …: they reach every face exactly when k shares no factor with 12.',
    'Eleven: 2, 6, 7 and 8. Thirteen: 2¹ = 2, 2⁵ = 6, 2⁷ = 11 and 2¹¹ = 7.',
  ],
  exam: {
    prompt: 'In 𝔽₇, 3 is a generator: its powers 3, 2, 6, 4, 5, 1 reach every non-zero element. Which of these is also a generator?',
    options: [
      { id: '2', text: '2 = 3²' },
      { id: '6', text: '6 = 3³' },
      { id: '5', text: '5 = 3⁵' },
    ],
    correct: '5',
    explain: (
      <>
        3ᵏ is a generator exactly when k shares no factor with 6. 5 shares none, so <b>3⁵ = 5</b> is a generator: 5, 4, 6, 2, 3, 1. 3² = 2 only reaches 2, 4, 1, and 3³ = 6 only reaches 6, 1.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'Generators: one element to make them all',
    steps: [
      {
        text: (
          <>
            A turn that lights every face is a <b>generator</b>, or <b>primitive root</b>: every non-zero element of 𝔽₁₁ is a power of 2. The non-zero elements of 𝔽ₚ under × form a <b>cyclic group</b>.
          </>
        ),
        focus: { vertices: ['ring'] },
      },
      {
        text: <>The other turns lit 1, 2 or 5 faces. A turn lights as many faces as its order, and the order always divides p − 1 = 10.</>,
        focus: { vertices: ['row-1', 'row-10', 'row-3', 'row-4', 'row-5', 'row-9'] },
      },
      {
        text: (
          <>
            Once you know one generator g, the others are the <b>gᵏ with k sharing no factor with p − 1</b>. In 𝔽₁₁: 2¹, 2³, 2⁷, 2⁹ = 2, 8, 7, 6.
          </>
        ),
        focus: { vertices: ['row-2', 'row-6', 'row-7', 'row-8'] },
      },
      {
        text: (
          <>
            So 𝔽ₚ has exactly <b>φ(p − 1)</b> generators: φ(6) = 2 in 𝔽₇, φ(10) = 4 in 𝔽₁₁, φ(12) = 4 in 𝔽₁₃.
          </>
        ),
        focus: { vertices: ['table'] },
      },
      {
        text: <>Generators make hard puzzles: given g and gᵏ, finding k is slow when p is huge. Secret keys exchanged across the internet rely on exactly this.</>,
        focus: { vertices: ['reading'] },
      },
    ],
  }),
};
