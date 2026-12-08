import { useContext, useEffect, useRef, useState } from 'react';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { codeLetter, letterCode } from '../../math/cipher';
import { gcd, mod, powMod } from '../../math/ring';
import { BLUE, Backdrop, BoardButton, CARD, Card, GOLD, GREEN, INK, PHONE_VIEW, SOFT_INK, SidePanel, WAX } from './scenery';

/* ------------------------------------------------------------------ */
/* The seal                                                             */
/* ------------------------------------------------------------------ */

/** The crown's two secret primes, and the open number built from them. */
export const PQ = [5, 11] as const;
export const N = PQ[0] * PQ[1];
export const PHI = (PQ[0] - 1) * (PQ[1] - 1);
/** The choices offered for φ(55), each a tempting mistake but one. */
export const PHI_CHOICES = [54, 50, 44, PHI];
/** The open exponents the crown may try. */
export const E_CHOICES = [2, 3, 4, 5, 6, 7, 8, 9];
export const usable = (e: number) => gcd(e, PHI) === 1;
/** The prediction: how many of 2 … 9 share no factor with 40. */
export const PREDICTED = E_CHOICES.filter(usable).length;
/** The hidden key for an open exponent: the d with e × d leaving 1 on a clock of φ. */
export const hiddenKey = (e: number) => Array.from({ length: PHI }, (_, d) => d).find((d) => d > 0 && mod(e * d, PHI) === 1)!;
/** The letter the crown's allies send, each letter sealed with the crown's open key. */
export const WORD = 'GOLD';
export const sealWord = (e: number) => [...WORD].map((ch) => powMod(letterCode(ch), e, N));

type Stage = 'phi' | 'e' | 'd' | 'unseal';

/* ------------------------------------------------------------------ */
/* The board                                                            */
/* ------------------------------------------------------------------ */

const LEDGER_X = CARD.x + 30;
const LEDGER_W = 250;
const BENCH_X = CARD.x + 310;
const BENCH_W = CARD.w - 340;

interface BoardProps {
  stage: Stage;
  phi: number | null;
  e: number | null;
  d: number;
  dFixed: boolean;
  opened: number;
  tried: number[];
  miss: string | null;
  lit: boolean;
  onPhi?: (v: number) => void;
  onE?: (v: number) => void;
}

function Line({ y, k, v, color = INK, note }: { y: number; k: string; v: string; color?: string; note?: string }) {
  return (
    <g>
      <text x={LEDGER_X} y={y} fontFamily="Cinzel" fontSize="15" fill={SOFT_INK}>
        {k}
      </text>
      <text x={LEDGER_X + LEDGER_W} y={y} textAnchor="end" fontFamily="Cinzel" fontWeight="700" fontSize="19" fill={color}>
        {v}
      </text>
      {note && (
        <text x={LEDGER_X} y={y + 18} fontFamily="Cinzel" fontSize="11" fill={SOFT_INK}>
          {note}
        </text>
      )}
    </g>
  );
}

