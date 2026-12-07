import { useEffect, useState } from 'react';
import { generators, isFieldRule, PRIMES, qinverse, qmul, qname, qorder, qpowers, qzeroPartners, ruleElements, ruleRoots, ruleDegree, ruleSize, ruleText, type Rule } from '../math/field';
import { mod, multOrder, phi, powMod } from '../math/ring';
import { QUESTS, type FieldLabView } from '../game/quests';
import { useGame } from '../game/store';
import { POLY_DEFAULT, PolyBench, PolyControls, polyView, sanitizePoly, type PolyState } from './PolyBench';

/* ------------------------------------------------------------------ */
/* What can be put on the bench                                        */
/* ------------------------------------------------------------------ */

type Bench = 'powers' | 'rule' | 'poly';

interface LabState {
  bench: Bench;
  /** The powers bench: the prime field 𝔽ₚ and the element picked in it. */
  p: number;
  a: number;
  /** The rule bench: α² = sα + t over 𝔽ᵣₚ, and the element picked, numbered a + b·p. */
  rp: number;
  /** The degree of the rule: 2 for α² = sα + t, 3 for α³ = uα² + sα + t. */
  rd: number;
  u: number;
  s: number;
  t: number;
  pick: number;
  /** The polynomial bench and its four tools. */
  poly: PolyState;
}

/** The pool of seven with 2 picked, and the Four-Fold Spire's rule. No lab quest is solved from the start. */
const DEFAULT: LabState = { bench: 'powers', p: 7, a: 2, rp: 2, rd: 2, u: 0, s: 1, t: 1, pick: 2, poly: POLY_DEFAULT };
const KEY = 'discreta.fieldlab.v1';
/** The fields the rule bench can build: of 4, 9 and 8 elements. */
const RULE_SIZES = [
  { p: 2, d: 2 },
  { p: 3, d: 2 },
  { p: 2, d: 3 },
];

