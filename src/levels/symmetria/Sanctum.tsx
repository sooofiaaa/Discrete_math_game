import { useContext, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { useGame } from '../../game/store';
import { dihedral, generate, subgroups } from '../../math/group';
import { MOVE_NAME, SealStone, pose } from './Seal';

/* ------------------------------------------------------------------ */
/* The moves and their closed circles                                  */
/* ------------------------------------------------------------------ */

const D4 = dihedral(4);
const MOVES = D4.elements; // r0 r1 r2 r3 m0 m1 m2 m3
const ALL_SUBS = subgroups(D4); // ten, by size
const TOTAL = ALL_SUBS.length;
const SIZES = [1, 2, 3, 4, 5, 6, 7, 8];
/** Finding all ten circles in this many tests or fewer earns a bonus. */
const FEW_TESTS = 12;

const key = (set: string[]) => MOVES.filter((m) => set.includes(m)).join(',');
const names = (set: string[]) => MOVES.filter((m) => set.includes(m)).map((m) => MOVE_NAME[m]).join(', ');

/** The first pair of moves in the set whose combination leaves it, or null if the set is closed. */
function leak(set: string[]): [string, string, string] | null {
  for (const a of set)
    for (const b of set) {
      const c = D4.op(a, b);
      if (!set.includes(c)) return [a, b, c];
    }
  return null;
}

/* ------------------------------------------------------------------ */
/* Layout                                                               */
/* ------------------------------------------------------------------ */

const TX = [95, 205, 315, 425];
const TY = [175, 310];
const tileAt = (m: string) => ({ x: TX[Number(m[1])], y: TY[m[0] === 'r' ? 0 : 1] });
const LX = 545,
  LY = 100,
  CW = 52;
const colX = (size: number) => LX + (size - 1) * CW;
const CIRCLE_Y = 470;
/** On phones: the tiles and the circle, with room above for the top buttons and below for the status bar. */
const PHONE_VIEW = '20 12 480 630';

const pressable = (label: string, fn: () => void, pressed?: boolean) => ({
  role: 'button',
  tabIndex: 0,
  'aria-label': label,
  ...(pressed === undefined ? {} : { 'aria-pressed': pressed }),
  onClick: fn,
  onKeyDown: (e: ReactKeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn();
    }
  },
  style: { cursor: 'pointer' },
});

/* ------------------------------------------------------------------ */
/* Drawing                                                              */
/* ------------------------------------------------------------------ */

function Sanctum() {
  return (
    <g>
      <rect x="-400" y="-300" width="1800" height="1240" fill="#4a4258" />
      <rect x="-400" y="-300" width="1800" height="880" fill="#5d5470" />
      {Array.from({ length: 14 }, (_, r) => (
        <line key={r} x1="-400" x2="1400" y1={-260 + r * 60} y2={-260 + r * 60} stroke="#564c69" strokeWidth="1.5" />
      ))}
      <rect x="-400" y="580" width="1800" height="10" fill="#3b3350" />
      <rect x="30" y="100" width="460" height="300" rx="10" fill="#e6dcc6" stroke="#b6a57c" strokeWidth="2" />
      <text x="260" y="128" textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="15" fill="#5d5470">
        Press moves to gather them into your circle
      </text>
      <rect x="30" y="412" width="460" height="132" rx="10" fill="#e6dcc6" stroke="#b6a57c" strokeWidth="2" />
    </g>
  );
}

function Tile({ m, on, focus, onToggle }: { m: string; on: boolean; focus: boolean; onToggle?: () => void }) {
  const { x, y } = tileAt(m);
  return (
    <g transform={`translate(${x} ${y})`} {...(onToggle ? pressable(`${MOVE_NAME[m]}${on ? ', in your circle' : ''}`, onToggle, on) : {})}>
      {focus && <rect x="-56" y="-52" width="112" height="124" rx="10" className="focus-place" />}
      <rect x="-48" y="-46" width="96" height="96" rx="6" fill={on ? '#c69b52' : '#4a4258'} stroke={on ? '#7a5a1c' : '#8e8370'} strokeWidth={on ? 4 : 2} />
      <g transform={pose(m)}>
        <SealStone size={76} />
      </g>
      <text y="66" textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="13" fill={on ? '#7a5a1c' : '#2c241a'}>
        {MOVE_NAME[m]}
      </text>
    </g>
  );
}

