import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArtDefs, shade } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { useGame } from '../../game/store';
import { gcd, inverseOf, isDomain, mod, mul } from '../../math/ring';
import { pressable } from '../pressable';

/* ------------------------------------------------------------------ */
/* The realms the crystals hold                                        */
/* ------------------------------------------------------------------ */

export interface Element {
  label: string;
  /** What undoes it by adding, or null if nothing in the realm does. */
  neg: string | null;
  /** What undoes it by multiplying, or null if nothing does (always null for 0). */
  inv: string | null;
}

export interface Realm {
  id: string;
  symbol: string;
  name: string;
  blurb: string;
  field: boolean;
  /** The elements the player can test: a sample for the infinite realms, all of them for the finite ones. */
  elements: Element[];
  /** Why a broken element breaks the realm. */
  why: (e: Element) => string;
}

const clock = (n: number): Element[] =>
  Array.from({ length: n }, (_, x) => {
    const k = inverseOf(x, n);
    return { label: String(x), neg: String(mod(-x, n)), inv: x === 0 || k === null ? null : String(k) };
  });

const clockWhy = (n: number) => (e: Element) => {
  const x = Number(e.label);
  const partner = Array.from({ length: n - 1 }, (_, i) => i + 1).find((b) => mul(x, b, n) === 0)!;
  return `${x} × ? = 1 has no answer on ${n} marks: ${x} shares the factor ${gcd(x, n)} with ${n}, and ${x} × ${partner} = ${x * partner} leaves 0. A zero divisor never has an inverse.`;
};

export const REALMS: Realm[] = [
  {
    id: 'N',
    symbol: 'ℕ',
    name: 'The counting numbers',
    blurb: '0, 1, 2, 3, … with ordinary adding and multiplying',
    field: false,
    elements: [
      { label: '0', neg: '0', inv: null },
      { label: '1', neg: null, inv: '1' },
      { label: '2', neg: null, inv: null },
      { label: '3', neg: null, inv: null },
      { label: '5', neg: null, inv: null },
    ],
    why: (e) => `${e.label} + ? = 0 has no answer among the counting numbers: there is no −${e.label}. Adding cannot be undone.`,
  },
  {
    id: 'Z',
    symbol: 'ℤ',
    name: 'The integers',
    blurb: '…, −2, −1, 0, 1, 2, … whole numbers, negatives too',
    field: false,
    elements: [
      { label: '−3', neg: '3', inv: null },
      { label: '−1', neg: '1', inv: '−1' },
      { label: '0', neg: '0', inv: null },
      { label: '1', neg: '−1', inv: '1' },
      { label: '2', neg: '−2', inv: null },
      { label: '4', neg: '−4', inv: null },
    ],
    why: (e) => `${e.label} × ? = 1 has no answer in ℤ: 1/${e.label.replace('−', '')} is not a whole number. Multiplying cannot always be undone.`,
  },
  {
    id: 'Q',
    symbol: 'ℚ',
    name: 'The fractions',
    blurb: 'every a/b with whole a and b, b not 0',
    field: true,
    elements: [
      { label: '−3', neg: '3', inv: '−1/3' },
      { label: '0', neg: '0', inv: null },
      { label: '1/2', neg: '−1/2', inv: '2' },
      { label: '2/3', neg: '−2/3', inv: '3/2' },
      { label: '1', neg: '−1', inv: '1' },
      { label: '5', neg: '−5', inv: '1/5' },
    ],
    why: () => '',
  },
  { id: 'Z8', symbol: 'ℤ₈', name: 'The eight-mark clock', blurb: '0 to 7, counting round eight marks', field: false, elements: clock(8), why: clockWhy(8) },
  { id: 'Z5', symbol: 'ℤ₅', name: 'The five-mark clock', blurb: '0 to 4, counting round five marks', field: isDomain(5), elements: clock(5), why: clockWhy(5) },
  { id: 'Z2', symbol: 'ℤ₂', name: 'The two-mark clock', blurb: 'just 0 and 1, where 1 + 1 = 0', field: isDomain(2), elements: clock(2), why: clockWhy(2) },
];

