import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { useGame } from '../../game/store';
import { checkCount, flip, HAMMING_CHECKS, hammingEncode, hammingValue, syndrome, type Bits } from '../../math/code';
import { pressable } from '../pressable';
import { Sea, Tower } from './Lanterns';

/* ------------------------------------------------------------------ */
/* The signals                                                          */
/* ------------------------------------------------------------------ */

/** The berths the tower sends out: the player sets their check lanterns. */
export const OUTGOING = [11, 6];
/** The ships' answers: the berth each one sends, and the lantern (1 … 7) the storm flips, if any. */
export const SHIPS: { berth: number; flipped: number | null }[] = [
  { berth: 13, flipped: 6 },
  { berth: 2, flipped: 1 },
  { berth: 7, flipped: null },
  { berth: 10, flipped: 7 },
];
export const arrived = (i: number) => {
  const s = SHIPS[i];
  return s.flipped === null ? hammingEncode(s.berth) : flip(hammingEncode(s.berth), s.flipped - 1);
};
/** The prediction: one flip among seven lanterns, or none, is eight cases, and three yes-or-no checks tell eight apart. */
export const PREDICTED = 3;
/** The riddle: lanterns 3 and 5 flip together. */
export const RIDDLE_FLIPS = [3, 5];

const unset = (berth: number): Bits => hammingEncode(berth).map((b, i) => (HAMMING_CHECKS.includes(i + 1) ? 0 : b));

/* ------------------------------------------------------------------ */
/* The board                                                            */
/* ------------------------------------------------------------------ */

const PARCH_INK = '#3e3022';
const GOLD = '#c69b52';
const LAMP = '#f3d27a';
const DARK = '#6d6a63';
const GOOD = '#2f5a2c';
const CARD_X = 300;
const CARD_Y = 30;
const CARD_W = 672;
const CARD_H = 584;
const R = 140;
const PHONE_VIEW = '286 20 700 600';

/** The three circles, one for each check. */
const CIRCLES: Record<number, { x: number; y: number; color: string; label: [number, number] }> = {
  1: { x: 555, y: 255, color: '#a4493d', label: [405, 122] },
  2: { x: 705, y: 255, color: '#3f6f8f', label: [855, 122] },
  4: { x: 630, y: 385, color: '#5d7f3a', label: [630, 556] },
};
/** Where each lantern stands: lantern n lies inside exactly the circles of the checks that make up n. */
const SPOT: Record<number, { x: number; y: number }> = {
  1: { x: 490, y: 218 },
  2: { x: 770, y: 218 },
  3: { x: 630, y: 213 },
  4: { x: 630, y: 462 },
  5: { x: 556, y: 341 },
  6: { x: 704, y: 341 },
  7: { x: 630, y: 298 },
};

type Stage = 'send' | 'mend';

interface BoardProps {
  stage: Stage;
  word: Bits;
  heading: string;
  message: string;
  canPress: (n: number) => boolean;
  mended: number | null;
  miss: string | null;
  lit: boolean;
  onPress: (n: number) => void;
}