/** A found circle in the ledger: the eight moves as dots, turns above and flips below. */
function Glyph({ set, x, y, focus }: { set: string[]; x: number; y: number; focus: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <title>{names(set)}</title>
      {focus && <rect x="-25" y="-17" width="50" height="34" rx="6" className="focus-place" />}
      <rect x="-21" y="-13" width="42" height="26" rx="4" fill="#efe6d2" stroke="#b6a57c" />
      {MOVES.map((m) => {
        const i = Number(m[1]);
        const row = m[0] === 'r' ? 0 : 1;
        const has = set.includes(m);
        return <circle key={m} cx={-13.5 + i * 9} cy={-5 + row * 10} r="3.4" fill={has ? '#59466d' : 'none'} stroke="#8e8370" strokeWidth="1" />;
      })}
    </g>
  );
}

function Ledger({ found, focused, reveal }: { found: string[][]; focused: Set<string>; reveal: boolean }) {
  return (
    <g>
      <rect x={LX - CW / 2 - 12} y={LY - 30} width={8 * CW + 24} height="490" rx="10" fill="#e6dcc6" stroke="#b6a57c" strokeWidth="2" />
      <text x={LX + 3.5 * CW} y={LY - 6} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="16" fill="#3b3350">
        Closed circles, by size
      </text>
      {SIZES.map((n) => {
        const here = found.filter((s) => s.length === n);
        const ghost = reveal ? ALL_SUBS.filter((s) => s.length === n && !found.some((f) => key(f) === key(s))) : [];
        return (
          <g key={n}>
            {focused.has(`col:${n}`) && <rect x={colX(n) - CW / 2 + 2} y={LY + 4} width={CW - 4} height="444" rx="6" className="focus-place" />}
            <rect x={colX(n) - CW / 2 + 4} y={LY + 8} width={CW - 8} height="436" rx="5" fill={n % 2 ? 'rgba(123,111,140,.10)' : 'rgba(123,111,140,.05)'} />
            <text x={colX(n)} y={LY + 32} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="18" fill="#5d5470">
              {n}
            </text>
            {here.map((s, j) => (
              <Glyph key={key(s)} set={s} x={colX(n)} y={LY + 62 + j * 36} focus={focused.has(`sub:${key(s)}`)} />
            ))}
            {ghost.map((s, j) => (
              <g key={key(s)} opacity="0.35">
                <Glyph set={s} x={colX(n)} y={LY + 62 + (here.length + j) * 36} focus={false} />
              </g>
            ))}
          </g>
        );
      })}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* The experiment                                                      */
/* ------------------------------------------------------------------ */

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const narrow = useNarrow();
  const svgRef = useRef<SVGSVGElement>(null);
  const { focus } = useContext(BoardOverlayContext);
  const [circle, setCircle] = useState<string[]>([]);
  const [found, setFound] = useState<string[][]>([]);
  const [tests, setTests] = useState(0);
  /** After a circle fails, the smallest closed circle containing it. */
  const [completion, setCompletion] = useState<string[] | null>(null);
  const [riddle, setRiddle] = useState<string | null>(null);
  const [riddleShown, setRiddleShown] = useState(false);
  const live = api.active && !api.done;
  const inPlay = api.phase === 'experiment' || api.phase === 'discover';

  const focusIds = new Set(focus?.vertices ?? []);
  // In Discover the circle shows the moves being talked about.
  const shown = api.phase === 'discover' ? MOVES.filter((m) => focusIds.has(m)) : circle;

  const toggle = (m: string) => {
    if (!live) return;
    setCircle((c) => (c.includes(m) ? c.filter((x) => x !== m) : [...c, m]));
    setCompletion(null);
  };

  const test = (set = circle) => {
    if (!live || !set.length) return;
    const n = tests + 1;
    setTests(n);
    if (!set.includes('r0')) {
      setCompletion(generate(D4, set));
      api.setFeedback({
        tone: 'warn',
        at: 'r0',
        title: 'The circle does not close',
        body: 'Every closed circle holds Rest: repeat any move enough times and you are back where you started.',
      });
      return;
    }
    const bad = leak(set);
    if (bad) {
      const [a, b, c] = bad;
      setCompletion(generate(D4, set));
      api.setFeedback({
        tone: 'warn',
        at: c,
        title: 'The circle does not close',
        body: `${MOVE_NAME[a]} then ${MOVE_NAME[b]} is ${MOVE_NAME[c]}, which is not in your circle.`,
      });
      return;
    }
    setCompletion(null);
    if (found.some((f) => key(f) === key(set))) {
      api.setFeedback({ tone: 'info', at: `sub:${key(set)}`, title: 'Already in the ledger', body: `This circle of ${set.length} is recorded. Look for another.` });
      return;
    }
    const next = [...found, [...set]];
    setFound(next);
    if (next.length === TOTAL) {
      if (n <= FEW_TESTS) api.addBonus({ id: 'few', label: `Bonus: found every closed circle in ${FEW_TESTS} tests or fewer`, knowledge: 15 });
      api.complete({});
      api.setFeedback({
        tone: 'success',
        at: `sub:${key(set)}`,
        title: 'Every closed circle found',
        body: (
          <>
            Ten circles close, of sizes <b>1, 2, 4 and 8</b> only. No circle of 3, 5, 6 or 7 moves ever closes.
          </>
        ),
      });
      return;
    }
    api.setFeedback({
      tone: 'success',
      at: `sub:${key(set)}`,
      title: `A closed circle of ${set.length}`,
      body: `${set.length === 1 ? 'Rest then Rest is Rest: the smallest circle of all.' : 'Combining any two of its moves stays inside it.'} ${next.length} found.`,
    });
  };

  const complete = () => {
    if (!live || !completion) return;
    const c = completion;
    setCircle(c);
    setCompletion(null);
    api.setFeedback({
      tone: 'info',
      at: c[c.length - 1],
      title: `Completed: ${c.length} moves`,
      body: c.length === circle.length + 1 ? 'One move was missing. Test the circle again.' : `Everything your moves make together. Test the circle again.`,
    });
  };

  useEffect(() => {
    if (api.phase === 'experiment' && live && tests === 0)
      api.setFeedback({
        tone: 'info',
        at: 'r1',
        title: 'Gather a circle of moves',
        body: 'A circle is closed when doing any two of its moves, one after the other, gives a move in the circle. Gather some moves and test them.',
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const anchors: Record<string, { x: number; y: number }> = {};
  for (const m of MOVES) anchors[m] = { ...tileAt(m), y: tileAt(m).y - 40 };
  SIZES.forEach((n) => (anchors[`col:${n}`] = narrow ? { x: 260, y: CIRCLE_Y } : { x: colX(n), y: LY + 40 }));
  SIZES.forEach((n) =>
    found
      .filter((s) => s.length === n)
      .forEach((s, j) => (anchors[`sub:${key(s)}`] = narrow ? { x: 260, y: CIRCLE_Y } : { x: colX(n), y: LY + 62 + j * 36 })),
  );

  const sixTwelve = '5';
  const side = api.side
    ? createPortal(
        <div>
          {narrow && inPlay && (
            <section className="scholar">
              <h3>Closed circles, by size</h3>
              {SIZES.map((n) => {
                const here = found.filter((s) => s.length === n);
                return (
                  <p key={n} style={{ margin: '4px 0' }}>
                    <b>{n}:</b> {here.length ? here.map((s) => `{${names(s)}}`).join('; ') : <span className="muted">none yet</span>}
                  </p>
                );
              })}
            </section>
          )}
          {api.done && (
            <section className="scholar">
              <h3>Optional: the keeper's riddle</h3>
              <p className="lead">The symmetries of a regular hexagon number 12. Which of these can never be the size of a closed circle inside them?</p>
              {!riddleShown && (
                <>
                  {['4', sixTwelve, '6'].map((o) => (
                    <button key={o} className={`choice ${riddle === o ? 'sel' : ''}`} onClick={() => setRiddle(o)}>
                      {o} moves
                    </button>
                  ))}
                  <button
                    className="btn small ghost"
                    style={{ marginTop: 10 }}
                    disabled={!riddle}
                    onClick={() => {
                      setRiddleShown(true);
                      if (riddle === sixTwelve) api.addBonus({ id: 'riddle', label: "Bonus: solved the keeper's riddle", knowledge: 10 });
                    }}
                  >
                    Answer the riddle
                  </button>
                </>
              )}
              {riddleShown && (
                <p>
                  <b>{riddle === sixTwelve ? 'The keeper bows.' : 'Not quite.'}</b> <b>5</b> does not divide 12, so no closed circle of 5 can exist. Circles of 6 and 4 do: the six turns of the hexagon, and Rest, the half turn and two flips at right angles.
                </p>
              )}
            </section>
          )}
          {state.levels['s4-sanctum'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have opened the sanctum before. Try to find all ten circles in {FEW_TESTS} tests.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The inner sanctum: the eight moves of the square">
        <ArtDefs />
        <Sanctum />
        {MOVES.map((m) => (
          <Tile key={m} m={m} on={shown.includes(m)} focus={focusIds.has(m)} onToggle={inPlay && live ? () => toggle(m) : undefined} />
        ))}
        <text x="260" y={CIRCLE_Y - 28} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="15" fill="#5d5470">
          {shown.length ? `Your circle: ${shown.length} move${shown.length === 1 ? '' : 's'}` : 'Your circle is empty'}
        </text>
        {MOVES.filter((m) => shown.includes(m)).map((m, i, arr) => (
          <g key={m} transform={`translate(${260 + (i - (arr.length - 1) / 2) * 50} ${CIRCLE_Y + 22}) ${pose(m)}`}>
            <SealStone size={40} />
          </g>
        ))}
        {!narrow && <Ledger found={found} focused={focusIds} reveal={api.revealed && !api.done} />}
        <rect x="-500" y="-300" width="2000" height="1240" fill="url(#vignette)" pointerEvents="none" />
      </svg>
      <BoardNote svgRef={svgRef} anchors={anchors} />
      {inPlay && (
        <div className="board-status forest-panel seal-bar">
          <button className="btn small ghost" onClick={() => test()} disabled={!live || !circle.length}>
            Test the circle
          </button>
          {completion && (
            <button className="btn small ghost" onClick={complete} disabled={!live}>
              Complete it
            </button>
          )}
          <button className="text-btn" onClick={() => (setCircle([]), setCompletion(null))} disabled={!live || !circle.length}>
            Clear
          </button>
          <span>
            <span className="wide-only">Circles </span>
            <b>{found.length}</b> / {TOTAL}
          </span>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {`Your circle: ${circle.length ? names(circle) : 'empty'}. ${found.length} of ${TOTAL} closed circles found.`}
      </p>
      {side}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The challenge                                                       */
/* ------------------------------------------------------------------ */

const sub = (...ms: string[]) => `sub:${key(ms)}`;

export const sanctum: LevelConfig = {
  id: 's4-sanctum',
  story: [
    {
      text: 'Deep in the temple lies the Inner Sanctum, where the eight moves of the square seal are carved on eight tiles.',
      at: 'r0',
      focus: { vertices: MOVES },
    },
    {
      text: 'The keepers knew that some moves belong together: gather them into a circle, and combining any two never leads outside it. The Chaos scattered their record of these closed circles.',
    },
    {
      text: 'Find every closed circle of moves. When the ledger is whole, the Great Temple above will stand again.',
      at: 'r0',
      focus: { vertices: MOVES },
    },
  ],
  objective: 'Find every closed circle of moves: sets where combining any two moves stays inside the set.',
  predict: {
    kind: 'count',
    prompt: 'Counting the circle of Rest alone, and the circle of all eight, how many closed circles do you expect?',
    max: 12,
    unit: ['circle', 'circles'],
    token: 'candle',
    correct: (n) => n === 10,
    explain: (
      <>
        <b>Ten</b>: Rest alone; five pairs of Rest with a move that undoes itself; three circles of four; and all eight.
      </>
    ),
  },
  hints: [
    'Start small: Rest with one other move. Which moves undo themselves?',
    'Try circles of four: the four turns, or Rest and Turn ½ with two flips. When a circle fails, Complete it shows what it grows into.',
    'The ten: {Rest}; Rest with Turn ½ or any one flip (5 circles); the four turns; Rest, Turn ½, Flip ↔, Flip ↕; Rest, Turn ½, Flip ⟋, Flip ⟍; and all eight.',
  ],
  exam: {
    prompt: 'A group has 15 elements. Which of these could be the number of elements in one of its subgroups?',
    options: [
      { id: '5', text: '5' },
      { id: '4', text: '4' },
      { id: '7', text: '7' },
    ],
    correct: '5',
    explain: (
      <>
        By <b>Lagrange's theorem</b> a subgroup's size divides the group's: 15 = 3 × 5, so a subgroup can have 1, 3, 5 or 15 elements. Never 4 or 7.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: "Subgroups and Lagrange's theorem",
    steps: [
      {
        text: (
          <>
            A closed circle that holds Rest is a group inside the group: a <b>subgroup</b>. The square's eight moves, D₄, have <b>ten</b> subgroups, from Rest alone to all eight.
          </>
        ),
        focus: { vertices: SIZES.map((n) => `col:${n}`) },
      },
      {
        text: (
          <>
            The four turns form a subgroup of 4. It is the cyclic group of the Bell Tower again: Turn ¼ generates it, just as a stride of 1 rang every bell.
          </>
        ),
        focus: { vertices: ['r0', 'r1', 'r2', 'r3', sub('r0', 'r1', 'r2', 'r3')] },
      },
      {
        text: (
          <>
            Look at the sizes: <b>1, 2, 4, 8</b>. Never 3, 5, 6 or 7. This is <b>Lagrange's theorem</b>: the size of a subgroup always divides the size of the group.
          </>
        ),
        focus: { vertices: ['col:3', 'col:5', 'col:6', 'col:7'] },
      },
      {
        text: (
          <>
            Why? Take the subgroup {'{'}Rest, Turn ½, Flip ↔, Flip ↕{'}'}. Doing Turn ¼ first moves all four of them to the other four moves. The eight moves split into equal copies of the subgroup, so its size must divide 8.
          </>
        ),
        focus: { vertices: ['r0', 'r2', 'm0', 'm2', sub('r0', 'r2', 'm0', 'm2')] },
      },
    ],
  }),
};
