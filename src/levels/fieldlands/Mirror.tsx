import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { useGame } from '../../game/store';
import { mul, multOrder, powMod } from '../../math/ring';
import { pressable } from '../pressable';

/* ------------------------------------------------------------------ */
/* The two pools                                                       */
/* ------------------------------------------------------------------ */

/** The pool of seven: the stones 1 to 6 of 𝔽₇, raised power by power. */
export const SEVEN = 7;
/** The pool of thirteen, where one power must invert every stone at once. */
export const THIRTEEN = 13;
/** The power that gives each stone its inverse in the pool of thirteen. */
export const MIRROR_POWER = THIRTEEN - 2;

const STONES = Array.from({ length: SEVEN - 1 }, (_, i) => i + 1);
const STONES13 = Array.from({ length: THIRTEEN - 1 }, (_, i) => i + 1);
const POWERS = Array.from({ length: SEVEN - 1 }, (_, i) => i + 1);

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** Writes a number as a superscript: 12 → ¹². */
export const sup = (k: number) => String(k).replace(/\d/g, (d) => SUP[Number(d)]);

/** How many stones of the pool of thirteen a × aᵉ turns to 1. */
export const inverted = (e: number) => STONES13.filter((a) => mul(a, powMod(a, e, THIRTEEN), THIRTEEN) === 1).length;

/* ------------------------------------------------------------------ */
/* The board                                                           */
/* ------------------------------------------------------------------ */

const PARCH_INK = '#3e3022';
const GOLD = '#c69b52';
const WATER_INK = '#24474f';
const STONE_X = 110;
const COL_X = (e: number) => 210 + (e - 1) * 104;
const ROW_Y = (a: number) => 120 + (a - 1) * 70;
const BACK_X = 860;
const SX = (a: number) => 118 + (a - 1) * 72;
const S_STONE_Y = 170;
const S_POWER_Y = 262;
const S_PRODUCT_Y = 352;
const DIAL_Y = 420;
const READ_Y = 548;
const PHONE_VIEW = '20 30 960 590';

