import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { Cobbles } from './scenery';
import { useNarrow } from '../../components/useNarrow';
import { useGame } from '../../game/store';
import { andThen, inverse, type Perm } from '../../math/perm';
import { BANNER_COLORS } from '../../scenes/PermutopiaScene';
import { pressable } from '../pressable';

/* ------------------------------------------------------------------ */
/* The gears                                                           */
/* ------------------------------------------------------------------ */

/** Gear A swaps lanes 1 and 2, and turns lanes 3 → 4 → 5 → 3. */
export const GEAR_A: Perm = [2, 1, 4, 5, 3];
/** Gear B moves every cart down one lane, the last back to the top. */
export const GEAR_B: Perm = [2, 3, 4, 5, 1];
/** Crossing the bridge: gear A, then gear B. */
export const CROSS = andThen(GEAR_A, GEAR_B);
/** The return gear, which undoes the crossing. */
export const RETURN = inverse(CROSS);
/** With the gears the other way round: B, then A. */
export const SWAPPED = andThen(GEAR_B, GEAR_A);
/** Undoing A first, then B: the tempting wrong return gear. */
const WRONG_RETURN = andThen(inverse(GEAR_A), inverse(GEAR_B));

const N = 5;
const LANES = [1, 2, 3, 4, 5];

/* ------------------------------------------------------------------ */
/* The board                                                           */
/* ------------------------------------------------------------------ */

const WEST = 110;
const MID = 500;
const EAST = 890;
const LY = (k: number) => 104 + (k - 1) * 46;
const GEAR_Y = 58;
const CARD_Y = 336;
const COL = 52;
const CELL = 44;
/** The three cards: gear A, gear B, and the player's own. */
const CARD_X = [40, 355, 670];
const colX = (card: number, k: number) => CARD_X[card] + 46 + (k - 1) * COL;
const PHONE_VIEW = '20 24 960 500';

type Where = 'west' | 'mid' | 'east';

const DECK_TOP = LY(1) - 26;
const DECK_BOTTOM = LY(5) + 26;

/** A railing of posts and a beam along one edge of the deck. */
function Railing({ y }: { y: number }) {
  return (
    <g>
      {Array.from({ length: 15 }, (_, i) => 160 + i * 48.5).map((x) => (
        <rect key={x} x={x - 3} y={y - 12} width="6" height="14" rx="1.5" fill="#6a4a2c" />
      ))}
      <rect x="150" y={y - 14} width="700" height="6" rx="3" fill="#7a5634" />
      <rect x="150" y={y - 2} width="700" height="5" fill="#8a6a44" />
    </g>
  );
}

