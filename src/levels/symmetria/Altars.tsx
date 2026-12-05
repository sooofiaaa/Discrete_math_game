import { useContext, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../art/icons';
import { ArtDefs } from '../../art/sprites';
import type { ExperimentApi, LevelConfig } from '../../components/ChallengeShell';
import { BoardOverlayContext } from '../../components/boardNote';
import { BoardNote } from '../../components/MapNote';
import { useNarrow } from '../../components/useNarrow';
import { findIdentity, inverses, type GroupRule } from '../../math/group';
import { ALTARS, altarById, magmaOf, rulesBroken, type Altar } from './altarData';

type Verdict = 'group' | GroupRule;

const VERDICTS: { id: Verdict; label: string }[] = [
  { id: 'group', label: 'A true altar: its stones form a group' },
  { id: 'closure', label: 'Breaks closure' },
  { id: 'associativity', label: 'Breaks associativity' },
  { id: 'identity', label: 'Has no identity' },
  { id: 'inverses', label: 'Breaks inverses' },
];

const VERDICT_SHORT: Record<Verdict, string> = {
  group: 'True altar',
  closure: 'Not closed',
  associativity: 'Not associative',
  identity: 'No identity',
  inverses: 'No inverses',
};

/** What the oracle says once an altar is judged rightly. */
const JUDGED: Record<string, ReactNode> = {
  clock: (
    <>
      Every sum is a stone, <b>0</b> changes nothing, and each stone has a partner that brings it back to 0: 1 and 3, 2 and 2. The flame takes.
    </>
  ),
  four: (
    <>
      2 × 2 = 4 leaves <b>0</b>, and 0 is not on this altar: it is not closed. Nothing times 2 leaves 1 either, so 2 has no inverse.
    </>
  ),
  greatest: (
    <>
      <b>0</b> changes nothing, but taking the larger can never bring 3 back down to 0: 3 has no inverse.
    </>
  ),
  eight: (
    <>
      Every product is a stone, <b>1</b> changes nothing, and each stone is its own inverse: 3 × 3 = 9 leaves 1. The flame takes.
    </>
  ),
  falling: <>(4 − 2) − 1 = 1, but 4 − (2 − 1) = 3: grouping changes the answer. And no stone changes nothing from both sides: x − 0 = x, but 0 − 1 is 4.</>,
};

/* ------------------------------------------------------------------ */
/* Layout                                                               */
/* ------------------------------------------------------------------ */

const ALTAR_X = [120, 310, 500, 690, 880];
const ALTAR_Y = 88;
/** The combining table: top-left corner and cell size. */
const GX = 70,
  GY = 205,
  C = 58;
/** The oracle's scale. */
const SX = 735,
  SY = 200;
/** On phones the board shows one thing at a time, large enough to tap: the altars, the table or the scale. */
const PHONE_BAR = 70;
const phoneView = (view: 'altars' | 'table' | 'scale', alt: Altar) => {
  if (view === 'altars') return '20 -10 960 210';
  if (view === 'scale') return `${SX - 225} ${SY - 44} 450 ${400 + PHONE_BAR}`;
  const w = (alt.stones.length + 1) * C;
  return `${GX - 20} ${GY - 44} ${w + 40} ${w + 62 + PHONE_BAR}`;
};

const cellKey = (a: number, b: number) => `${a}:${b}`;
const inside = (alt: Altar, x: number) => alt.stones.includes(x);
/** Every row and every column holds each stone exactly once. */
const isLatin = (alt: Altar) => {
  const want = [...alt.stones].sort((x, y) => x - y).join();
  const line = (f: (s: number) => number) =>
    alt.stones
      .map(f)
      .sort((x, y) => x - y)
      .join() === want;
  return alt.stones.every((a) => line((b) => alt.rule(a, b)) && line((b) => alt.rule(b, a)));
};

/** Keyboard support for SVG buttons. */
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

/* ------------------------------------------------------------------ */
/* Drawing                                                              */
/* ------------------------------------------------------------------ */

function Hall() {
  return (
    <g>
      <rect x="-400" y="-300" width="1800" height="1240" fill="#c9b78c" />
      <rect x="-400" y="-300" width="1800" height="880" fill="#ddd0ad" />
      {Array.from({ length: 18 }, (_, r) => (
        <line key={r} x1="-400" x2="1400" y1={-280 + r * 50} y2={-280 + r * 50} stroke="#d0c29c" strokeWidth="1.2" />
      ))}
      <rect x="-400" y="168" width="1800" height="6" fill="#c3b088" />
      <rect x="-400" y="580" width="1800" height="12" fill="#b3a074" />
    </g>
  );
}

function Stone({ x, y, n, r = 20, out = false, faint = false }: { x: number; y: number; n: number | string; r?: number; out?: boolean; faint?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} opacity={faint ? 0.45 : 1}>
      <circle r={r} fill={out ? '#f1d6cf' : '#d9cfe6'} stroke={out ? '#a33b2c' : '#5d5470'} strokeWidth="2" strokeDasharray={out ? '4 3' : undefined} />
      <text y={r * 0.36} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize={r * 0.95} fill={out ? '#a33b2c' : '#3b3350'}>
        {n}
      </text>
    </g>
  );
}

