import { useEffect, useState } from 'react';
import { add, elements, gcd, inverseOf, isDomain, isIdempotent, isNilpotent, isUnit, isZeroDivisor, mod, mul, multOrder, phi, powersOf, solutions, units, zeroDivisors } from '../math/ring';
import { QUESTS, type RingLabView } from '../game/quests';
import { useGame } from '../game/store';
import { CIPHER_DEFAULT, CipherBench, CipherControls, cipherView, sanitizeCipher, type CipherState } from './CipherBench';

/* ------------------------------------------------------------------ */
/* What can be put on the bench                                        */
/* ------------------------------------------------------------------ */

type Bench = 'tables' | 'solve' | 'cipher';
type Op = '+' | '×';

interface LabState {
  bench: Bench;
  n: number;
  op: Op;
  /** The element picked on the tables bench, and the a of a × x = c. */
  a: number;
  c: number;
  /** The cipher bench and its four tools. */
  cipher: CipherState;
}

/** The Great Cauldron's six measures, with 2 picked. No lab quest is solved from the start. */
const DEFAULT: LabState = { bench: 'tables', n: 6, op: '×', a: 2, c: 4, cipher: CIPHER_DEFAULT };
const KEY = 'discreta.ringlab.v1';
const MIN_N = 2;
const MAX_N = 16;