function Scenery() {
  return (
    <g>
      <rect x="-400" y="-300" width="1800" height="1240" fill="#c8b37a" />
      {/* The river under the bridge */}
      <rect x="170" y="-300" width="660" height="620" fill="#7fa7b2" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d={`M${200 + (i % 4) * 160 + (i > 3 ? 70 : 0)} ${i > 3 ? 40 : 14} h40`} stroke="#a9cbd1" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      ))}
      {/* The banks, cobbled where the carts wait */}
      <rect x="-400" y="-300" width="570" height="620" fill="#c8b37a" />
      <rect x="830" y="-300" width="570" height="620" fill="#c8b37a" />
      <Cobbles y={DECK_TOP - 10} x0={-400} x1={170} fade={false} />
      <Cobbles y={DECK_TOP - 10} x0={830} x1={1400} fade={false} />
      <path d="M170 -300 V 318 M830 -300 V 318" stroke="#a58e5a" strokeWidth="8" />
      {/* Stone abutments at either end */}
      <rect x="140" y={DECK_TOP - 6} width="40" height={DECK_BOTTOM - DECK_TOP + 12} rx="4" fill="#a99a80" stroke="#7d705a" strokeWidth="2" />
      <rect x="820" y={DECK_TOP - 6} width="40" height={DECK_BOTTOM - DECK_TOP + 12} rx="4" fill="#a99a80" stroke="#7d705a" strokeWidth="2" />
      {/* The deck: planks across the river, one cart lane each */}
      <rect x="150" y={DECK_TOP} width="700" height={DECK_BOTTOM - DECK_TOP} fill="#d7bb87" />
      {Array.from({ length: 31 }, (_, i) => 160 + i * 22.6).map((x) => (
        <line key={x} x1={x} x2={x} y1={DECK_TOP} y2={DECK_BOTTOM} stroke="#c09f68" strokeWidth="1.4" />
      ))}
      {LANES.map((k) => (
        <rect key={k} x="150" y={LY(k) - 15} width="700" height="30" rx="4" fill="#efe0bd" opacity="0.5" />
      ))}
      {/* Where gear A's half of the bridge meets gear B's */}
      <rect x={MID - 7} y={DECK_TOP} width="14" height={DECK_BOTTOM - DECK_TOP} fill="#9a7a4c" opacity="0.55" />
      <Railing y={DECK_TOP} />
      <Railing y={DECK_BOTTOM + 10} />
      {/* The gear houses on the upstream rail */}
      {[305, 695].map((x) => (
        <g key={x}>
          <rect x={x - 36} y={GEAR_Y - 6} width="72" height={DECK_TOP - GEAR_Y + 2} rx="5" fill="#a99a80" stroke="#7d705a" strokeWidth="2" />
          <path d={`M${x - 40} ${GEAR_Y - 6} H${x + 40}`} stroke="#7d705a" strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}
      <rect x="-400" y="318" width="1800" height="640" fill="#c2a96e" />
      <path d="M-400 318 H1400" stroke="#a58e5a" strokeWidth="3" />
    </g>
  );
}

function GearIcon({ x, y, label, focus, turning }: { x: number; y: number; label: string; focus: boolean; turning: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {focus && <circle r="30" className="focus-place" />}
      <g className={turning ? 'gear-turn' : undefined}>
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x="-4" y="-24" width="8" height="9" fill="#9a8a6a" stroke="#3e3022" strokeWidth="0.8" transform={`rotate(${i * 36})`} />
        ))}
        <circle r="17" fill="#c6ad7b" stroke="#3e3022" strokeWidth="1.2" />
        <circle r="5" fill="#3e3022" />
      </g>
      <text y="5.5" x="0" textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="15" fill="#f6eedc" stroke="#3e3022" strokeWidth="3" paintOrder="stroke">
        {label}
      </text>
    </g>
  );
}

/** The rails a gear lays: from lane i on one side to lane p(i) on the other. */
function Rails({ p, x0, x1, dim }: { p: Perm; x0: number; x1: number; dim: boolean }) {
  return (
    <g opacity={dim ? 0.3 : 0.85} fill="none" stroke="#3e3022" strokeWidth="2.2" strokeDasharray="6 5" markerEnd="url(#rail-head)">
      {LANES.map((i) => {
        const y0 = LY(i);
        const y1 = LY(p[i - 1]);
        return <path key={i} d={`M${x0} ${y0} C ${(x0 + x1) / 2} ${y0} ${(x0 + x1) / 2} ${y1} ${x1} ${y1}`} />;
      })}
    </g>
  );
}

function Cart({ k, x, y, focus }: { k: number; x: number; y: number; focus: boolean }) {
  return (
    <g style={{ transform: `translate(${x}px, ${y}px)`, transition: 'transform 0.7s cubic-bezier(.4,0,.3,1)' }}>
      {focus && <rect x="-36" y="-26" width="72" height="52" rx="10" className="focus-place" />}
      <rect x="-27" y="-15" width="54" height="24" rx="4" fill={BANNER_COLORS[k - 1]} stroke="#3e3022" strokeWidth="1.4" />
      <circle cx="-15" cy="11" r="6" fill="#5b4630" stroke="#3e3022" />
      <circle cx="15" cy="11" r="6" fill="#5b4630" stroke="#3e3022" />
      <circle r="10" cy="-3" fill="#f6eedc" stroke="#3e3022" strokeWidth="1" />
      <text y="2" textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="14" fill="#3e3022">
        {k}
      </text>
    </g>
  );
}

