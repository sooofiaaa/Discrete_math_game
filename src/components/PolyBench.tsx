import type { PolyView } from '../game/quests';
import { NumIn } from './CipherBench';
import {
  degree,
  evalAt,
  factor,
  factorText,
  interpolateAt,
  irreducibleIndices,
  isIrreducible,
  KEYHOLDERS,
  KEYS_P,
  lagrangeWeight,
  monicAt,
  polyDivMod,
  polyText,
  reduce,
  roots,
  SCROLL_P,
  SCROLL_TORN,
  SCROLL_XS,
  scrollValue,
  splits,
  sup,
  type Poly,
} from '../math/poly';

/* ------------------------------------------------------------------ */
/* What the polynomial bench holds                                      */
/* ------------------------------------------------------------------ */

export type PolyTool = 'realms' | 'hunt' | 'scroll' | 'keys';

export interface PolyState {
  tool: PolyTool;
  /** Two realms: whole-number coefficients from the constant up to x⁵, and the two primes. */
  fc: number[];
  fp1: number;
  fp2: number;
  /** The hunt: the prime, the degree, the polynomials marked irreducible (by number), whether the marks were checked, and the one under study. */
  hp: number;
  hd: number;
  hmarks: number[];
  hcheck: boolean;
  hsel: number;
  /** The torn scroll: the player's spell, constant first. */
  sc: number[];
  /** The three keys: the secret, the two hiding coefficients, and the keyholders who came. */
  ks: number;
  k1: number;
  k2: number;
  kh: number[];
}

export const REALM_PRIMES = [2, 3, 5, 7, 11, 13];
export const HUNT_PRIMES = [2, 3];
export const huntDegrees = (p: number) => (p === 2 ? [2, 3, 4] : [2, 3]);
const MAX_COEF = 99;
const TERMS = ['', 'x', 'x²', 'x³', 'x⁴', 'x⁵'];

/** x² + 1 over 𝔽₃ and 𝔽₇, where it is irreducible both times. No polynomial quest is solved from the start. */
export const POLY_DEFAULT: PolyState = { tool: 'realms', fc: [1, 0, 1, 0, 0, 0], fp1: 3, fp2: 7, hp: 2, hd: 2, hmarks: [], hcheck: false, hsel: 0, sc: [0, 0, 0], ks: 7, k1: 3, k2: 5, kh: [] };

const int = (x: unknown, lo: number, hi: number, dflt: number) => (typeof x === 'number' && Number.isInteger(x) && x >= lo && x <= hi ? x : dflt);
const intList = (x: unknown, len: number, lo: number, hi: number, dflt: number[]) => (Array.isArray(x) && x.length === len && x.every((c) => int(c, lo, hi, NaN) === c) ? (x as number[]) : dflt);
const subset = (x: unknown, ok: (n: number) => boolean) => (Array.isArray(x) ? [...new Set(x.filter((n) => typeof n === 'number' && ok(n)))].sort((a, b) => a - b) : []);

/** Repair a polynomial-bench state read from storage, field by field. */
export function sanitizePoly(raw: Partial<PolyState>): PolyState {
  const d = POLY_DEFAULT;
  const tool: PolyTool = raw.tool === 'hunt' || raw.tool === 'scroll' || raw.tool === 'keys' ? raw.tool : 'realms';
  const hp = HUNT_PRIMES.includes(raw.hp as number) ? (raw.hp as number) : d.hp;
  const hd = huntDegrees(hp).includes(raw.hd as number) ? (raw.hd as number) : d.hd;
  const size = hp ** hd;
  return {
    tool,
    fc: intList(raw.fc, 6, 0, MAX_COEF, d.fc),
    fp1: REALM_PRIMES.includes(raw.fp1 as number) ? (raw.fp1 as number) : d.fp1,
    fp2: REALM_PRIMES.includes(raw.fp2 as number) ? (raw.fp2 as number) : d.fp2,
    hp,
    hd,
    hmarks: subset(raw.hmarks, (i) => Number.isInteger(i) && i >= 0 && i < size),
    hcheck: raw.hcheck === true,
    hsel: int(raw.hsel, 0, size - 1, 0),
    sc: intList(raw.sc, 3, 0, SCROLL_P - 1, d.sc),
    ks: int(raw.ks, 0, KEYS_P - 1, d.ks),
    k1: int(raw.k1, 0, KEYS_P - 1, d.k1),
    k2: int(raw.k2, 0, KEYS_P - 1, d.k2),
    kh: subset(raw.kh, (i) => KEYHOLDERS.includes(i)),
  };
}

