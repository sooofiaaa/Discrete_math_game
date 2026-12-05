import { useContext, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { useGame } from '../../game/store';
import { cyclic, powers } from '../../math/group';

/* ------------------------------------------------------------------ */
/* The bells: ℤ₁₂                                                       */
/* ------------------------------------------------------------------ */

const N = 12;
const Z12 = cyclic(N);
const STRIDES = Array.from({ length: N - 1 }, (_, i) => i + 1);
/** The bells a stride rings, in the order it rings them: 0, k, 2k, … until it is back at 0. */
const ringOf = (k: number) => powers(Z12, String(k)).map(Number);
const FULL = STRIDES.filter((k) => ringOf(k).length === N); // 1, 5, 7, 11
/** Finding every full stride in this many rings or fewer earns a bonus. */
const FEW_RINGS = 6;

/* ------------------------------------------------------------------ */
/* Layout                                                               */
/* ------------------------------------------------------------------ */

const CX = 380,
  CY = 320,
  R = 220;
const LX = 720,
  LY = 70,
  ROW = 44;
const bellAt = (i: number) => ({ x: CX + R * Math.sin((i * Math.PI * 2) / N), y: CY - R * Math.cos((i * Math.PI * 2) / N) });
/** On phones: the ring alone, with room above for the top buttons and below for the status bar. */
const PHONE_VIEW = `${CX - 310} ${CY - 360} 620 778`;
const STEP_MS = 320;

const pressable = (label: string, fn: () => void) => ({
  role: 'button',
  tabIndex: 0,
  'aria-label': label,
  onClick: fn,
  onKeyDown: (e: ReactKeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn();
    }
  },
  style: { cursor: 'pointer' },
});

const resultText = (rung: number[]) => (rung.length === N ? 'all 12' : `${rung.length} bells`);

/* ------------------------------------------------------------------ */
/* Drawing                                                              */
/* ------------------------------------------------------------------ */

function Tower() {
  return (
    <g>
      <rect x="-400" y="-300" width="1800" height="1240" fill="#b9a57a" />
      <circle cx={CX} cy={CY} r={R + 62} fill="#9c8760" />
      <circle cx={CX} cy={CY} r={R + 50} fill="#d8c9a3" stroke="#8e7a55" strokeWidth="3" />
      <circle cx={CX} cy={CY} r={R - 70} fill="#e6dbbf" stroke="#c3b18a" strokeWidth="2" />
      {/* beams */}
      {[0, 60, 120].map((a) => (
        <rect key={a} x={CX - R - 40} y={CY - 7} width={2 * R + 80} height="14" fill="#a07b4f" opacity="0.45" transform={`rotate(${a} ${CX} ${CY})`} />
      ))}
      <circle cx={CX} cy={CY} r="34" fill="#6d5538" stroke="#4e3a2a" strokeWidth="3" />
      <circle cx={CX} cy={CY} r="8" fill="#c8a979" />
    </g>
  );
}

function Bell({ i, lit, ringing, focus, onPick }: { i: number; lit: boolean; ringing: boolean; focus: boolean; onPick?: () => void }) {
  const { x, y } = bellAt(i);
  const lx = CX + (R - 58) * Math.sin((i * Math.PI * 2) / N);
  const ly = CY - (R - 58) * Math.cos((i * Math.PI * 2) / N);
  const body = (
    <g transform={`translate(${x} ${y})`} className={ringing ? 'bell-swing' : undefined}>
      {focus && <circle r="38" className="focus-place" />}
      {lit && <circle r="34" fill="url(#gold-glow)" />}
      <path d="M-18 12 Q-18 -16 0 -19 Q18 -16 18 12 L23 19 H-23Z" fill={lit ? '#e2bf78' : '#8a6d4a'} stroke={lit ? '#a3772c' : '#5b4630'} strokeWidth="2" />
      <rect x="-4" y="-26" width="8" height="8" rx="2" fill={lit ? '#a3772c' : '#5b4630'} />
      <circle cy="23" r="4.5" fill={lit ? '#a3772c' : '#5b4630'} />
    </g>
  );
  return (
    <g {...(onPick ? pressable(`Bell ${i}: choose stride ${i}`, onPick) : {})}>
      {body}
      <text x={lx} y={ly + 7} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="20" fill={lit ? '#7a5a1c' : '#5b4630'}>
        {i}
      </text>
    </g>
  );
}

