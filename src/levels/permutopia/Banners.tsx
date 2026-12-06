import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { BellFrame, Cobbles, Skyline } from './scenery';
import { useNarrow } from '../../components/useNarrow';
import { useGame } from '../../game/store';
import { inverse, order, power, returnTime, type Perm } from '../../math/perm';
import { BANNER_COLORS } from '../../scenes/PermutopiaScene';
import { pressable } from '../pressable';

/* ------------------------------------------------------------------ */
/* The bell rule                                                       */
/* ------------------------------------------------------------------ */

/** Where each tower's banner goes at every bell: 1 → 3 → 5 → 2 → 1, and 4 ↔ 6. */
export const RULE: Perm = [3, 1, 5, 6, 2, 4];
const UNDO = inverse(RULE);
const N = RULE.length;
const TOWERS = Array.from({ length: N }, (_, i) => i + 1);
/** Bells until every banner is home together: 4. */
export const HOME_AFTER = order(RULE);

/** The other town's rule, for the riddle: loops of 3 and 2, so all home after 6. */
export const RIDDLE: Perm = [2, 3, 1, 5, 4];

/* ------------------------------------------------------------------ */
/* The board                                                           */
/* ------------------------------------------------------------------ */

const TX = (t: number) => 200 + (t - 1) * 120;
const BASE = 320;
const FLAG_Y = 100;
const CARD_Y = 392;
const ROW_TOP = 432;
const ROW_BOTTOM = 490;
const CELL = 56;
const PHONE_VIEW = '60 0 880 620';

function Sky({ bells }: { bells: number }) {
  return (
    <g>
      <rect x="-400" y="-300" width="1800" height="1240" fill="#d9e0d8" />
      <Skyline y={246} />
      <path d="M-400 250 Q 200 200 500 240 Q 800 200 1400 250 V 940 H -400Z" fill="#c8b37a" />
      <rect x="-400" y={BASE + 2} width="1800" height="600" fill="#c2a96e" />
      <Cobbles y={BASE + 6} />
      <path d={`M-400 ${BASE + 2} H1400`} stroke="#a58e5a" strokeWidth="3" />
      <BellFrame x={895} y={BASE} swing={bells} />
    </g>
  );
}

/** The chalk arrows of the bell rule: moves to the right arc above the towers, moves to the left below them. */
function ChalkArrows({ dim }: { dim: boolean }) {
  return (
    <g opacity={dim ? 0.35 : 0.9} fill="none" stroke="#6b5a3c" strokeWidth="2.4" strokeDasharray="7 5" markerEnd="url(#chalk-head)">
      {TOWERS.map((t) => {
        const to = RULE[t - 1];
        if (to === t) return null;
        const d = Math.abs(to - t);
        if (to > t) {
          const y = FLAG_Y - 26;
          const lift = 46 + d * 18 + (t % 2) * 16;
          return <path key={t} d={`M${TX(t) + 6} ${y} Q ${(TX(t) + TX(to)) / 2} ${y - lift} ${TX(to) - 6} ${y}`} />;
        }
        const y = BASE + 10;
        const drop = 20 + d * 30;
        return <path key={t} d={`M${TX(t) - 6} ${y} Q ${(TX(t) + TX(to)) / 2} ${y + drop} ${TX(to) + 6} ${y}`} />;
      })}
    </g>
  );
}

function Tower({ t, focus, home }: { t: number; focus: boolean; home?: number }) {
  const x = TX(t);
  return (
    <g transform={`translate(${x} ${BASE})`}>
      {focus && <rect x="-46" y="-232" width="92" height="248" rx="12" className="focus-place" />}
      <ellipse cx="4" cy="2" rx="34" ry="6" fill="#3e3022" opacity="0.25" />
      <rect x="-26" y="-140" width="52" height="140" fill="#c98f5c" />
      <rect x="6" y="-140" width="20" height="140" fill="#9a6438" />
      {[-112, -72].map((y) => (
        <rect key={y} x="-7" y={y} width="12" height="18" rx="6" fill="#3e3022" />
      ))}
      <rect x="-31" y="-150" width="62" height="12" fill="#e9d6b2" />
      <path d="M-31 -150 L0 -186 L31 -150Z" fill="#a4493d" />
      <path d="M0 -186 L31 -150 H10Z" fill="#7d3128" />
      <line x1="0" x2="0" y1="-186" y2={FLAG_Y - BASE - 6} stroke="#3e3022" strokeWidth="2" />
      {home !== undefined && (
        <g transform="translate(0 -36)">
          <circle r="15" fill="#f3e8d0" stroke="#c69b52" strokeWidth="2.5" />
          <text y="5.5" textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="15" fill="#3e3022">
            {home}
          </text>
        </g>
      )}
    </g>
  );
}