/** (x + a)ᵖ = xᵖ + aᵖ: two terms, and one linear factor p times over. */
const isDream = (f: Poly, p: number) => {
  if (f.filter((c) => c !== 0).length !== 2 || f[0] === 0) return false;
  const { factors } = factor(f, p);
  return factors.length === 1 && degree(factors[0].poly) === 1 && factors[0].mult === p;
};

const realmOf = (fc: number[], p: number) => {
  const f = reduce(fc, p);
  return { p, degree: degree(f), irreducible: isIrreducible(f, p), splits: splits(f, p), dream: isDream(f, p) };
};

const keysSecret = (c: PolyState) => [c.ks, c.k1, c.k2];
const shareOf = (c: PolyState, x: number) => evalAt(keysSecret(c), x, KEYS_P);
const scrollMatches = (sc: number[]) => SCROLL_XS.filter((x) => x !== SCROLL_TORN && evalAt(sc, x, SCROLL_P) === scrollValue(x)).length;

/** What the quests see of the bench. */
export function polyView(c: PolyState): PolyView {
  switch (c.tool) {
    case 'realms':
      return { tool: 'realms', realms: [realmOf(c.fc, c.fp1), realmOf(c.fc, c.fp2)] };
    case 'hunt': {
      const want = irreducibleIndices(c.hd, c.hp);
      return { tool: 'hunt', p: c.hp, d: c.hd, exact: want.length === c.hmarks.length && want.every((i) => c.hmarks.includes(i)) };
    }
    case 'scroll':
      return { tool: 'scroll', matches: scrollMatches(c.sc), survivors: SCROLL_XS.length - 1 };
    case 'keys': {
      const ys = c.kh.map((x) => shareOf(c, x));
      return { tool: 'keys', degree: degree(reduce(keysSecret(c), KEYS_P)), holders: c.kh.length, opened: c.kh.length >= 3 && interpolateAt(c.kh, ys, 0, KEYS_P) === c.ks };
    }
  }
}

const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
const sub = (k: number) => String(k).replace(/\d/g, (d) => SUB[Number(d)]);
/** x − r, written the way 𝔽ₚ writes it: x + (p − r). */
const linear = (r: number, p: number) => (r === 0 ? 'x' : `x + ${p - r}`);

const TOOLS: { id: PolyTool; name: string }[] = [
  { id: 'realms', name: 'Two realms' },
  { id: 'hunt', name: 'Irreducible hunt' },
  { id: 'scroll', name: 'Torn scroll' },
  { id: 'keys', name: 'Three keys' },
];

/* ------------------------------------------------------------------ */
/* The bench                                                            */
/* ------------------------------------------------------------------ */

type Setter = (p: Partial<PolyState>) => void;

export function PolyControls({ c, set }: { c: PolyState; set: Setter }) {
  return (
    <span className="segmented" role="radiogroup" aria-label="Which tool">
      {TOOLS.map((t) => (
        <button key={t.id} role="radio" aria-checked={c.tool === t.id} className={`chip ${c.tool === t.id ? 'on' : ''}`} onClick={() => set({ tool: t.id })}>
          {t.name}
        </button>
      ))}
    </span>
  );
}

export function PolyBench({ c, set }: { c: PolyState; set: Setter }) {
  return <div className="lab-bench poly-bench">{c.tool === 'realms' ? <Realms c={c} set={set} /> : c.tool === 'hunt' ? <Hunt c={c} set={set} /> : c.tool === 'scroll' ? <Scroll c={c} set={set} /> : <Keys c={c} set={set} />}</div>;
}