interface CardProps {
  i: number;
  title: string;
  values: (number | null)[];
  answers?: Perm;
  active: number | null;
  missed: string | null;
  reveal: boolean;
  focus: boolean;
  onCell?: (k: number) => void;
}

/** A gear card in two-line notation: lane above, where it leads below. */
function Card({ i, title, values, answers, active, missed, reveal, focus, onCell }: CardProps) {
  const x = CARD_X[i];
  const top = CARD_Y + 66;
  const bottom = CARD_Y + 124;
  return (
    <g>
      {focus && <rect x={x - 10} y={CARD_Y - 10} width="310" height="190" rx="14" className="focus-place" />}
      <rect x={x} y={CARD_Y} width="290" height="170" rx="8" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="2" />
      <text x={x + 145} y={CARD_Y + 28} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="17" fill="#7a6648">
        {title}
      </text>
      <path d={`M${x + 26} ${top - 26} q-10 0 -10 10 v${bottom - top + 30} q0 10 10 10`} fill="none" stroke="#3e3022" strokeWidth="2.2" />
      <path d={`M${x + 264} ${top - 26} q10 0 10 10 v${bottom - top + 30} q0 10 -10 10`} fill="none" stroke="#3e3022" strokeWidth="2.2" />
      {LANES.map((k) => {
        const cx = colX(i, k);
        const v = values[k - 1];
        const on = active === k;
        const miss = missed?.split('#')[0] === String(k);
        const body = (
          <>
            <rect
              key={miss ? missed! : 'cell'}
              className={miss ? 'cell-miss' : undefined}
              x={cx - CELL / 2}
              y={bottom - CELL / 2 - 6}
              width={CELL}
              height={CELL}
              rx="6"
              fill={v ? '#fbf6ea' : on ? '#fff3d6' : 'rgba(74,66,88,.08)'}
              stroke={on ? '#c69b52' : '#cbbd9c'}
              strokeWidth={on ? 4 : 1.5}
            />
            <text x={cx} y={bottom + 4} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize={v ? 24 : 19} fill={v ? '#3e3022' : on ? '#7a5a1c' : '#a99c80'} opacity={!v && reveal ? 0.45 : 1}>
              {v ?? (reveal && answers ? answers[k - 1] : '?')}
            </text>
          </>
        );
        return (
          <g key={k}>
            <text x={cx} y={top + 7} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="22" fill="#3e3022">
              {k}
            </text>
            {onCell ? <g {...pressable(`${title}, lane ${k} goes to: ${v ?? (on ? 'enter the lane' : 'not written yet')}`, () => onCell(k))}>{body}</g> : body}
          </g>
        );
      })}
    </g>
  );
}

interface BoardProps {
  where: Where;
  turning: 'A' | 'B' | null;
  card: { title: string; values: (number | null)[]; answers: Perm; active: number | null; missed: string | null; onCell: (k: number) => void } | null;
  reveal: boolean;
}