/** Brackets round a negative, for reading it after + or ×. */
const paren = (x: string) => (x.startsWith('−') ? `(${x})` : x);

/** An element breaks its realm if it is not 0 and something cannot undo it. */
export const breaks = (e: Element) => e.label !== '0' && (e.neg === null || e.inv === null);
/** The prediction: how many crystals wake. */
export const PREDICTED = REALMS.filter((r) => r.field).length;

/* ------------------------------------------------------------------ */
/* The board                                                           */
/* ------------------------------------------------------------------ */

const INK = '#2f3a3a';
const PARCH_INK = '#3e3022';
const GOLD = '#c69b52';
const CRYSTAL_X = (i: number) => 105 + i * 158;
const CRYSTAL_Y = 290;
const CARD_X = 60;
const CARD_W = 880;
const CARD_Y = 372;
const CARD_H = 224;
const CHIP_X = (i: number) => CARD_X + 34 + i * 70;
const CHIP_Y = CARD_Y + 110;
const READ_X = CARD_X + 520;
const PHONE_VIEW = '40 70 920 540';

const GLOW = ['#9fd0e3', '#a8e0cf', '#b9a6e0', '#f0d9a0', '#9fd0e3', '#a8e0cf'];

type Verdict = 'awake' | 'dark';

function Meadow() {
  return (
    <g>
      <defs>
        <linearGradient id="fl-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dbe6ea" />
          <stop offset="0.45" stopColor="#c4d6cf" />
          <stop offset="1" stopColor="#a9bfa9" />
        </linearGradient>
      </defs>
      <rect x="-400" y="-300" width="1800" height="1240" fill="url(#fl-sky)" />
      <path d="M-400 330 Q 200 300 500 318 Q 800 296 1400 330 V 940 H -400Z" fill="#a4b8a2" />
      <path d="M-400 350 Q 300 330 500 342 Q 760 330 1400 352 V 940 H -400Z" fill="#9cb19b" opacity="0.7" />
    </g>
  );
}

function BigCrystal({ realm, i, state, active, broken, miss, focus, onPress }: { realm: Realm; i: number; state: Verdict | undefined; active: boolean; broken: boolean; miss: string | null; focus: boolean; onPress: () => void }) {
  const x = CRYSTAL_X(i);
  const y = CRYSTAL_Y;
  const awake = state === 'awake';
  const dark = state === 'dark';
  const c = awake ? GLOW[i] : dark ? '#5c6670' : '#8a9aa3';
  return (
    <g {...pressable(`${realm.name}, ${realm.symbol}: ${awake ? 'awake, a field' : dark ? 'left dark, not a field' : 'asleep'}`, onPress)}>
      <rect x={x - 62} y={y - 196} width="124" height="250" rx="12" fill={active ? 'rgba(255, 243, 214, 0.55)' : 'transparent'} stroke={active ? GOLD : 'none'} strokeWidth="3" />
      {focus && <rect x={x - 66} y={y - 200} width="132" height="258" rx="14" className="focus-place" />}
      {awake && <ellipse cx={x} cy={y - 80} rx="64" ry="96" fill="url(#crystal-glow)" className="anim-shimmer" />}
      <ellipse cx={x + 3} cy={y + 2} rx="44" ry="9" fill={INK} opacity="0.25" />
      <g key={miss ?? 'crystal'} className={miss ? 'cell-miss' : undefined}>
        <path d={`M${x - 26} ${y} L${x - 32} ${y - 100} L${x - 4} ${y - 168} L${x + 22} ${y - 104} L${x + 18} ${y}Z`} fill={c} />
        <path d={`M${x - 4} ${y - 168} L${x + 22} ${y - 104} L${x + 18} ${y} L${x} ${y} L${x + 2} ${y - 108}Z`} fill={shade(c, -0.18)} />
        <path d={`M${x + 18} ${y} L${x + 28} ${y - 60} L${x + 44} ${y - 90} L${x + 46} ${y - 40} L${x + 36} ${y}Z`} fill={shade(c, -0.1)} />
        <path d={`M${x - 26} ${y} L${x - 40} ${y - 40} L${x - 48} ${y - 64} L${x - 34} ${y - 20} L${x - 20} ${y}Z`} fill={shade(c, -0.06)} />
        {awake && <path d={`M${x - 18} ${y - 30} L${x - 22} ${y - 100} L${x - 8} ${y - 140}`} stroke="#fff" strokeWidth="3" opacity="0.6" fill="none" />}
        {(dark || broken) && <path d={`M${x - 2} ${y - 150} l-8 30 l12 14 l-10 34 l8 18`} stroke="#2e2733" strokeWidth="2.4" fill="none" strokeLinejoin="round" />}
      </g>
      <rect x={x - 38} y={y + 14} width="76" height="36" rx="6" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="1.5" />
      <text x={x} y={y + 40} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="24" fill={PARCH_INK}>
        {realm.symbol}
      </text>
      <text x={x} y={y + 72} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="14" fill={awake ? '#1f5a4a' : dark ? '#5a2e2a' : '#4a5550'}>
        {awake ? 'awake: a field' : dark ? 'dark' : 'asleep'}
      </text>
    </g>
  );
}