/* ------------------------------------------------------------------ */
/* Two realms: one polynomial, factored over two prime fields           */
/* ------------------------------------------------------------------ */

function Realms({ c, set }: { c: PolyState; set: Setter }) {
  const setCoef = (k: number, v: number) => set({ fc: c.fc.map((x, i) => (i === k ? v : x)) });
  const whole = reduce(c.fc, 1e9);

  return (
    <div className="lab-split">
      <div>
        <div className="cipher-row poly-coefs" role="group" aria-label="The coefficients of f, from x⁵ down to the constant">
          {[5, 4, 3, 2, 1, 0].map((k) => (
            <label key={k} className="num-in">
              {k < 5 && '+'}
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={MAX_COEF}
                value={c.fc[k]}
                aria-label={`Coefficient of ${TERMS[k] || 'the constant'}`}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (e.target.value !== '' && Number.isInteger(n)) setCoef(k, Math.min(MAX_COEF, Math.max(0, n)));
                }}
              />
              {TERMS[k]}
            </label>
          ))}
        </div>
        <p className="poly-big">f(x) = {polyText(whole)}</p>
        <div className="realm-cards">
          <RealmCard fc={c.fc} p={c.fp1} other={c.fp2} onP={(fp1) => set({ fp1 })} />
          <RealmCard fc={c.fc} p={c.fp2} other={c.fp1} onP={(fp2) => set({ fp2 })} />
        </div>
      </div>
      <RealmFacts c={c} />
    </div>
  );
}

function RealmCard({ fc, p, other, onP }: { fc: number[]; p: number; other: number; onP: (p: number) => void }) {
  const f = reduce(fc, p);
  const d = degree(f);
  const rs = d >= 1 ? roots(f, p) : [];
  const { lead, factors } = factor(f, p);
  const irr = isIrreducible(f, p);
  const all = splits(f, p);
  return (
    <section className="realm-card">
      <label className="num-in">
        In 𝔽ₚ, p =
        <select value={p} onChange={(e) => onP(Number(e.target.value))} aria-label="The prime of this realm">
          {REALM_PRIMES.map((q) => (
            <option key={q} value={q} disabled={q === other}>
              {q}
            </option>
          ))}
        </select>
      </label>
      <p className="poly-big">{polyText(f)}</p>
      {d < 1 ? (
        <p className="verdict no">{d < 0 ? `Every coefficient is a multiple of ${p}: here f is 0.` : `Only a constant is left over 𝔽${sub(p)}.`}</p>
      ) : (
        <>
          <p className="poly-values" aria-label={`The values of f at 0 to ${p - 1}`}>
            {Array.from({ length: p }, (_, x) => (
              <span key={x} className={rs.includes(x) ? 'hit' : undefined}>
                f({x}) = {evalAt(f, x, p)}
              </span>
            ))}
          </p>
          {!irr && (
            <p className="poly-eq">
              = <b>{factorText(lead, factors)}</b>
            </p>
          )}
          <p className={`verdict ${all ? 'yes' : 'plain'}`}>
            {irr ? (d === 1 ? 'A line: it cannot be split further.' : `Irreducible: it cannot be split over 𝔽${sub(p)}.`) : all ? `Splits into ${d} lines.` : 'Splits, but not all the way into lines.'}
          </p>
        </>
      )}
    </section>
  );
}

function RealmFacts({ c }: { c: PolyState }) {
  const v = polyView(c);
  const realms = v.tool === 'realms' ? v.realms : [];
  const dream = realms.find((r) => r.dream);
  return (
    <aside className="lab-facts">
      <h3 className="perm-big">Same spell, two realms</h3>
      <p>
        The same whole-number coefficients, read counting round {c.fp1} and counting round {c.fp2}. A root r, where f(r) = 0, gives a factor x − r. Whether a polynomial can be split depends on the field it lives in.
      </p>
      <h4>Degree 2 and 3</h4>
      <p className="muted">A polynomial of degree 2 or 3 that splits must have a factor of degree 1, so a root. No root means irreducible.</p>
      {dream && (
        <>
          <h4>The freshman’s dream</h4>
          <p className="verdict yes">
            In 𝔽{sub(dream.p)}, (x + a){sup(dream.p)} = x{sup(dream.p)} + a{sup(dream.p)}: every middle term of the binomial expansion is a multiple of {dream.p}, so it vanishes.
          </p>
        </>
      )}
    </aside>
  );
}

