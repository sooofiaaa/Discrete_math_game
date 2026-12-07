import { mod, powMod } from './ring';

/** A polynomial over 𝔽ₚ, its coefficients listed from the constant upwards, with no trailing zeros. The zero polynomial is []. */
export type Poly = number[];

/** Reduce every coefficient mod p and drop the zeros at the top. */
export const reduce = (f: number[], p: number): Poly => {
  const out = f.map((c) => mod(c, p));
  while (out.length && out[out.length - 1] === 0) out.pop();
  return out;
};

export const degree = (f: Poly) => f.length - 1;

export const evalAt = (f: Poly, x: number, p: number) => f.reduceRight((acc, c) => mod(acc * x + c, p), 0);

export const polyMul = (f: Poly, g: Poly, p: number): Poly => {
  if (!f.length || !g.length) return [];
  const out = new Array(f.length + g.length - 1).fill(0);
  f.forEach((a, i) => g.forEach((b, j) => (out[i + j] += a * b)));
  return reduce(out, p);
};

const inv = (a: number, p: number) => powMod(a, p - 2, p);

/** Long division over 𝔽ₚ: f = q·g + r with deg r < deg g. */
export const polyDivMod = (f: Poly, g: Poly, p: number): { q: Poly; r: Poly } => {
  const r = [...f];
  const dg = degree(g);
  const lead = inv(g[dg], p);
  const q = new Array(Math.max(0, f.length - dg)).fill(0);
  for (let i = r.length - 1; i >= dg; i--) {
    const c = mod(r[i] * lead, p);
    if (!c) continue;
    q[i - dg] = c;
    for (let j = 0; j <= dg; j++) r[i - dg + j] = mod(r[i - dg + j] - c * g[j], p);
  }
  return { q: reduce(q, p), r: reduce(r, p) };
};

/* ------------------------------------------------------------------ */
/* Monic polynomials and factoring                                      */
/* ------------------------------------------------------------------ */

/** The monic polynomial of degree d numbered i: its lower coefficients are the base-p digits of i. */
export const monicAt = (i: number, d: number, p: number): Poly => {
  const out: number[] = [];
  for (let k = 0; k < d; k++) {
    out.push(i % p);
    i = Math.floor(i / p);
  }
  return [...out, 1];
};

export const monics = (d: number, p: number) => Array.from({ length: p ** d }, (_, i) => monicAt(i, d, p));

/** The roots of f in 𝔽ₚ. */
export const roots = (f: Poly, p: number) => Array.from({ length: p }, (_, x) => x).filter((x) => evalAt(f, x, p) === 0);

export interface Factor {
  poly: Poly;
  mult: number;
}

/** f = lead × (monic irreducible factors, with multiplicity), found by trial division from the lowest degree up. */
export const factor = (f: Poly, p: number): { lead: number; factors: Factor[] } => {
  if (degree(f) < 1) return { lead: f[0] ?? 0, factors: [] };
  const lead = f[degree(f)];
  let rest = reduce(
    f.map((c) => c * inv(lead, p)),
    p,
  );
  const factors: Factor[] = [];
  for (let d = 1; 2 * d <= degree(rest); d++) {
    for (const g of monics(d, p)) {
      let mult = 0;
      for (;;) {
        const { q, r } = polyDivMod(rest, g, p);
        if (r.length) break;
        rest = q;
        mult++;
      }
      if (mult) factors.push({ poly: g, mult });
      if (2 * d > degree(rest)) break;
    }
  }
  if (degree(rest) >= 1) {
    const same = factors.find((x) => x.poly.length === rest.length && x.poly.every((c, i) => c === rest[i]));
    if (same) same.mult++;
    else factors.push({ poly: rest, mult: 1 });
  }
  factors.sort((a, b) => a.poly.length - b.poly.length);
  return { lead, factors };
};

/** No factor of lower degree: degree at least 1, and a single factor once. */
export const isIrreducible = (f: Poly, p: number) => {
  if (degree(f) < 1) return false;
  const { factors } = factor(f, p);
  return factors.length === 1 && factors[0].mult === 1;
};

/** Every irreducible factor has degree 1. */
export const splits = (f: Poly, p: number) => degree(f) >= 1 && factor(f, p).factors.every((x) => degree(x.poly) === 1);

/** The numbers (in the order monics lists them) of the monic irreducibles of degree d over 𝔽ₚ. */
export const irreducibleIndices = (d: number, p: number) =>
  monics(d, p)
    .map((f, i) => (isIrreducible(f, p) ? i : -1))
    .filter((i) => i >= 0);

/* ------------------------------------------------------------------ */
/* Writing polynomials                                                  */
/* ------------------------------------------------------------------ */

const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
export const sup = (k: number) => String(k).replace(/\d/g, (d) => SUP[Number(d)]);

/** x⁴ + 2x + 1, written from the top down. */
export const polyText = (f: Poly) => {
  if (!f.length) return '0';
  const terms: string[] = [];
  for (let k = f.length - 1; k >= 0; k--) {
    const c = f[k];
    if (!c) continue;
    const x = k === 0 ? '' : k === 1 ? 'x' : `x${sup(k)}`;
    terms.push(k === 0 ? String(c) : c === 1 ? x : `${c}${x}`);
  }
  return terms.join(' + ');
};

/** A factorisation written out: 2(x + 1)²(x² + x + 1). */
export const factorText = (lead: number, factors: Factor[]) => {
  const one = factors.length === 1 && factors[0].mult === 1;
  const parts = factors.map((x) => {
    const t = polyText(x.poly);
    const bracket = one && lead === 1 ? t : `(${t})`;
    return x.mult > 1 ? `${bracket}${sup(x.mult)}` : bracket;
  });
  return (lead !== 1 ? String(lead) : '') + parts.join('');
};

/* ------------------------------------------------------------------ */
/* Interpolation: a polynomial of degree < k is fixed by k of its values */
/* ------------------------------------------------------------------ */

/** Lᵢ(x₀): the weight of the i-th point when reading the polynomial through the points at x₀. */
export const lagrangeWeight = (xs: number[], i: number, at: number, p: number) => {
  let num = 1;
  let den = 1;
  xs.forEach((xj, j) => {
    if (j === i) return;
    num = mod(num * (at - xj), p);
    den = mod(den * (xs[i] - xj), p);
  });
  return mod(num * inv(den, p), p);
};

/** The value at x₀ of the polynomial of lowest degree through the points. */
export const interpolateAt = (xs: number[], ys: number[], at: number, p: number) =>
  mod(
    xs.reduce((acc, _, i) => acc + ys[i] * lagrangeWeight(xs, i, at, p), 0),
    p,
  );

/* ------------------------------------------------------------------ */
/* The Torn Scroll and the Three Keys                                   */
/* ------------------------------------------------------------------ */

/** The scroll's spell 2x² + 5x + 3 over 𝔽₇, written as its values at x = 0 … 4. The value at 3 is torn away. */
export const SCROLL_P = 7;
export const SCROLL_SPELL: Poly = [3, 5, 2];
export const SCROLL_XS = [0, 1, 2, 3, 4];
export const SCROLL_TORN = 3;
export const scrollValue = (x: number) => evalAt(SCROLL_SPELL, x, SCROLL_P);

/** The vault's secrets live in 𝔽₁₃, and five keyholders stand at x = 1 … 5. */
export const KEYS_P = 13;
export const KEYHOLDERS = [1, 2, 3, 4, 5];