function Path({ seq, upTo, faint = false }: { seq: number[]; upTo: number; faint?: boolean }) {
  const pts = [...seq.slice(0, upTo + 1), ...(upTo >= seq.length ? [0] : [])].map(bellAt);
  if (pts.length < 2) return null;
  return (
    <polyline
      points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
      fill="none"
      stroke={faint ? '#8e7a55' : '#c69b52'}
      strokeWidth={faint ? 2.5 : 4.5}
      strokeLinejoin="round"
      strokeLinecap="round"
      opacity={faint ? 0.5 : 0.9}
      strokeDasharray={faint ? '7 7' : undefined}
    />
  );
}

function Ledger({ results, stride, focused, reveal, onPick }: { results: Record<number, number[]>; stride: number; focused: Set<string>; reveal: boolean; onPick: (k: number) => void }) {
  return (
    <g>
      <rect x={LX - 16} y={LY - 46} width="276" height={STRIDES.length * ROW + 60} rx="8" fill="#efe6d2" stroke="#b6a57c" strokeWidth="2" />
      <text x={LX + 122} y={LY - 18} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="17" fill="#3b3350">
        The Ringer's Ledger
      </text>
      {STRIDES.map((k, i) => {
        const y = LY + i * ROW;
        const r = results[k];
        const full = r?.length === N;
        const on = k === stride;
        return (
          <g key={k} {...pressable(`Stride ${k}${r ? `: rang ${resultText(r)}` : ': not rung yet'}`, () => onPick(k))}>
            {focused.has(`stride:${k}`) && <rect x={LX - 10} y={y - 4} width="264" height={ROW - 2} rx="6" className="focus-place" />}
            <rect x={LX - 6} y={y} width="256" height={ROW - 8} rx="5" fill={on ? 'rgba(198,155,82,.25)' : full ? 'rgba(122,150,90,.18)' : 'rgba(123,111,140,.08)'} stroke={on ? '#c69b52' : 'none'} strokeWidth="2" />
            <text x={LX + 8} y={y + 24} fontFamily="Cinzel" fontWeight="700" fontSize="15" fill="#2c241a">
              Stride {k}
            </text>
            <text x={LX + 236} y={y + 24} textAnchor="end" fontFamily="Cinzel" fontWeight="700" fontSize="15" fill={full ? '#4f6b3a' : r ? '#7b6f8c' : '#a99c80'}>
              {r ? `${resultText(r)}${full ? ' ✓' : ''}` : reveal && FULL.includes(k) ? 'all 12?' : '–'}
            </text>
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
  const [stride, setStride] = useState(1);
  const [results, setResults] = useState<Record<number, number[]>>({});
  const [rings, setRings] = useState(0);
  /** The ringing being shown: the stride and how far along it the ringer is (seq.length = back at 0). */
  const [shown, setShown] = useState<{ k: number; at: number } | null>(null);
  const [ringing, setRinging] = useState(false);
  const [riddle, setRiddle] = useState<string | null>(null);
  const [riddleShown, setRiddleShown] = useState(false);
  const timer = useRef<number>();
  const live = api.active && !api.done;
  const inPlay = api.phase === 'experiment' || api.phase === 'discover';

  // Discover (and the story) can point at a stride: show its whole ringing.
  const focusIds = new Set(focus?.vertices ?? []);
  const focusStride = STRIDES.find((k) => focusIds.has(`stride:${k}`));
  const view = focusStride !== undefined && api.phase === 'discover' ? { k: focusStride, at: ringOf(focusStride).length } : shown;
  const seq = view ? ringOf(view.k) : [];
  const lit = new Set(view ? seq.slice(0, Math.min(view.at + 1, seq.length)) : []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const finish = (k: number, ringsNow: number, before: Record<number, number[]>) => {
    const rung = ringOf(k);
    const next = { ...before, [k]: rung };
    setResults(next);
    setRinging(false);
    const fullFound = FULL.filter((x) => next[x]);
    if (fullFound.length === FULL.length) {
      if (ringsNow <= FEW_RINGS) api.addBonus({ id: 'few', label: `Bonus: found every full stride in ${FEW_RINGS} rings or fewer`, knowledge: 15 });
      api.complete({});
      api.setFeedback({
        tone: 'success',
        at: 'tower',
        title: 'The tower rings the hours again',
        body: (
          <>
            Strides <b>1, 5, 7 and 11</b> ring all twelve bells. Every other stride shares a factor with 12, and returns to bell 0 too soon.
          </>
        ),
      });
      return;
    }
    const same = STRIDES.find((j) => j !== k && before[j] && [...before[j]].sort((a, b) => a - b).join() === [...rung].sort((a, b) => a - b).join());
    if (rung.length === N)
      api.setFeedback({
        tone: 'success',
        at: `stride:${k}`,
        title: `Stride ${k} rings all 12 bells`,
        body: `It reaches every bell before coming back to 0. ${fullFound.length === 1 ? 'That is one full stride.' : `${fullFound.length} full strides so far.`}`,
      });
    else
      api.setFeedback({
        tone: 'warn',
        at: `stride:${k}`,
        title: `Stride ${k} rings only ${rung.length} bell${rung.length === 1 ? '' : 's'}`,
        body: same
          ? `The same bells as stride ${same}: ${[...rung].sort((a, b) => a - b).join(', ')}. Then it is back at 0.`
          : `${rung.join(', ')}, and then it is back at bell 0.`,
      });
  };

  const ring = () => {
    if (!live || ringing) return;
    const k = stride;
    const n = rings + 1;
    setRings(n);
    setRinging(true);
    api.setFeedback(null);
    const len = ringOf(k).length;
    const before = results;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setShown({ k, at: len });
      finish(k, n, before);
      return;
    }
    let at = 0;
    setShown({ k, at });
    const tick = () => {
      at += 1;
      setShown({ k, at });
      if (at < len) timer.current = window.setTimeout(tick, STEP_MS);
      else finish(k, n, before);
    };
    timer.current = window.setTimeout(tick, STEP_MS);
  };

  const choose = (k: number) => {
    if (!live || ringing) return;
    setStride(k);
    if (shown && shown.k !== k) setShown(null);
  };

  // Keyboard: ← and → change the stride, R rings.
  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      const t = e.target as HTMLElement;
      if (t?.getAttribute?.('role') === 'radio') return;
      if (e.key === 'ArrowRight') choose(stride === N - 1 ? 1 : stride + 1);
      else if (e.key === 'ArrowLeft') choose(stride === 1 ? N - 1 : stride - 1);
      else if (e.key.toLowerCase() === 'r') ring();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    if (api.phase === 'experiment' && live && rings === 0)
      api.setFeedback({
        tone: 'info',
        at: 'tower',
        title: 'Choose a stride and ring',
        body: 'Pick a stride in the ledger, or press a bell to stride that far. The ringer starts at bell 0 and rings every bell it lands on.',
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const anchors: Record<string, { x: number; y: number }> = { tower: { x: CX, y: CY - 60 } };
  STRIDES.forEach((k, i) => (anchors[`stride:${k}`] = narrow ? { x: CX, y: CY - 60 } : { x: LX + 122, y: LY + i * ROW + 30 }));
  for (let i = 0; i < N; i++) anchors[`b${i}`] = bellAt(i);

  const tested = Object.keys(results).length;
  const fullCount = FULL.filter((k) => results[k]).length;

  const ledgerList = (
    <ul className="ledger-list" aria-label="The Ringer's Ledger">
      {STRIDES.map((k) => (
        <li key={k} className={k === stride ? 'on' : undefined}>
          <button className="text-btn" onClick={() => choose(k)} disabled={!live || ringing}>
            Stride {k}
          </button>
          <span>{results[k] ? `${resultText(results[k])}${results[k].length === N ? ' ✓' : ''}` : '–'}</span>
        </li>
      ))}
    </ul>
  );

  const tenFull = '1, 3, 7, 9';
  const side = api.side
    ? createPortal(
        <div>
          {narrow && inPlay && (
            <section className="scholar">
              <h3>The Ringer's Ledger</h3>
              {ledgerList}
            </section>
          )}
          {api.done && (
            <section className="scholar">
              <h3>Optional: the ringer's riddle</h3>
              <p className="lead">A smaller tower has 10 bells. Which strides ring every one of them?</p>
              {!riddleShown && (
                <>
                  {['1, 2, 5', tenFull, '1, 9'].map((o) => (
                    <button key={o} className={`choice ${riddle === o ? 'sel' : ''}`} onClick={() => setRiddle(o)}>
                      Strides {o}
                    </button>
                  ))}
                  <button
                    className="btn small ghost"
                    style={{ marginTop: 10 }}
                    disabled={!riddle}
                    onClick={() => {
                      setRiddleShown(true);
                      if (riddle === tenFull) api.addBonus({ id: 'riddle', label: "Bonus: solved the ringer's riddle", knowledge: 10 });
                    }}
                  >
                    Answer the riddle
                  </button>
                </>
              )}
              {riddleShown && (
                <p>
                  <b>{riddle === tenFull ? 'The ringer nods.' : 'Not quite.'}</b> Strides <b>{tenFull}</b>: the numbers below 10 that share no factor with 10. Stride 2 rings only the even bells, and stride 5 only bells 0 and 5.
                </p>
              )}
            </section>
          )}
          {state.levels['s3-bells'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have rung the tower before. Try to find every full stride in just {FEW_RINGS} rings.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The bell tower, seen from above">
        <ArtDefs />
        <Tower />
        {focusIds.has('tower') && <circle cx={CX} cy={CY} r={R + 56} className="focus-place" />}
        {view && <Path seq={seq} upTo={view.at} />}
        {Array.from({ length: N }, (_, i) => (
          <Bell
            key={i}
            i={i}
            lit={lit.has(i)}
            ringing={ringing && view?.at !== undefined && seq[Math.min(view.at, seq.length - 1)] === i && view.at < seq.length}
            focus={focusIds.has(`b${i}`)}
            onPick={inPlay && live && i > 0 ? () => choose(i) : undefined}
          />
        ))}
        {inPlay && !narrow && <Ledger results={results} stride={view?.k ?? stride} focused={focusIds} reveal={api.revealed && !api.done} onPick={choose} />}
        <rect x="-500" y="-300" width="2000" height="1240" fill="url(#vignette)" pointerEvents="none" />
      </svg>
      <BoardNote svgRef={svgRef} anchors={anchors} />
      {inPlay && (
        <div className="board-status forest-panel seal-bar">
          <button className="text-btn" style={{ fontSize: '1.4rem', padding: '0 6px' }} aria-label="Smaller stride" aria-keyshortcuts="ArrowLeft" onClick={() => choose(stride === 1 ? N - 1 : stride - 1)} disabled={!live || ringing}>
            ‹
          </button>
          <span>
            Stride <b>{stride}</b>
          </span>
          <button className="text-btn" style={{ fontSize: '1.4rem', padding: '0 6px' }} aria-label="Larger stride" aria-keyshortcuts="ArrowRight" onClick={() => choose(stride === N - 1 ? 1 : stride + 1)} disabled={!live || ringing}>
            ›
          </button>
          <button className="btn small ghost" onClick={ring} disabled={!live || ringing} aria-keyshortcuts="R">
            Ring
          </button>
          <span>
            <span className="wide-only">Tested </span>
            <b>{tested}</b> / 11<span className="phone-only"> tested</span>
          </span>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {ringing ? '' : `Stride ${stride} chosen. ${tested} of 11 strides tested, ${fullCount} ring every bell.`}
      </p>
      {side}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The challenge                                                       */
/* ------------------------------------------------------------------ */

const ALL_BELLS = Array.from({ length: N }, (_, i) => `b${i}`);

export const bells: LevelConfig = {
  id: 's3-bells',
  story: [
    {
      text: 'The Bell Tower rang the hours of Symmetria: twelve bells in a ring, numbered like the face of a clock.',
      at: 'tower',
      focus: { vertices: ['tower'] },
    },
    {
      text: 'The ringer starts at bell 0 and walks round the ring with a fixed stride, ringing each bell landed on, until back at bell 0.',
      at: 'b0',
      focus: { vertices: ['b0'] },
    },
    {
      text: 'Since the Chaos, the tower rings only scraps of the hours. Find every stride that rings all twelve bells, and the tower will sing again.',
      at: 'tower',
      focus: { vertices: ['tower'] },
    },
  ],
  objective: 'Find every stride that rings all twelve bells before coming back to bell 0.',
  predict: {
    kind: 'count',
    prompt: 'Of the strides 1 to 11, how many ring all twelve bells?',
    max: 11,
    unit: ['stride', 'strides'],
    token: 'candle',
    correct: (n) => n === 4,
    explain: (
      <>
        <b>Four</b>: 1, 5, 7 and 11, the strides that share no factor with 12.
      </>
    ),
  },
  hints: [
    'Stride 1 rings every bell. Try others and watch which bells they miss.',
    'A stride that shares a factor with 12, like 2, 3, 4 or 6, or 8, 9 and 10, keeps landing on the same few bells.',
    'The full strides are 1, 5, 7 and 11.',
  ],
  exam: {
    prompt: 'A tower has 8 bells, numbered 0 to 7. Which strides ring all of them?',
    options: [
      { id: 'odd', text: '1, 3, 5 and 7' },
      { id: 'ends', text: 'Only 1 and 7' },
      { id: 'powers', text: '1, 2 and 4' },
    ],
    correct: 'odd',
    explain: (
      <>
        A stride rings every bell exactly when it shares no factor with 8. The odd strides 1, 3, 5, 7 do; the even ones never leave the even bells.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'Cyclic groups and their generators',
    steps: [
      {
        text: (
          <>
            The bells are the hours of a 12-hour clock, and a stride adds hours: this is the group <b>ℤ₁₂</b>. Stride 1 walks through every element one by one, so the whole group is built from a single element. A group like this is <b>cyclic</b>.
          </>
        ),
        focus: { vertices: ['stride:1', ...ALL_BELLS] },
      },
      {
        text: (
          <>
            Stride 5 reaches every bell too, in a different order: 0, 5, 10, 3, 8, … An element whose multiples fill the whole group is a <b>generator</b>. ℤ₁₂ has four: <b>1, 5, 7 and 11</b>.
          </>
        ),
        focus: { vertices: ['stride:5'] },
      },
      {
        text: (
          <>
            Stride 4 rings only 0, 4 and 8. Its <b>order</b> is 3: three strides bring it back to 0. Those three bells form a smaller group inside ℤ₁₂, a <b>subgroup</b>.
          </>
        ),
        focus: { vertices: ['stride:4', 'b0', 'b4', 'b8'] },
      },
      {
        text: (
          <>
            Why these four? A stride k rings 12 ÷ gcd(k, 12) bells. It reaches all twelve exactly when k and 12 share no factor: when they are <b>coprime</b>.
          </>
        ),
        focus: { vertices: ['stride:6', 'b0', 'b6'] },
      },
    ],
  }),
};