function Pool() {
  return (
    <g>
      <defs>
        <linearGradient id="mp-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dbe6ea" />
          <stop offset="1" stopColor="#a9bfa9" />
        </linearGradient>
        <radialGradient id="mp-water" cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#cfe6ea" />
          <stop offset="0.7" stopColor="#a9d0d8" />
          <stop offset="1" stopColor="#8bb8c2" />
        </radialGradient>
      </defs>
      <rect x="-400" y="-300" width="1800" height="1240" fill="url(#mp-sky)" />
      <ellipse cx="500" cy="318" rx="520" ry="320" fill="#8aa58c" />
      <ellipse cx="500" cy="310" rx="492" ry="296" fill="url(#mp-water)" stroke="#6f8f86" strokeWidth="4" />
    </g>
  );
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

function Ripple({ x, y, value, state, hint, onPress, label }: { x: number; y: number; value: number | null; state: 'hidden' | 'shown' | 'one' | 'named'; hint: boolean; onPress?: () => void; label: string }) {
  const fill = state === 'named' ? '#d3e6c6' : state === 'one' ? '#f6e7b8' : state === 'shown' ? '#eef7f8' : 'none';
  const stroke = state === 'named' ? '#3f7f4a' : state === 'one' ? GOLD : state === 'shown' ? '#5f9aa8' : '#7fb0ba';
  const body = (
    <>
      {hint && <circle cx={x} cy={y} r="31" fill="none" stroke={GOLD} strokeWidth="2.5" strokeDasharray="5 4" />}
      <circle cx={x} cy={y} r="25" fill={fill} stroke={stroke} strokeWidth={state === 'named' ? 4 : 2} strokeDasharray={state === 'hidden' ? '3 5' : undefined} opacity={state === 'hidden' ? 0.6 : 1} />
      {value !== null && (
        <text x={x} y={y + 8} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="22" fill={state === 'one' ? '#7a5a1c' : WATER_INK}>
          {value}
        </text>
      )}
    </>
  );
  return onPress ? <g {...pressable(label, onPress)}>{body}</g> : <g aria-hidden="true">{body}</g>;
}

interface SevenProps {
  shown: Record<number, number>;
  named: Record<number, number>;
  active: number | null;
  miss: string | null;
  reveal: boolean;
  focused: Set<string>;
  onStone: (a: number) => void;
  onCell: (a: number, e: number) => void;
}

function SevenPool(p: SevenProps) {
  return (
    <g>
      <text x={500} y={40} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="18" fill={WATER_INK}>
        The pool of seven: each stone and its powers, counting round seven marks
      </text>
      {(p.focused.has('mirror') || p.focused.has('pool')) && <rect x={COL_X(6) - 52} y={58} width={104} height={458} rx="16" className="focus-place" />}
      {p.focused.has('col-5') && <rect x={COL_X(5) - 46} y={58} width={92} height={458} rx="16" className="focus-place" />}
      <rect x={COL_X(6) - 44} y={64} width={88} height={446} rx="12" fill="#eef3f6" stroke="#9fb3bd" strokeWidth="2" opacity="0.85" />
      <path d={`M${COL_X(6) - 30} 80 L${COL_X(6) - 12} 120 M${COL_X(6) + 14} 300 L${COL_X(6) + 30} 340`} stroke="#fff" strokeWidth="4" opacity="0.8" />
      <text x={STONE_X} y={84} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="15" fill={WATER_INK}>
        stone a
      </text>
      {POWERS.map((e) => (
        <text key={e} x={COL_X(e)} y={84} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize={e === 6 ? 16 : 17} fill={e === 6 ? '#4a5f6a' : WATER_INK}>
          {e === 6 ? 'a⁶ mirror' : `a${sup(e)}`}
        </text>
      ))}
      <text x={BACK_X} y={84} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="15" fill={WATER_INK}>
        back at 1
      </text>
      {STONES.map((a) => {
        const k = p.shown[a] ?? 0;
        const order = multOrder(a, SEVEN)!;
        const back = k >= order;
        const y = ROW_Y(a);
        const on = p.active === a;
        const done = p.named[a] !== undefined;
        const shake = p.miss?.split('#')[0] === String(a);
        return (
          <g key={a}>
            {p.focused.has(`row-${a}`) && <rect x={STONE_X - 44} y={y - 34} width={BACK_X - STONE_X + 90} height={68} rx="14" className="focus-place" />}
            <rect x={STONE_X - 38} y={y - 31} width={BACK_X - STONE_X + 78} height={62} rx="12" fill={on ? 'rgba(255, 243, 214, 0.5)' : 'transparent'} stroke={on ? GOLD : 'none'} strokeWidth="2.5" />
            <g {...pressable(`Stone ${a}${done ? ', inverse found' : ''}`, () => p.onStone(a))}>
              <ellipse cx={STONE_X + 2} cy={y + 6} rx="30" ry="22" fill="#4f5d5a" opacity="0.3" />
              <ellipse cx={STONE_X} cy={y} rx="30" ry="24" fill={done ? '#9fb79c' : '#a3aaa6'} stroke={done ? '#3f7f4a' : '#6c7570'} strokeWidth="2" />
              <text x={STONE_X} y={y + 9} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="24" fill={PARCH_INK}>
                {a}
              </text>
            </g>
            <g key={p.miss && shake ? p.miss : 'row'} className={shake ? 'cell-miss' : undefined}>
              {POWERS.map((e) => {
                const v = e <= k ? powMod(a, e, SEVEN) : null;
                const state = v === null ? 'hidden' : p.named[a] === e ? 'named' : v === 1 ? 'one' : 'shown';
                return (
                  <Ripple
                    key={e}
                    x={COL_X(e)}
                    y={y}
                    value={v}
                    state={state}
                    hint={p.reveal && e === 5 && !done}
                    label={v === null ? `${a}${sup(e)}, not yet raised` : `${a}${sup(e)} = ${v}`}
                    onPress={v === null ? undefined : () => p.onCell(a, e)}
                  />
                );
              })}
            </g>
            <text x={BACK_X} y={y + 7} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="17" fill={back ? '#7a5a1c' : '#7fa0a8'}>
              {back ? `after ${order}` : '…'}
            </text>
          </g>
        );
      })}
    </g>
  );
}

interface ThirteenProps {
  e: number;
  cast: number | null;
  reveal: boolean;
  focused: Set<string>;
  miss: string | null;
  onE: (e: number) => void;
}

function ThirteenPool(p: ThirteenProps) {
  const known = p.cast !== null && p.cast === p.e;
  return (
    <g>
      {[
        ['a', S_STONE_Y],
        [`a${p.e > 0 ? sup(p.e) : 'ᵉ'}`, S_POWER_Y],
        [`a × a${sup(p.e)}`, S_PRODUCT_Y],
      ].map(([t, y]) => (
        <text key={String(y)} x={18} y={Number(y) + 6} fontFamily="Cinzel" fontWeight="700" fontSize="15" fill={WATER_INK}>
          {t}
        </text>
      ))}
      {p.focused.has('stones13') && <rect x={SX(1) - 40} y={S_STONE_Y - 40} width={SX(12) - SX(1) + 80} height={S_PRODUCT_Y - S_STONE_Y + 80} rx="16" className="focus-place" />}
      <g key={p.miss ?? 'pool'} className={p.miss ? 'cell-miss' : undefined}>
        {STONES13.map((a) => {
          const v = known ? powMod(a, p.e, THIRTEEN) : null;
          const prod = v === null ? null : mul(a, v, THIRTEEN);
          return (
            <g key={a}>
              <ellipse cx={SX(a)} cy={S_STONE_Y} rx="28" ry="22" fill="#a3aaa6" stroke="#6c7570" strokeWidth="2" />
              <text x={SX(a)} y={S_STONE_Y + 8} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="21" fill={PARCH_INK}>
                {a}
              </text>
              <Ripple x={SX(a)} y={S_POWER_Y} value={v} state={v === null ? 'hidden' : 'shown'} hint={false} label="" />
              <Ripple x={SX(a)} y={S_PRODUCT_Y} value={prod} state={prod === null ? 'hidden' : prod === 1 ? 'named' : 'shown'} hint={false} label="" />
              {prod !== null && prod !== 1 && <path d={`M${SX(a) - 14} ${S_PRODUCT_Y - 14} l28 28`} stroke="#a8453a" strokeWidth="3" />}
            </g>
          );
        })}
      </g>
      {p.focused.has('dial') && <rect x={SX(1) - 40} y={DIAL_Y - 12} width={SX(12) - SX(1) + 80} height={100} rx="16" className="focus-place" />}
      <text x={18} y={DIAL_Y + 34} fontFamily="Cinzel" fontWeight="700" fontSize="15" fill={WATER_INK}>
        e
      </text>
      {STONES13.map((e) => {
        const on = p.e === e;
        return (
          <g key={e} {...pressable(`Power ${e}`, () => p.onE(e))}>
            {p.reveal && e === MIRROR_POWER && <rect x={SX(e) - 33} y={DIAL_Y - 5} width="66" height="66" rx="10" fill="none" stroke={GOLD} strokeWidth="2.5" strokeDasharray="5 4" />}
            <rect x={SX(e) - 28} y={DIAL_Y} width="56" height="56" rx="8" fill={on ? '#f6e7b8' : '#fff8e6'} stroke={on ? GOLD : '#cbbd9c'} strokeWidth={on ? 3.5 : 1.5} />
            <text x={SX(e)} y={DIAL_Y + 37} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="22" fill={PARCH_INK}>
              {e}
            </text>
          </g>
        );
      })}
    </g>
  );
}

interface BoardProps {
  stage: 'seven' | 'thirteen';
  seven: Omit<SevenProps, 'focused'>;
  thirteen: Omit<ThirteenProps, 'focused'>;
  reading: string;
}

function MirrorBoard(p: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const anchors: Record<string, { x: number; y: number }> = {
    pool: { x: 500, y: 60 },
    mirror: { x: COL_X(6), y: 66 },
    'col-5': { x: COL_X(5), y: 66 },
    reading: { x: 500, y: READ_Y },
    stones13: { x: 500, y: S_STONE_Y - 30 },
    dial: { x: 500, y: DIAL_Y },
  };
  STONES.forEach((a) => (anchors[`row-${a}`] = { x: COL_X(3), y: ROW_Y(a) - 26 }));

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label={p.stage === 'seven' ? 'The pool of seven and its mirror' : 'The pool of thirteen and the power dial'}>
        <ArtDefs />
        <Pool />
        {p.stage === 'seven' ? <SevenPool {...p.seven} focused={focused} /> : <ThirteenPool {...p.thirteen} focused={focused} />}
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

const trail = (a: number, k: number) =>
  POWERS.slice(0, k)
    .map((e) => powMod(a, e, SEVEN))
    .join(' → ');

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const [shown, setShown] = useState<Record<number, number>>({});
  const [named, setNamed] = useState<Record<number, number>>({});
  const [active, setActive] = useState<number | null>(null);
  const [open13, setOpen13] = useState(false);
  const [e, setE] = useState(1);
  const [cast, setCast] = useState<number | null>(null);
  const [miss, setMiss] = useState<{ id: string; n: number } | null>(null);
  const [slips, setSlips] = useState(0);
  const [riddle, setRiddle] = useState<string | null>(null);
  const [riddleShown, setRiddleShown] = useState(false);
  const live = api.active && !api.done;
  const discover = api.phase === 'discover';
  const stage: 'seven' | 'thirteen' = open13 && api.phase === 'experiment' ? 'thirteen' : 'seven';
  const allNamed = STONES.every((a) => named[a] !== undefined);
  const back = (a: number) => (shown[a] ?? 0) >= multOrder(a, SEVEN)!;

  useEffect(() => {
    if (api.phase === 'experiment' && live && !Object.keys(shown).length) {
      setActive(2);
      api.setFeedback({
        tone: 'info',
        at: 'pool',
        title: 'Raise each stone until it comes back',
        body: 'Raise a stone and the pool shows its next power: a, a², a³, …, counting round seven marks. Keep raising until it shows 1. Then press the ripple that is the stone’s inverse: the number that multiplies it to 1.',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const slip = (id: string) => {
    api.attempt();
    setSlips((s) => s + 1);
    setMiss({ id, n: (miss?.n ?? 0) + 1 });
  };

  const onStone = (a: number) => {
    if (!live || stage !== 'seven' || named[a] !== undefined) return;
    setActive(a);
    api.setFeedback(null);
  };

  const raise = () => {
    if (!live || stage !== 'seven' || active === null || back(active)) return;
    const a = active;
    const k = (shown[a] ?? 0) + 1;
    const v = powMod(a, k, SEVEN);
    if (v !== 1) {
      setShown((s) => ({ ...s, [a]: k }));
      return;
    }
    // Back at 1: the rest of the row repeats, all the way to the mirror.
    setShown((s) => ({ ...s, [a]: 6 }));
    api.setFeedback(
      a === 1
        ? { tone: 'info', at: `row-${a}`, title: '1 is back at once', body: '1¹ = 1 already, and every power of 1 is 1. Which number multiplies 1 to 1? Press it.' }
        : {
            tone: 'info',
            at: `row-${a}`,
            title: `${a}${sup(k)} = 1`,
            body: `${a} came back to 1 after ${k} steps, and from there its powers repeat, all the way to the mirror. One of its ripples is ${a}’s inverse: press it.`,
          },
    );
  };

  const onCell = (a: number, k: number) => {
    if (!live || stage !== 'seven' || named[a] !== undefined) return;
    setActive(a);
    if (!back(a)) {
      api.setFeedback({ tone: 'info', at: `row-${a}`, title: 'Keep raising', body: `Raise ${a} until it comes back to 1 first.` });
      return;
    }
    const v = powMod(a, k, SEVEN);
    if (mul(a, v, SEVEN) !== 1) {
      slip(String(a));
      api.setFeedback({
        tone: 'warn',
        at: `row-${a}`,
        title: `${a} × ${v} is not 1`,
        body:
          v === 1 ? `1 is where the powers of ${a} come back, and ${a} × 1 = ${a}. The inverse is the ripple just before a 1.` : `${a} × ${v} = ${a * v}, which leaves ${mul(a, v, SEVEN)} on seven marks. Look at the ripple just before a 1.`,
      });
      return;
    }
    const next = { ...named, [a]: k };
    setNamed(next);
    const open = STONES.find((b) => next[b] === undefined) ?? null;
    setActive(open);
    if (open === null) {
      api.setFeedback({
        tone: 'success',
        at: 'mirror',
        title: 'Every stone shows 1 in the mirror',
        body: 'However soon a stone came back to 1, its sixth power is 1: a⁶ = 1 for every stone. So a × a⁵ = a⁶ = 1, and a⁵ is always the inverse. Now try the pool of thirteen.',
      });
      return;
    }
    api.setFeedback({
      tone: 'success',
      at: `row-${a}`,
      title: `${a}⁻¹ = ${v}`,
      body: a === 1 ? '1 × 1 = 1: 1 is its own inverse. Next stone.' : `${a} × ${v} = ${a * v}, which leaves 1. And ${v} = ${a}⁵. Next stone.`,
    });
  };

  const castMirror = () => {
    if (!live || stage !== 'thirteen') return;
    setCast(e);
    if (e === MIRROR_POWER) {
      if (!slips) api.addBonus({ id: 'no-slips', label: 'Bonus: found every inverse without a slip', knowledge: 12 });
      api.complete({});
      api.setFeedback({
        tone: 'success',
        at: 'stones13',
        title: 'The mirror shows every inverse',
        body: `a × a¹¹ = a¹² = 1 for all twelve stones: in the pool of thirteen, a¹¹ is the inverse of a. The Mirror Pool is restored.`,
      });
      return;
    }
    slip('13');
    const good = inverted(e);
    api.setFeedback({
      tone: 'warn',
      at: 'stones13',
      title: e === THIRTEEN - 1 ? 'Every a¹² is 1' : `Only ${good} of 12 stones come to 1`,
      body:
        e === THIRTEEN - 1
          ? 'a¹² = 1 for every stone: that is the mirror of thirteen, not the inverse. Each stone times its inverse must give 1. Which power is one step before the mirror?'
          : e === 5
            ? 'a⁵ worked in the pool of seven, where the mirror stood at the sixth power. In the pool of thirteen it stands further on.'
            : `a × a${sup(e)} = a${sup(e + 1)}, and that is not 1 for every stone. Find the power where every stone comes back to 1, then step one back.`,
    });
  };

  // Keyboard: R raises; on the pool of thirteen, ← → choose the power and C casts.
  useEffect(() => {
    if (!live) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.target instanceof HTMLInputElement || ev.metaKey || ev.ctrlKey) return;
      const k = ev.key.toLowerCase();
      if (stage === 'seven' && k === 'r') raise();
      if (stage === 'thirteen') {
        if (k === 'c') castMirror();
        else if (ev.key === 'ArrowLeft') setE((x) => Math.max(1, x - 1));
        else if (ev.key === 'ArrowRight') setE((x) => Math.min(THIRTEEN - 1, x + 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const RIDDLE = [
    { id: '1', text: '1' },
    { id: '3', text: '3' },
    { id: '4', text: '4' },
  ];
  const side = api.side
    ? createPortal(
        <div>
          {api.done && (
            <section className="scholar">
              <h3>Optional: the apprentice’s riddle</h3>
              <p className="lead">In the pool of seven, what does 3¹⁰⁰ show?</p>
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
                  <b>{riddle === '4' ? 'The apprentice grins.' : 'Not quite.'}</b> 3⁶ = 1, and 100 = 16 × 6 + 4. So 3¹⁰⁰ = (3⁶)¹⁶ × 3⁴ = 3⁴ = 81, which leaves <b>4</b> on seven marks. No need to multiply a hundred times.
                </p>
              )}
            </section>
          )}
          {state.levels['f2-mirror'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have cleared the mirror before. Try to find every inverse without a slip.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  // What the board shows: in discovery, the whole pool of seven with every inverse found at a⁵.
  const shownRows: Record<number, number> = discover ? Object.fromEntries(STONES.map((a) => [a, 6])) : shown;
  const namedRows: Record<number, number> = discover ? Object.fromEntries(STONES.map((a) => [a, 5])) : named;

  let reading: string;
  if (discover) reading = 'In 𝔽₇, a⁶ = 1 so a⁻¹ = a⁵.   In 𝔽₁₃, a¹² = 1 so a⁻¹ = a¹¹.';
  else if (stage === 'thirteen')
    reading = cast === null ? 'the pool of thirteen: choose a power e, then cast the mirror' : cast === MIRROR_POWER ? 'a × a¹¹ = a¹² = 1 for all twelve stones' : `a × a${sup(cast)} = 1 for ${inverted(cast)} of the 12 stones`;
  else if (allNamed) reading = 'every a⁶ = 1, so a × a⁵ = 1: a⁵ is the inverse of a';
  else if (active === null) reading = 'press a stone to raise it';
  else if (!shown[active]) reading = `press Raise to see ${active}¹`;
  else if (!back(active)) reading = `${active}: ${trail(active, shown[active])} → …`;
  else reading = `${active} came back to 1 after ${multOrder(active, SEVEN)}: press the ripple that is its inverse`;

  return (
    <>
      <MirrorBoard
        stage={stage}
        seven={{ shown: shownRows, named: namedRows, active: api.phase === 'experiment' ? active : null, miss: miss && miss.id !== '13' ? `${miss.id}#${miss.n}` : null, reveal: api.revealed && !api.done, onStone, onCell }}
        thirteen={{ e, cast, reveal: api.revealed && !api.done, miss: miss && miss.id === '13' ? `13#${miss.n}` : null, onE: (x) => live && setE(x) }}
        reading={reading}
      />
      {api.phase === 'experiment' && (
        <div className="board-status forest-panel seal-bar">
          {!live ? (
            <span>{api.done ? 'The mirror shows every inverse' : 'Raise the stones'}</span>
          ) : stage === 'thirteen' ? (
            <>
              <button className="btn small ghost" onClick={() => setE((x) => Math.max(1, x - 1))} disabled={e === 1} aria-label="Lower power">
                −
              </button>
              <span>
                e = <b>{e}</b>
              </span>
              <button className="btn small ghost" onClick={() => setE((x) => Math.min(THIRTEEN - 1, x + 1))} disabled={e === THIRTEEN - 1} aria-label="Higher power">
                +
              </button>
              <button className="btn small ghost" onClick={castMirror} aria-keyshortcuts="C">
                ✦ Cast a{sup(e)}
              </button>
            </>
          ) : allNamed ? (
            <button
              className="btn small ghost"
              onClick={() => {
                setOpen13(true);
                api.setFeedback({
                  tone: 'info',
                  at: 'stones13',
                  title: 'The pool of thirteen',
                  body: 'Twelve stones now, counting round thirteen marks, and no time to raise each one. Choose one power e and cast the mirror: every stone a shows aᵉ, and a × aᵉ must come to 1 for all twelve.',
                });
              }}
            >
              ✦ Go to the pool of thirteen
            </button>
          ) : (
            <>
              {active !== null && !back(active) ? (
                <button className="btn small ghost" onClick={raise} aria-keyshortcuts="R">
                  ✦ Raise {active}: × {active}
                </button>
              ) : (
                <span>{active === null ? 'Press a stone' : `Press ${active}’s inverse`}</span>
              )}
              <span>
                <span className="wide-only">Inverses found </span>
                <b>{Object.keys(named).length}</b> / {STONES.length}
              </span>
            </>
          )}
        </div>
      )}
      {side}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The challenge                                                       */
/* ------------------------------------------------------------------ */

export const mirror: LevelConfig = {
  id: 'f2-mirror',
  story: [
    {
      text: 'Beside the Crystal Garden lies a still pool before a silver mirror. Its stones are the non-zero elements of 𝔽₇: the numbers 1 to 6, counting round seven marks.',
      at: 'pool',
      focus: { vertices: ['pool'] },
    },
    {
      text: 'Raise a stone and the pool shows its powers: a, a², a³, … Every stone in a field has an inverse, and the mirror is said to show it. But you need to know where to look.',
      at: 'mirror',
      focus: { vertices: ['mirror'] },
    },
    {
      text: 'Raise each stone until it comes back to 1, and find its inverse among its powers. Then find one power that shows every inverse at once, in the larger pool of thirteen.',
      at: 'pool',
    },
  ],
  objective: 'Raise each stone of the pool of seven until it comes back to 1 and find its inverse, then find the one power that inverts every stone of the pool of thirteen.',
  predict: {
    kind: 'count',
    prompt: 'In the pool of seven, each stone from 1 to 6 is raised to its sixth power, a⁶. How many of the six stones will show 1?',
    max: STONES.length,
    unit: ['stone', 'stones'],
    token: 'candle',
    correct: (n) => n === STONES.length,
    explain: (
      <>
        <b>All six.</b> 2 and 4 come back to 1 after 3 steps, 6 after 2, 3 and 5 after all 6, and 1 at once. Every return length divides 6, so a⁶ = 1 for every stone: <b>Fermat’s little theorem</b>.
      </>
    ),
  },
  hints: [
    'When a stone comes back to 1, look at the ripple just before it: the stone times that ripple is the next power, which is 1.',
    'In the pool of seven, every a⁶ = 1, so a × a⁵ = 1. In the pool of thirteen, every a¹² = 1.',
    'The inverses of 1 to 6 are 1, 4, 5, 2, 3, 6. In the pool of thirteen, cast a¹¹.',
  ],
  exam: {
    prompt: 'In 𝔽₁₇, the clock of seventeen marks, which power of a non-zero a is always its inverse?',
    options: [
      { id: '17', text: 'a¹⁷' },
      { id: '16', text: 'a¹⁶' },
      { id: '15', text: 'a¹⁵' },
    ],
    correct: '15',
    explain: (
      <>
        By Fermat, a¹⁶ = 1 for every non-zero a in 𝔽₁₇, so a × <b>a¹⁵</b> = a¹⁶ = 1. a¹⁶ is 1 itself, not the inverse, and a¹⁷ = a × a¹⁶ = a.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'Fermat’s little theorem',
    steps: [
      {
        text: (
          <>
            Every stone showed 1 in the mirror. In 𝔽ₚ, <b>aᵖ⁻¹ = 1</b> for every a ≠ 0. This is <b>Fermat’s little theorem</b>.
          </>
        ),
        focus: { vertices: ['mirror'] },
      },
      {
        text: (
          <>
            So a × aᵖ⁻² = aᵖ⁻¹ = 1: the inverse of a is <b>aᵖ⁻²</b>. In 𝔽₇ that is a⁵, the column just before the mirror.
          </>
        ),
        focus: { vertices: ['col-5'] },
      },
      {
        text: <>Some stones come back sooner: 2³ = 1, 4³ = 1, 6² = 1. The first return is the stone’s order, and it always divides p − 1 = 6, so the mirror catches every stone.</>,
        focus: { vertices: ['row-2', 'row-4', 'row-6'] },
      },
      {
        text: <>3 and 5 pass through all six stones before they return. Their powers reach every non-zero element: the Turning Prism needs stones like these.</>,
        focus: { vertices: ['row-3', 'row-5'] },
      },
      {
        text: <>The same works in any 𝔽ₚ. In 𝔽₁₃, a¹¹ is the inverse: 2¹¹ = 2048 leaves 7, and 2 × 7 = 14 leaves 1. Powers find inverses without searching.</>,
        focus: { vertices: ['reading'] },
      },
    ],
  }),
};