function AltarSprite({ alt, i, selected, judged, reveal, focus, onPick }: { alt: Altar; i: number; selected: boolean; judged?: Verdict; reveal: boolean; focus: boolean; onPick: () => void }) {
  const x = ALTAR_X[i];
  const lit = judged === 'group';
  const broken = !!judged && judged !== 'group';
  const truth = rulesBroken(alt);
  const label = `${alt.name}${judged ? `, judged: ${VERDICT_SHORT[judged]}` : ''}${selected ? ', open' : ''}`;
  return (
    <g transform={`translate(${x} ${ALTAR_Y})`} {...pressable(label, onPick)} className="altar">
      {focus && <rect x="-70" y="-62" width="140" height="138" rx="10" className="focus-place" />}
      {selected && <rect x="-64" y="-56" width="128" height="126" rx="8" fill="rgba(198,155,82,.16)" stroke="#c69b52" strokeWidth="2.5" />}
      {/* pedestal */}
      <path d="M-34 44 L-26 0 H26 L34 44Z" fill={broken ? '#b7ab95' : '#ece3cf'} stroke="#a8977a" strokeWidth="1.5" />
      <rect x="-40" y="42" width="80" height="10" fill="#e3d8bf" stroke="#a8977a" strokeWidth="1.5" />
      <rect x="-32" y="-6" width="64" height="8" fill="#e3d8bf" stroke="#a8977a" strokeWidth="1.5" />
      {/* bowl */}
      <path d="M-26 -6 Q0 18 26 -6Z" fill="#7b6f8c" stroke="#59466d" strokeWidth="1.5" />
      {broken && <path d="M-6 4 L2 18 L-4 30 L4 44" fill="none" stroke="#6f604a" strokeWidth="2" />}
      {lit && (
        <g className="altar-flame">
          <path d="M0 -46 C14 -30 12 -16 0 -8 C-12 -16 -14 -30 0 -46Z" fill="#e8a53a" />
          <path d="M0 -32 C7 -24 6 -16 0 -11 C-6 -16 -7 -24 0 -32Z" fill="#f6dc8a" />
        </g>
      )}
      {!judged && (
        <text y="-18" textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="16" fill="#7b6f8c">
          {alt.symbol}
        </text>
      )}
      <text y="70" textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="14" fill="#2c241a">
        {alt.short}
      </text>
      {judged && (
        <text y="-56" textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="11" fill={lit ? '#7a5a1c' : '#a33b2c'}>
          {VERDICT_SHORT[judged]}
        </text>
      )}
      {!judged && reveal && (
        <text y="-56" textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="11" fill="#7b6f8c" opacity="0.7">
          {truth.length ? VERDICT_SHORT[truth[0]] : 'True altar'}?
        </text>
      )}
    </g>
  );
}

