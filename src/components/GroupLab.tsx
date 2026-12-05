import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  associativityFailure,
  closureFailure,
  cyclic,
  dihedral,
  findIdentity,
  firstBrokenRule,
  fromRule,
  inverses,
  isAbelian,
  order,
  powers,
  subgroups,
  brokenRules,
  type Group,
  type GroupRule,
} from '../math/group';
import { QUESTS, type GroupLabView } from '../game/quests';
import { useGame } from '../game/store';
import { MOVE_NAME } from '../levels/symmetria/Seal';

/* ------------------------------------------------------------------ */
/* What can be put on the bench                                        */
/* ------------------------------------------------------------------ */

type Bench = 'explore' | 'rule';
type Family = 'cyclic' | 'dihedral';

interface LabState {
  bench: Bench;
  family: Family;
  n: number;
  selected: string | null;
  subgroup: string | null;
  rule: string;
  m: number;
}

const DEFAULT: LabState = { bench: 'explore', family: 'cyclic', n: 12, selected: null, subgroup: null, rule: 'add', m: 6 };
const KEY = 'discreta.grouplab.v1';

const RANGE: Record<Family, [number, number]> = { cyclic: [2, 12], dihedral: [3, 6] };

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const mod = (x: number, n: number) => ((x % n) + n) % n;

interface Rule {
  id: string;
  name: string;
  symbol: string;
  stones: (m: number) => number[];
  rule: (m: number) => (a: number, b: number) => number;
}

const RULES: Rule[] = [
  { id: 'add', name: 'Add, round an m-hour clock', symbol: '+', stones: (m) => range(0, m - 1), rule: (m) => (a, b) => mod(a + b, m) },
  { id: 'sub', name: 'Subtract, round an m-hour clock', symbol: '−', stones: (m) => range(0, m - 1), rule: (m) => (a, b) => mod(a - b, m) },
  { id: 'mul', name: 'Multiply, keep the remainder by m', symbol: '×', stones: (m) => range(0, m - 1), rule: (m) => (a, b) => mod(a * b, m) },
  { id: 'mul-no0', name: 'Multiply by m, leaving out 0', symbol: '×', stones: (m) => range(1, m - 1), rule: (m) => (a, b) => mod(a * b, m) },
  { id: 'units', name: 'Multiply by m, only numbers sharing no factor with m', symbol: '×', stones: (m) => range(1, m - 1).filter((k) => gcd(k, m) === 1), rule: (m) => (a, b) => mod(a * b, m) },
  { id: 'max', name: 'Keep the larger', symbol: '∨', stones: (m) => range(0, m - 1), rule: () => Math.max },
  { id: 'min', name: 'Keep the smaller', symbol: '∧', stones: (m) => range(0, m - 1), rule: () => Math.min },
];
const ruleById = (id: string) => RULES.find((r) => r.id === id) ?? RULES[0];

const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
/** Short names for table cells: numbers for clocks; e, r, r², s, sr, … for the symmetries of an n-gon (s = flip, then r = turn). */
function shortName(family: Family, x: string) {
  if (family === 'cyclic') return x;
  const k = Number(x.slice(1));
  const turn = k === 0 ? '' : k === 1 ? 'r' : `r${SUP[k]}`;
  return x[0] === 'r' ? turn || 'e' : `s${turn}`;
}
function longName(family: Family, n: number, x: string) {
  if (family === 'cyclic') return x;
  if (n === 4) return MOVE_NAME[x];
  const k = Number(x.slice(1));
  if (x[0] === 'r') return k === 0 ? 'Rest' : `Turn ${k}/${n}`;
  return k === 0 ? 'Flip ↔' : `Flip ↔, then turn ${k}/${n}`;
}

/** One colour per element, spread round the wheel, for the patterns in the table. */
const tint = (i: number, count: number) => `hsl(${Math.round((i * 360) / count + 30)} 42% 82%)`;

function load(): LabState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULT, ...JSON.parse(raw) } : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

/* ------------------------------------------------------------------ */
/* The lab                                                              */
/* ------------------------------------------------------------------ */