/** A banner, numbered by its home tower, flying from whichever tower it is at. */
function Banner({ b, at, focus }: { b: number; at: number; focus: boolean }) {
  return (
    <g style={{ transform: `translate(${TX(at)}px, ${FLAG_Y}px)`, transition: 'transform 0.7s cubic-bezier(.4,0,.3,1)' }}>
      {focus && <circle cx="22" cy="-4" r="30" className="focus-place" />}
      <path d="M0 -20 h44 l-10 14 l10 14 h-44Z" fill={BANNER_COLORS[b - 1]} stroke="#3e3022" strokeWidth="1.4" />
      <circle cx="17" cy="-6" r="10" fill="#f6eedc" stroke="#3e3022" strokeWidth="1" />
      <text x="17" y="-1" textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="13" fill="#3e3022">
        {b}
      </text>
    </g>
  );
}

function RuleCard({ written, active, reveal, focus, missed, onCell }: { written: (number | null)[]; active: number | null; reveal: boolean; focus: boolean; missed: string | null; onCell: (t: number) => void }) {
  return (
    <g>
      {focus && <rect x="58" y={CARD_Y - 12} width="884" height="164" rx="14" className="focus-place" />}
      <rect x="70" y={CARD_Y} width="860" height="140" rx="8" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="2" />
      <rect x="78" y={CARD_Y + 8} width="844" height="124" rx="5" fill="none" stroke="#d6c39c" strokeWidth="1" />
      <text x="96" y={ROW_TOP + 6} fontFamily="Cinzel" fontWeight="700" fontSize="14" fill="#7a6648">
        tower
      </text>
      <text x="96" y={ROW_BOTTOM + 6} fontFamily="Cinzel" fontWeight="700" fontSize="14" fill="#7a6648">
        goes to
      </text>
      {/* The bracket of two-line notation */}
      <path d={`M172 ${ROW_TOP - 26} q-12 0 -12 12 v${ROW_BOTTOM - ROW_TOP + 28} q0 12 12 12`} fill="none" stroke="#3e3022" strokeWidth="2.4" />
      <path d={`M858 ${ROW_TOP - 26} q12 0 12 12 v${ROW_BOTTOM - ROW_TOP + 28} q0 12 -12 12`} fill="none" stroke="#3e3022" strokeWidth="2.4" />
      {TOWERS.map((t) => {
        const v = written[t - 1];
        const on = active === t;
        const miss = missed?.split('#')[0] === String(t);
        return (
          <g key={t}>
            <text x={TX(t)} y={ROW_TOP + 8} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="24" fill="#3e3022">
              {t}
            </text>
            <g {...pressable(`Tower ${t} goes to: ${v ?? (on ? 'enter the tower' : 'not written yet')}`, () => onCell(t))}>
              <rect
                key={miss ? missed! : 'cell'}
                className={miss ? 'cell-miss' : undefined}
                x={TX(t) - CELL / 2}
                y={ROW_BOTTOM - CELL / 2 - 4}
                width={CELL}
                height={CELL}
                rx="6"
                fill={v ? '#fbf6ea' : on ? '#fff3d6' : 'rgba(74,66,88,.08)'}
                stroke={on ? '#c69b52' : '#cbbd9c'}
                strokeWidth={on ? 4 : 1.5}
              />
              <text x={TX(t)} y={ROW_BOTTOM + 6} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize={v ? 26 : 20} fill={v ? '#3e3022' : on ? '#7a5a1c' : '#a99c80'} opacity={!v && reveal ? 0.45 : 1}>
                {v ?? (reveal ? RULE[t - 1] : '?')}
              </text>
            </g>
          </g>
        );
      })}
    </g>
  );
}

interface BoardProps {
  at: number[];
  /** How many times the bell has rung, to swing it. */
  bells: number;
  written: (number | null)[];
  active: number | null;
  missed: string | null;
  home: Record<number, number>;
  showCard: boolean;
  reveal: boolean;
  onCell: (t: number) => void;
}