function TowerBoard(p: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const anchors: Record<string, { x: number; y: number }> = {
    tower: { x: 110, y: 120 },
    venn: { x: 630, y: 120 },
    checks: { x: 630, y: 520 },
    message: { x: 880, y: CARD_Y + 60 },
  };
  for (let n = 1; n <= 7; n++) anchors[`lamp-${n}`] = { x: SPOT[n].x, y: SPOT[n].y - 26 };
  HAMMING_CHECKS.forEach((c) => (anchors[`check-${c}`] = { x: CIRCLES[c].label[0], y: CIRCLES[c].label[1] - 14 }));

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The tower's seven lanterns and its three checks">
        <ArtDefs />
        <Sea />
        <Tower lit={p.lit} focus={focused.has('tower')} />
        <rect x={CARD_X} y={CARD_Y} width={CARD_W} height={CARD_H} rx="8" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="2" />
        <rect x={CARD_X + 8} y={CARD_Y + 8} width={CARD_W - 16} height={CARD_H - 16} rx="5" fill="none" stroke="#d6c39c" />
        <text x={CARD_X + 26} y={CARD_Y + 42} fontFamily="Cinzel" fontWeight="700" fontSize="20" fill={PARCH_INK}>
          {p.heading}
        </text>
        <text x={CARD_X + 26} y={CARD_Y + 64} fontFamily="Cinzel" fontSize="12" fill="#7a6648">
          each check wants an even count of lit lanterns inside its circle
        </text>
        <g>
          {focused.has('message') && <rect x={760} y={CARD_Y + 14} width={196} height={42} rx="10" className="focus-place" />}
          <text x={CARD_X + CARD_W - 24} y={CARD_Y + 42} textAnchor="end" fontFamily="Cinzel" fontWeight="700" fontSize="20" fill="#1f4a5a">
            {p.message}
          </text>
        </g>

        {focused.has('venn') && <rect x={405} y={105} width={450} height={440} rx="20" className="focus-place" />}
        {HAMMING_CHECKS.map((c) => {
          const odd = checkCount(p.word, c) % 2 === 1;
          const C = CIRCLES[c];
          return <circle key={c} cx={C.x} cy={C.y} r={R} fill={C.color} fillOpacity={odd ? 0.2 : 0.06} stroke={C.color} strokeWidth={odd ? 4 : 2} strokeDasharray={odd ? '10 6' : undefined} />;
        })}
        {HAMMING_CHECKS.map((c) => {
          const n = checkCount(p.word, c);
          const odd = n % 2 === 1;
          const C = CIRCLES[c];
          return (
            <g key={c}>
              {(focused.has(`check-${c}`) || focused.has('checks')) && <rect x={C.label[0] - 78} y={C.label[1] - 20} width={156} height={30} rx="8" className="focus-place" />}
              <text x={C.label[0]} y={C.label[1]} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="14" fill={C.color}>
                Check {c} · {n} lit · {odd ? 'odd ✗' : 'even ✓'}
              </text>
            </g>
          );
        })}
        {[1, 2, 3, 4, 5, 6, 7].map((n) => {
          const { x, y } = SPOT[n];
          const on = p.word[n - 1] === 1;
          const check = HAMMING_CHECKS.includes(n);
          const press = p.canPress(n);
          const miss = p.miss?.startsWith(`${n}#`);
          const label = `Lantern ${n}${check ? ', a check lantern' : ''}: ${on ? 'lit' : 'dark'}${press ? (p.stage === 'send' ? '. Press to switch it' : '. Press to mend it') : ''}`;
          const body = (
            <g key={miss ? p.miss : 'lamp'} className={miss ? 'cell-miss' : undefined}>
              {focused.has(`lamp-${n}`) && <circle cx={x} cy={y} r="34" className="focus-place" />}
              {on && <circle cx={x} cy={y} r="30" fill="url(#gold-glow)" />}
              <circle cx={x} cy={y} r="21" fill={on ? LAMP : DARK} stroke={check ? GOLD : '#4a463f'} strokeWidth={check ? 3.5 : 1.5} />
              {press && <circle cx={x} cy={y} r="27" fill="none" stroke={GOLD} strokeWidth="1.5" strokeDasharray="4 4" />}
              {p.mended === n && <circle cx={x} cy={y} r="28" fill="none" stroke={GOOD} strokeWidth="3" />}
              <text x={x} y={y + 6} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="16" fill={on ? '#5b4520' : '#e9e2d2'} pointerEvents="none">
                {n}
              </text>
            </g>
          );
          return press ? (
            <g key={n} {...pressable(label, () => p.onPress(n))}>
              {body}
            </g>
          ) : (
            <g key={n} aria-label={label}>
              {body}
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

const failing = (word: Bits) => HAMMING_CHECKS.filter((c) => checkCount(word, c) % 2);
const list = (xs: number[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const checksText = (xs: number[]) => (xs.length === 1 ? `Check ${xs[0]}` : `Checks ${list(xs)}`);

function Experiment({ api }: { api: ExperimentApi }) {
  const { state } = useGame();
  const [stage, setStage] = useState<Stage>('send');
  const [index, setIndex] = useState(0);
  const [word, setWord] = useState<Bits>(() => unset(OUTGOING[0]));
  const [mended, setMended] = useState<number | null>(null);
  const [miss, setMiss] = useState<{ n: number; k: number } | null>(null);
  const [slips, setSlips] = useState(0);
  const [riddle, setRiddle] = useState<string | null>(null);
  const [riddleShown, setRiddleShown] = useState(false);
  const live = api.active && !api.done;

  useEffect(() => {
    if (api.phase === 'experiment' && live && stage === 'send' && index === 0) {
      api.setFeedback({
        tone: 'info',
        at: 'tower',
        title: 'Set the three check lanterns',
        body: `The four plain lanterns, 3, 5, 6 and 7, spell berth ${OUTGOING[0]}. Light or darken the gold-rimmed lanterns 1, 2 and 4 until every circle holds an even count, then send the signal.`,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const slip = (n: number, at: string, title: string, body: string) => {
    api.attempt();
    setSlips((s) => s + 1);
    setMiss({ n, k: (miss?.k ?? 0) + 1 });
    api.setFeedback({ tone: 'warn', at, title, body });
  };

  const finish = (body: string) => {
    if (!slips) api.addBonus({ id: 'no-slips', label: 'Bonus: every signal sent and mended without a slip', knowledge: 12 });
    api.complete({});
    api.setFeedback({ tone: 'success', at: 'tower', title: 'Every berth is right', body: `${body} The tower found each flipped lantern with three checks, and no ship had to send twice. The Seven-Lantern Tower is restored.` });
  };

  const nextShip = (i: number, title: string, body: string) => {
    if (i >= SHIPS.length) return finish(body);
    setIndex(i);
    setWord(arrived(i));
    setMended(null);
    api.setFeedback({ tone: 'success', at: 'tower', title, body: `${body} Next, ship ${i + 1}.` });
  };

  const onPress = (n: number) => {
    if (!live) return;
    if (stage === 'send') {
      if (!HAMMING_CHECKS.includes(n)) return;
      setWord((w) => flip(w, n - 1));
      return;
    }
    if (mended !== null) return;
    const s = syndrome(word);
    const bad = failing(word);
    if (s !== n) {
      const inside = HAMMING_CHECKS.filter((c) => n & c);
      slip(
        n,
        'tower',
        `Not lantern ${n}`,
        s === 0
          ? `Every check is even, so no lantern has flipped. Call this signal clean.`
          : `Lantern ${n} lies inside circle${inside.length > 1 ? 's' : ''} ${list(inside)}${inside.length < 3 ? ` and outside the ${3 - inside.length === 1 ? 'other circle' : 'others'}` : ''}. The flip must be inside every odd circle (${list(bad)}) and outside every even one.`,
      );
      return;
    }
    const fixed = flip(word, n - 1);
    setWord(fixed);
    setMended(n);
    nextShip(
      index + 1,
      `Ship ${index + 1}: berth ${hammingValue(fixed)}`,
      `${checksText(bad)} failed${bad.length < 3 ? `, the rest passed` : ''}. Only lantern ${n} lies inside exactly ${bad.length === 1 ? 'that circle' : 'those circles'}${HAMMING_CHECKS.includes(n) ? ': a check lantern itself had flipped, and the berth was right all along' : ''}.`,
    );
  };

  const send = () => {
    if (!live || stage !== 'send') return;
    const bad = failing(word);
    if (bad.length) {
      const c = bad[0];
      slip(
        c,
        'tower',
        `${checksText(bad)} ${bad.length === 1 ? 'is' : 'are'} odd`,
        `Circle ${c} holds ${checkCount(word, c)} lit lanterns. Its own gold-rimmed lantern, ${c}, lies in no other circle: switching it fixes this check and touches no other.`,
      );
      return;
    }
    if (index + 1 < OUTGOING.length) {
      const i = index + 1;
      setIndex(i);
      setWord(unset(OUTGOING[i]));
      api.setFeedback({ tone: 'success', at: 'tower', title: `Berth ${OUTGOING[index]} is sent`, body: `Every circle is even. Now set the check lanterns for berth ${OUTGOING[i]}.` });
      return;
    }
    setStage('mend');
    setIndex(0);
    setWord(arrived(0));
    api.setFeedback({
      tone: 'info',
      at: 'tower',
      title: 'Four ships answer through the storm',
      body: 'Each may have one flipped lantern. A flip makes every circle it lies in odd. Press the one lantern that is inside every odd circle and outside every even one, or call the signal clean if every circle is even.',
    });
  };

  const clean = () => {
    if (!live || stage !== 'mend' || mended !== null) return;
    const bad = failing(word);
    if (bad.length) {
      slip(bad[0], 'tower', `${checksText(bad)} ${bad.length === 1 ? 'is' : 'are'} odd`, `An odd circle means a lantern inside it has flipped. Find the lantern inside every odd circle and outside every even one.`);
      return;
    }
    setMended(0);
    nextShip(index + 1, `Ship ${index + 1}: berth ${hammingValue(word)}`, 'Every circle is even: no lantern flipped.');
  };

  // Keyboard: 1–7 press a lantern; Enter sends; C calls a signal clean.
  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (/^[1-7]$/.test(e.key)) onPress(Number(e.key));
      else if (stage === 'send' && e.key === 'Enter' && !(e.target instanceof SVGElement)) send();
      else if (stage === 'mend' && e.key.toLowerCase() === 'c') clean();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const RIDDLE = [
    { id: 'wrong', text: 'They “mend” lantern 6, and the berth comes out wrong' },
    { id: 'both', text: 'They find both flips and mend them' },
    { id: 'clean', text: 'Every circle is even, and they call it clean' },
  ];
  const side = api.side
    ? createPortal(
        <div>
          {api.done && (
            <section className="scholar">
              <h3>Optional: the tower-keeper’s riddle</h3>
              <p className="lead">One night the storm flips two lanterns of the same signal, lanterns 3 and 5. What do the keepers do?</p>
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
                      if (riddle === 'wrong') api.addBonus({ id: 'riddle', label: "Bonus: solved the tower-keeper's riddle", knowledge: 10 });
                    }}
                  >
                    Answer the riddle
                  </button>
                </>
              )}
              {riddleShown && (
                <p>
                  <b>{riddle === 'wrong' ? 'The keeper sighs.' : 'Not quite.'}</b> Lantern 3 lies in circles 1 and 2, lantern 5 in circles 1 and 4. Circle 1 sees both flips and stays even; circles 2 and 4 turn odd, which points at lantern{' '}
                  <b>6</b>. The keepers flip a third lantern, and the berth comes out wrong. The tower mends one flip, never two.
                </p>
              )}
            </section>
          )}
          {state.levels['c3-tower'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have lit the tower before. Try to send and mend every signal without a slip.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  const discover = api.phase === 'discover';
  const finished = discover || api.done;
  const shownWord = finished ? hammingEncode(SHIPS[SHIPS.length - 1].berth) : word;
  const heading = finished ? 'The tower’s three checks' : stage === 'send' ? `Outgoing signal ${index + 1} of ${OUTGOING.length}` : `Incoming: ship ${index + 1} of ${SHIPS.length}`;
  const message = finished ? `Berth ${SHIPS[SHIPS.length - 1].berth}` : stage === 'send' ? `Berth ${OUTGOING[index]}` : mended !== null ? `Berth ${hammingValue(word)}` : 'Berth ?';

  return (
    <>
      <TowerBoard
        stage={stage}
        word={shownWord}
        heading={heading}
        message={message}
        canPress={(n) => live && (stage === 'send' ? HAMMING_CHECKS.includes(n) : mended === null)}
        mended={finished ? null : mended}
        miss={miss ? `${miss.n}#${miss.k}` : null}
        lit={finished}
        onPress={onPress}
      />
      {api.phase === 'experiment' && (
        <div className="board-status forest-panel seal-bar">
          {live && stage === 'send' ? (
            <>
              <span>Odd circles: {failing(word).length ? list(failing(word)) : 'none'}</span>
              <button className="btn small ghost" onClick={send} aria-keyshortcuts="Enter">
                Send berth {OUTGOING[index]}
              </button>
            </>
          ) : live && stage === 'mend' ? (
            <>
              <span>Press the flipped lantern, or</span>
              <button className="btn small ghost" onClick={clean} aria-keyshortcuts="C">
                ✓ Every circle even: clean
              </button>
            </>
          ) : (
            <span>{api.done ? 'The tower shines' : 'Watch the signals'}</span>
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

export const tower: LevelConfig = {
  id: 'c3-tower',
  story: [
    {
      text: 'The Harbour of Words mends a struck signal by comparing it with every word in its book. With four words that is quick; with a book of sixteen berths it is slow work on a stormy night.',
      at: 'tower',
      focus: { vertices: ['tower'] },
    },
    {
      text: 'The Seven-Lantern Tower does it with three checks. Four plain lanterns carry a berth from 0 to 15; three gold-rimmed lanterns, 1, 2 and 4, are set so that every circle holds an even count.',
      at: 'venn',
      focus: { vertices: ['venn'] },
    },
    {
      text: 'Each lantern stands inside its own set of circles: no two lanterns share the same set. So the circles that turn odd point to exactly one lantern.',
      at: 'checks',
      focus: { vertices: ['checks'] },
    },
  ],
  objective: 'Set the check lanterns of each berth the tower sends, then mend each incoming signal by pressing the one lantern inside every odd circle, or call it clean.',
  predict: {
    kind: 'count',
    prompt: 'The storm flips one of a signal’s seven lanterns, or none at all. Each check answers only “even” or “odd”. How many checks does the keeper need, at least, to tell every case apart?',
    max: 7,
    unit: ['check', 'checks'],
    token: 'candle',
    correct: (n) => n === PREDICTED,
    explain: (
      <>
        <b>Three.</b> There are eight cases: lantern 1, 2, … or 7 flipped, or none. Each check splits the cases into two piles, so two checks tell at most 4 apart and three tell 2³ = 8 apart: exactly enough.
      </>
    ),
  },
  hints: [
    'A circle is even when the lit lanterns inside it, its gold-rimmed lantern included, make an even count. Each gold-rimmed lantern lies in one circle only, so switching it fixes that circle alone.',
    'When mending, note which circles are odd. The flipped lantern is inside every odd circle and outside every even one. If no circle is odd, the signal is clean.',
    'Send berth 11 with only lantern 2 lit among the gold-rimmed ones, and berth 6 with lanterns 1 and 2. Then mend lantern 6, then lantern 1, call the third signal clean, and mend lantern 7.',
  ],
  exam: {
    prompt: 'A taller tower has 15 lanterns and four checks, numbered 1, 2, 4 and 8, and it too mends any single flip. How many of its lanterns carry the message?',
    options: [
      { id: 'eleven', text: '11' },
      { id: 'twelve', text: '12' },
      { id: 'eight', text: '8' },
    ],
    correct: 'eleven',
    explain: (
      <>
        <b>11.</b> Four checks tell 2⁴ = 16 cases apart: a flip of any of the 15 lanterns, or none. Four of the lanterns are the checks themselves, 1, 2, 4 and 8, which leaves 15 − 4 = 11 for the message.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'The Hamming code: the checks spell the flipped lantern',
    steps: [
      {
        text: <>The checks are numbered 1, 2 and 4 for a reason. Check c watches every lantern whose number, written as a sum of 1, 2 and 4, uses c: check 1 watches 1, 3, 5, 7; check 2 watches 2, 3, 6, 7; check 4 watches 4, 5, 6, 7.</>,
        focus: { vertices: ['venn'] },
      },
      {
        text: (
          <>
            So when lantern n flips, exactly the checks in n’s sum turn odd, and <b>adding up the odd checks gives n</b>. Checks 2 and 4 odd: lantern 6. All three: lantern 7. In binary, the failing checks write the lantern’s number.
          </>
        ),
        focus: { vertices: ['checks'] },
      },
      {
        text: (
          <>
            This is the <b>Hamming code</b>: 4 message bits and 3 check bits, 2⁴ = 16 codewords, minimum distance 3. Each codeword with its seven one-flip neighbours makes 8 words, and 16 × 8 = 128 = 2⁷: every row of seven lanterns is
            either a codeword or one flip from exactly one. Not a single row is wasted, so the code is called <b>perfect</b>.
          </>
        ),
        focus: { vertices: ['tower'] },
      },
      {
        text: <>Its limit is the riddle’s: two flips point at a third lantern, and the mend makes things worse. Next, in the Chart Hall, the keepers mend not single lanterns but whole torn pieces of a chart.</>,
        focus: { vertices: ['message'] },
      },
    ],
  }),
};