function Bench({ realm, tested, current, focus, onChip }: { realm: Realm; tested: string[]; current: Element | null; focus: boolean; onChip: (e: Element) => void }) {
  return (
    <g>
      {focus && <rect x={CARD_X - 12} y={CARD_Y - 12} width={CARD_W + 24} height={CARD_H + 24} rx="14" className="focus-place" />}
      <rect x={CARD_X} y={CARD_Y} width={CARD_W} height={CARD_H} rx="8" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="2" />
      <rect x={CARD_X + 8} y={CARD_Y + 8} width={CARD_W - 16} height={CARD_H - 16} rx="5" fill="none" stroke="#d6c39c" />
      <text x={CARD_X + 34} y={CARD_Y + 44} fontFamily="Cinzel" fontWeight="700" fontSize="22" fill={PARCH_INK}>
        {realm.symbol} · {realm.name}
      </text>
      <text x={CARD_X + 34} y={CARD_Y + 70} fontFamily="Cinzel" fontSize="14" fill="#7a6648">
        {realm.blurb}
      </text>
      {realm.elements.map((e, i) => {
        const done = tested.includes(e.label);
        const bad = done && breaks(e);
        const on = current?.label === e.label;
        return (
          <g key={e.label} {...pressable(`Test ${e.label}`, () => onChip(e))}>
            <rect x={CHIP_X(i)} y={CHIP_Y} width="60" height="52" rx="8" fill={bad ? '#ecc6bc' : done ? '#d3e6c6' : '#fff8e6'} stroke={on ? GOLD : bad ? '#a8453a' : done ? '#4f7f4a' : '#cbbd9c'} strokeWidth={on ? 3.5 : 1.5} />
            <text x={CHIP_X(i) + 30} y={CHIP_Y + 34} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize={e.label.length > 2 ? 17 : 22} fill={PARCH_INK}>
              {e.label}
            </text>
          </g>
        );
      })}
      <text x={CARD_X + 34} y={CHIP_Y + 92} fontFamily="Cinzel" fontSize="13" fill="#7a6648">
        {['N', 'Z', 'Q'].includes(realm.id) ? 'a few of its elements: the realm goes on for ever' : 'every element of the realm'}
      </text>
      <path d={`M${READ_X - 24} ${CARD_Y + 26} V${CARD_Y + CARD_H - 26}`} stroke="#d6c39c" strokeDasharray="4 6" />
      {current ? (
        <g>
          <text x={READ_X} y={CARD_Y + 48} fontFamily="Cinzel" fontWeight="700" fontSize="15" fill="#7a6648">
            testing {current.label}
          </text>
          <text x={READ_X} y={CARD_Y + 92} fontFamily="Cinzel" fontWeight="700" fontSize="19" fill={current.neg === null ? '#7d3128' : PARCH_INK}>
            {current.label} + ? = 0 : {current.neg === null ? 'no answer' : `? = ${current.neg}`}
          </text>
          <text x={READ_X} y={CARD_Y + 130} fontFamily="Cinzel" fontWeight="700" fontSize="19" fill={current.label !== '0' && current.inv === null ? '#7d3128' : PARCH_INK}>
            {current.label} × ? = 1 : {current.label === '0' ? 'not asked of 0' : current.inv === null ? 'no answer' : `? = ${current.inv}`}
          </text>
          <text x={READ_X} y={CARD_Y + 176} fontFamily="Cinzel" fontWeight="700" fontSize="16" fill={breaks(current) ? '#7d3128' : '#2f5a2c'}>
            {current.label === '0' ? '0 needs only its undoing by adding' : breaks(current) ? `${current.label} breaks ${realm.symbol}` : `${current.label} can be undone both ways`}
          </text>
        </g>
      ) : (
        <text x={READ_X} y={CARD_Y + 100} fontFamily="Cinzel" fontSize="16" fill="#7a6648">
          press an element to test it
        </text>
      )}
    </g>
  );
}