function load(): LabState {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const s: LabState = { ...DEFAULT, ...parsed, poly: sanitizePoly(parsed.poly ?? {}) };
    const int = (x: number, lo: number, hi: number) => Number.isInteger(x) && x >= lo && x < hi;
    const ok =
      (s.bench === 'powers' || s.bench === 'rule' || s.bench === 'poly') &&
      PRIMES.includes(s.p) &&
      int(s.a, 1, s.p) &&
      RULE_SIZES.some((z) => z.p === s.rp && z.d === s.rd) &&
      int(s.s, 0, s.rp) &&
      int(s.t, 0, s.rp) &&
      int(s.u, 0, s.rp) &&
      int(s.pick, 0, s.rp ** s.rd);
    return ok ? s : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
const sup = (k: number) => String(k).replace(/\d/g, (d) => SUP[Number(d)]);
const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
const sub = (k: number) => String(k).replace(/\d/g, (d) => SUB[Number(d)]);

/* ------------------------------------------------------------------ */
/* The lab                                                              */
/* ------------------------------------------------------------------ */

export function FieldLab() {
  const { state: game, dispatch } = useGame();
  const [s, setS] = useState<LabState>(load);
  const set = (p: Partial<LabState>) => setS((cur) => ({ ...cur, ...p }));
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(s)), [s]);

  // Lab quests complete themselves as soon as the bench qualifies.
  const view: FieldLabView =
    s.bench === 'powers'
      ? { bench: 'powers', p: s.p, a: s.a, s: null, t: null }
      : s.bench === 'rule'
        ? { bench: 'rule', p: s.rp, a: s.pick, s: s.s, t: s.t, u: s.rd === 3 ? s.u : null }
        : { bench: 'poly', p: 0, a: 0, s: null, t: null, poly: polyView(s.poly) };
  const setPoly = (p: Partial<PolyState>) => setS((cur) => ({ ...cur, poly: { ...cur.poly, ...p } }));
  useEffect(() => {
    for (const q of QUESTS) {
      if (!q.fieldCheck || game.quests.includes(q.id)) continue;
      if (q.fieldCheck(view)) dispatch({ type: 'completeQuest', id: q.id });
    }
  });

  const pIndex = PRIMES.indexOf(s.p);
  const setP = (p: number) => set({ p, a: Math.min(s.a, p - 1) });
  // A rule of degree 3 starts as α³ = 1, which is no field: the Eight-Fold Spire is built, not handed over.
  const setSize = (rp: number, rd: number) =>
    rd === 3 && s.rd !== 3 ? set({ rp, rd, s: 0, t: 1, u: 0, pick: Math.min(s.pick, rp ** rd - 1) }) : set({ rp, rd, s: Math.min(s.s, rp - 1), t: Math.min(s.t, rp - 1), u: Math.min(s.u, rp - 1), pick: Math.min(s.pick, rp ** rd - 1) });
  const rule: Rule = s.rd === 3 ? { p: s.rp, s: s.s, t: s.t, u: s.u } : { p: s.rp, s: s.s, t: s.t };

  return (
    <div className="group-lab ring-lab field-lab">
      <div className="lab-toolbar" role="tablist" aria-label="Benches">
        <button role="tab" aria-selected={s.bench === 'powers'} className={`chip ${s.bench === 'powers' ? 'on' : ''}`} onClick={() => set({ bench: 'powers' })}>
          Powers in 𝔽ₚ
        </button>
        <button role="tab" aria-selected={s.bench === 'rule'} className={`chip ${s.bench === 'rule' ? 'on' : ''}`} onClick={() => set({ bench: 'rule' })}>
          Build a field of pⁿ
        </button>
        <button role="tab" aria-selected={s.bench === 'poly'} className={`chip ${s.bench === 'poly' ? 'on' : ''}`} onClick={() => set({ bench: 'poly' })}>
          Polynomials
        </button>
      </div>
      <div className="lab-controls">
        {s.bench === 'poly' ? (
          <PolyControls c={s.poly} set={setPoly} />
        ) : s.bench === 'powers' ? (
          <>
            <Stepper label="Prime p =" value={s.p} canLess={pIndex > 0} canMore={pIndex < PRIMES.length - 1} onLess={() => setP(PRIMES[pIndex - 1])} onMore={() => setP(PRIMES[pIndex + 1])} />
            <span className="muted">Press a row to study that element.</span>
          </>
        ) : (
          <>
            <span className="segmented" role="radiogroup" aria-label="Which field to build">
              {RULE_SIZES.map(({ p, d }) => {
                const on = s.rp === p && s.rd === d;
                return (
                  <button key={`${p}-${d}`} role="radio" aria-checked={on} className={`chip ${on ? 'on' : ''}`} onClick={() => setSize(p, d)}>
                    over 𝔽{sub(p)}: {p ** d} elements
                  </button>
                );
              })}
            </span>
            <span className="rule-set">
              {s.rd === 3 ? (
                <>
                  α³ =
                  <Stepper label="" value={s.u} canLess={s.u > 0} canMore={s.u < s.rp - 1} onLess={() => set({ u: s.u - 1 })} onMore={() => set({ u: s.u + 1 })} aria="u, the number of α²" />
                  α² +
                </>
              ) : (
                'α² ='
              )}
              <Stepper label="" value={s.s} canLess={s.s > 0} canMore={s.s < s.rp - 1} onLess={() => set({ s: s.s - 1 })} onMore={() => set({ s: s.s + 1 })} aria="s, the number of α" />
              α +
              <Stepper label="" value={s.t} canLess={s.t > 0} canMore={s.t < s.rp - 1} onLess={() => set({ t: s.t - 1 })} onMore={() => set({ t: s.t + 1 })} aria="t, the constant" />
            </span>
          </>
        )}
      </div>
      {s.bench === 'poly' ? <PolyBench c={s.poly} set={setPoly} /> : s.bench === 'powers' ? <Powers p={s.p} a={s.a} onPick={(a) => set({ a })} /> : <RuleBench rule={rule} pick={s.pick} onPick={(pick) => set({ pick })} />}
    </div>
  );
}

