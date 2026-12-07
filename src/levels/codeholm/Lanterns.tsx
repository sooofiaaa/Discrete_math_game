import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { useGame } from '../../game/store';
import { bitsLetter, flip, letterBits, parityOk, weight, withParity, type Bits } from '../../math/code';
import { pressable } from '../pressable';

/* ------------------------------------------------------------------ */
/* The signals                                                          */
/* ------------------------------------------------------------------ */

/** The word the isle sends out, one letter per signal. Its parity lanterns start dark: the player sets them. */
export const OUTGOING = 'SAIL';
/** The word the ships send in. */
export const INCOMING = 'HARBOR';

/** What the storm did to each incoming signal: the lanterns it flipped (7 is the parity lantern). */
export const STRUCK: Record<number, number[]> = {
  1: [2], // A = 1000001 arrives as 1010001, which spells Q
  4: [7], // O keeps its letter, but its parity lantern flipped
};

export const clean = (ch: string) => withParity(letterBits(ch));
/** The incoming signals as they arrive. */
export const ARRIVED: Bits[] = [...INCOMING].map((ch, i) => flip(clean(ch), ...(STRUCK[i] ?? [])));
/** Each outgoing letter's right parity lantern: 1 when its seven lanterns show an odd count. */
export const OUT_PARITY = [...OUTGOING].map((ch) => clean(ch)[7]);

/** The prediction: a single flip of any of the eight lanterns makes the count odd. */
export const PREDICTED = 8;

/* ------------------------------------------------------------------ */
/* The board                                                            */
/* ------------------------------------------------------------------ */

const PARCH_INK = '#3e3022';
const GOLD = '#c69b52';
const LAMP = '#f3d27a';
const DARK = '#6d6a63';
const CARD_X = 228;
const CARD_Y = 30;
const CARD_W = 744;
const CARD_H = 584;
const ROW_Y = (i: number) => 150 + i * 72;
const LAMP_X = (k: number) => 360 + k * 50 + (k === 7 ? 26 : 0);
const VERDICT_X = 790;
const PHONE_VIEW = '214 20 772 600';

type Stage = 'send' | 'receive';
type RowState = 'waiting' | 'sent' | 'accepted' | 'resent';

export function Sea() {
  return (
    <g>
      <defs>
        <linearGradient id="ch-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9d6da" />
          <stop offset="0.5" stopColor="#9fb7bf" />
          <stop offset="1" stopColor="#7d9ea8" />
        </linearGradient>
      </defs>
      <rect x="-400" y="-300" width="1800" height="1240" fill="url(#ch-sky)" />
      <path d="M-400 420 Q 0 400 220 414 Q 600 396 1400 420 V 940 H -400Z" fill="#7193a0" />
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d={`M${-60 + i * 34} ${460 + (i % 3) * 40} q8 -5 16 0 t16 0`} stroke="#d4e4e8" strokeWidth="2" fill="none" opacity="0.6" className="anim-shimmer" style={{ animationDelay: `${i * 0.3}s` }} />
      ))}
    </g>
  );
}

/** The keepers' tower at the left, its lamp lit once every signal is through. */
export function Tower({ lit, focus }: { lit: boolean; focus: boolean }) {
  return (
    <g transform="translate(110 470)">
      {focus && <rect x="-70" y="-380" width="140" height="400" rx="14" className="focus-place" />}
      <ellipse cx="-10" cy="6" rx="90" ry="18" fill="#9d947f" />
      <ellipse cx="-14" cy="0" rx="76" ry="12" fill="#c9c2b0" />
      {lit && <circle cy="-322" r="70" fill="url(#gold-glow)" className="anim-pulse" />}
      <path d="M-40 0 L-24 -300 H24 L40 0Z" fill="#efe6d2" stroke="#6e5f48" strokeWidth="2" />
      <path d="M-34 -100 L-31 -150 H31 L34 -100Z M-27.6 -220 L-26 -250 H26 L27.6 -220Z" fill="#a4493d" />
      <rect x="-30" y="-310" width="60" height="12" fill="#9d947f" />
      <rect x="-20" y="-346" width="40" height="36" rx="4" fill={lit ? LAMP : DARK} stroke="#6e5f48" strokeWidth="2" />
      <path d="M-26 -346 L0 -372 L26 -346Z" fill="#4a5a6a" />
    </g>
  );
}