/** Why each realm that is no field fails, by default with the element 2. */
const failure = (r: Realm, w: string | undefined) => {
  const e = r.elements.find((x) => x.label === (w ?? '2'))!;
  return e.neg === null ? `${e.label} has no negative` : r.id === 'Z' || r.id === 'N' ? `${e.label} has no inverse: 1/${e.label.replace('−', '')}` : `${e.label} has no inverse: a zero divisor`;
};

function Summary({ verdicts, witness, focus }: { verdicts: Record<string, Verdict>; witness: Record<string, string>; focus: boolean }) {
  const fields = REALMS.filter((r) => verdicts[r.id] === 'awake');
  const others = REALMS.filter((r) => verdicts[r.id] === 'dark');
  return (
    <g>
      {focus && <rect x={CARD_X - 12} y={CARD_Y - 12} width={CARD_W + 24} height={CARD_H + 24} rx="14" className="focus-place" />}
      <rect x={CARD_X} y={CARD_Y} width={CARD_W} height={CARD_H} rx="8" fill="#f3e8d0" stroke="#a58e5a" strokeWidth="2" />
      <rect x={CARD_X + 8} y={CARD_Y + 8} width={CARD_W - 16} height={CARD_H - 16} rx="5" fill="none" stroke="#d6c39c" />
      <text x={CARD_X + 34} y={CARD_Y + 46} fontFamily="Cinzel" fontWeight="700" fontSize="20" fill="#1f5a4a">
        Fields: {fields.map((r) => r.symbol).join(', ')}
      </text>
      <text x={CARD_X + 34} y={CARD_Y + 74} fontFamily="Cinzel" fontSize="14" fill="#7a6648">
        every element undone by adding, every non-zero one by multiplying
      </text>
      <text x={CARD_X + 34} y={CARD_Y + 120} fontFamily="Cinzel" fontWeight="700" fontSize="20" fill="#5a2e2a">
        Not fields
      </text>
      {others.map((r, i) => (
        <text key={r.id} x={CARD_X + 34 + i * 280} y={CARD_Y + 158} fontFamily="Cinzel" fontWeight="700" fontSize="16" fill={PARCH_INK}>
          {r.symbol}: {failure(r, witness[r.id])}
        </text>
      ))}
    </g>
  );
}

interface BoardProps {
  verdicts: Record<string, Verdict>;
  active: number | null;
  witness: Record<string, string>;
  tested: Record<string, string[]>;
  current: Element | null;
  miss: string | null;
  /** Show what was found once no crystal is on the bench. */
  summary: boolean;
  onCrystal: (i: number) => void;
  onChip: (e: Element) => void;
}