function Table({ alt, shown, focused, active, missed, onCell }: { alt: Altar; shown: (a: number, b: number) => boolean; focused: Set<string>; active: string | null; missed: string | null; onCell: (a: number, b: number) => void }) {
  const s = alt.stones;
  const w = (s.length + 1) * C;
  return (
    <g>
      <rect x={GX - 14} y={GY - 34} width={w + 28} height={w + 48} rx="8" fill="#efe6d2" stroke="#b6a57c" strokeWidth="2" />
      <text x={GX + w / 2} y={GY - 12} textAnchor="middle" fontSize="13" fill="#5d5470">
        Row stone first, then column stone
      </text>
      <text x={GX + C / 2} y={GY + C / 2 + 10} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="28" fill="#7b6f8c">
        {alt.symbol}
      </text>
      {s.map((b, j) => (
        <Stone key={`h${b}`} x={GX + (j + 1.5) * C} y={GY + C / 2} n={b} />
      ))}
      {s.map((a, i) => {
        const y = GY + (i + 1) * C;
        return (
          <g key={`r${a}`}>
            <Stone x={GX + C / 2} y={y + C / 2} n={a} />
            {s.map((b, j) => {
              const x = GX + (j + 1) * C;
              const open = shown(a, b);
              const r = alt.rule(a, b);
              const out = !inside(alt, r);
              const id = `${alt.id}:${cellKey(a, b)}`;
              const on = active === cellKey(a, b);
              const miss = missed?.split('#')[0] === cellKey(a, b);
              return (
                <g key={b} {...pressable(`${a} ${alt.symbol} ${b}: ${open ? (out ? `${r}, not a stone of this altar` : r) : on ? 'enter the result' : 'not worked out yet'}`, () => onCell(a, b))}>
                  <rect
                    key={miss ? missed! : 'cell'}
                    x={x + 3}
                    y={y + 3}
                    width={C - 6}
                    height={C - 6}
                    rx="4"
                    className={miss ? 'cell-miss' : undefined}
                    fill={open ? (out ? '#f6e1da' : '#fbf6ea') : on ? '#fff3d6' : 'rgba(74,66,88,.10)'}
                    stroke={on ? '#c69b52' : focused.has(id) ? '#c69b52' : '#cbbd9c'}
                    strokeWidth={on || focused.has(id) ? 4 : 1.5}
                  />
                  {open ? (
                    <>
                      <text x={x + C / 2} y={y + C / 2 + 9} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="24" fill={out ? '#a33b2c' : '#2c241a'}>
                        {r}
                      </text>
                      {out && (
                        <text x={x + C - 10} y={y + 18} textAnchor="middle" fontSize="13" fontWeight="700" fill="#a33b2c">
                          ✗
                        </text>
                      )}
                    </>
                  ) : (
                    <text x={x + C / 2} y={y + C / 2 + 7} textAnchor="middle" fontFamily="Cinzel" fontSize="18" fill={on ? '#7a5a1c' : '#a99c80'}>
                      ?
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

function Scale({ alt, triple, onCycle, focused }: { alt: Altar; triple: [number, number, number]; onCycle: (i: number) => void; focused: boolean }) {
  const [a, b, c] = triple;
  const sym = alt.symbol;
  const ab = alt.rule(a, b);
  const bc = alt.rule(b, c);
  const left = inside(alt, ab) ? alt.rule(ab, c) : null;
  const right = inside(alt, bc) ? alt.rule(a, bc) : null;
  const leftOut = left === null || !inside(alt, left);
  const rightOut = right === null || !inside(alt, right);
  const tipped = left !== right;
  const tilt = tipped ? -7 : 0;
  const by = SY + 210;
  return (
    <g>
      {focused && <rect x={SX - 225} y={SY - 40} width="450" height="400" rx="12" className="focus-place" />}
      <rect x={SX - 215} y={SY - 30} width="430" height="380" rx="8" fill="#efe6d2" stroke="#b6a57c" strokeWidth="2" />
      <text x={SX} y={SY} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="17" fill="#3b3350">
        The Oracle's Scale
      </text>
      <text x={SX} y={SY + 20} textAnchor="middle" fontSize="13" fill="#5d5470">
        Choose three stones. Does the grouping matter?
      </text>
      {triple.map((n, i) => (
        <g key={i} {...pressable(`Stone ${'abc'[i]}: ${n}. Press to change.`, () => onCycle(i))}>
          <rect x={SX - 130 + i * 100} y={SY + 38} width="60" height="72" rx="6" fill="rgba(123,111,140,.12)" />
          <Stone x={SX - 100 + i * 100} y={SY + 68} n={n} r={22} />
          <text x={SX - 100 + i * 100} y={SY + 104} textAnchor="middle" fontSize="11" fill="#7b6f8c">
            change ▸
          </text>
        </g>
      ))}
      {/* the beam */}
      <rect x={SX - 5} y={by - 60} width="10" height="120" fill="#a8977a" />
      <path d={`M${SX - 34} ${by + 66} H${SX + 34} L${SX + 20} ${by + 52} H${SX - 20}Z`} fill="#a8977a" />
      <g transform={`rotate(${tilt} ${SX} ${by - 60})`} style={{ transition: 'transform .5s' }}>
        <rect x={SX - 160} y={by - 64} width="320" height="8" rx="3" fill="#8e8370" />
        {[
          {
            x: SX - 150,
            text: `(${a} ${sym} ${b}) ${sym} ${c}`,
            v: left,
            out: leftOut,
          },
          {
            x: SX + 150,
            text: `${a} ${sym} (${b} ${sym} ${c})`,
            v: right,
            out: rightOut,
          },
        ].map((p, i) => (
          <g key={i} transform={`rotate(${-tilt} ${p.x} ${by - 60})`}>
            <line x1={p.x - 40} y1={by - 60} x2={p.x - 46} y2={by - 6} stroke="#8e8370" strokeWidth="1.5" />
            <line x1={p.x + 40} y1={by - 60} x2={p.x + 46} y2={by - 6} stroke="#8e8370" strokeWidth="1.5" />
            <path d={`M${p.x - 50} ${by - 6} Q${p.x} ${by + 26} ${p.x + 50} ${by - 6}Z`} fill="#c9bea6" stroke="#8e8370" strokeWidth="1.5" />
            <Stone x={p.x} y={by - 22} n={p.v === null ? '✗' : p.v} r={18} out={p.out} />
            <text x={p.x} y={by + 40} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="14" fill="#3b3350">
              {p.text}
            </text>
          </g>
        ))}
      </g>
      <text x={SX} y={SY + 336} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="15" fill={tipped ? '#a33b2c' : '#4f6b3a'}>
        {tipped ? 'The scale tips: the grouping matters' : 'The scale balances'}
      </text>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* The experiment                                                      */
/* ------------------------------------------------------------------ */

const firstTriple = (alt: Altar): [number, number, number] => [alt.stones[0], alt.stones[1], alt.stones[alt.stones.length > 2 ? 2 : 0]];

function Experiment({ api }: { api: ExperimentApi }) {
  const narrow = useNarrow();
  const svgRef = useRef<SVGSVGElement>(null);
  const { focus } = useContext(BoardOverlayContext);
  const [sel, setSel] = useState('clock');
  const [opened, setOpened] = useState<Record<string, string[]>>({});
  const [triples, setTriples] = useState<Record<string, [number, number, number]>>({});
  const [tippedSeen, setTippedSeen] = useState<string[]>([]);
  const [judged, setJudged] = useState<Record<string, { verdict: Verdict; evidence: boolean }>>({});
  const [choice, setChoice] = useState<Verdict | null>(null);
  const [phoneMode, setPhoneMode] = useState<'table' | 'scale'>('table');
  /** The square the player is working out, and the last one answered wrongly (to shake it). */
  const [active, setActive] = useState<string | null>(null);
  const [missed, setMissed] = useState<{ cell: string; n: number } | null>(null);
  const live = api.active && !api.done;
  const inPlay = api.phase === 'experiment' || api.phase === 'discover';

  // During Discover (and the story), the board follows the altar being talked about.
  const focusIds = new Set(focus?.vertices ?? []);
  const focusAltar = ALTARS.find((a) => focusIds.has(a.id) && !(focus?.vertices ?? []).every((v) => ALTARS.some((x) => x.id === v)));
  const alt = altarById(focusAltar?.id ?? sel);
  const showAll = api.phase === 'discover';
  const triple: [number, number, number] = focusIds.has('scale') && alt.witness ? alt.witness : (triples[alt.id] ?? firstTriple(alt));
  const view = !inPlay ? 'altars' : focusIds.has('scale') ? 'scale' : api.phase === 'discover' ? 'table' : phoneMode;
  const isOpen = (a: number, b: number) => showAll || (opened[alt.id] ?? []).includes(cellKey(a, b));

  // Seeing the scale tip is evidence against associativity.
  const [ta, tb, tc] = triple;
  const abIn = inside(alt, alt.rule(ta, tb));
  const bcIn = inside(alt, alt.rule(tb, tc));
  const tipsNow = (abIn ? alt.rule(alt.rule(ta, tb), tc) : null) !== (bcIn ? alt.rule(ta, alt.rule(tb, tc)) : null);
  useEffect(() => {
    if (live && tipsNow && !tippedSeen.includes(alt.id)) setTippedSeen((t) => [...t, alt.id]);
  }, [live, tipsNow, alt.id, tippedSeen]);

  const open = (keys: string[]) =>
    setOpened((o) => ({
      ...o,
      [alt.id]: [...new Set([...(o[alt.id] ?? []), ...keys])],
    }));

  const filled = opened[alt.id] ?? [];
  const onCell = (a: number, b: number) => {
    if (!live || filled.includes(cellKey(a, b))) return;
    setActive(cellKey(a, b));
    setPhoneMode('table');
  };

  /** The numbers offered on the pad: every number the rule can give, stones or not. */
  const pad = Array.from(
    {
      length: Math.max(...alt.stones, ...alt.stones.flatMap((a) => alt.stones.map((b) => alt.rule(a, b)))) + 1,
    },
    (_, i) => i,
  );

  /** The next square still to work out, reading along the rows from the given one. */
  const nextEmpty = (after: string, done: string[]) => {
    const all = alt.stones.flatMap((a) => alt.stones.map((b) => cellKey(a, b)));
    const i = all.indexOf(after);
    return [...all.slice(i + 1), ...all.slice(0, i)].find((k) => !done.includes(k)) ?? null;
  };

  const answer = (v: number) => {
    if (!live || !active) return;
    const [a, b] = active.split(':').map(Number);
    const r = alt.rule(a, b);
    if (v !== r) {
      setMissed({ cell: active, n: (missed?.n ?? 0) + 1 });
      api.setFeedback({
        tone: 'warn',
        at: `${alt.id}:${active}`,
        title: `Not ${v}`,
        body: `${alt.says} What is ${a} ${alt.symbol} ${b}?`,
      });
      return;
    }
    const done = [...filled, active];
    open([active]);
    setMissed(null);
    const next = nextEmpty(active, done);
    setActive(next);
    if (!inside(alt, r)) {
      api.setFeedback({
        tone: 'warn',
        at: `${alt.id}:${cellKey(a, b)}`,
        title: `${a} ${alt.symbol} ${b} gives ${r}`,
        body: `${r} is not one of this altar's stones.`,
      });
      return;
    }
    if (!next) {
      const latin = isLatin(alt);
      api.setFeedback({
        tone: 'info',
        at: alt.id,
        title: latin ? 'A Latin square' : 'The table is complete',
        body: latin
          ? rulesBroken(alt).length
            ? 'Every row and every column holds each stone exactly once. Yet a Latin square alone does not make a true altar: weigh some stones on the scale.'
            : 'Every row and every column holds each stone exactly once. The table of a true altar always does.'
          : 'Some row or column repeats a stone. The table of a true altar never does.',
      });
      return;
    }
    api.setFeedback(null);
  };

  /** Move the square being worked out with the arrow keys. */
  const moveActive = (dr: number, dc: number) => {
    const s = alt.stones;
    const [a, b] = (active ?? cellKey(s[0], s[0])).split(':').map(Number);
    const i = (s.indexOf(a) + dr + s.length) % s.length;
    const j = (s.indexOf(b) + dc + s.length) % s.length;
    setActive(cellKey(s[i], s[j]));
  };

  // Keyboard: type the result; arrows move between squares; Escape stops.
  useEffect(() => {
    if (!live || !active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        answer(Number(e.key));
      } else if (e.key === 'Escape') setActive(null);
      else if (e.key === 'ArrowUp') (e.preventDefault(), moveActive(-1, 0));
      else if (e.key === 'ArrowDown') (e.preventDefault(), moveActive(1, 0));
      else if (e.key === 'ArrowLeft') (e.preventDefault(), moveActive(0, -1));
      else if (e.key === 'ArrowRight') (e.preventDefault(), moveActive(0, 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const onCycle = (i: number) => {
    if (!live) return;
    const t = [...triple] as [number, number, number];
    t[i] = alt.stones[(alt.stones.indexOf(t[i]) + 1) % alt.stones.length];
    setTriples((x) => ({ ...x, [alt.id]: t }));
    api.setFeedback(null);
  };
  const pick = (id: string) => {
    if (api.phase === 'discover') return;
    setSel(id);
    setChoice(null);
    setActive(null);
    setMissed(null);
    api.setFeedback(null);
  };

  const step = (d: number) => {
    const i = ALTARS.findIndex((a) => a.id === sel);
    pick(ALTARS[(i + d + ALTARS.length) % ALTARS.length].id);
  };

  /** Has the player uncovered the proof of this broken rule on the board? */
  const hasEvidence = (a: Altar, rule: GroupRule) => {
    const seen = opened[a.id] ?? [];
    const m = magmaOf(a);
    if (rule === 'closure') return seen.some((k) => !inside(a, a.rule(...(k.split(':').map(Number) as [number, number]))));
    if (rule === 'associativity') return tippedSeen.includes(a.id);
    if (rule === 'identity') return seen.length === a.stones.length ** 2;
    const inv = inverses(m);
    return a.stones.some((x) => inv[String(x)] === null && a.stones.every((y) => seen.includes(cellKey(x, y))));
  };

  const judge = () => {
    if (!live || !choice) return;
    const broken = rulesBroken(alt);
    const right = choice === 'group' ? broken.length === 0 : broken.includes(choice);
    if (!right) {
      api.attempt();
      const e = findIdentity(magmaOf(alt));
      const holds: Record<GroupRule, string> = {
        closure: 'Every result in its table is one of its stones: it is closed.',
        associativity: 'However you group three of its stones, the scale balances.',
        identity: `${e} changes nothing, on either side: that is its identity.`,
        inverses: `Every stone here has a partner that brings it back to ${e}.`,
      };
      api.setFeedback({
        tone: 'warn',
        at: alt.id,
        title: 'The oracle is silent',
        body:
          choice === 'group'
            ? 'This altar breaks at least one law. Fill in its table and look for a result that is not a stone, or a stone that cannot get back; weigh three stones on the scale.'
            : `${holds[choice]}${broken.length ? ' It breaks a different law.' : ''}`,
      });
      return;
    }
    const next = {
      ...judged,
      [alt.id]: {
        verdict: choice,
        evidence: choice === 'group' || hasEvidence(alt, choice),
      },
    };
    setJudged(next);
    setChoice(null);
    const done = Object.keys(next).length === ALTARS.length;
    if (done) {
      if (ALTARS.every((a) => next[a.id].verdict === 'group' || next[a.id].evidence))
        api.addBonus({
          id: 'evidence',
          label: 'Bonus: found the proof of every broken law on the board',
          knowledge: 15,
        });
      api.complete({});
      api.setFeedback({
        tone: 'success',
        at: alt.id,
        title: 'Every altar judged',
        body: (
          <>
            Two altars are true: the <b>Clock</b> and <b>Eight</b>. Their stones form <b>groups</b>. The other three each break a law.
          </>
        ),
      });
      return;
    }
    api.setFeedback({
      tone: choice === 'group' ? 'success' : 'info',
      at: alt.id,
      title: `${alt.name}: ${VERDICT_SHORT[choice].toLowerCase()}`,
      body: JUDGED[alt.id],
    });
    // Move on to the next altar still waiting.
    const waiting = ALTARS.find((a) => !next[a.id]);
    if (waiting) setSel(waiting.id);
  };

  useEffect(() => {
    if (api.phase === 'experiment' && live && !Object.keys(opened).length && !Object.keys(judged).length)
      api.setFeedback({
        tone: 'info',
        at: 'clock',
        title: 'Test each altar',
        body: 'Press a square of the table and work out what the rule gives: type the number, or pick it below the board. Weigh three stones on the scale, then judge the altar in the panel.',
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.phase, live]);

  const anchors: Record<string, { x: number; y: number }> = {
    scale: { x: SX, y: SY + 60 },
  };
  // On phones the altars are off the board once play starts: notes about an altar point at its table.
  ALTARS.forEach((a, i) => (anchors[a.id] = narrow && inPlay ? { x: GX + 180, y: GY } : { x: ALTAR_X[i], y: ALTAR_Y + 80 }));
  alt.stones.forEach((a, i) =>
    alt.stones.forEach(
      (b, j) =>
        (anchors[`${alt.id}:${cellKey(a, b)}`] = {
          x: GX + (j + 1.5) * C,
          y: GY + (i + 1.5) * C,
        }),
    ),
  );

  const judgedCount = Object.keys(judged).length;

  const side = api.side
    ? createPortal(
        <div>
          {inPlay && !api.done && (
            <section className="scholar">
              <h3>Judge the {alt.name}</h3>
              <p className="lead" style={{ marginBottom: 8 }}>
                {alt.says}
              </p>
              <p className="muted" style={{ marginTop: 0 }}>
                Stones: {alt.stones.join(', ')}
              </p>
              {judged[alt.id] ? (
                <p>
                  <Icon name="check" size={14} /> Judged: <b>{VERDICT_SHORT[judged[alt.id].verdict]}</b>. Choose another altar {narrow ? 'with the arrows below the board' : 'above the table'}.
                </p>
              ) : (
                <>
                  <div role="radiogroup" aria-label="Your verdict">
                    {VERDICTS.map((v) => (
                      <button key={v.id} role="radio" aria-checked={choice === v.id} className={`choice ${choice === v.id ? 'sel' : ''}`} onClick={() => setChoice(v.id)} disabled={!live}>
                        {v.label}
                      </button>
                    ))}
                  </div>
                  <button className="btn small" style={{ marginTop: 10 }} disabled={!live || !choice} onClick={judge}>
                    Give the verdict
                  </button>
                </>
              )}
            </section>
          )}
        </div>,
        api.side,
      )
    : null;

  return (
    <>
      <svg ref={svgRef} viewBox={narrow ? phoneView(view, alt) : '0 0 1000 640'} preserveAspectRatio="xMidYMid meet" role="group" aria-label="The Oracle's Hall and its five altars">
        <ArtDefs />
        <Hall />
        {ALTARS.map((a, i) => (
          <AltarSprite key={a.id} alt={a} i={i} selected={inPlay && a.id === alt.id} judged={judged[a.id]?.verdict} reveal={api.revealed && !api.done} focus={focusIds.has(a.id)} onPick={() => pick(a.id)} />
        ))}
        {inPlay && (
          <>
            <Table alt={alt} shown={isOpen} focused={focusIds} active={api.phase === 'experiment' ? active : null} missed={missed ? `${missed.cell}#${missed.n}` : null} onCell={onCell} />
            <Scale alt={alt} triple={triple} onCycle={onCycle} focused={focusIds.has('scale')} />
          </>
        )}
        <rect x="-500" y="-300" width="2000" height="1240" fill="url(#vignette)" pointerEvents="none" />
      </svg>
      <BoardNote svgRef={svgRef} anchors={anchors} />
      {inPlay && (
        <div className="board-status forest-panel seal-bar">
          {live && active ? (
            <span className="altar-pad" role="group" aria-label={`Work out ${active.replace(':', ` ${alt.symbol} `)}`}>
              <b>{active.replace(':', ` ${alt.symbol} `)} =</b>
              {pad.map((v) => (
                <button key={v} className={`pad-key${inside(alt, v) ? '' : ' off'}`} title={inside(alt, v) ? undefined : 'Not a stone of this altar'} aria-label={inside(alt, v) ? String(v) : `${v}, not a stone`} onClick={() => answer(v)}>
                  {v}
                </button>
              ))}
              <button className="text-btn" aria-label="Stop working out this square" onClick={() => setActive(null)}>
                ✕
              </button>
            </span>
          ) : (
            <>
              {narrow && api.phase === 'experiment' && (
                <button className="text-btn" style={{ fontSize: '1.4rem', padding: '0 6px' }} aria-label="Previous altar" onClick={() => step(-1)}>
                  ‹
                </button>
              )}
              <span>
                <b>{narrow ? alt.short : alt.name}</b>
                {judged[alt.id] && <span className="phone-only"> {judged[alt.id].verdict === 'group' ? '✓' : '✗'}</span>}
              </span>
              {narrow && api.phase === 'experiment' && (
                <button className="text-btn" style={{ fontSize: '1.4rem', padding: '0 6px' }} aria-label="Next altar" onClick={() => step(1)}>
                  ›
                </button>
              )}
              {narrow && api.phase === 'experiment' ? (
                <button className="btn small ghost" onClick={() => setPhoneMode((v) => (v === 'table' ? 'scale' : 'table'))}>
                  {phoneMode === 'table' ? 'Scale' : 'Table'}
                </button>
              ) : null}
              <span>
                <span className="wide-only">Judged </span>
                <b>{judgedCount}</b> / 5
              </span>
            </>
          )}
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {`${alt.name} is open. ${judgedCount} of 5 altars judged.`}
      </p>
      {side}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The challenge                                                       */
/* ------------------------------------------------------------------ */

const ALL = ALTARS.map((a) => a.id);
const row = (alt: string, a: number, bs: number[]) => bs.map((b) => `${alt}:${a}:${b}`);

export const altars: LevelConfig = {
  id: 's2-altars',
  story: [
    {
      text: "The Oracle's Hall keeps five altars. Each holds a few numbered stones and a rule for combining any two of them.",
      focus: { vertices: ALL },
    },
    {
      text: 'The priests lit only the true altars: those whose stones and rule keep all the old laws. The Chaos raised false altars beside them, and the oracle has been silent ever since.',
    },
    {
      text: 'Combine the stones, test the laws, and judge each altar: true, or which law it breaks. When every altar is judged rightly, the oracle will speak again.',
      focus: { vertices: ALL },
    },
  ],
  objective: 'Judge all five altars: name each true one, and a law each false one breaks.',
  predict: {
    kind: 'count',
    prompt: 'Look at the five altars. How many of them do you think are true?',
    max: 5,
    unit: ['altar', 'altars'],
    token: 'candle',
    correct: (n) => n === 2,
    explain: (
      <>
        Only <b>two</b>, the Clock and Eight. The Altar of Four is not closed, the Falling Altar is not associative, and in the Altar of the Greatest nothing can be undone.
      </>
    ),
  },
  hints: [
    'Work out a whole row of the table. A red ✗ is a result that is not one of the stones.',
    'Find the stone that changes nothing: its row repeats the column stones. Then check that every row contains it, so every stone can get back.',
    'Clock and Eight are true. Four breaks closure (2 × 2), Falling breaks associativity (weigh 4, 2, 1), and Greatest breaks inverses (nothing brings 3 back to 0).',
  ],
  exam: {
    prompt: 'The stones 1, 2, 3, 4 are combined by multiplying and keeping the remainder after dividing by 5. Do they form a group?',
    options: [
      {
        id: 'yes',
        text: 'Yes: 1 is the identity, and 2 and 3, and 4 and 4, undo each other',
      },
      { id: 'closure', text: 'No: 4 × 4 = 16 is not one of the stones' },
      { id: 'inverses', text: 'No: 2 has no inverse' },
    ],
    correct: 'yes',
    explain: (
      <>
        16 leaves remainder 1, which is a stone: every product stays in the set. 1 changes nothing, 2 × 3 = 6 leaves 1, and 4 × 4 = 16 leaves 1. All four laws hold: it is a <b>group</b>.
      </>
    ),
  },
  Experiment,
  discover: () => ({
    title: 'The four laws of a group',
    steps: [
      {
        text: (
          <>
            The <b>Clock</b> keeps every law. Each sum is a stone (<b>closure</b>); grouping never matters (<b>associativity</b>); 0 changes nothing (<b>identity</b>); and each stone has a partner that brings it back to 0 (<b>inverses</b>):
            1 and 3, 2 and 2. A set with a rule that keeps all four is a <b>group</b>. Its table is a <b>Latin square</b>: every row and every column holds each stone exactly once.
          </>
        ),
        focus: { vertices: ['clock', 'clock:1:3', 'clock:3:1', 'clock:2:2'] },
      },
      {
        text: (
          <>
            <b>Closure.</b> At the Altar of Four, 2 × 2 = 4 leaves remainder 0, and 0 is not a stone. One result outside the set is enough to break this law.
          </>
        ),
        focus: { vertices: ['four', 'four:2:2'] },
      },
      {
        text: (
          <>
            <b>Associativity.</b> At the Falling Altar, (4 − 2) − 1 = 1, but 4 − (2 − 1) = 3. In a group, (a ∗ b) ∗ c must always equal a ∗ (b ∗ c), so brackets can be left out.
          </>
        ),
        focus: { vertices: ['falling', 'scale'] },
      },
      {
        text: (
          <>
            <b>Identity and inverses.</b> At the Altar of the Greatest, 0 changes nothing: it is the identity. But taking the larger never brings 3 back down to 0, so 3 has no inverse.
          </>
        ),
        focus: { vertices: ['greatest', ...row('greatest', 3, [0, 1, 2, 3])] },
      },
      {
        text: <>A group need not be a clock. At the Altar of Eight, 1 is the identity and every stone is its own inverse: 3 × 3 = 9 leaves 1. Different groups, same four laws.</>,
        focus: { vertices: ['eight', 'eight:3:3', 'eight:5:5', 'eight:7:7'] },
      },
    ],
  }),
};