function SealBoard(p: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const anchors: Record<string, { x: number; y: number; below?: boolean }> = {
    keep: { x: 110, y: 120 },
    card: { x: CARD.x + CARD.w / 2, y: CARD.y + 40 },
    ledger: { x: LEDGER_X + LEDGER_W / 2, y: 130 },
    bench: narrow ? { x: BENCH_X + BENCH_W / 2, y: 130 } : { x: BENCH_X + BENCH_W / 2, y: 268, below: true },
    letters: { x: BENCH_X + BENCH_W / 2, y: 370 },
    start: narrow ? { x: CARD.x + CARD.w / 2, y: CARD.y + 40 } : { x: BENCH_X + BENCH_W / 2, y: 330, below: true },
  };
  const sealed = p.e !== null ? sealWord(p.e) : [];
  const eTimesD = p.e !== null ? p.e * p.d : 0;

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The Seal House">
        <ArtDefs />
        <Backdrop lit={p.lit} focus={focused.has('keep')} />
        <Card title="The Seal House" sub="open to all: n and e · known to the crown alone: p, q and d" focus={focused.has('card')} />
        {/* The crown's ledger */}
        {focused.has('ledger') && <rect x={LEDGER_X - 14} y={116} width={LEDGER_W + 28} height={318} rx="12" className="focus-place" />}
        <rect x={LEDGER_X - 8} y={122} width={LEDGER_W + 16} height={306} rx="8" fill="#fbf3e1" stroke="#cdb88c" />
        <Line y={152} k="secret primes" v={`${PQ[0]} and ${PQ[1]}`} color={WAX} />
        <Line y={190} k="open number n" v={String(N)} color={BLUE} note={`${PQ[0]} × ${PQ[1]}, hung on the door`} />
        <Line y={244} k="φ(n)" v={p.phi === null ? '?' : String(p.phi)} color={WAX} note="how the exponents count round" />
        <Line y={298} k="open exponent e" v={p.e === null ? '?' : String(p.e)} color={BLUE} />
        <Line y={344} k="hidden key d" v={p.dFixed ? String(p.d) : '?'} color={WAX} />
        <g transform={`translate(${LEDGER_X + LEDGER_W / 2} 396)`}>
          <circle r="20" fill={p.dFixed ? WAX : '#b9ab98'} stroke="#6e2f27" strokeWidth="2" />
          <path d="M-8 -2 l3 -9 l5 6 l5 -6 l3 9Z" fill={p.dFixed ? '#f3d27a' : '#e8dcc6'} />
        </g>
        {/* The bench: what the crown is working on */}
        <g key={p.miss ?? 'bench'} className={p.miss ? 'cell-miss' : undefined}>
          {focused.has('bench') && <rect x={BENCH_X - 12} y={116} width={BENCH_W + 24} height={190} rx="12" className="focus-place" />}
          {p.stage === 'phi' && (
            <g>
              <text x={BENCH_X} y={142} fontFamily="Cinzel" fontSize="14" fill={INK}>
                {`How many of 1, 2, …, ${N} share no factor with ${N}?`}
              </text>
              {PHI_CHOICES.map((v, i) => (
                <BoardButton key={v} x={BENCH_X + i * (BENCH_W / 4)} y={160} w={BENCH_W / 4 - 12} h={56} label={`φ(${N}) = ${v}`} text={String(v)} dim={p.tried.includes(v)} onPress={p.onPhi ? () => p.onPhi!(v) : undefined} />
              ))}
            </g>
          )}
          {p.stage === 'e' && (
            <g>
              <text x={BENCH_X} y={142} fontFamily="Cinzel" fontSize="14" fill={INK}>
                {`Choose e, sharing no factor with ${PHI}.`}
              </text>
              {E_CHOICES.map((v, i) => (
                <BoardButton
                  key={v}
                  x={BENCH_X + (i % 4) * (BENCH_W / 4)}
                  y={158 + Math.floor(i / 4) * 52}
                  w={BENCH_W / 4 - 12}
                  h={44}
                  label={`e = ${v}`}
                  text={String(v)}
                  dim={p.tried.includes(v)}
                  onPress={p.onE ? () => p.onE!(v) : undefined}
                />
              ))}
            </g>
          )}
          {(p.stage === 'd' || p.stage === 'unseal') && p.e !== null && (
            <g>
              <text x={BENCH_X} y={142} fontFamily="Cinzel" fontSize="14" fill={INK}>
                {`Find d with ${p.e} × d leaving 1 on a clock of ${PHI}.`}
              </text>
              <text x={BENCH_X + BENCH_W / 2} y={210} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="34" fill={p.dFixed ? GREEN : INK}>
                {`${p.e} × ${p.d} = ${eTimesD}`}
              </text>
              <text x={BENCH_X + BENCH_W / 2} y={246} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="20" fill={mod(eTimesD, PHI) === 1 ? GREEN : BLUE}>
                {`which leaves ${mod(eTimesD, PHI)} on a clock of ${PHI}`}
              </text>
            </g>
          )}
        </g>
        {/* The letters sent to the crown */}
        {p.e !== null && (p.stage === 'd' || p.stage === 'unseal') && (
          <g>
            {focused.has('letters') && <rect x={BENCH_X - 12} y={318} width={BENCH_W + 24} height={260} rx="12" className="focus-place" />}
            <text x={BENCH_X} y={340} fontFamily="Cinzel" fontSize="14" fill={INK}>
              {`A letter for the crown, sealed with n = ${N} and e = ${p.e}`}
            </text>
            {sealed.map((c, i) => {
              const x = BENCH_X + i * (BENCH_W / 4);
              const w = BENCH_W / 4 - 14;
              const open = i < p.opened;
              const m = open ? powMod(c, p.d, N) : null;
              return (
                <g key={i} aria-label={open ? `Sealed ${c}, opened to ${m}, the letter ${codeLetter(m!)}` : `Sealed ${c}`}>
                  <rect x={x} y={360} width={w} height={190} rx="8" fill={open ? '#fbf3e1' : '#efe2c2'} stroke={open ? GOLD : '#b9a57c'} strokeWidth={open ? 2.5 : 1.5} />
                  <circle cx={x + w / 2} cy={398} r="20" fill={open ? '#d9b8a8' : WAX} />
                  <text x={x + w / 2} y={405} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="17" fill="#fbf3e1">
                    {c}
                  </text>
                  <text x={x + w / 2} y={448} textAnchor="middle" fontFamily="Cinzel" fontSize="12" fill={SOFT_INK}>
                    {open ? `${c}${sup(p.d)} = ${m}` : 'sealed'}
                  </text>
                  <text x={x + w / 2} y={512} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="40" fill={open ? GREEN : '#cdb88c'}>
                    {open ? codeLetter(m!) : '?'}
                  </text>
                </g>
              );
            })}
            <text x={BENCH_X} y={572} fontFamily="Cinzel" fontSize="11" fill={SOFT_INK}>
              A = 1, B = 2, … Z = 26
            </text>
          </g>
        )}
        <rect x="-500" y="-300" width="2000" height="1240" fill="url(#vignette)" pointerEvents="none" />
      </svg>
      <BoardNote svgRef={svgRef} anchors={anchors} />
    </>
  );
}