function CrystalsBoard(p: BoardProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const narrow = useNarrow();
  const { focus } = useContext(BoardOverlayContext);
  const focused = new Set(focus?.vertices ?? []);
  const anchors: Record<string, { x: number; y: number }> = {
    crystals: { x: 500, y: 110 },
    bench: { x: CARD_X + 300, y: CARD_Y + 20 },
    reading: { x: READ_X + 140, y: CARD_Y + 60 },
  };
  REALMS.forEach((r, i) => (anchors[`c-${r.id}`] = { x: CRYSTAL_X(i), y: CRYSTAL_Y - 170 }));
  const realm = p.active !== null ? REALMS[p.active] : null;

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? PHONE_VIEW : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The six sleeping crystals and the testing bench">
        <ArtDefs />
        <Meadow />
        {REALMS.map((r, i) => (
          <BigCrystal
            key={r.id}
            realm={r}
            i={i}
            state={p.verdicts[r.id]}
            active={p.active === i}
            broken={!!p.witness[r.id]}
            miss={p.miss?.split('#')[0] === r.id ? p.miss : null}
            focus={focused.has(`c-${r.id}`) || focused.has('crystals')}
            onPress={() => p.onCrystal(i)}
          />
        ))}
        {realm ? <Bench realm={realm} tested={p.tested[realm.id] ?? []} current={p.current} focus={focused.has('bench')} onChip={p.onChip} /> : p.summary && <Summary verdicts={p.verdicts} witness={p.witness} focus={focused.has('bench')} />}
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
  const [verdicts, setVerdicts] = useState<Record<string, Verdict>>({});
  const [active, setActive] = useState<number | null>(null);
  const [tested, setTested] = useState<Record<string, string[]>>({});
  const [witness, setWitness] = useState<Record<string, string>>({});
  const [current, setCurrent] = useState<Element | null>(null);
  const [miss, setMiss] = useState<{ id: string; n: number } | null>(null);
  const [slips, setSlips] = useState(0);
  const [riddle, setRiddle] = useState<string | null>(null);
  const [riddleShown, setRiddleShown] = useState(false);
  const live = api.active && !api.done;
  const realm = active !== null ? REALMS[active] : null;

  useEffect(() => {
    if (api.phase === 'experiment' && live && !Object.keys(verdicts).length && !Object.keys(tested).length) {
      setActive(0);
      api.setFeedback({
        tone: 'info',
        at: 'bench',
        title: 'Test each crystal',
        body: 'A crystal wakes only if its realm is a field: every element can be undone by adding, and every element but 0 by multiplying. Press elements to test them. Wake the crystal if nothing breaks it, or leave it dark once you have found an element that does.',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const onCrystal = (i: number) => {
    if (!live || verdicts[REALMS[i].id]) return;
    setActive(i);
    setCurrent(null);
    api.setFeedback(null);
  };

  const onChip = (e: Element) => {
    if (!live || !realm || verdicts[realm.id]) return;
    setCurrent(e);
    setTested((t) => ({ ...t, [realm.id]: (t[realm.id] ?? []).includes(e.label) ? t[realm.id] : [...(t[realm.id] ?? []), e.label] }));
    if (e.label === '0') {
      api.setFeedback({ tone: 'info', at: 'reading', title: '0 is never asked for an inverse', body: '0 + 0 = 0 undoes it by adding. But 0 × anything is 0, never 1, so a field only asks the elements other than 0 for an inverse.' });
      return;
    }
    if (breaks(e)) {
      setWitness((w) => ({ ...w, [realm.id]: w[realm.id] ?? e.label }));
      api.setFeedback({ tone: 'warn', at: 'reading', title: `${e.label} breaks ${realm.symbol}`, body: `${realm.why(e)} Leave this crystal dark.` });
      return;
    }
    api.setFeedback({ tone: 'success', at: 'reading', title: `${e.label} can be undone`, body: `${e.label} + ${paren(e.neg!)} = 0 and ${e.label} × ${paren(e.inv!)} = 1, both inside ${realm.symbol}.` });
  };

  const decide = (wake: boolean) => {
    if (!live || !realm || verdicts[realm.id]) return;
    if (wake && !realm.field) {
      api.attempt();
      setSlips((s) => s + 1);
      setMiss({ id: realm.id, n: (miss?.n ?? 0) + 1 });
      api.setFeedback({
        tone: 'warn',
        at: `c-${realm.id}`,
        title: 'It will not wake',
        body: `Something in ${realm.symbol} cannot be undone. Test more of its elements until you find it.`,
      });
      return;
    }
    if (!wake && !witness[realm.id]) return;
    const next = { ...verdicts, [realm.id]: wake ? 'awake' : 'dark' } as Record<string, Verdict>;
    setVerdicts(next);
    setCurrent(null);
    const open = REALMS.findIndex((r) => !next[r.id]);
    setActive(open === -1 ? null : open);
    if (open === -1) {
      if (!slips) api.addBonus({ id: 'no-slips', label: 'Bonus: woke only the fields, without a slip', knowledge: 12 });
      api.complete({});
      api.setFeedback({
        tone: 'success',
        at: 'crystals',
        title: 'The garden glows',
        body: 'ℚ, ℤ₅ and ℤ₂ woke: in each, every element can be undone by adding and every non-zero one by multiplying. They are fields. The Crystal Garden is restored.',
      });
      return;
    }
    api.setFeedback(
      wake
        ? { tone: 'success', at: `c-${realm.id}`, title: `${realm.symbol} wakes`, body: `Every element of ${realm.symbol} can be undone by adding, and every one but 0 by multiplying: a field. Next crystal.` }
        : { tone: 'info', at: `c-${realm.id}`, title: `${realm.symbol} stays dark`, body: `${witness[realm.id]} cannot be undone in ${realm.symbol}, so it is no field. Next crystal.` },
    );
  };

  // Keyboard: W wakes, D leaves dark.
  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (e.key.toLowerCase() === 'w') decide(true);
      else if (e.key.toLowerCase() === 'd') decide(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const RIDDLE = [
    { id: '1', text: 'One: just 0' },
    { id: '2', text: 'Two: 0 and 1' },
    { id: '3', text: 'Three: 0, 1 and 2' },
  ];
  const side = api.side
    ? createPortal(
        <div>
          {api.done && (
            <section className="scholar">
              <h3>Optional: the apprentice’s riddle</h3>
              <p className="lead">How many elements does the smallest possible field have?</p>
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
                      if (riddle === '2') api.addBonus({ id: 'riddle', label: "Bonus: solved the apprentice's riddle", knowledge: 10 });
                    }}
                  >
                    Answer the riddle
                  </button>
                </>
              )}
              {riddleShown && (
                <p>
                  <b>{riddle === '2' ? 'The apprentice grins.' : 'Not quite.'}</b> A field needs a 1 for multiplying that is different from the 0 for adding, so it has at least <b>two</b> elements. ℤ₂ = {'{0, 1}'} has exactly those two,
                  with 1 + 1 = 0, and it is a field.
                </p>
              )}
            </section>
          )}
          {state.levels['f1-crystals'] && !api.done && (
            <p className="muted" style={{ marginTop: 8 }}>
              You have woken the garden before. Try to wake only the fields, without a slip.
            </p>
          )}
        </div>,
        api.side,
      )
    : null;

  const discover = api.phase === 'discover';
  const shownVerdicts: Record<string, Verdict> = discover ? Object.fromEntries(REALMS.map((r) => [r.id, r.field ? 'awake' : 'dark'])) : verdicts;
  const canDark = !!(realm && witness[realm.id]);

  return (
    <>
      <CrystalsBoard
        verdicts={shownVerdicts}
        active={api.phase === 'experiment' ? active : null}
        witness={discover ? {} : witness}
        tested={tested}
        current={current}
        miss={miss ? `${miss.id}#${miss.n}` : null}
        summary={api.done || discover}
        onCrystal={onCrystal}
        onChip={onChip}
      />
      {api.phase === 'experiment' && (
        <div className="board-status forest-panel seal-bar">
          {live && realm ? (
            <>
              <button className="btn small ghost" onClick={() => decide(true)} aria-keyshortcuts="W">
                ✦ Wake {realm.symbol}: a field
              </button>
              <button className="btn small ghost" onClick={() => decide(false)} disabled={!canDark} aria-keyshortcuts="D" title={canDark ? undefined : 'Find an element that breaks it first'}>
                Leave it dark
              </button>
            </>
          ) : (
            <span>{api.done ? 'The garden glows' : 'Press a sleeping crystal to test it'}</span>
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

export const crystals: LevelConfig = {
  id: 'f1-crystals',
  story: [
    {
      text: 'The crystals of the Fieldlands power the whole kingdom, but the Chaos has put them to sleep. Each crystal holds a realm of numbers, with its own adding and multiplying.',
      at: 'crystals',
      focus: { vertices: ['crystals'] },
    },
    {
      text: 'A crystal wakes only for a field: a realm where every element can be undone by adding, and every element except 0 can be undone by multiplying. In a field you can subtract and divide freely.',
      at: 'crystals',
    },
    {
      text: 'Test the elements of each realm on the bench. Wake the crystals that are fields, and leave the others dark, once you have found the element that breaks them.',
      at: 'bench',
      focus: { vertices: ['bench'] },
    },
  ],
  objective: 'Wake every crystal whose realm is a field, and find an element that breaks each of the others.',
  predict: {
    kind: 'count',
    prompt: 'The six crystals hold ℕ, ℤ, ℚ, ℤ₈, ℤ₅ and ℤ₂. How many of them are fields, and will wake?',
    max: REALMS.length,
    unit: ['crystal', 'crystals'],
    token: 'candle',
    correct: (n) => n === PREDICTED,
    explain: (
      <>
        <b>Three</b>: ℚ, ℤ₅ and ℤ₂. ℕ has no negatives, ℤ has no halves, and in ℤ₈, 2 × 4 = 0, so 2 has no inverse.
      </>
    ),
  },
  hints: [
    'For each realm, look for an element that cannot be undone: one with no negative, or a non-zero one with no inverse.',
    'ℕ has no negative numbers. ℤ has no 1/2. On eight marks, 2 shares a factor with 8. Fractions and prime clocks have everything.',
    'Wake ℚ, ℤ₅ and ℤ₂. Leave ℕ, ℤ and ℤ₈ dark: test 2 in each.',
  ],
  exam: {
    prompt: 'Which of these realms is a field?',
    options: [
      { id: 'z9', text: 'The nine-mark clock ℤ₉: it has more elements than ℤ₅' },
      { id: 'r', text: 'The real numbers ℝ, every point on the number line' },
      { id: 'even', text: 'The even integers: they can be added and multiplied' },
    ],
    correct: 'r',
    explain: (
      <>
        In <b>ℝ</b> every number has a negative, and every non-zero number x has 1/x. ℤ₉ is no field: 3 × 3 = 9 leaves 0, so 3 has no inverse. The even integers do not even contain 1, so nothing can be undone by multiplying.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'Fields: where you can always divide',
    steps: [
      {
        text: (
          <>
            A <b>field</b> is a commutative ring with 1 ≠ 0 where every non-zero element has an inverse. Then you can subtract and divide by anything but 0. ℚ, ℤ₅ and ℤ₂ are fields.
          </>
        ),
        focus: { vertices: ['c-Q', 'c-Z5', 'c-Z2'] },
      },
      {
        text: <>ℕ fails at once: 2 + ? = 0 has no answer. ℤ adds the negatives and becomes a ring, but 2 × ? = 1 still has no answer in whole numbers.</>,
        focus: { vertices: ['c-N', 'c-Z'] },
      },
      {
        text: (
          <>
            ℚ adds the fractions, and with them every inverse: 2/3 × 3/2 = 1. Building fractions from ℤ is how mathematicians make the <b>field of fractions</b> of a domain.
          </>
        ),
        focus: { vertices: ['c-Q'] },
      },
      {
        text: <>ℤ₈ fails for a different reason: 2 × 4 = 0, and a zero divisor can never have an inverse. As the Pure Crucible showed, ℤₙ is a field exactly when n is prime.</>,
        focus: { vertices: ['c-Z8', 'c-Z5'] },
      },
      {
        text: <>Fields can be infinite, like ℚ and ℝ, or finite, like ℤ₅ and the smallest of all, ℤ₂ = {'{0, 1}'}. The finite ones are written 𝔽ₚ, and the rest of the Fieldlands is built on them.</>,
        focus: { vertices: ['c-Z2'] },
      },
    ],
  }),
};