function TownBoard({ at, bells, written, active, missed, home, showCard, reveal, onCell }: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const anchors: Record<string, { x: number; y: number }> = { towers: { x: 500, y: BASE - 160 }, card: { x: 500, y: CARD_Y + 20 }, arrows: { x: 500, y: 40 } };
  TOWERS.forEach((t) => {
    anchors[`t${t}`] = { x: TX(t), y: BASE - 130 };
    anchors[`b${t}`] = { x: TX(at[t - 1]) + 22, y: FLAG_Y - 20 };
    anchors[`c${t}`] = { x: TX(t), y: ROW_BOTTOM - 30 };
  });

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The six Banner Towers and the bell rule">
        <ArtDefs />
        <defs>
          <marker id="chalk-head" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10Z" fill="#6b5a3c" />
          </marker>
        </defs>
        <Sky bells={bells} />
        {focused.has('arrows') && <rect x="140" y="6" width="720" height={CARD_Y - 12} rx="14" className="focus-place" />}
        <ChalkArrows dim={false} />
        {TOWERS.map((t) => (
          <Tower key={t} t={t} focus={focused.has(`t${t}`) || focused.has('towers')} home={home[t]} />
        ))}
        {TOWERS.map((b) => (
          <Banner key={b} b={b} at={at[b - 1]} focus={focused.has(`b${b}`)} />
        ))}
        {showCard && <RuleCard written={written} active={active} reveal={reveal} focus={focused.has('card')} missed={missed} onCell={onCell} />}
        <rect x="-500" y="-300" width="2000" height="1240" fill="url(#vignette)" pointerEvents="none" />
      </svg>
      <BoardNote svgRef={svgRef} anchors={anchors} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The experiment                                                      */
/* ------------------------------------------------------------------ */

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const [written, setWritten] = useState<(number | null)[]>(TOWERS.map(() => null));
  const [active, setActive] = useState<number | null>(null);
  const [missed, setMissed] = useState<{ t: number; n: number } | null>(null);
  const [slips, setSlips] = useState(0);
  const [bells, setBells] = useState(0);
  const [home, setHome] = useState<Record<number, number>>({});
  const [riddle, setRiddle] = useState<number | null>(null);
  const [riddleShown, setRiddleShown] = useState(false);
  const live = api.active && !api.done;
  const inPlay = api.phase === 'experiment' || api.phase === 'discover';
  const cardDone = written.every((v) => v !== null) || api.phase === 'discover';
  const stage = cardDone ? 'ring' : 'card';

  /** Where each banner is after the bells rung so far. */
  const at = power(RULE, bells);

  useEffect(() => {
    if (api.phase === 'experiment' && live && !written.some((v) => v)) {
      setActive(1);
      api.setFeedback({
        tone: 'info',
        at: 'card',
        title: 'Write down the bell rule',
        body: 'The chalk arrows show where each banner moves at a bell. Under each tower of the card, write the tower its banner goes to: pick it below the board or type it.',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const onCell = (t: number) => {
    if (!live || stage !== 'card' || written[t - 1]) return;
    setActive(t);
  };

  const nextEmpty = (from: number, w: (number | null)[]) => {
    for (let k = 1; k <= N; k++) {
      const t = ((from - 1 + k) % N) + 1;
      if (!w[t - 1]) return t;
    }
    return null;
  };

  const answer = (v: number) => {
    if (!live || !active) return;
    const t = active;
    const right = RULE[t - 1];
    if (v !== right) {
      api.attempt();
      setSlips((n) => n + 1);
      setMissed({ t, n: (missed?.n ?? 0) + 1 });
      const taken = written.indexOf(v);
      api.setFeedback({
        tone: 'warn',
        at: `c${t}`,
        title: `Not tower ${v}`,
        body:
          taken >= 0
            ? `Tower ${v} already receives the banner from tower ${taken + 1}. Each tower receives exactly one banner, so each number appears once in the bottom row.`
            : v === UNDO[t - 1]
              ? `Tower ${t}'s banner came from tower ${v}: you followed the arrow backwards. Follow the arrow leaving tower ${t}.`
              : v === t
                ? `The banner of tower ${t} does not stay put: an arrow leads away from it.`
                : `Follow the chalk arrow that leaves tower ${t}.`,
      });
      return;
    }
    const w = written.map((x, i) => (i === t - 1 ? v : x));
    setWritten(w);
    setMissed(null);
    const next = nextEmpty(t, w);
    setActive(next);
    if (!next) {
      api.setFeedback({
        tone: 'success',
        at: 'towers',
        title: 'The bell rule is written',
        body: 'Each tower sends one banner and receives one. Now ring the bell until every banner is home again, and watch which ones come home first.',
      });
    } else api.setFeedback(null);
  };

  const ring = () => {
    if (!live || stage !== 'ring') return;
    const k = bells + 1;
    const now = power(RULE, k);
    setBells(k);
    const back = TOWERS.filter((b) => now[b - 1] === b && home[b] === undefined);
    const h = { ...home };
    back.forEach((b) => (h[b] = k));
    setHome(h);
    if (now.every((x, i) => x === i + 1)) {
      if (!slips) api.addBonus({ id: 'no-slips', label: 'Bonus: wrote the bell rule without a slip', knowledge: 12 });
      api.complete({});
      api.setFeedback({
        tone: 'success',
        at: 'towers',
        title: `Every banner is home after ${k} bells`,
        body: (
          <>
            Banners 1, 3, 5 and 2 travel round a loop of four towers; 4 and 6 just swap. The swappers are home at bells 2 and 4, the others only at bell 4. So all six are home together after <b>{k}</b> bells.
          </>
        ),
      });
      return;
    }
    if (back.length)
      api.setFeedback({
        tone: 'info',
        at: `b${back[0]}`,
        title: `${back.length > 1 ? 'Banners' : 'Banner'} ${back.join(' and ')} home after ${k} ${k > 1 ? 'bells' : 'bell'}`,
        body: `The number on ${back.length > 1 ? 'their towers' : 'its tower'} records it. Not every banner is home yet: keep ringing.`,
      });
    else api.setFeedback({ tone: 'info', at: 'towers', title: `Bell ${k}`, body: 'No banner has come home this time.' });
  };

  const move = (d: number) => {
    const t = active ?? 1;
    setActive(((t - 1 + d + N) % N) + 1);
  };

  // Keyboard: digits write; arrows move along the card; Escape stops; R rings.
  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (stage === 'ring' && e.key.toLowerCase() === 'r') ring();
      if (stage !== 'card' || !active) return;
      if (/^[1-6]$/.test(e.key)) {
        e.preventDefault();
        answer(Number(e.key));
      } else if (e.key === 'Escape') setActive(null);
      else if (e.key === 'ArrowLeft') (e.preventDefault(), move(-1));
      else if (e.key === 'ArrowRight') (e.preventDefault(), move(1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const riddleAnswer = order(RIDDLE);
  const side = api.side
    ? createPortal(
        <div>
          {api.done && (
            <section className="scholar">
              <h3>Optional: the ringer's riddle</h3>
              <p className="lead">
                In the next town, five towers follow the rule <b>1 2 3 4 5</b> over <b>{RIDDLE.join(' ')}</b>. After how many bells are all its banners home together?
              </p>
              {!riddleShown && (
                <>
                  {[3, 5, 6].map((o) => (
                    <button key={o} className={`choice ${riddle === o ? 'sel' : ''}`} onClick={() => setRiddle(o)}>
                      {o} bells
                    </button>
                  ))}
                  <button
                    className="btn small ghost"
                    style={{ marginTop: 10 }}
                    disabled={!riddle}
                    onClick={() => {
                      setRiddleShown(true);
                      if (riddle === riddleAnswer) api.addBonus({ id: 'riddle', label: "Bonus: solved the ringer's riddle", knowledge: 10 });
                    }}
                  >
                    Answer the riddle
                  </button>
                </>
              )}
              {riddleShown && (
                <p>
                  <b>{riddle === riddleAnswer ? 'The ringer nods.' : 'Not quite.'}</b> Banners 1, 2 and 3 go round a loop of three ({returnTime(RIDDLE, 1)} bells); 4 and 5 swap (2 bells). Both loops finish together after <b>{riddleAnswer}</b> bells, the least common
                  multiple of 3 and 2, not their sum.
                </p>
              )}
            </section>
          )}
          {state.levels['p1-banners'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have restored the towers before. Try to write the bell rule without a single slip.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  const shownWritten = api.phase === 'discover' ? RULE : written;
  const homeCount = TOWERS.filter((b) => at[b - 1] === b).length;

  return (
    <>
      <TownBoard
        at={api.phase === 'discover' ? TOWERS : at}
        bells={bells}
        written={shownWritten}
        active={api.phase === 'experiment' && stage === 'card' ? active : null}
        missed={missed ? `${missed.t}#${missed.n}` : null}
        home={api.phase === 'discover' ? Object.fromEntries(TOWERS.map((t) => [t, returnTime(RULE, t)])) : home}
        showCard={inPlay}
        reveal={api.revealed && !api.done}
        onCell={onCell}
      />
      {inPlay && (
        <div className="board-status forest-panel seal-bar">
          {live && stage === 'card' && active ? (
            <span className="altar-pad" role="group" aria-label={`Where does tower ${active}'s banner go?`}>
              <b>{active} goes to</b>
              {TOWERS.map((v) => (
                <button key={v} className="pad-key" onClick={() => answer(v)}>
                  {v}
                </button>
              ))}
              <button className="text-btn" aria-label="Stop writing this square" onClick={() => setActive(null)}>
                ✕
              </button>
            </span>
          ) : stage === 'card' ? (
            <>
              <span>
                <span className="wide-only">Press a square of the bell rule to write it</span>
                <span className="phone-only">Press a square of the rule</span>
              </span>
              <span>
                <span className="wide-only">Written </span>
                <b>{written.filter(Boolean).length}</b> / {N}
              </span>
            </>
          ) : (
            <>
              <button className="btn small ghost" onClick={ring} disabled={!live} aria-keyshortcuts="R">
                🔔 Ring the bell
              </button>
              <span>
                <span className="wide-only">Bells </span>
                <b>{bells}</b>
                <span className="phone-only"> bells</span>
              </span>
              <span>
                <span className="wide-only">Home </span>
                <b>{homeCount}</b> / {N}
              </span>
            </>
          )}
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {`${bells} bells rung. ${TOWERS.map((b) => `Banner ${b} at tower ${at[b - 1]}`).join('. ')}.`}
      </p>
      {side}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The challenge                                                       */
/* ------------------------------------------------------------------ */

export const banners: LevelConfig = {
  id: 'p1-banners',
  story: [
    {
      text: 'Each of the six Banner Towers once flew its own banner, numbered for its tower.',
      at: 'towers',
      focus: { vertices: ['towers'] },
    },
    {
      text: 'Since the Chaos came, every bell sends the banners wandering: at each stroke, every banner moves to another tower, always by the same rule.',
      at: 'arrows',
      focus: { vertices: ['arrows'] },
    },
    {
      text: 'The ringer chalked the rule as arrows, but the town needs it written down. Write the bell rule, then ring until every banner flies over its own tower again.',
      at: 'towers',
    },
  ],
  objective: 'Write the bell rule in two-line notation, then ring the bell until every banner is home.',
  predict: {
    kind: 'count',
    prompt: 'Follow the chalk arrows. After how many bells will all six banners be home together for the first time?',
    max: 12,
    unit: ['bell', 'bells'],
    token: 'candle',
    correct: (n) => n === HOME_AFTER,
    explain: (
      <>
        Banners 1, 3, 5 and 2 go round a loop of four towers, so they are home every 4 bells. Banners 4 and 6 swap, home every 2 bells. Both happen at bell <b>4</b>: not 6, the number of towers.
      </>
    ),
  },
  hints: [
    'The top row names a tower; below it, write the tower its banner moves to. Follow the arrow leaving that tower.',
    'Follow banner 1: it goes to 3, then 5, then 2, then home. Banners 4 and 6 simply swap.',
    'The bell rule is 3 1 5 6 2 4. Ring four times: every banner is home.',
  ],
  exam: {
    prompt: 'Eight towers. At each bell, three banners go round a loop of three towers and the other five go round a loop of five. After how many bells are all eight home together for the first time?',
    options: [
      { id: '8', text: '8: one bell for each tower' },
      { id: '15', text: '15: when both loops have finished whole rounds' },
      { id: '5', text: '5: once the longer loop is done' },
    ],
    correct: '15',
    explain: (
      <>
        The loop of three is home at bells 3, 6, 9, 12, 15, …; the loop of five at 5, 10, 15, …. They first agree at <b>15</b> = lcm(3, 5).
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'Permutations and their order',
    steps: [
      {
        text: (
          <>
            You wrote the bell rule in <b>two-line notation</b>: each tower in the top row stands above the tower its banner goes to. Tower 1 sends its banner to 3, tower 2 to 1, and so on.
          </>
        ),
        focus: { vertices: ['card'] },
      },
      {
        text: (
          <>
            Every tower sends exactly one banner and receives exactly one, so the bottom row holds each number once. A rearrangement like this is a <b>permutation</b>.
          </>
        ),
        focus: { vertices: ['card', 'towers'] },
      },
      {
        text: (
          <>
            Follow the arrows and the banners move in <b>loops</b>: 1 → 3 → 5 → 2 → 1 takes four bells, and 4 ⇄ 6 takes two. The number on each tower is how long its banner's loop is.
          </>
        ),
        focus: { vertices: ['arrows', 'b1', 'b3', 'b5', 'b2'] },
      },
      {
        text: (
          <>
            All six are home together when every loop has finished whole rounds: after lcm(4, 2) = <b>4</b> bells. This number is the <b>order</b> of the permutation, and you meet loops again, written as cycles, later in Permutopia.
          </>
        ),
        focus: { vertices: ['towers'] },
      },
    ],
  }),
};