function load(): LabState {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const s: LabState = { ...DEFAULT, ...parsed, cipher: sanitizeCipher(parsed.cipher ?? {}) };
    const ok = (x: number) => Number.isInteger(x) && x >= 0 && x < s.n;
    return Number.isInteger(s.n) && s.n >= MIN_N && s.n <= MAX_N && ok(s.a) && ok(s.c) && (s.op === '+' || s.op === '×') && (s.bench === 'tables' || s.bench === 'solve' || s.bench === 'cipher') ? s : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
const sup = (k: number) => String(k).replace(/\d/g, (d) => SUP[Number(d)]);
const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
const sub = (k: number) => String(k).replace(/\d/g, (d) => SUB[Number(d)]);
const list = (xs: number[]) => (xs.length ? xs.join(', ') : 'none');

/* ------------------------------------------------------------------ */
/* The lab                                                              */
/* ------------------------------------------------------------------ */

export function RingLab() {
  const { state: game, dispatch } = useGame();
  const [s, setS] = useState<LabState>(load);
  const set = (p: Partial<LabState>) => setS((cur) => ({ ...cur, ...p }));
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(s)), [s]);

  // Lab quests complete themselves as soon as the bench qualifies.
  const view: RingLabView = { bench: s.bench, n: s.n, a: s.a, c: s.bench === 'solve' ? s.c : null, cipher: s.bench === 'cipher' ? cipherView(s.cipher) : undefined };
  const setCipher = (p: Partial<CipherState>) => setS((cur) => ({ ...cur, cipher: { ...cur.cipher, ...p } }));
  useEffect(() => {
    for (const q of QUESTS) {
      if (!q.ringCheck || game.quests.includes(q.id)) continue;
      if (q.ringCheck(view)) dispatch({ type: 'completeQuest', id: q.id });
    }
  });

  const setN = (n: number) => set({ n, a: Math.min(s.a, n - 1), c: Math.min(s.c, n - 1) });

  return (
    <div className="group-lab ring-lab">
      <div className="lab-toolbar" role="tablist" aria-label="Benches">
        <button role="tab" aria-selected={s.bench === 'tables'} className={`chip ${s.bench === 'tables' ? 'on' : ''}`} onClick={() => set({ bench: 'tables' })}>
          The tables of ℤₙ
        </button>
        <button role="tab" aria-selected={s.bench === 'solve'} className={`chip ${s.bench === 'solve' ? 'on' : ''}`} onClick={() => set({ bench: 'solve' })}>
          Solve a × x = c
        </button>
        <button role="tab" aria-selected={s.bench === 'cipher'} className={`chip ${s.bench === 'cipher' ? 'on' : ''}`} onClick={() => set({ bench: 'cipher' })}>
          Cipher bench
        </button>
      </div>
      <div className="lab-controls">
        {s.bench !== 'cipher' && <Stepper label="Measures n =" value={s.n} min={MIN_N} max={MAX_N} onChange={setN} />}
        {s.bench === 'cipher' ? (
          <CipherControls c={s.cipher} set={setCipher} />
        ) : s.bench === 'tables' ? (
          <>
            <span className="segmented" role="radiogroup" aria-label="Which table">
              {(['+', '×'] as Op[]).map((op) => (
                <button key={op} role="radio" aria-checked={s.op === op} className={`chip ${s.op === op ? 'on' : ''}`} onClick={() => set({ op })}>
                  {op === '+' ? 'Pouring +' : 'Brewing ×'}
                </button>
              ))}
            </span>
            <span className="muted">Press a row to study that element.</span>
          </>
        ) : (
          <>
            <Stepper label="a =" value={s.a} min={0} max={s.n - 1} onChange={(a) => set({ a })} />
            <Stepper label="c =" value={s.c} min={0} max={s.n - 1} onChange={(c) => set({ c })} />
          </>
        )}
      </div>
      {s.bench === 'cipher' ? <CipherBench c={s.cipher} set={setCipher} /> : s.bench === 'tables' ? <Tables n={s.n} op={s.op} a={s.a} onPick={(a) => set({ a })} /> : <Solve n={s.n} a={s.a} c={s.c} />}
    </div>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <span className="stepper">
      <button className="text-btn" aria-label={`Less: ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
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
/* The tables                                                           */
/* ------------------------------------------------------------------ */

function Table({ n, op, a, onPick }: { n: number; op: Op; a: number; onPick: (a: number) => void }) {
  const els = elements(n);
  const f = op === '+' ? add : mul;
  const big = n > 9;
  return (
    <div className="cayley-wrap">
      <table className={`cayley ring-table ${big ? 'big' : ''}`} aria-label={`${op === '+' ? 'Addition' : 'Multiplication'} table of the integers modulo ${n}: row element first, then column element`}>
        <thead>
          <tr>
            <th scope="col" className="corner">
              {op}
            </th>
            {els.map((b) => (
              <th key={b} scope="col" className={b === a ? 'pick' : undefined}>
                {b}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {els.map((x) => (
            <tr key={x} className={x === a ? 'pick' : undefined}>
              <th scope="row">
                <button className={`row-btn ${x === a ? 'on' : ''} ${op === '×' ? (isUnit(x, n) ? 'unit' : isZeroDivisor(x, n) ? 'zd' : '') : ''}`} onClick={() => onPick(x)} aria-pressed={x === a}>
                  {x}
                </button>
              </th>
              {els.map((y) => {
                const r = f(x, y, n);
                const mark = op === '×' ? (r === 0 && x !== 0 && y !== 0 ? 'zero' : r === 1 ? 'one' : '') : r === 0 ? 'one' : '';
                return (
                  <td key={y} className={`${mark} ${x === a ? 'row-pick' : ''}`}>
                    {r}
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

function Tables({ n, op, a, onPick }: { n: number; op: Op; a: number; onPick: (a: number) => void }) {
  const us = units(n);
  const zds = zeroDivisors(n);
  const field = isDomain(n);
  const inv = inverseOf(a, n);
  const partners = elements(n).filter((b) => b !== 0 && mul(a, b, n) === 0);
  const pw = powersOf(a, n);
  const ord = multOrder(a, n);
  const addOrder = n / gcd(a, n);
  const multiples = Array.from({ length: addOrder }, (_, k) => mul(k + 1, a, n));

  return (
    <div className="lab-bench">
      <div className="lab-split">
        <div>
          <Table n={n} op={op} a={a} onPick={onPick} />
          <p className="muted wheel-cap">
            {op === '×' ? (
              <>
                <span className="key-swatch one" /> a 1: the row and column are each other’s keys. <span className="key-swatch zero" /> a 0 from two non-zero measures: zero divisors.
              </>
            ) : (
              <>
                <span className="key-swatch one" /> a 0: the row and column undo each other by pouring.
              </>
            )}
          </p>
        </div>

        <aside className="lab-facts">
          <h3 className="perm-big">ℤ{sub(n)}</h3>
          <p className={`verdict ${field ? 'yes' : 'no'}`}>{field ? `${n} is prime: a field. Every non-zero element has a key.` : `${n} is not prime: zero divisors lurk.`}</p>
          <h4>
            Units · φ({n}) = {phi(n)}
          </h4>
          <div className="chips">
            {us.map((u) => (
              <button key={u} className={`chip el unit ${u === a ? 'on' : ''}`} onClick={() => onPick(u)}>
                {u}
              </button>
            ))}
          </div>
          <h4>Zero divisors</h4>
          {zds.length ? (
            <div className="chips">
              {zds.map((z) => (
                <button key={z} className={`chip el zd ${z === a ? 'on' : ''}`} onClick={() => onPick(z)}>
                  {z}
                </button>
              ))}
            </div>
          ) : (
            <p className="muted">None: no two non-zero elements multiply to 0.</p>
          )}

          <h3 className="perm-big ring-pick">a = {a}</h3>
          <p>
            {a === 0
              ? 'Empty: it brews everything to 0, and has no key.'
              : inv !== null
                ? `A unit. Its key is ${inv}: ${a} × ${inv} = ${a * inv}, which leaves 1.${inv === a ? ` ${a} is its own key.` : ''}`
                : `A zero divisor: it brews ${list(partners)} to 0, and has no key. It shares the factor ${gcd(a, n)} with ${n}.`}
          </p>
          <h4>Pouring</h4>
          <p>
            Its undoing by pouring is −{a} = {mod(-a, n)}. Pouring {a} again and again visits {list(multiples)}: {addOrder === n ? 'every mark' : `only ${addOrder} of the ${n} marks`}.
          </p>
          <h4>Powers</h4>
          <p>
            {pw.map((x, k) => (
              <span key={k}>
                {a}
                {sup(k + 1)} = {x}
                {k < pw.length - 1 ? ', ' : ''}
              </span>
            ))}
            , then they repeat.
            {ord !== null && ` ${a}${sup(ord)} = 1: its order under × is ${ord}.`}
          </p>
          {(isNilpotent(a, n) || (isIdempotent(a, n) && a > 1)) && (
            <p className="verdict yes">{isNilpotent(a, n) ? `Nilpotent: a power of ${a} is 0, though ${a} is not.` : `Idempotent: ${a} × ${a} = ${a * a}, which leaves ${a} itself.`}</p>
          )}
        </aside>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Solve a × x = c                                                      */
/* ------------------------------------------------------------------ */

function Solve({ n, a, c }: { n: number; a: number; c: number }) {
  const xs = solutions(a, c, n);
  const d = gcd(a, n);
  const inv = inverseOf(a, n);
  const els = elements(n);

  return (
    <div className="lab-bench">
      <div className="lab-split">
        <div>
          <p className="perm-big">
            {a} × x = {c} <span className="muted">in ℤ{sub(n)}</span>
          </p>
          <div className="cayley-wrap">
            <table className={`cayley ring-table ${n > 9 ? 'big' : ''}`} aria-label={`${a} times x for every x`}>
              <tbody>
                <tr>
                  <th scope="row">x</th>
                  {els.map((x) => (
                    <th key={x} scope="col">
                      {x}
                    </th>
                  ))}
                </tr>
                <tr>
                  <th scope="row">{a} × x</th>
                  {els.map((x) => {
                    const r = mul(a, x, n);
                    return (
                      <td key={x} className={r === c ? 'one' : ''}>
                        {r}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
          <p className="muted wheel-cap">
            <span className="key-swatch one" /> where {a} × x leaves {c}: the answers.
          </p>
        </div>

        <aside className="lab-facts">
          <h3 className="perm-big">{xs.length === 0 ? 'No answer' : xs.length === 1 ? 'Exactly one answer' : `${xs.length} answers`}</h3>
          <p>
            <b>{xs.length ? `x = ${xs.join(', ')}` : 'No x works.'}</b>
          </p>
          <h4>Why</h4>
          {inv !== null ? (
            <p>
              {a} is a unit with key {inv}. Multiply both sides by it: x = {inv} × {c} = {inv * c}
              {inv * c >= n ? `, which leaves ${mul(inv, c, n)}` : ''}. With a key there is always exactly one answer.
            </p>
          ) : a === 0 ? (
            <p>0 × x is always 0, so {c === 0 ? 'every x works' : 'no x works'}.</p>
          ) : (
            <p>
              {a} shares the factor d = {d} with {n}, so {a} × x only ever lands on multiples of {d}. {c % d === 0 ? `${c} is one, so there are exactly ${d} answers, ${n / d} apart.` : `${c} is not one, so there is no answer.`}
            </p>
          )}
          <h4>The rule</h4>
          <p className="muted">With d = gcd(a, n): a × x = c has no answer if d does not divide c, and exactly d answers if it does.</p>
        </aside>
      </div>
    </div>
  );
}