function LanternLamp({ x, y, on, parity, active, focus, onPress, label }: { x: number; y: number; on: boolean; parity: boolean; active: boolean; focus: boolean; onPress?: () => void; label: string }) {
  const body = (
    <g>
      {focus && <circle cx={x} cy={y} r="27" className="focus-place" />}
      {on && <circle cx={x} cy={y} r="24" fill="url(#gold-glow)" />}
      <circle cx={x} cy={y} r="17" fill={on ? LAMP : DARK} stroke={parity ? GOLD : '#4a463f'} strokeWidth={parity ? 3.5 : 1.5} />
      {parity && active && <circle cx={x} cy={y} r="22" fill="none" stroke={GOLD} strokeWidth="2" strokeDasharray="4 4" />}
    </g>
  );
  return onPress ? <g {...pressable(label, onPress)}>{body}</g> : <g aria-label={label}>{body}</g>;
}

interface BoardProps {
  stage: Stage;
  rows: Bits[];
  letters: string;
  states: RowState[];
  active: number | null;
  miss: string | null;
  lit: boolean;
  onParity: () => void;
}

function LanternsBoard(p: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const anchors: Record<string, { x: number; y: number }> = {
    tower: { x: 110, y: 120 },
    log: { x: CARD_X + CARD_W / 2, y: CARD_Y + 40 },
    word: { x: 760, y: CARD_Y + 50 },
    parity: { x: LAMP_X(7), y: ROW_Y(p.active ?? 0) - 20 },
  };
  p.rows.forEach((_, i) => (anchors[`row-${i}`] = { x: 560, y: ROW_Y(i) - 22 }));
  const send = p.stage === 'send';

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label={send ? 'The signals the isle sends out' : 'The signals the ships send in'}>
        <ArtDefs />
        <Sea />
        <Tower lit={p.lit} focus={focused.has('tower')} />
        {focused.has('log') && <rect x={CARD_X - 12} y={CARD_Y - 12} width={CARD_W + 24} height={CARD_H + 24} rx="14" className="focus-place" />}
        <rect x={CARD_X} y={CARD_Y} width={CARD_W} height={CARD_H} rx="8" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="2" />
        <rect x={CARD_X + 8} y={CARD_Y + 8} width={CARD_W - 16} height={CARD_H - 16} rx="5" fill="none" stroke="#d6c39c" />
        <text x={CARD_X + 30} y={CARD_Y + 46} fontFamily="Cinzel" fontWeight="700" fontSize="22" fill={PARCH_INK}>
          {send ? 'Outgoing signals' : 'Incoming signals'}
        </text>
        <text x={CARD_X + 30} y={CARD_Y + 72} fontFamily="Cinzel" fontSize="13" fill="#7a6648">
          seven lanterns spell a letter · the gold-rimmed eighth keeps the count of lit lanterns even
        </text>
        <g>
          {focused.has('word') && <rect x={640} y={CARD_Y + 18} width={316} height={44} rx="10" className="focus-place" />}
          <text x={950} y={CARD_Y + 48} textAnchor="end" fontFamily="Cinzel" fontWeight="700" fontSize="22" letterSpacing="6" fill="#1f4a5a">
            {[...p.letters].join('')}
          </text>
        </g>
        {[0, 1, 2, 3, 4, 5, 6].map((k) => (
          <text key={k} x={LAMP_X(k)} y={118} textAnchor="middle" fontFamily="Cinzel" fontSize="12" fill="#7a6648">
            {k + 1}
          </text>
        ))}
        <text x={LAMP_X(7)} y={118} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="12" fill={GOLD}>
          parity
        </text>
        {p.rows.map((bits, i) => {
          const on = p.active === i;
          const st = p.states[i];
          const shown = st !== 'waiting';
          const n = weight(bits);
          const y = ROW_Y(i);
          const miss = p.miss?.startsWith(`${i}#`);
          return (
            <g key={i}>
              {(on || focused.has(`row-${i}`)) && (
                <rect
                  x={CARD_X + 16}
                  y={y - 32}
                  width={CARD_W - 32}
                  height={64}
                  rx="8"
                  fill={on ? 'rgba(255, 236, 190, 0.55)' : 'none'}
                  stroke={GOLD}
                  strokeWidth={on ? 2 : 0}
                  className={focused.has(`row-${i}`) ? 'focus-place' : undefined}
                />
              )}
              <text x={CARD_X + 40} y={y + 9} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="26" fill={st === 'resent' ? '#2f5a2c' : PARCH_INK}>
                {send ? OUTGOING[i] : shown || on ? bitsLetter(bits) : '?'}
              </text>
              <g key={miss ? p.miss : 'row'} className={miss ? 'cell-miss' : undefined}>
                {bits.map((b, k) => (
                  <LanternLamp
                    key={k}
                    x={LAMP_X(k)}
                    y={y}
                    on={b === 1}
                    parity={k === 7}
                    active={send && on && k === 7}
                    focus={k === 7 && on && focused.has('parity')}
                    onPress={send && on && k === 7 ? p.onParity : undefined}
                    label={k === 7 ? `Parity lantern of ${send ? OUTGOING[i] : `signal ${i + 1}`}: ${b ? 'lit' : 'dark'}${send && on ? '. Press to switch it' : ''}` : `Lantern ${k + 1}: ${b ? 'lit' : 'dark'}`}
                  />
                ))}
              </g>
              {shown && (
                <text x={VERDICT_X + 64} y={y + 6} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="14" fill={st === 'resent' ? '#2f5a2c' : '#1f4a5a'}>
                  {st === 'sent' ? `${n} lit · sent` : st === 'accepted' ? `${n} lit · clean` : `asked again`}
                </text>
              )}
            </g>
          );
        })}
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
  const { state } = useGame();
  const [stage, setStage] = useState<Stage>('send');
  const [out, setOut] = useState<Bits[]>(() => [...OUTGOING].map((ch) => [...letterBits(ch), 0]));
  const [inc, setInc] = useState<Bits[]>(ARRIVED);
  const [states, setStates] = useState<RowState[]>(() => OUTGOING.split('').map(() => 'waiting'));
  const [active, setActive] = useState<number | null>(0);
  const [miss, setMiss] = useState<{ row: number; n: number } | null>(null);
  const [slips, setSlips] = useState(0);
  const [riddle, setRiddle] = useState<string | null>(null);
  const [riddleShown, setRiddleShown] = useState(false);
  const live = api.active && !api.done;
  const rows = stage === 'send' ? out : inc;
  const row = active !== null ? rows[active] : null;

  useEffect(() => {
    if (api.phase === 'experiment' && live && stage === 'send' && active === 0 && states[0] === 'waiting') {
      api.setFeedback({
        tone: 'info',
        at: 'parity',
        title: 'Set the parity lantern',
        body: 'Count the lit lanterns among the first seven. Light the gold-rimmed parity lantern if that count is odd, so the total is even, then send the signal.',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const slip = (r: number, at: string, title: string, body: string) => {
    api.attempt();
    setSlips((s) => s + 1);
    setMiss({ row: r, n: (miss?.n ?? 0) + 1 });
    api.setFeedback({ tone: 'warn', at, title, body });
  };

  const onParity = () => {
    if (!live || stage !== 'send' || active === null) return;
    setOut((o) => o.map((b, i) => (i === active ? flip(b, 7) : b)));
  };

  const send = () => {
    if (!live || stage !== 'send' || active === null || !row) return;
    const n = weight(row);
    if (n % 2) {
      slip(active, 'parity', `${n} lit: odd`, `With the parity lantern ${row[7] ? 'lit' : 'dark'}, ${n} lanterns shine. The count must be even, so ${row[7] ? 'leave the parity lantern dark' : 'light the parity lantern'}.`);
      return;
    }
    const next = states.map((s, i) => (i === active ? 'sent' : s)) as RowState[];
    setStates(next);
    if (active < OUTGOING.length - 1) {
      setActive(active + 1);
      api.setFeedback({
        tone: 'success',
        at: `row-${active}`,
        title: `${OUTGOING[active]} is sent`,
        body: `${weight(row.slice(0, 7))} of its seven lanterns are lit, so the parity lantern is ${row[7] ? 'lit' : 'dark'}: ${n} in all, an even count. Next letter.`,
      });
      return;
    }
    // Every outgoing letter is away: now the ships answer.
    setStage('receive');
    setStates(INCOMING.split('').map(() => 'waiting'));
    setActive(0);
    api.setFeedback({
      tone: 'info',
      at: 'row-0',
      title: 'The ships answer through the storm',
      body: 'Six signals come in, sent with an even count of lit lanterns. The storm may have flipped one on the way. Accept a signal whose count is even, and ask again for one whose count is odd.',
    });
  };

  const judge = (accept: boolean) => {
    if (!live || stage !== 'receive' || active === null || !row) return;
    const ok = parityOk(row);
    const n = weight(row);
    if (accept !== ok) {
      slip(
        active,
        `row-${active}`,
        accept ? `${n} lit: odd` : `${n} lit: even`,
        accept ? `${n} lanterns shine, an odd count. Every signal was sent with an even count, so the storm has struck this one: ask for it again.` : `${n} lanterns shine, an even count, so no single lantern has flipped. Accept it.`,
      );
      return;
    }
    const nextStates = states.map((s, i) => (i === active ? (ok ? 'accepted' : 'resent') : s)) as RowState[];
    setStates(nextStates);
    if (!ok) setInc((r) => r.map((b, i) => (i === active ? clean(INCOMING[i]) : b)));
    const struckLetter = bitsLetter(row);
    const next = active + 1;
    if (next < INCOMING.length) {
      setActive(next);
      api.setFeedback(
        ok
          ? { tone: 'success', at: `row-${active}`, title: `${struckLetter}: clean`, body: `${n} lit, an even count. Next signal.` }
          : {
              tone: 'success',
              at: `row-${active}`,
              title: 'Struck, and sent again',
              body:
                struckLetter === INCOMING[active]
                  ? `${n} lit, odd. Its letter, ${struckLetter}, was right: the storm flipped the parity lantern itself. The check cannot tell where the flip was, only that there was one.`
                  : `${n} lit, odd. It read ${struckLetter}, but the ship resent it as ${INCOMING[active]}.`,
            },
      );
      return;
    }
    setActive(null);
    if (!slips) api.addBonus({ id: 'no-slips', label: 'Bonus: every signal judged without a slip', knowledge: 12 });
    api.complete({});
    api.setFeedback({
      tone: 'success',
      at: 'word',
      title: 'HARBOR: the ships are safe',
      body: 'Every struck signal was caught and sent again, so the word came through whole. The Parity Beacon is restored.',
    });
  };

  // Keyboard: P switches the parity lantern and Enter sends; A accepts and R asks again.
  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      const k = e.key.toLowerCase();
      if (stage === 'send' && k === 'p') onParity();
      else if (stage === 'send' && k === 'enter') send();
      else if (stage === 'receive' && k === 'a') judge(true);
      else if (stage === 'receive' && k === 'r') judge(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const RIDDLE = [
    { id: 'odd', text: 'An odd count: the keeper asks again' },
    { id: 'even', text: 'An even count: it slips through' },
    { id: 'none', text: 'No lanterns lit at all' },
  ];
  const side = api.side
    ? createPortal(
        <div>
          {api.done && (
            <section className="scholar">
              <h3>Optional: the keeper’s riddle</h3>
              <p className="lead">One night the storm flips two lanterns of the same signal. What count does the keeper see?</p>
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
                      if (riddle === 'even') api.addBonus({ id: 'riddle', label: "Bonus: solved the keeper's riddle", knowledge: 10 });
                    }}
                  >
                    Answer the riddle
                  </button>
                </>
              )}
              {riddleShown && (
                <p>
                  <b>{riddle === 'even' ? 'The keeper nods grimly.' : 'Not quite.'}</b> Each flip changes the count by one, so two flips change it twice and it is <b>even</b> again. The signal slips through with a wrong letter: one parity
                  lantern catches one flip, never two.
                </p>
              )}
            </section>
          )}
          {state.levels['c1-lanterns'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have lit the beacon before. Try to send and judge every signal without a slip.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  const discover = api.phase === 'discover';
  const showRows = discover || api.done ? INCOMING.split('').map(clean) : rows;
  const showStage: Stage = discover || api.done ? 'receive' : stage;
  const showStates: RowState[] = discover || api.done ? INCOMING.split('').map((_, i) => (STRUCK[i] ? 'resent' : 'accepted')) : states;
  const letters =
    showStage === 'send'
      ? ''
      : INCOMING.split('')
          .map((ch, i) => (showStates[i] === 'waiting' ? '·' : ch))
          .join('');

  return (
    <>
      <LanternsBoard
        stage={showStage}
        rows={showRows}
        letters={letters}
        states={showStates}
        active={api.phase === 'experiment' && !api.done ? active : null}
        miss={miss ? `${miss.row}#${miss.n}` : null}
        lit={api.done || discover}
        onParity={onParity}
      />
      {api.phase === 'experiment' && (
        <div className="board-status forest-panel seal-bar">
          {live && stage === 'send' && row ? (
            <>
              <button className="btn small ghost" onClick={onParity} aria-keyshortcuts="P">
                Parity lantern: {row[7] ? 'lit' : 'dark'}
              </button>
              <button className="btn small ghost" onClick={send} aria-keyshortcuts="Enter">
                Send {OUTGOING[active!]}
              </button>
            </>
          ) : live && stage === 'receive' && row ? (
            <>
              <button className="btn small ghost" onClick={() => judge(true)} aria-keyshortcuts="A">
                ✓ Accept: an even count
              </button>
              <button className="btn small ghost" onClick={() => judge(false)} aria-keyshortcuts="R">
                ↺ Ask again: an odd count
              </button>
            </>
          ) : (
            <span>{api.done ? 'The beacon shines' : 'Watch the signals'}</span>
          )}
        </div>
      )}
      {side}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The challenge                                                        */
/* ------------------------------------------------------------------ */

export const lanterns: LevelConfig = {
  id: 'c1-lanterns',
  story: [
    {
      text: 'Codeholm’s lanterns carry the kingdom’s messages across the sea. Each letter is seven lanterns, lit or dark, as the harbour’s signal book writes it.',
      at: 'tower',
      focus: { vertices: ['tower'] },
    },
    {
      text: 'The Chaos sends storms that flip a lantern, lit to dark or dark to lit. A ship that reads a flipped signal reads the wrong letter, and nobody knows.',
      at: 'log',
      focus: { vertices: ['log'] },
    },
    {
      text: 'The keepers’ answer is an eighth lantern, rimmed in gold: the parity lantern. It is lit exactly when that makes the number of lit lanterns even. A signal that arrives with an odd count has been struck.',
      at: 'parity',
      focus: { vertices: ['parity'] },
    },
  ],
  objective: 'Set the parity lantern of each letter the isle sends, then accept every incoming signal with an even count and ask again for every one with an odd count.',
  predict: {
    kind: 'count',
    prompt: 'The storm flips exactly one of a signal’s eight lanterns, the parity lantern included. Of the eight lanterns it might flip, how many would the keeper catch?',
    max: 8,
    unit: ['lantern', 'lanterns'],
    token: 'candle',
    correct: (n) => n === PREDICTED,
    explain: (
      <>
        <b>All eight.</b> Flipping any one lantern changes the count of lit lanterns by one, so an even count turns odd. That holds even for the parity lantern itself.
      </>
    ),
  },
  hints: [
    'Count the lit lanterns in a row, the parity lantern included. An even count means no single lantern has flipped.',
    'When sending, light the parity lantern only if the seven letter lanterns show an odd count. When receiving, ask again for every row with an odd count.',
    'Send S and A with the parity lantern dark, I and L with it lit. Then ask again for the second signal and the fifth, and accept the rest.',
  ],
  exam: {
    prompt: 'A five-lantern signal, sent with an even count, arrives as lit, dark, lit, lit, dark. What can the keeper say?',
    options: [
      { id: 'third', text: 'The third lantern flipped: it should be dark' },
      { id: 'odd', text: 'An odd number of lanterns flipped, but not which ones' },
      { id: 'clean', text: 'The signal is clean' },
    ],
    correct: 'odd',
    explain: (
      <>
        Three lanterns are lit, an <b>odd</b> count, so an odd number of lanterns flipped: most likely one. But every lantern’s flip would look the same, so the parity check cannot say which one. To find it, the keepers need more checks.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'Parity: one lantern that catches any single flip',
    steps: [
      {
        text: (
          <>
            A <b>parity bit</b> is added to a message so that the number of 1s, the lit lanterns, is even. In the field 𝔽₂, where 1 + 1 = 0, that says: the bits of every signal <b>add up to 0</b>.
          </>
        ),
        focus: { vertices: ['log'] },
      },
      {
        text: (
          <>
            Any single flip changes the count by one, so the sum becomes 1 and the signal is caught. The fifth signal shows the catch: its letter O was right, and only its parity lantern had flipped. Parity says that something flipped,
            never where.
          </>
        ),
        focus: { vertices: ['row-4'] },
      },
      {
        text: <>Two flips change the count twice, and it is even again. Parity catches every odd number of flips and misses every even number: it detects errors, but it is easily fooled by two.</>,
        focus: { vertices: ['row-1'] },
      },
      {
        text: (
          <>
            Of the 2⁸ = 256 possible rows of eight lanterns, only the 128 with an even count are real signals. Change one lantern of a real signal and you always land outside them. Next, the keepers will spread their signals even further
            apart, so that a flip can be <b>mended</b>, not only caught.
          </>
        ),
        focus: { vertices: ['word'] },
      },
    ],
  }),
};