const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
const sup = (k: number) => String(k).replace(/\d/g, (d) => SUP[Number(d)]);

/* ------------------------------------------------------------------ */
/* The experiment                                                       */
/* ------------------------------------------------------------------ */

function Experiment({ api }: { api: ExperimentApi }) {
  const [stage, setStage] = useState<Stage>('phi');
  const [phi, setPhi] = useState<number | null>(null);
  const [e, setE] = useState<number | null>(null);
  const [d, setD] = useState(1);
  const [opened, setOpened] = useState(0);
  const [tried, setTried] = useState<number[]>([]);
  const [slips, setSlips] = useState(0);
  const live = api.active && !api.done;

  useEffect(() => {
    if (api.phase === 'experiment' && live && stage === 'phi') {
      api.setFeedback({
        tone: 'info',
        at: 'start',
        title: 'First, count round',
        body: `The crown’s secret primes are 5 and 11, so the open number is 55. Exponents on a clock of 55 count round φ(55): how many of 1 to 55 share no factor with 55.`,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const slip = (at: string, title: string, body: string) => {
    api.attempt();
    setSlips((s) => s + 1);
    api.setFeedback({ tone: 'warn', at, title, body });
  };

  const choosePhi = (v: number) => {
    if (!live || stage !== 'phi') return;
    if (v !== PHI) {
      setTried((t) => [...t, v]);
      const why =
        v === N - 1
          ? `${v} = ${N} − 1 would be right if ${N} were prime. But ${N} = 5 × 11: the multiples of 5 and of 11 share a factor with it.`
          : v === 50
            ? `That removes the five multiples of 11, but the eleven multiples of 5 share a factor with ${N} too.`
            : `That removes the eleven multiples of 5, but the five multiples of 11 share a factor with ${N} too, and 55 itself was counted twice.`;
      slip('bench', `Not ${v}`, why);
      return;
    }
    setPhi(v);
    setTried([]);
    setStage('e');
    api.setFeedback({
      tone: 'success',
      at: 'ledger',
      title: `φ(55) = 40`,
      body: 'Of 1 to 55, 11 are multiples of 5 and 5 are multiples of 11, with 55 in both: 55 − 11 − 5 + 1 = 40, which is (5 − 1)(11 − 1). Now choose the open exponent e.',
    });
  };

  const chooseE = (v: number) => {
    if (!live || stage !== 'e') return;
    if (!usable(v)) {
      setTried((t) => [...t, v]);
      const g = gcd(v, PHI);
      slip('bench', `${v} and 40 share the factor ${g}`, `No d can undo ${v}: every multiple of ${v} shares the factor ${g} with 40, so none can leave 1 on a clock of 40. Different letters would seal to the same number.`);
      return;
    }
    setE(v);
    setTried([]);
    setD(1);
    setStage('d');
    api.setFeedback({ tone: 'success', at: 'bench', title: `e = ${v}`, body: `${v} shares no factor with 40, so a hidden key exists. Step d until ${v} × d leaves 1 on a clock of 40.` });
  };

  const stepD = (k: number) => {
    if (!live || stage !== 'd') return;
    setD((x) => Math.min(PHI - 1, Math.max(1, x + k)));
    api.setFeedback(null);
  };

  const fixD = () => {
    if (!live || stage !== 'd' || e === null) return;
    if (mod(e * d, PHI) !== 1) {
      slip('bench', `${e} × ${d} leaves ${mod(e * d, PHI)}`, `The hidden key must undo e in the exponent: ${e} × d has to leave 1 on a clock of 40. Keep stepping.`);
      return;
    }
    setStage('unseal');
    api.setFeedback({
      tone: 'success',
      at: 'letters',
      title: `d = ${d}`,
      body: `${e} × ${d} = ${e * d} = 1 + ${Math.floor((e * d) / PHI)} × 40. Now open the letter: raise each sealed number to ${d} on a clock of 55.`,
    });
  };

  const unseal = () => {
    if (!live || stage !== 'unseal' || e === null) return;
    const next = opened + 1;
    setOpened(next);
    if (next < WORD.length) {
      api.setFeedback(null);
      return;
    }
    if (!slips) api.addBonus({ id: 'no-slips', label: 'Bonus: the seal forged without a slip', knowledge: 12 });
    api.complete({});
    api.setFeedback({
      tone: 'success',
      at: 'letters',
      title: WORD,
      body: `Every letter comes back: sealing raised it to ${e}, opening raised it to ${d}, and ${e} × ${d} leaves 1 round 40. Anyone could seal with 55 and ${e}; only the crown, knowing 5 and 11, could find ${d}. The Seal House is restored.`,
    });
  };

  // Keyboard: arrows step d, Enter fixes it or opens the next letter.
  useEffect(() => {
    if (!live || (stage !== 'd' && stage !== 'unseal')) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.target instanceof HTMLInputElement || ev.metaKey || ev.ctrlKey) return;
      if (stage === 'd' && ev.key === 'ArrowUp') stepD(1);
      else if (stage === 'd' && ev.key === 'ArrowDown') stepD(-1);
      else if (ev.key === 'Enter') (stage === 'd' ? fixD : unseal)();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const finished = api.phase === 'discover';
  const fe = e ?? 3;
  const show = finished ? { stage: 'unseal' as Stage, phi: PHI, e: fe, d: hiddenKey(fe), dFixed: true, opened: WORD.length, tried: [] } : { stage, phi, e, d, dFixed: stage === 'unseal', opened, tried };

  return (
    <>
      <SealBoard {...show} miss={slips ? `s${slips}` : null} lit={finished || api.done} onPhi={live && stage === 'phi' ? choosePhi : undefined} onE={live && stage === 'e' ? chooseE : undefined} />
      {api.phase === 'experiment' && (
        <div className="board-status forest-panel seal-bar">
          {live && stage === 'd' ? (
            <>
              <button className="btn small ghost" onClick={() => stepD(-1)} disabled={d <= 1} aria-keyshortcuts="ArrowDown">
                d − 1
              </button>
              <button className="btn small ghost" onClick={() => stepD(1)} disabled={d >= PHI - 1} aria-keyshortcuts="ArrowUp">
                d + 1
              </button>
              <button className="btn small ghost" onClick={() => stepD(10)} disabled={d >= PHI - 1}>
                d + 10
              </button>
              <button className="btn small ghost" onClick={fixD} aria-keyshortcuts="Enter">
                Keep d = {d}
              </button>
            </>
          ) : live && stage === 'unseal' ? (
            <button className="btn small ghost" onClick={unseal} aria-keyshortcuts="Enter">
              Open letter {opened + 1} of {WORD.length}
            </button>
          ) : (
            <span>{api.done ? 'The seal holds' : live ? 'Choose on the board' : 'Watch the Seal House'}</span>
          )}
        </div>
      )}
      <SidePanel
        api={api}
        levelId="a4-seal"
        question="A Chaos spy learns that 55 = 5 × 11. What can it do now?"
        options={[
          { id: 'nothing', text: 'Nothing: d is still hidden' },
          { id: 'all', text: 'Work out φ = 40 and d, and read every letter' },
          { id: 'some', text: 'Read only the letters that share a factor with 55' },
        ]}
        answer="all"
        explain={
          <>
            With p and q, φ(n) = (p − 1)(q − 1) follows at once, and d is the inverse of e on that clock. The seal is only as strong as <b>factoring n</b> is hard: real seals use primes hundreds of digits long.
          </>
        }
        replay="You have forged the seal before. Try a different open exponent, or forge it without a slip."
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The challenge                                                        */
/* ------------------------------------------------------------------ */

export const seal: LevelConfig = {
  id: 'a4-seal',
  story: [
    {
      text: 'The kingdom’s allies must write to the crown, but every road is watched. They need a seal anyone can close, and only the crown can open.',
      at: 'keep',
      focus: { vertices: ['keep'] },
    },
    {
      text: 'The keepers’ seal is built from two secret primes. Their product, the open number, is hung on the Seal House door with an open exponent e, for anyone to use.',
      at: 'ledger',
      focus: { vertices: ['ledger'] },
    },
    {
      text: 'Sealing raises a letter’s number to e. Opening raises it to a hidden key d. Only someone who knows the two primes can find d.',
      at: 'bench',
      focus: { vertices: ['bench'] },
    },
  ],
  objective: 'Count φ(55), choose an open exponent e that has a hidden key, find that key d, and open the letter sent to the crown.',
  predict: {
    kind: 'count',
    prompt: 'With 55 = 5 × 11, exponents count round φ(55) = 40. Of the open exponents 2, 3, 4, 5, 6, 7, 8 and 9, how many share no factor with 40?',
    max: 8,
    unit: ['exponent', 'exponents'],
    token: 'candle',
    correct: (k) => k === PREDICTED,
    explain: (
      <>
        <b>Three:</b> 3, 7 and 9. 40 = 2 × 2 × 2 × 5, so every even number and 5 share a factor with it. Only those three have a hidden key d.
      </>
    ),
  },
  hints: [
    'φ(n) counts the numbers from 1 to n that share no factor with n. For n = p × q it is (p − 1) × (q − 1).',
    'e must share no factor with 40, so it must be odd and not 5. Then step d until e × d leaves 1 on a clock of 40.',
    'φ(55) = 40. With e = 3 the hidden key is d = 27; with e = 7 it is 23; with e = 9 it is 9.',
  ],
  exam: {
    prompt: 'A smaller seal uses the primes 3 and 11, so n = 33, and the open exponent e = 3. What is the hidden key d?',
    options: [
      { id: '7', text: 'd = 7' },
      { id: '11', text: 'd = 11' },
      { id: '13', text: 'd = 13' },
    ],
    correct: '7',
    explain: (
      <>
        φ(33) = 2 × 10 = 20, and d must make 3 × d leave 1 on a clock of 20. 3 × 7 = 21 = 20 + 1, so <b>d = 7</b>. Inverting 3 on a clock of 33 instead would give 11, the classic mistake.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'A seal anyone can close',
    steps: [
      {
        text: (
          <>
            <b>RSA</b>: choose primes p and q, let n = pq and φ(n) = (p − 1)(q − 1). Pick e sharing no factor with φ(n), and d with e × d ≡ 1 (mod φ(n)). Anyone seals m as mᵉ on a clock of n; the crown opens with cᵈ.
          </>
        ),
        focus: { vertices: ['ledger'] },
      },
      {
        text: (
          <>
            Why it opens: e × d = 1 + k × φ(n), and <b>Euler’s theorem</b> says mᵠ⁽ⁿ⁾ = 1 for m sharing no factor with n. So (mᵉ)ᵈ = m × (mᵠ⁽ⁿ⁾)ᵏ = m. The Chinese Remainder Theorem, read on the clocks of 5 and 11, shows it works for every
            m.
          </>
        ),
        focus: { vertices: ['letters'] },
      },
      {
        text: (
          <>
            d is found by inverting e on a clock of φ(n), and φ(n) needs p and q. Anyone who can <b>factor n</b> can do the same. 55 falls at once; a number of six hundred digits has never been factored.
          </>
        ),
        focus: { vertices: ['bench'] },
      },
      {
        text: <>Arcanum’s secrets now rest on all four pieces: fast powers to seal and open, Fermat’s test to find the primes, the Chinese Remainder Theorem to see why it works, and a handshake to agree on keys.</>,
        focus: { vertices: ['keep'] },
      },
    ],
  }),
};