export function GroupLab() {
  const { state: game, dispatch } = useGame();
  const [s, setS] = useState<LabState>(load);
  const set = (p: Partial<LabState>) => setS((cur) => ({ ...cur, ...p }));
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(s)), [s]);

  const group: Group = useMemo(() => (s.family === 'cyclic' ? cyclic(s.n) : dihedral(s.n)), [s.family, s.n]);
  const subs = useMemo(() => subgroups(group), [group]);
  const rule = ruleById(s.rule);
  const stones = rule.stones(s.m);
  const raw = rule.rule(s.m);
  const magma = useMemo(() => fromRule(stones, raw), [s.rule, s.m]); // eslint-disable-line react-hooks/exhaustive-deps

  const selected = s.selected && group.elements.includes(s.selected) ? s.selected : null;
  const generators = group.elements.filter((x) => order(group, x) === group.elements.length);
  const broken = s.bench === 'rule' ? brokenRules(magma) : null;

  // Lab quests complete themselves as soon as the bench qualifies.
  const view: GroupLabView = {
    bench: s.bench,
    family: s.family,
    n: s.n,
    selected,
    selectedOrder: selected ? order(group, selected) : null,
    generators: generators.length,
    rule: s.rule,
    m: s.m,
    broken,
  };
  useEffect(() => {
    for (const q of QUESTS) {
      if (!q.groupCheck || game.quests.includes(q.id)) continue;
      if (q.groupCheck(view)) dispatch({ type: 'completeQuest', id: q.id });
    }
  });

  return (
    <div className="group-lab">
      <div className="lab-toolbar" role="tablist" aria-label="Benches">
        <button role="tab" aria-selected={s.bench === 'explore'} className={`chip ${s.bench === 'explore' ? 'on' : ''}`} onClick={() => set({ bench: 'explore' })}>
          Explore a group
        </button>
        <button role="tab" aria-selected={s.bench === 'rule'} className={`chip ${s.bench === 'rule' ? 'on' : ''}`} onClick={() => set({ bench: 'rule' })}>
          Test a rule
        </button>
      </div>
      {s.bench === 'explore' ? (
        <Explore s={s} set={set} group={group} subs={subs} selected={selected} generators={generators} />
      ) : (
        <RuleBench s={s} set={set} rule={rule} stones={stones} raw={raw} broken={broken!} magma={magma} />
      )}
    </div>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <span className="stepper">
      <button className="text-btn" aria-label={`Fewer: ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
        −
      </button>
      <span aria-live="polite">
        {label} <b>{value}</b>
      </span>
      <button className="text-btn" aria-label={`More: ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
        +
      </button>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Explore a group                                                      */
/* ------------------------------------------------------------------ */

function Explore({
  s,
  set,
  group,
  subs,
  selected,
  generators,
}: {
  s: LabState;
  set: (p: Partial<LabState>) => void;
  group: Group;
  subs: string[][];
  selected: string | null;
  generators: string[];
}) {
  const els = group.elements;
  const name = (x: string) => shortName(s.family, x);
  const sub = s.subgroup ? subs.find((h) => h.join(',') === s.subgroup) : undefined;
  const highlight = new Set(selected ? powers(group, selected) : sub ?? []);
  const total = els.length;
  const sizes = [...new Set(subs.map((h) => h.length))];

  const switchFamily = (family: Family) => {
    const [lo, hi] = RANGE[family];
    set({ family, n: Math.min(hi, Math.max(lo, s.n)), selected: null, subgroup: null });
  };

  return (
    <div className="lab-bench">
      <div className="lab-controls">
        <span className="segmented" role="radiogroup" aria-label="Kind of group">
          <button role="radio" aria-checked={s.family === 'cyclic'} className={`chip ${s.family === 'cyclic' ? 'on' : ''}`} onClick={() => switchFamily('cyclic')}>
            Clock ℤₙ
          </button>
          <button role="radio" aria-checked={s.family === 'dihedral'} className={`chip ${s.family === 'dihedral' ? 'on' : ''}`} onClick={() => switchFamily('dihedral')}>
            Symmetries Dₙ
          </button>
        </span>
        <Stepper label={s.family === 'cyclic' ? 'Hours n =' : 'Corners n ='} value={s.n} min={RANGE[s.family][0]} max={RANGE[s.family][1]} onChange={(n) => set({ n, selected: null, subgroup: null })} />
      </div>

      <div className="lab-split">
        <Table
          elements={els}
          name={name}
          longName={(x) => longName(s.family, s.n, x)}
          symbol={s.family === 'cyclic' ? '+' : '∘'}
          op={(a, b) => group.op(a, b)}
          inSet={() => true}
          highlight={highlight}
          onRow={(x) => set({ selected: x === selected ? null : x, subgroup: null })}
          selected={selected}
        />

        <aside className="lab-facts">
          <h3>{s.family === 'cyclic' ? `ℤ${toSub(s.n)}: adding on a ${s.n}-hour clock` : `D${toSub(s.n)}: the symmetries of a ${s.n}-gon`}</h3>
          <p className="muted">
            {total} elements · {isAbelian(group) ? 'order never matters (abelian)' : 'order matters (not abelian)'}
            {s.family === 'dihedral' && (
              <>
                <br />s is Flip ↔ and r turns by 1/{s.n}; sr² means flip, then turn twice.
              </>
            )}
          </p>

          <h4>Choose an element</h4>
          <p className="muted">Press a row of the table, or one of these.</p>
          <div className="chips">
            {els.map((x, i) => (
              <button key={x} className={`chip el ${x === selected ? 'on' : ''}`} style={{ background: x === selected ? undefined : tint(i, total) }} onClick={() => set({ selected: x === selected ? null : x, subgroup: null })} title={longName(s.family, s.n, x)}>
                {name(x)}
              </button>
            ))}
          </div>
          {selected && (
            <p>
              <b>{longName(s.family, s.n, selected)}</b> has order <b>{order(group, selected)}</b>: {powers(group, selected).map(name).join(', ')}, then back to {name(group.identity)}. These form a subgroup, shown in the table.
            </p>
          )}

          <h4>Generators</h4>
          <p>
            {generators.length ? (
              <>
                {generators.map(name).join(', ')}: each reaches all {total} elements on its own. The group is <b>cyclic</b>.
              </>
            ) : (
              <>None: no single element reaches everything, so this group is not cyclic.</>
            )}
          </p>

          <h4>Subgroups</h4>
          <p className="muted">
            {subs.length} in all, of sizes {sizes.join(', ')}. Every size divides {total} (Lagrange).
          </p>
          <ul className="sub-list">
            {subs.map((h) => {
              const k = h.join(',');
              return (
                <li key={k}>
                  <button className={`text-btn ${s.subgroup === k ? 'on' : ''}`} onClick={() => set({ subgroup: s.subgroup === k ? null : k, selected: null })}>
                    <b>{h.length}</b>: {'{'}
                    {h.map(name).join(', ')}
                    {'}'}
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </div>
  );
}

const toSub = (n: number) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]);

/* ------------------------------------------------------------------ */
/* Test a rule                                                          */
/* ------------------------------------------------------------------ */

const LAW_NAME: Record<GroupRule, string> = { closure: 'Closure', associativity: 'Associativity', identity: 'Identity', inverses: 'Inverses' };

function RuleBench({
  s,
  set,
  rule,
  stones,
  raw,
  broken,
  magma,
}: {
  s: LabState;
  set: (p: Partial<LabState>) => void;
  rule: Rule;
  stones: number[];
  raw: (a: number, b: number) => number;
  broken: GroupRule[];
  magma: ReturnType<typeof fromRule>;
}) {
  const sym = rule.symbol;
  const e = findIdentity(magma);
  const inv = inverses(magma);
  const close = closureFailure(magma);
  const assoc = associativityFailure(magma);
  const lacking = magma.elements.find((x) => inv[x] === null);

  const laws: { law: GroupRule; ok: boolean; why: ReactNode }[] = [
    {
      law: 'closure',
      ok: !close,
      why: close ? (
        <>
          {close[0]} {sym} {close[1]} = {raw(Number(close[0]), Number(close[1]))}, which is not in the set.
        </>
      ) : (
        'Every result in the table is in the set.'
      ),
    },
    {
      law: 'associativity',
      ok: !assoc,
      why: assoc ? (
        (() => {
          const [a, b, c] = assoc.map(Number);
          return (
            <>
              ({a} {sym} {b}) {sym} {c} = {raw(raw(a, b), c)}, but {a} {sym} ({b} {sym} {c}) = {raw(a, raw(b, c))}.
            </>
          );
        })()
      ) : (
        'However three elements are grouped, the result is the same.'
      ),
    },
    { law: 'identity', ok: e !== null, why: e !== null ? <>{e} changes nothing, on either side.</> : 'No element leaves every other unchanged on both sides.' },
    {
      law: 'inverses',
      ok: e !== null && !lacking,
      why: e === null ? 'Without an identity there is nothing to get back to.' : lacking ? <>{lacking} has no partner that brings it back to {e}.</> : <>Every element has a partner that brings it back to {e}.</>,
    },
  ];

  return (
    <div className="lab-bench">
      <div className="lab-controls">
        <label className="select-label">
          Rule{' '}
          <select value={s.rule} onChange={(ev) => set({ rule: ev.target.value })}>
            {RULES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
        <Stepper label="m =" value={s.m} min={2} max={10} onChange={(m) => set({ m })} />
      </div>

      <div className="lab-split">
        {stones.length ? (
          <Table
            elements={stones.map(String)}
            name={(x) => x}
            longName={(x) => x}
            symbol={sym}
            op={(a, b) => String(raw(Number(a), Number(b)))}
            inSet={(x) => stones.includes(Number(x))}
            highlight={new Set()}
            selected={null}
          />
        ) : (
          <p className="muted">This rule leaves no numbers for m = {s.m}.</p>
        )}

        <aside className="lab-facts">
          <h3>
            {'{'}
            {stones.join(', ')}
            {'}'} with {sym}
          </h3>
          <p className={`verdict ${broken.length ? 'no' : 'yes'}`}>{broken.length ? `Not a group: it breaks ${broken.map((b) => LAW_NAME[b].toLowerCase()).join(' and ')}.` : 'A group: all four laws hold.'}</p>
          <ul className="law-list">
            {laws.map((l) => (
              <li key={l.law} className={l.ok ? 'ok' : 'bad'}>
                <b>
                  {l.ok ? '✓' : '✗'} {LAW_NAME[l.law]}
                </b>
                <span>{l.why}</span>
              </li>
            ))}
          </ul>
          {firstBrokenRule(magma) === null && s.rule !== 'add' && <p className="muted">A group that is not simply adding hours. Compare its table with a clock of the same size.</p>}
        </aside>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The table                                                            */
/* ------------------------------------------------------------------ */

function Table({
  elements,
  name,
  longName,
  symbol,
  op,
  inSet,
  highlight,
  onRow,
  selected,
}: {
  elements: string[];
  name: (x: string) => string;
  longName: (x: string) => string;
  symbol: string;
  op: (a: string, b: string) => string;
  inSet: (x: string) => boolean;
  highlight: Set<string>;
  onRow?: (x: string) => void;
  selected: string | null;
}) {
  const idx = new Map(elements.map((x, i) => [x, i]));
  const dim = highlight.size > 0;
  const big = elements.length > 9;
  return (
    <div className="cayley-wrap">
      <table className={`cayley ${big ? 'big' : ''}`} aria-label="Combining table: row element first, then column element">
        <thead>
          <tr>
            <th scope="col" className="corner">
              {symbol}
            </th>
            {elements.map((b) => (
              <th key={b} scope="col" title={longName(b)}>
                {name(b)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {elements.map((a) => (
            <tr key={a}>
              <th scope="row" title={longName(a)}>
                {onRow ? (
                  <button className={`row-btn ${a === selected ? 'on' : ''}`} onClick={() => onRow(a)} aria-pressed={a === selected}>
                    {name(a)}
                  </button>
                ) : (
                  name(a)
                )}
              </th>
              {elements.map((b) => {
                const r = op(a, b);
                const ok = inSet(r);
                const lit = highlight.has(a) && highlight.has(b);
                return (
                  <td key={b} className={`${ok ? '' : 'out'} ${dim && !lit ? 'dim' : ''} ${lit ? 'lit' : ''}`} style={ok ? { background: tint(idx.get(r)!, elements.length) } : undefined}>
                    {ok ? name(r) : `${r}✗`}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