function Stepper({ label, value, canLess, canMore, onLess, onMore, aria }: { label: string; value: number; canLess: boolean; canMore: boolean; onLess: () => void; onMore: () => void; aria?: string }) {
  const name = aria ?? label;
  return (
    <span className="stepper">
      <button className="text-btn" aria-label={`Less: ${name}`} disabled={!canLess} onClick={onLess}>
        −
      </button>
      <span aria-live="polite">
        {label} <b>{value}</b>
      </span>
      <button className="text-btn" aria-label={`More: ${name}`} disabled={!canMore} onClick={onMore}>
        +
      </button>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Powers in 𝔽ₚ                                                         */
/* ------------------------------------------------------------------ */

function Powers({ p, a, onPick }: { p: number; a: number; onPick: (a: number) => void }) {
  const els = Array.from({ length: p - 1 }, (_, i) => i + 1);
  const gens = generators(p);
  const ord = multOrder(a, p)!;
  const inv = powMod(a, p - 2, p);
  const big = p > 11;
  const isGen = ord === p - 1;

  return (
    <div className="lab-bench">
      <div className="lab-split">
        <div>
          <div className="cayley-wrap">
            <table className={`cayley ring-table ${big ? 'big' : ''} ${p > 16 ? 'dense' : ''}`} aria-label={`Powers in the field of ${p}: each row is an element a, each column a power k`}>
              <thead>
                <tr>
                  <th scope="col" className="corner">
                    aᵏ
                  </th>
                  {els.map((k) => (
                    <th key={k} scope="col" className={k === p - 2 ? 'pick' : undefined}>
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {els.map((x) => (
                  <tr key={x}>
                    <th scope="row">
                      <button className={`row-btn ${x === a ? 'on' : ''} ${gens.includes(x) ? 'unit' : ''}`} onClick={() => onPick(x)} aria-pressed={x === a}>
                        {x}
                      </button>
                    </th>
                    {els.map((k) => {
                      const v = powMod(x, k, p);
                      return (
                        <td key={k} className={`${v === 1 ? 'one' : ''} ${x === a ? 'row-pick' : ''}`}>
                          {v}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted wheel-cap">
            <span className="key-swatch one" /> a 1: the power where the row comes back. The last column, k = {p - 1}, is all 1s: Fermat’s little theorem. {p > 2 && <>The underlined column, k = {p - 2}, holds every inverse. </>}Gold rows
            are generators.
          </p>
        </div>

        <aside className="lab-facts">
          <h3 className="perm-big">𝔽{sub(p)}</h3>
          <p className="verdict yes">
            {p} is prime: every a ≠ 0 has a{sup(p - 1)} = 1, and its inverse is a{sup(p - 2)}.
          </p>
          <h4>
            Generators · φ({p - 1}) = {phi(p - 1)}
          </h4>
          <div className="chips">
            {gens.map((g) => (
              <button key={g} className={`chip el unit ${g === a ? 'on' : ''}`} onClick={() => onPick(g)}>
                {g}
              </button>
            ))}
          </div>

          <h3 className="perm-big ring-pick">a = {a}</h3>
          <h4>Powers</h4>
          <p>
            {Array.from({ length: ord }, (_, k) => `${a}${sup(k + 1)} = ${powMod(a, k + 1, p)}`).join(', ')}, then they repeat. Its order is <b>{ord}</b>
            {ord === p - 1 ? '.' : `, which divides ${p - 1}.`}
          </p>
          <p className={`verdict ${isGen ? 'yes' : 'no'}`}>{isGen ? `A generator: its powers reach all ${p - 1} non-zero elements.` : `Not a generator: it reaches only ${ord} of the ${p - 1} non-zero elements.`}</p>
          <h4>Inverse by Fermat</h4>
          <p>
            {a}⁻¹ = {a}
            {sup(p - 2)} = {inv}, and {a} × {inv} = {a * inv}
            {a * inv >= p ? `, which leaves ${mod(a * inv, p)}` : ''}.
          </p>
        </aside>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Build a field of pⁿ                                                  */
/* ------------------------------------------------------------------ */

function RuleBench({ rule, pick, onPick }: { rule: Rule; pick: number; onPick: (x: number) => void }) {
  const els = ruleElements(rule);
  const q = ruleSize(rule);
  const field = isFieldRule(rule);
  const roots = ruleRoots(rule);
  const n = (x: number) => qname(x, rule.p);
  /** A name in brackets when it is a sum, for reading after × or before a power. */
  const pn = (x: number) => (/[+²]|\dα/.test(n(x)) ? `(${n(x)})` : n(x));
  const inv = qinverse(pick, rule);
  const partners = qzeroPartners(pick, rule);
  const pw = qpowers(pick, rule);
  const ord = qorder(pick, rule);
  const units = els.filter((x) => qinverse(x, rule) !== null);
  const gens = field ? els.filter((x) => qorder(x, rule) === q - 1) : [];
  const zds = els.filter((x) => qzeroPartners(x, rule).length > 0);
  const r0 = roots[0];

  return (
    <div className="lab-bench">
      <div className="lab-split">
        <div>
          <div className="cayley-wrap">
            <table className={`cayley ring-table field-table ${q > 4 ? 'big' : ''}`} aria-label={`Multiplication table of the ${q} elements a + bα with ${ruleText(rule)}: row element first, then column element`}>
              <thead>
                <tr>
                  <th scope="col" className="corner">
                    ×
                  </th>
                  {els.map((y) => (
                    <th key={y} scope="col" className={y === pick ? 'pick' : undefined}>
                      {n(y)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {els.map((x) => (
                  <tr key={x}>
                    <th scope="row">
                      <button className={`row-btn ${x === pick ? 'on' : ''} ${units.includes(x) ? 'unit' : zds.includes(x) ? 'zd' : ''}`} onClick={() => onPick(x)} aria-pressed={x === pick}>
                        {n(x)}
                      </button>
                    </th>
                    {els.map((y) => {
                      const v = qmul(x, y, rule);
                      const mark = v === 0 && x !== 0 && y !== 0 ? 'zero' : v === 1 ? 'one' : '';
                      return (
                        <td key={y} className={`${mark} ${x === pick ? 'row-pick' : ''}`}>
                          {n(v)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted wheel-cap">
            <span className="key-swatch one" /> a 1: the row and column are inverses. <span className="key-swatch zero" /> a 0 from two non-zero elements: zero divisors. Adding is always done part by part, counting round {rule.p}.
          </p>
        </div>

        <aside className="lab-facts">
          <h3 className="perm-big">{ruleText(rule)}</h3>
          <p className={`verdict ${field ? 'yes' : 'no'}`}>
            {field
              ? `A field of ${q} elements: no number r in 𝔽${sub(rule.p)} has r${ruleDegree(rule) === 2 ? '²' : '³'} = ${ruleText(rule).slice(5).replace(/α/g, 'r')}, so nothing breaks.`
              : `Not a field: r = ${roots.join(' and ')} satisfies the rule in 𝔽${sub(rule.p)}, so ${n(((rule.p - r0) % rule.p) + rule.p)}${r0 ? `, which is α − ${r0},` : ''} is a zero divisor.`}
          </p>
          <h4>
            Units · {units.length} of {q - 1}
          </h4>
          <div className="chips">
            {units.map((u) => (
              <button key={u} className={`chip el unit ${u === pick ? 'on' : ''}`} onClick={() => onPick(u)}>
                {n(u)}
              </button>
            ))}
          </div>
          {field ? (
            <>
              <h4>
                Generators · φ({q - 1}) = {gens.length}
              </h4>
              <div className="chips">
                {gens.map((g) => (
                  <button key={g} className={`chip el unit ${g === pick ? 'on' : ''}`} onClick={() => onPick(g)}>
                    {n(g)}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <h4>Zero divisors</h4>
              <div className="chips">
                {zds.map((z) => (
                  <button key={z} className={`chip el zd ${z === pick ? 'on' : ''}`} onClick={() => onPick(z)}>
                    {n(z)}
                  </button>
                ))}
              </div>
            </>
          )}

          <h3 className="perm-big ring-pick">{n(pick)}</h3>
          <p>
            {pick === 0
              ? '0 multiplies everything to 0, and has no inverse.'
              : inv !== null
                ? `A unit. Its inverse is ${n(inv)}: ${pn(pick)} × ${pn(inv)} = 1.${inv === pick ? ' It is its own inverse.' : ''}`
                : `A zero divisor: it multiplies ${partners.map(n).join(', ')} to 0, and has no inverse.`}
          </p>
          {pick !== 0 && (
            <>
              <h4>Powers</h4>
              <p>
                {pw.map((x, k) => `${pn(pick)}${sup(k + 1)} = ${n(x)}`).join(', ')}, then they repeat.
                {ord !== null && ` Its order is ${ord}${field && ord === q - 1 ? `: a generator of all ${q - 1} non-zero elements.` : '.'}`}
              </p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