/* ------------------------------------------------------------------ */
/* The irreducible hunt                                                 */
/* ------------------------------------------------------------------ */

function Hunt({ c, set }: { c: PolyState; set: Setter }) {
  const { hp: p, hd: d } = c;
  const size = p ** d;
  const want = irreducibleIndices(d, p);
  const toggle = (i: number) => set({ hsel: i, hcheck: false, hmarks: c.hmarks.includes(i) ? c.hmarks.filter((x) => x !== i) : [...c.hmarks, i].sort((a, b) => a - b) });
  const setP = (hp: number) => set({ hp, hd: huntDegrees(hp).includes(d) ? d : 2, hmarks: [], hcheck: false, hsel: 0 });
  const setD = (hd: number) => set({ hd, hmarks: [], hcheck: false, hsel: 0 });
  const right = c.hmarks.filter((i) => want.includes(i)).length;
  const wrong = c.hmarks.length - right;
  const missed = want.length - right;
  const exact = wrong === 0 && missed === 0;

  return (
    <div className="lab-split">
      <div>
        <div className="cipher-row">
          <span className="segmented" role="radiogroup" aria-label="Which prime">
            {HUNT_PRIMES.map((q) => (
              <button key={q} role="radio" aria-checked={p === q} className={`chip ${p === q ? 'on' : ''}`} onClick={() => setP(q)}>
                over 𝔽{sub(q)}
              </button>
            ))}
          </span>
          <span className="segmented" role="radiogroup" aria-label="Which degree">
            {huntDegrees(p).map((k) => (
              <button key={k} role="radio" aria-checked={d === k} className={`chip ${d === k ? 'on' : ''}`} onClick={() => setD(k)}>
                degree {k}
              </button>
            ))}
          </span>
        </div>
        <p className="muted">
          All {size} monic polynomials of degree {d} over 𝔽{sub(p)}. Press one to study it and mark it irreducible; press again to unmark.
        </p>
        <div className={`poly-grid ${size > 16 ? 'dense' : ''}`}>
          {Array.from({ length: size }, (_, i) => {
            const marked = c.hmarks.includes(i);
            const bad = c.hcheck && marked && !want.includes(i);
            return (
              <button key={i} className={`poly-cell ${marked ? 'marked' : ''} ${bad ? 'bad' : ''} ${i === c.hsel ? 'sel' : ''}`} aria-pressed={marked} onClick={() => toggle(i)}>
                {polyText(monicAt(i, d, p))}
              </button>
            );
          })}
        </div>
        <div className="cipher-row">
          <button className="btn small" onClick={() => set({ hcheck: true })} disabled={!c.hmarks.length}>
            Check my marks
          </button>
          <button className="btn small ghost" onClick={() => set({ hmarks: [], hcheck: false })} disabled={!c.hmarks.length}>
            Clear
          </button>
          {c.hcheck && (
            <span className={`verdict ${exact ? 'yes' : 'no'}`}>
              {exact ? `All ${want.length} irreducibles found, and nothing else.` : [right && `${right} right`, wrong && `${wrong} ${wrong === 1 ? 'has' : 'have'} a factor`, missed && `${missed} still hiding`].filter(Boolean).join(' · ')}
            </span>
          )}
        </div>
      </div>
      <HuntFacts p={p} d={d} sel={c.hsel} />
    </div>
  );
}