function BridgeBoard({ where, turning, card, reveal }: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);

  const placeOf = (k: number) => {
    if (where === 'west') return { x: WEST, y: LY(k) };
    if (where === 'mid') return { x: MID, y: LY(GEAR_A[k - 1]) };
    return { x: EAST, y: LY(CROSS[k - 1]) };
  };

  const anchors: Record<string, { x: number; y: number; below?: boolean }> = {
    bridge: { x: MID, y: GEAR_Y },
    gearA: { x: 305, y: GEAR_Y },
    gearB: { x: 695, y: GEAR_Y },
    west: { x: WEST, y: LY(1) - 20 },
    east: { x: EAST, y: LY(1) - 20 },
    cardA: { x: CARD_X[0] + 145, y: CARD_Y },
    cardB: { x: CARD_X[1] + 145, y: CARD_Y },
    card: { x: CARD_X[2] + 145, y: CARD_Y },
    // Under the crossing card, so the note leaves the rails it asks the player to follow in view.
    underCard: narrow ? { x: CARD_X[2] + 145, y: CARD_Y } : { x: CARD_X[2] + 145, y: CARD_Y + 172, below: true },
  };
  LANES.forEach((k) => {
    const p = placeOf(k);
    anchors[`cart${k}`] = { x: p.x, y: p.y - 18 };
    anchors[`c${k}`] = { x: colX(2, k), y: CARD_Y + 92 };
  });

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The Clockwork Bridge, its two gears and their cards">
        <ArtDefs />
        <defs>
          <marker id="rail-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10Z" fill="#3e3022" />
          </marker>
        </defs>
        <Scenery />
        <Rails p={GEAR_A} x0={150} x1={MID - 44} dim={turning === 'B'} />
        <Rails p={GEAR_B} x0={MID + 44} x1={850} dim={turning === 'A'} />
        <GearIcon x={305} y={GEAR_Y} label="A" focus={focused.has('gearA')} turning={turning === 'A'} />
        <GearIcon x={695} y={GEAR_Y} label="B" focus={focused.has('gearB')} turning={turning === 'B'} />
        {(['west', 'east'] as const).map((side) => (
          <text key={side} x={side === 'west' ? WEST : EAST} y={LY(5) + 43} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="16" fill="#3e3022">
            {side === 'west' ? 'Home bank' : 'Far bank'}
          </text>
        ))}
        {LANES.map((k) => (
          <g key={k}>
            <circle cx="38" cy={LY(k)} r="12" fill="#efe0bd" stroke="#a58e5a" strokeWidth="1.5" />
            <text x="38" y={LY(k) + 5} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="14" fill="#5a4a32">
              {k}
            </text>
          </g>
        ))}
        {LANES.map((k) => {
          const p = placeOf(k);
          return <Cart key={k} k={k} x={p.x} y={p.y} focus={focused.has(`cart${k}`)} />;
        })}
        <Card i={0} title="Gear A" values={GEAR_A} active={null} missed={null} reveal={false} focus={focused.has('cardA')} />
        <Card i={1} title="Gear B" values={GEAR_B} active={null} missed={null} reveal={false} focus={focused.has('cardB')} />
        {card && <Card i={2} title={card.title} values={card.values} answers={card.answers} active={card.active} missed={card.missed} reveal={reveal} focus={focused.has('card')} onCell={card.onCell} />}
        <rect x="-500" y="-300" width="2000" height="1240" fill="url(#vignette)" pointerEvents="none" />
      </svg>
      <BoardNote svgRef={svgRef} anchors={anchors} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The experiment                                                      */
/* ------------------------------------------------------------------ */

