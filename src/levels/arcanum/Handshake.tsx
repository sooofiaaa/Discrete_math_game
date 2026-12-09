import { useContext, useEffect, useRef, useState } from 'react';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { shiftText } from '../../math/cipher';
import { mod, powMod } from '../../math/ring';
import { BLUE, Backdrop, BoardButton, CARD, Card, Dial, GREEN, INK, PHONE_VIEW, SOFT_INK, SidePanel, WAX } from './scenery';

/* ------------------------------------------------------------------ */
/* The handshake                                                        */
/* ------------------------------------------------------------------ */

/** The public clock and base, shouted for all to hear. */
export const P = 11;
export const G = 2;
/** The friendly envoy's secret, never shown on the board, and the number it shouts. */
export const ENVOY_SECRET = 3;
export const ENVOY_SHOUT = powMod(G, ENVOY_SECRET, P);
/** The secrets the player may choose: 3 would shout the envoy's own 8, and 5 would make the key the player's own shout. */
export const SECRETS = [2, 4, 6, 7, 8, 9];
/** The shared key for the player's secret a: Bᵃ, which equals Aᵇ. */
export const keyFor = (a: number) => powMod(ENVOY_SHOUT, a, P);
/** The Chaos envoys' handshake on the same clock: they shout 7 and 9 (secrets 7 and 6). */
export const CHAOS = { A: powMod(G, 7, P), B: powMod(G, 6, P) };
/** The first power of 2 that reaches the Chaos envoy's shout: its secret. */
export const CHAOS_SECRET = Array.from({ length: P - 1 }, (_, k) => k + 1).find((k) => powMod(G, k, P) === CHAOS.A)!;
export const CHAOS_KEY = powMod(CHAOS.B, CHAOS_SECRET, P);
export const CHAOS_TEXT = 'THE KEEP FALLS AT DAWN';
export const CHAOS_CIPHER = shiftText(CHAOS_TEXT, CHAOS_KEY);
/** The prediction: how many different values the powers of 2 visit on a clock of 11. */
export const PREDICTED = new Set(Array.from({ length: P - 1 }, (_, k) => powMod(G, k + 1, P))).size;

type Stage = 'secret' | 'shout' | 'key' | 'spy';

/* ------------------------------------------------------------------ */
/* The board                                                            */
/* ------------------------------------------------------------------ */

const DIAL_X = CARD.x + 178;
const DIAL_Y = 360;
const DIAL_R = 136;
const PANEL_X = CARD.x + 360;
const PANEL_W = CARD.w - 390;

interface BoardProps {
  stage: Stage;
  secret: number | null;
  value: number;
  count: number;
  factor: number;
  shouted: number | null;
  shared: number | null;
  spyFound: boolean;
  miss: string | null;
  lit: boolean;
  onSecret?: (a: number) => void;
}

function Row({ y, who, says, color = INK, focus }: { y: number; who: string; says: string; color?: string; focus: boolean }) {
  return (
    <g>
      {focus && <rect x={PANEL_X - 8} y={y - 22} width={PANEL_W + 16} height={34} rx="8" className="focus-place" />}
      <text x={PANEL_X} y={y} fontFamily="Cinzel" fontWeight="700" fontSize="15" fill={INK}>
        {who}
      </text>
      <text x={PANEL_X + PANEL_W} y={y} textAnchor="end" fontFamily="Cinzel" fontSize="15" fill={color}>
        {says}
      </text>
    </g>
  );
}