function HuntFacts({ p, d, sel }: { p: number; d: number; sel: number }) {
  const f = monicAt(sel, d, p);
  const rs = roots(f, p);
  const quads = d === 4 && !rs.length ? irreducibleIndices(2, p).map((i) => monicAt(i, 2, p)) : [];
  return (
    <aside className="lab-facts">
      <h3 className="poly-big">{polyText(f)}</h3>
      <h4>Root test</h4>
      <p className="poly-values">
        {Array.from({ length: p }, (_, x) => (
          <span key={x} className={rs.includes(x) ? 'hit' : undefined}>
            f({x}) = {evalAt(f, x, p)}
          </span>
        ))}
      </p>
      <p>{rs.length ? `f(${rs[0]}) = 0, so ${linear(rs[0], p)} is a factor.` : `No root in 𝔽${sub(p)}: no factor of degree 1.`}</p>
      {quads.length > 0 && (
        <>
          <h4>Two quadratics?</h4>
          <p>Degree 4 can also split into two quadratics without roots. Divide by each irreducible quadratic:</p>
          <ul className="seal-checks">
            {quads.map((g) => {
              const { q, r } = polyDivMod(f, g, p);
              return (
                <li key={polyText(g)} className={r.length ? 'ok' : 'bad'}>
                  ÷ ({polyText(g)}) {r.length ? `leaves ${polyText(r)}` : `= ${polyText(q)} exactly`}
                </li>
              );
            })}
          </ul>
        </>
      )}
      <h4>Why hunt them</h4>
      <p className="muted">Irreducibles are the primes of polynomials. An irreducible of degree n over 𝔽ₚ, used as a rule for α, builds a field of pⁿ elements, as α² = α + 1 built the Four-Fold Spire.</p>
    </aside>
  );
}

/* ------------------------------------------------------------------ */
/* The torn scroll                                                      */
/* ------------------------------------------------------------------ */