type Stage = 'cross' | 'send' | 'return' | 'home';

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const [stage, setStage] = useState<Stage>('cross');
  const [cross, setCross] = useState<(number | null)[]>(LANES.map(() => null));
  const [ret, setRet] = useState<(number | null)[]>(LANES.map(() => null));
  const [active, setActive] = useState<number | null>(null);
  const [missed, setMissed] = useState<{ k: number; n: number } | null>(null);
  const [slips, setSlips] = useState(0);
  const [where, setWhere] = useState<Where>('west');
  const [turning, setTurning] = useState<'A' | 'B' | null>(null);
  const [riddle, setRiddle] = useState<string | null>(null);
  const [riddleShown, setRiddleShown] = useState(false);
  const timers = useRef<number[]>([]);
  const live = api.active && !api.done;
  const inPlay = api.phase === 'experiment' || api.phase === 'discover';
  const writing = stage === 'cross' || stage === 'return';
  const values = stage === 'cross' ? cross : ret;
  const answers = stage === 'cross' ? CROSS : RETURN;

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (api.phase === 'experiment' && live && stage === 'cross' && !cross.some((v) => v)) {
      setActive(1);
      api.setFeedback({
        tone: 'info',
        at: 'underCard',
        title: 'Write the crossing card',
        body: 'Every cart meets gear A first, then gear B. Follow the rails: for each home lane, write the far-bank lane its cart arrives in.',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const nextEmpty = (from: number, w: (number | null)[]) => {
    for (let s = 1; s <= N; s++) {
      const k = ((from - 1 + s) % N) + 1;
      if (!w[k - 1]) return k;
    }
    return null;
  };

  const slip = (k: number, title: string, body: string) => {
    api.attempt();
    setSlips((n) => n + 1);
    setMissed({ k, n: (missed?.n ?? 0) + 1 });
    api.setFeedback({ tone: 'warn', at: `c${k}`, title, body });
  };

  const answer = (v: number) => {
    if (!live || !active || !writing) return;
    const k = active;
    const right = answers[k - 1];
    if (v !== right) {
      const taken = values.indexOf(v);
      if (taken >= 0) return slip(k, `Not lane ${v}`, `Lane ${v} is already taken by lane ${taken + 1}. Each lane receives exactly one cart.`);
      if (stage === 'cross') {
        if (v === GEAR_A[k - 1]) return slip(k, `Not lane ${v}`, `Gear A takes cart ${k} to lane ${v}, but then gear B moves it on. Follow it through both gears.`);
        if (v === GEAR_B[k - 1]) return slip(k, `Not lane ${v}`, `That is where gear B alone would send lane ${k}. But cart ${k} meets gear A first.`);
        if (v === SWAPPED[k - 1]) return slip(k, `Not lane ${v}`, `That is where cart ${k} lands if gear B turns first. Here gear A turns first, then gear B.`);
        return slip(k, `Not lane ${v}`, `Follow cart ${k}: gear A sends it to lane ${GEAR_A[k - 1]}. Where does gear B send lane ${GEAR_A[k - 1]}?`);
      }
      if (v === CROSS[k - 1]) return slip(k, `Not lane ${v}`, `That sends the cart in far lane ${k} on across the bridge again, not back. Which home lane did it come from?`);
      if (v === WRONG_RETURN[k - 1]) return slip(k, `Not lane ${v}`, `That undoes gear A first. Coming back, the carts meet gear B first: undo B, then A.`);
      return slip(k, `Not lane ${v}`, `Which cart stands in far lane ${k}? It must go back to its own home lane.`);
    }
    const w = values.map((x, i) => (i === k - 1 ? v : x));
    (stage === 'cross' ? setCross : setRet)(w);
    setMissed(null);
    const next = nextEmpty(k, w);
    setActive(next);
    if (next) return api.setFeedback(null);
    if (stage === 'cross') {
      setStage('send');
      api.setFeedback({ tone: 'success', at: 'card', title: 'The crossing card is written', body: 'Send the carts across and see whether each arrives where your card says.' });
    } else {
      setStage('home');
      api.setFeedback({ tone: 'success', at: 'card', title: 'The return gear is written', body: 'Send the carts home through it.' });
    }
  };

  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

  const sendAcross = () => {
    if (!live || stage !== 'send') return;
    setTurning('A');
    setWhere('mid');
    api.setFeedback(null);
    later(800, () => {
      setTurning('B');
      setWhere('east');
    });
    later(1600, () => {
      setTurning(null);
      setStage('return');
      setActive(1);
      api.setFeedback({
        tone: 'info',
        at: 'card',
        title: 'Across, as your card said',
        body: 'Now the carts must come home, each to its own lane. Write the return gear: for each far-bank lane, the home lane its cart belongs in.',
      });
    });
  };

  const sendHome = () => {
    if (!live || stage !== 'home') return;
    setWhere('west');
    if (!slips) api.addBonus({ id: 'no-slips', label: 'Bonus: wrote both cards without a slip', knowledge: 12 });
    api.complete({});
    api.setFeedback({
      tone: 'success',
      at: 'west',
      title: 'Every cart is home',
      body: (
        <>
          The return gear undoes the crossing: crossing, then returning, leaves every cart where it began. It is the <b>inverse</b> of the crossing.
        </>
      ),
    });
  };

  const move = (d: number) => setActive((a) => (((a ?? 1) - 1 + d + N) % N) + 1);

  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (e.key === 'Enter' && !active) {
        if (stage === 'send') sendAcross();
        else if (stage === 'home') sendHome();
      }
      if (!writing || !active) return;
      if (/^[1-5]$/.test(e.key)) {
        e.preventDefault();
        answer(Number(e.key));
      } else if (e.key === 'Escape') setActive(null);
      else if (e.key === 'ArrowLeft') (e.preventDefault(), move(-1));
      else if (e.key === 'ArrowRight') (e.preventDefault(), move(1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const onCell = (k: number) => {
    if (!live || !writing || values[k - 1]) return;
    setActive(k);
  };

  const riddleAnswer = String(SWAPPED.findIndex((x, i) => x === i + 1) + 1); // '1'
  const side = api.side
    ? createPortal(
        <div>
          {api.done && (
            <section className="scholar">
              <h3>Optional: the keeper's riddle</h3>
              <p className="lead">If the gears were swapped, so that every cart met gear B first and then gear A, which cart would arrive in its own lane?</p>
              {!riddleShown && (
                <>
                  {['1', '2', 'none'].map((o) => (
                    <button key={o} className={`choice ${riddle === o ? 'sel' : ''}`} onClick={() => setRiddle(o)}>
                      {o === 'none' ? 'None of them' : `Cart ${o}`}
                    </button>
                  ))}
                  <button
                    className="btn small ghost"
                    style={{ marginTop: 10 }}
                    disabled={!riddle}
                    onClick={() => {
                      setRiddleShown(true);
                      if (riddle === riddleAnswer) api.addBonus({ id: 'riddle', label: "Bonus: solved the keeper's riddle", knowledge: 10 });
                    }}
                  >
                    Answer the riddle
                  </button>
                </>
              )}
              {riddleShown && (
                <p>
                  <b>{riddle === riddleAnswer ? 'The keeper winds the gears in delight.' : 'Not quite.'}</b> Gear B sends cart 1 to lane 2, and gear A sends lane 2 back to lane 1: <b>cart 1</b> comes home. In the true order it was cart 2.
                  Swapping the gears changes the crossing: order matters.
                </p>
              )}
            </section>
          )}
          {state.levels['p2-bridge'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have mended the bridge before. Try to write both cards without a single slip.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  const discover = api.phase === 'discover';
  const card = discover
    ? { title: 'Return gear', values: RETURN, answers: RETURN, active: null, missed: null, onCell: () => undefined }
    : stage === 'cross' || stage === 'send'
      ? { title: 'Crossing: A, then B', values: cross, answers: CROSS, active: stage === 'cross' ? active : null, missed: missed ? `${missed.k}#${missed.n}` : null, onCell }
      : { title: 'Return gear', values: ret, answers: RETURN, active: stage === 'return' ? active : null, missed: missed ? `${missed.k}#${missed.n}` : null, onCell };

  return (
    <>
      <BridgeBoard where={discover ? 'east' : where} turning={turning} card={inPlay ? card : null} reveal={api.revealed && !api.done} />
      {inPlay && (
        <div className="board-status forest-panel seal-bar">
          {live && writing && active ? (
            <span className="altar-pad" role="group" aria-label={`Lane ${active} goes to which lane?`}>
              <b>
                {stage === 'cross' ? 'Home' : 'Far'} lane {active} →
              </b>
              {LANES.map((v) => (
                <button key={v} className="pad-key" onClick={() => answer(v)}>
                  {v}
                </button>
              ))}
              <button className="text-btn" aria-label="Stop writing this square" onClick={() => setActive(null)}>
                ✕
              </button>
            </span>
          ) : stage === 'send' && live ? (
            <button className="btn small ghost" onClick={sendAcross}>
              Send the carts across
            </button>
          ) : stage === 'home' && live ? (
            <button className="btn small ghost" onClick={sendHome}>
              Send the carts home
            </button>
          ) : (
            <>
              <span>
                <b>{stage === 'cross' ? 'Crossing card' : stage === 'return' ? 'Return gear' : 'The bridge'}</b>
              </span>
              <span>
                <b>{(stage === 'cross' ? cross : ret).filter(Boolean).length}</b> / {N}
                <span className="wide-only"> written</span>
              </span>
            </>
          )}
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {where === 'west' ? 'The carts are on the home bank, each in its own lane.' : where === 'east' ? `The carts are on the far bank. ${LANES.map((k) => `Cart ${k} in lane ${CROSS[k - 1]}`).join('. ')}.` : 'The carts are crossing.'}
      </p>
      {side}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The challenge                                                       */
/* ------------------------------------------------------------------ */

export const bridge: LevelConfig = {
  id: 'p2-bridge',
  story: [
    {
      text: 'The Clockwork Bridge carries five lanes of carts over the river. Two great gears turn beneath it.',
      at: 'bridge',
      focus: { vertices: ['gearA', 'gearB'] },
    },
    {
      text: 'Gear A shuffles the lanes, then gear B shifts every cart down one lane. Carts that cross arrive on the far bank in a jumble.',
      at: 'cardA',
      focus: { vertices: ['cardA', 'cardB'] },
    },
    {
      text: 'The bridge-keeper needs two cards: one for where each cart lands, and a return gear that brings every cart home to its own lane.',
      at: 'card',
    },
  ],
  objective: 'Write where each cart lands after crossing both gears, then write the return gear that brings every cart home.',
  predict: {
    kind: 'count',
    prompt: 'Neither gear on its own leaves any cart in its lane. After crossing both, how many carts arrive in the same lane they started in?',
    max: 5,
    unit: ['cart', 'carts'],
    token: 'candle',
    correct: (n) => n === 1,
    explain: (
      <>
        Just <b>one</b>, cart 2: gear A moves it to lane 1, and gear B moves lane 1 back to lane 2. Two moves can cancel out for one cart and not for the others.
      </>
    ),
  },
  hints: [
    'Follow one cart at a time: first along gear A’s rails to the middle, then along gear B’s rails to the far bank.',
    'Cart 1: gear A sends it to lane 2, and gear B sends lane 2 to lane 3. So the crossing card starts 1 → 3. For the return gear, read the crossing card from bottom to top.',
    'The crossing card is 3 2 5 1 4. The return gear is 4 2 1 5 3.',
  ],
  exam: {
    prompt: 'Gear P swaps lanes 1 and 2. Gear Q swaps lanes 2 and 3. A cart starts in lane 1 and crosses P, then Q. Where does it arrive?',
    options: [
      { id: '3', text: 'Lane 3' },
      { id: '2', text: 'Lane 2' },
      { id: '1', text: 'Lane 1' },
    ],
    correct: '3',
    explain: (
      <>
        P sends lane 1 to lane 2, then Q sends lane 2 to lane <b>3</b>. In the other order, Q leaves lane 1 alone and P sends it to lane 2. The order of composing matters.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'Composing and undoing permutations',
    steps: [
      {
        text: (
          <>
            Crossing the bridge is gear A, <i>then</i> gear B: one permutation followed by another. This is <b>composition</b>. Cart 1 goes to lane 2 by A, then to lane 3 by B, so the crossing sends 1 to 3.
          </>
        ),
        focus: { vertices: ['gearA', 'gearB', 'cart1'] },
      },
      {
        text: (
          <>
            Swap the gears and the result changes: B then A brings cart 1 home and moves cart 2 away. Composing permutations is <b>not commutative</b>: the order matters.
          </>
        ),
        focus: { vertices: ['cardA', 'cardB'] },
      },
      {
        text: (
          <>
            The return gear sends every cart back where it came from: it is the <b>inverse</b> of the crossing. To write it, read the crossing card from bottom to top. A permutation composed with its inverse leaves everything in place.
          </>
        ),
        focus: { vertices: ['card'] },
      },
      {
        text: <>On the way back, the carts meet gear B first, so B must be undone first, then A: (A then B)⁻¹ = B⁻¹ then A⁻¹. As with shoes and socks, you take off last what you put on last.</>,
        focus: { vertices: ['gearB', 'gearA', 'card'] },
      },
    ],
  }),
};