function HandshakeBoard(p: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const anchors: Record<string, { x: number; y: number; below?: boolean }> = {
    keep: { x: 110, y: 120 },
    card: { x: CARD.x + CARD.w / 2, y: CARD.y + 40 },
    clock: { x: DIAL_X, y: DIAL_Y - DIAL_R - 8 },
    square: { x: PANEL_X + PANEL_W / 2, y: 112 },
    secrets: { x: PANEL_X + PANEL_W / 2, y: 330 },
    spy: { x: PANEL_X + PANEL_W / 2, y: 440 },
    keyrow: { x: PANEL_X + PANEL_W / 2, y: 236 },
    start: narrow ? { x: CARD.x + CARD.w / 2, y: CARD.y + 40 } : { x: PANEL_X + PANEL_W / 2, y: 480, below: true },
  };
  const spying = p.stage === 'spy';
  const counting = p.stage !== 'secret';

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The Envoys’ Gate">
        <ArtDefs />
        <Backdrop lit={p.lit} focus={focused.has('keep')} />
        <Card title="The Envoys’ Gate" sub={`everything is shouted aloud · the clock has ${P} marks · the base is ${G}`} focus={focused.has('card')} />
        {/* The clock of 11 */}
        {focused.has('clock') && <circle cx={DIAL_X} cy={DIAL_Y} r={DIAL_R + 12} className="focus-place" />}
        <Dial
          cx={DIAL_X}
          cy={DIAL_Y}
          r={DIAL_R}
          n={P}
          hand={counting ? p.value : null}
          skipZero
          glow={p.shared !== null && !spying}
          mark={spying ? CHAOS.A : null}
          label={`The clock of ${P}${counting ? `: the hand is on ${p.value}` : ''}`}
        />
        {counting && (
          <text x={DIAL_X} y={DIAL_Y + DIAL_R + 30} textAnchor="middle" fontFamily="Cinzel" fontSize="14" fill={SOFT_INK}>
            {p.count === 0 ? 'the hand starts on 1' : `multiplied by ${p.factor} ${p.count === 1 ? 'once' : `${p.count} times`}`}
          </text>
        )}
        {/* What the square hears */}
        <g key={p.miss ?? 'square'} className={p.miss ? 'cell-miss' : undefined}>
          <text x={PANEL_X} y={122} fontFamily="Cinzel" fontSize="13" fill={SOFT_INK}>
            heard in the square
          </text>
          <Row y={152} who="You shout" says={p.shouted === null ? '…' : String(p.shouted)} color={BLUE} focus={focused.has('square')} />
          <Row y={186} who="The envoy shouts" says={p.stage === 'key' || spying || p.shared !== null ? String(ENVOY_SHOUT) : '…'} color={BLUE} focus={focused.has('square')} />
          <Row y={220} who="Your secret" says={p.secret === null ? 'not chosen' : `${p.secret} · told to no one`} color={WAX} focus={false} />
          <Row y={254} who="Shared key" says={p.shared === null ? '…' : String(p.shared)} color={GREEN} focus={false} />
        </g>
        {/* Choosing the secret */}
        {p.stage === 'secret' && (
          <g>
            {focused.has('secrets') && <rect x={PANEL_X - 8} y={288} width={PANEL_W + 16} height={112} rx="10" className="focus-place" />}
            <text x={PANEL_X} y={306} fontFamily="Cinzel" fontSize="13" fill={SOFT_INK}>
              choose your secret
            </text>
            {SECRETS.map((a, i) => (
              <BoardButton
                key={a}
                x={PANEL_X + (i % 3) * ((PANEL_W + 10) / 3)}
                y={318 + Math.floor(i / 3) * 46}
                w={(PANEL_W + 10) / 3 - 10}
                label={`Secret ${a}`}
                text={String(a)}
                on={p.secret === a}
                onPress={p.onSecret ? () => p.onSecret!(a) : undefined}
              />
            ))}
          </g>
        )}
        {/* The spy's page */}
        {(spying || p.spyFound) && (
          <g>
            {focused.has('spy') && <rect x={PANEL_X - 8} y={296} width={PANEL_W + 16} height={250} rx="10" className="focus-place" />}
            <text x={PANEL_X} y={318} fontFamily="Cinzel" fontSize="13" fill={SOFT_INK}>
              overheard from two Chaos envoys
            </text>
            <Row y={348} who="First shouts" says={String(CHAOS.A)} color={WAX} focus={false} />
            <Row y={382} who="Second shouts" says={String(CHAOS.B)} color={WAX} focus={false} />
            <Row y={416} who="First’s secret" says={p.spyFound ? String(CHAOS_SECRET) : '?'} color={p.spyFound ? GREEN : SOFT_INK} focus={false} />
            <Row y={450} who="Their key" says={p.spyFound ? `${CHAOS.B}${sup(CHAOS_SECRET)} = ${CHAOS_KEY}` : '?'} color={p.spyFound ? GREEN : SOFT_INK} focus={false} />
            <text x={PANEL_X} y={492} fontFamily="Cinzel" fontWeight="700" fontSize="16" letterSpacing="2" fill={p.spyFound ? GREEN : INK}>
              {p.spyFound ? CHAOS_TEXT : CHAOS_CIPHER}
            </text>
            <text x={PANEL_X} y={516} fontFamily="Cinzel" fontSize="12" fill={SOFT_INK}>
              {p.spyFound ? `each letter moved back ${CHAOS_KEY} places` : 'their letter, each letter moved on by the key'}
            </text>
          </g>
        )}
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
  const [stage, setStage] = useState<Stage>('secret');
  const [secret, setSecret] = useState<number | null>(null);
  const [value, setValue] = useState(1);
  const [count, setCount] = useState(0);
  const [shouted, setShouted] = useState<number | null>(null);
  const [key, setKey] = useState<number | null>(null);
  const [spyFound, setSpyFound] = useState(false);
  const [slips, setSlips] = useState(0);
  const live = api.active && !api.done;
  const factor = stage === 'key' ? ENVOY_SHOUT : G;

  useEffect(() => {
    if (api.phase === 'experiment' && live && stage === 'secret') {
      api.setFeedback({
        tone: 'info',
        at: 'start',
        title: 'Choose a secret',
        body: 'Pick one of the numbers on the board and tell no one. Then you will raise 2 to that power on the clock of 11, and shout only the result.',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const slip = (at: string, title: string, body: string) => {
    api.attempt();
    setSlips((s) => s + 1);
    api.setFeedback({ tone: 'warn', at, title, body });
  };

  const restart = () => {
    setValue(1);
    setCount(0);
  };

  const choose = (a: number) => {
    if (!live || stage !== 'secret') return;
    setSecret(a);
    setStage('shout');
    restart();
    api.setFeedback({ tone: 'info', at: 'clock', title: `Your secret is ${a}`, body: `Multiply by 2 exactly ${a} times, starting from 1, to reach 2${sup(a)}. Then shout where the hand stands.` });
  };

  const multiply = () => {
    if (!live || stage === 'secret') return;
    if (count >= P - 1) {
      slip('clock', 'Round the clock', `After ${P - 1} multiplications by ${factor} the hand is back where it started. Start again.`);
      return;
    }
    setValue(mod(value * factor, P));
    setCount(count + 1);
    api.setFeedback(null);
  };

  const commit = () => {
    if (!live || secret === null) return;
    if (stage === 'shout') {
      if (count !== secret) {
        slip('clock', `${count} is not your secret`, `You have made ${count} ${count === 1 ? 'multiplication' : 'multiplications'} by 2, but your secret is ${secret}. The number to shout is 2${sup(secret)}.`);
        return;
      }
      setShouted(value);
      setStage('key');
      restart();
      api.setFeedback({
        tone: 'success',
        at: 'square',
        title: `You shout ${value}, and the envoy shouts ${ENVOY_SHOUT}`,
        body: `Now raise the envoy’s number to your own secret: start again from 1 and multiply by ${ENVOY_SHOUT}, ${secret} times. The envoy does the same with your ${value} and its own secret.`,
      });
      return;
    }
    if (stage === 'key') {
      if (count !== secret) {
        slip('clock', `${count} is not your secret`, `You have made ${count} ${count === 1 ? 'multiplication' : 'multiplications'} by ${ENVOY_SHOUT}. The key is ${ENVOY_SHOUT}${sup(secret)}: multiply ${secret} times.`);
        return;
      }
      setKey(value);
      setStage('spy');
      restart();
      api.setFeedback({
        tone: 'success',
        at: 'keyrow',
        title: `Both of you hold ${value}`,
        body: `The envoy computed ${shouted}${sup(ENVOY_SECRET)} = ${value} too, yet ${value} was never shouted. Now turn spy: two Chaos envoys shouted ${CHAOS.A} and ${CHAOS.B} on this clock. Multiply by 2 until the hand reaches ${CHAOS.A}: the count is the first one’s secret.`,
      });
      return;
    }
    if (value !== CHAOS.A) {
      slip('clock', `The hand is on ${value}`, `2${sup(count)} = ${value}, not ${CHAOS.A}. Keep multiplying by 2 until the hand reaches ${CHAOS.A}.`);
      return;
    }
    setSpyFound(true);
    if (!slips) api.addBonus({ id: 'no-slips', label: 'Bonus: the whole handshake without a slip', knowledge: 12 });
    api.complete({});
    api.setFeedback({
      tone: 'success',
      at: 'keyrow',
      title: `Their secret is ${CHAOS_SECRET}`,
      body: `2${sup(CHAOS_SECRET)} = ${CHAOS.A}, so their key is ${CHAOS.B}${sup(CHAOS_SECRET)} = ${CHAOS_KEY}, and their letter reads: ${CHAOS_TEXT}. On a clock of 11 there were only ten powers to try. The Envoys’ Gate is restored.`,
    });
  };

  // Keyboard: × multiplies (X or Space), Enter commits, R starts again.
  useEffect(() => {
    if (!live || stage === 'secret') return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.target instanceof HTMLInputElement || ev.metaKey || ev.ctrlKey) return;
      const k = ev.key.toLowerCase();
      if (k === 'x') multiply();
      else if (k === 'enter') commit();
      else if (k === 'r') restart();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const finished = api.phase === 'discover';
  const show = finished
    ? { stage: 'spy' as Stage, secret: secret ?? 4, value: CHAOS.A, count: CHAOS_SECRET, shouted: powMod(G, secret ?? 4, P), shared: keyFor(secret ?? 4), spyFound: true }
    : { stage, secret, value, count, shouted, shared: key, spyFound };
  const commitLabel = stage === 'shout' ? `Shout ${value}` : stage === 'key' ? `The key is ${value}` : `Stop here: the secret is ${count}`;

  return (
    <>
      <HandshakeBoard {...show} factor={finished ? G : factor} miss={slips ? `s${slips}` : null} lit={finished || api.done} onSecret={live && stage === 'secret' ? choose : undefined} />
      {api.phase === 'experiment' && (
        <div className="board-status forest-panel seal-bar">
          {live && stage !== 'secret' ? (
            <>
              <button className="btn small ghost" onClick={multiply} aria-keyshortcuts="X">
                × {factor}
              </button>
              <button className="btn small ghost" onClick={restart} disabled={count === 0} aria-keyshortcuts="R">
                Start again from 1
              </button>
              <button className="btn small ghost" onClick={commit} aria-keyshortcuts="Enter">
                {commitLabel}
              </button>
            </>
          ) : (
            <span>{api.done ? 'The gate stands open' : live ? 'Choose your secret on the board' : 'Watch the square'}</span>
          )}
        </div>
      )}
      <SidePanel
        api={api}
        levelId="a3-handshake"
        question="The spy multiplies the two numbers it heard, 2ᵃ and 2ᵇ. What does it get?"
        options={[
          { id: 'key', text: 'The key, 2ᵃᵇ' },
          { id: 'sum', text: '2ᵃ⁺ᵇ, which is not the key' },
          { id: 'one', text: 'Always 1' },
        ]}
        answer="sum"
        explain={
          <>
            Multiplying adds exponents: 2ᵃ × 2ᵇ = 2<sup>a + b</sup>. The key is 2<sup>a × b</sup>, and getting there needs one of the secrets. That is why the envoys can shout in the open.
          </>
        }
        replay="You have opened the gate before. Try the whole handshake without a slip."
      />
    </>
  );
}

const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
const sup = (k: number) => String(k).replace(/\d/g, (d) => SUP[Number(d)]);

/* ------------------------------------------------------------------ */
/* The challenge                                                        */
/* ------------------------------------------------------------------ */

export const handshake: LevelConfig = {
  id: 'a3-handshake',
  story: [
    {
      text: 'An envoy has come to Arcanum to agree on a secret key with you. But the Chaos has spies on every roof: whatever is said in the square, it hears.',
      at: 'square',
      focus: { vertices: ['square'] },
    },
    {
      text: 'The keepers’ answer is an old trick. Everyone knows the clock of 11 and the base 2. Each side keeps a secret number and shouts only 2 raised to it.',
      at: 'clock',
      focus: { vertices: ['clock'] },
    },
    {
      text: 'From what the other shouts, each side can build the same key. The spy hears every number and still cannot, unless it is willing to search.',
      at: 'keep',
      focus: { vertices: ['keep'] },
    },
  ],
  objective: 'Choose a secret, shout 2 to its power on the clock of 11, and raise the envoy’s answer to your secret to build the shared key. Then find a Chaos envoy’s secret from what it shouted.',
  predict: {
    kind: 'count',
    prompt: 'On a clock of 11, start at 1 and keep multiplying by 2: 2, 4, 8, 5, … How many different values does the hand visit before it is back on 1, counting 1 itself?',
    max: 12,
    unit: ['value', 'values'],
    token: 'candle',
    correct: (k) => k === PREDICTED,
    explain: (
      <>
        <b>Ten:</b> 2, 4, 8, 5, 10, 9, 7, 3, 6, 1. The powers of 2 reach every non-zero mark, so 2 is a <b>generator</b>. Every shouted number comes from exactly one secret between 1 and 10, and the spy may have to try them all.
      </>
    ),
  },
  hints: [
    'Multiply by 2 as many times as your secret, starting from 1. The count shows under the clock.',
    'For the key, start from 1 again and multiply by the number the envoy shouted, again as many times as your secret. For the spy, multiply by 2 until the hand reaches the Chaos envoy’s number.',
    'With secret a, you shout 2ᵃ and the key is 8ᵃ. The powers of 2 run 2, 4, 8, 5, 10, 9, 7: the Chaos envoy’s secret is 7, and its key is 9⁷ = 4.',
  ],
  exam: {
    prompt: 'Envoys on a clock of 13 use the base 3. Its powers run 3, 9, 1, 3, 9, 1, … What is wrong with their handshake?',
    options: [
      { id: 'fine', text: 'Nothing: 13 is prime, so the key is safe' },
      { id: 'three', text: 'The key can only be 1, 3 or 9, so a spy tries three keys' },
      { id: 'differ', text: 'The two envoys will end with different keys' },
    ],
    correct: 'three',
    explain: (
      <>
        Both envoys still agree, since (3ᵃ)ᵇ = (3ᵇ)ᵃ. But 3 has order 3, so every key is one of <b>three values</b>, and the spy simply tries them all. A handshake needs a base whose powers reach every value: a generator.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'A secret agreed in public',
    steps: [
      {
        text: (
          <>
            <b>Diffie–Hellman</b>: publicly choose a prime p and a generator g. One side picks a secret a and shouts A = gᵃ; the other picks b and shouts B = gᵇ. Then Bᵃ = (gᵇ)ᵃ = gᵃᵇ = (gᵃ)ᵇ = Aᵇ: both hold the same key.
          </>
        ),
        focus: { vertices: ['square'] },
      },
      {
        text: (
          <>
            The spy hears p, g, A and B. To get the key it needs a or b: the <b>discrete logarithm</b> of A, the power of g that lands on A. Multiplying the shouts only gives gᵃ⁺ᵇ.
          </>
        ),
        focus: { vertices: ['spy'] },
      },
      {
        text: <>On a clock of 11, finding a takes at most ten tries, as you found. On a clock of p it can take p − 1. Computing gᵃ is fast with square-and-multiply, but no fast way is known to go back.</>,
        focus: { vertices: ['clock'] },
      },
      {
        text: <>Real handshakes use primes hundreds of digits long, where searching every power would outlast the stars. The key they agree on then locks the letters that follow.</>,
        focus: { vertices: ['keep'] },
      },
    ],
  }),
};