function Scroll({ c, set }: { c: PolyState; set: Setter }) {
  const p = SCROLL_P;
  const mine = c.sc;
  const matches = scrollMatches(mine);
  const survivors = SCROLL_XS.length - 1;
  const whole = matches === survivors;
  const setCoef = (k: number, v: number) => set({ sc: mine.map((x, i) => (i === k ? v : x)) });

  return (
    <div className="lab-split">
      <div>
        <p className="story">An old scroll keeps a spell f(x) = ax² + bx + c over 𝔽₇, written as its values at x = 0 to 4. A corner is torn away, and with it the value at x = {SCROLL_TORN}. Find a, b and c that match every value left.</p>
        <div className="cayley-wrap">
          <table className="cayley ring-table scroll-table" aria-label="The scroll's values against your spell's">
            <thead>
              <tr>
                <th scope="col" className="corner">
                  x
                </th>
                {SCROLL_XS.map((x) => (
                  <th key={x} scope="col">
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">scroll</th>
                {SCROLL_XS.map((x) => (
                  <td key={x} className={x === SCROLL_TORN ? (whole ? 'one' : 'torn') : undefined}>
                    {x === SCROLL_TORN && !whole ? '▒' : scrollValue(x)}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">yours</th>
                {SCROLL_XS.map((x) => {
                  const v = evalAt(mine, x, p);
                  return (
                    <td key={x} className={x !== SCROLL_TORN && v === scrollValue(x) ? 'match' : undefined}>
                      {v}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
        <div className="cipher-row">
          <NumIn label="a =" value={mine[2]} min={0} max={p - 1} onChange={(v) => setCoef(2, v)} width={52} />
          <NumIn label="b =" value={mine[1]} min={0} max={p - 1} onChange={(v) => setCoef(1, v)} width={52} />
          <NumIn label="c =" value={mine[0]} min={0} max={p - 1} onChange={(v) => setCoef(0, v)} width={52} />
          <span className="poly-eq">
            f(x) = <b>{polyText(reduce(mine, p))}</b>
          </span>
        </div>
        <p className={`verdict ${whole ? 'yes' : 'no'}`} aria-live="polite">
          {whole ? `Every value matches. The torn value was f(${SCROLL_TORN}) = ${scrollValue(SCROLL_TORN)}: the scroll is whole again.` : `${matches} of the ${survivors} surviving values match.`}
        </p>
      </div>
      <aside className="lab-facts">
        <h3 className="perm-big">Three values fix a quadratic</h3>
        <p>Two points fix a line; three fix a curve of degree 2, in 𝔽₇ as on paper. The scroll kept four values, one more than it needs.</p>
        <h4>A way in</h4>
        <p className="muted">f(0) is just c. Then f(1) = a + b + c and f(2) = 4a + 2b + c: two equations for a and b, counting round 7.</p>
        <h4>Why keep a spare</h4>
        <p className="muted">
          Any three surviving values rebuild the spell, and the spare one checks it. Reed–Solomon codes do this in QR codes, CDs and space probes: they send more values of a polynomial than it needs, so torn or smudged ones can be rebuilt.
        </p>
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The three keys                                                       */
/* ------------------------------------------------------------------ */

function Keys({ c, set }: { c: PolyState; set: Setter }) {
  const p = KEYS_P;
  const f = reduce(keysSecret(c), p);
  const xs = c.kh;
  const ys = xs.map((x) => shareOf(c, x));
  const toggle = (x: number) => set({ kh: xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x].sort((a, b) => a - b) });
  const enough = xs.length >= 3;
  const secret = enough ? interpolateAt(xs, ys, 0, p) : null;

  return (
    <div className="lab-split">
      <div>
        <p className="story">Hide the vault’s code s in a polynomial f(x) = s + a₁x + a₂x² over 𝔽₁₃. Each of five keyholders gets one value of f. Any three can rebuild f, and so s; any two learn nothing.</p>
        <div className="cipher-row">
          <NumIn label="secret s =" value={c.ks} min={0} max={p - 1} onChange={(ks) => set({ ks })} width={52} />
          <NumIn label="a₁ =" value={c.k1} min={0} max={p - 1} onChange={(k1) => set({ k1 })} width={52} />
          <NumIn label="a₂ =" value={c.k2} min={0} max={p - 1} onChange={(k2) => set({ k2 })} width={52} />
          <span className="poly-eq">
            f(x) = <b>{polyText(f)}</b>
          </span>
        </div>
        <div className="key-holders" role="group" aria-label="The keyholders: press one to call them to the vault">
          {KEYHOLDERS.map((x) => (
            <button key={x} className={`key-holder ${xs.includes(x) ? 'on' : ''}`} aria-pressed={xs.includes(x)} onClick={() => toggle(x)}>
              <span className="muted">keyholder {x}</span>
              <b>
                f({x}) = {shareOf(c, x)}
              </b>
            </button>
          ))}
        </div>
        <p className={`verdict ${enough ? 'yes' : 'no'}`} aria-live="polite">
          {enough
            ? `The vault opens: the code is ${secret}.`
            : xs.length === 2
              ? `Two keys: every code from 0 to 12 still fits them, each with its own curve. The vault stays shut.`
              : xs.length === 1
                ? 'One key alone tells nothing.'
                : 'Call keyholders to the vault.'}
        </p>
      </div>
      <aside className="lab-facts">
        <h3 className="perm-big">Reading the secret</h3>
        {enough ? (
          <>
            <p>Lagrange: f(0) = Σ f(xᵢ) × Lᵢ(0), where Lᵢ is the curve through the keyholders that is 1 at xᵢ and 0 at the others.</p>
            <p className="poly-eq">
              f(0) = {xs.map((_, i) => `${ys[i]} × ${lagrangeWeight(xs, i, 0, p)}`).join(' + ')} = {xs.reduce((acc, _, i) => acc + ys[i] * lagrangeWeight(xs, i, 0, p), 0)}, which leaves <b>{secret}</b> on a clock of 13.
            </p>
          </>
        ) : (
          <p>Three values fix a quadratic. With fewer, for every guess of s there is exactly one quadratic through (0, s) and the keys, so no guess is better than another.</p>
        )}
        {f.length < 3 && <p className="verdict no">With a₂ = 0, f is only a line, and two keys would already give it away. Choose a₂ ≠ 0.</p>}
        <h4>Shamir’s secret sharing</h4>
        <p className="muted">Real vaults, from cryptocurrency wallets to the keys of the internet’s root servers, are split this way: k of n keyholders can open them, and k − 1 learn nothing at all.</p>
      </aside>
    </div>
  );
}
