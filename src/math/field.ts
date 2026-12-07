import { mod, multOrder } from './ring';

/** The primes the Field Lab's powers bench offers. */
export const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23];

/** The generators of 𝔽ₚ: the elements whose powers reach every non-zero element. */
export const generators = (p: number) => Array.from({ length: p - 1 }, (_, i) => i + 1).filter((a) => multOrder(a, p) === p - 1);

/* ------------------------------------------------------------------ */
/* Fields of p² and p³ elements: a new α with a rule for its top power   */
/* ------------------------------------------------------------------ */

/**
 * The rule α² = sα + t over 𝔽ₚ, or, when u is given, α³ = uα² + sα + t.
 * Element a + bα + cα² is numbered a + b·p + c·p².
 */
export interface Rule {
  p: number;
  s: number;
  t: number;
  u?: number;
}

/** 2 for a rule α² = …, 3 for a rule α³ = …. */
export const ruleDegree = (r: Rule) => (r.u === undefined ? 2 : 3);
export const ruleSize = (r: Rule) => r.p ** ruleDegree(r);
export const ruleElements = (r: Rule) => Array.from({ length: ruleSize(r) }, (_, i) => i);
/** The top power of α written in lower ones: [t, s] or [t, s, u]. */
const ruleLow = (r: Rule) => (r.u === undefined ? [r.t, r.s] : [r.t, r.s, r.u]);
const parts = (x: number, r: Rule) => Array.from({ length: ruleDegree(r) }, (_, k) => Math.floor(x / r.p ** k) % r.p);
const fromParts = (ds: number[], p: number) => ds.reduceRight((acc, c) => acc * p + mod(c, p), 0);

export const qadd = (x: number, y: number, r: Rule) => {
  const b = parts(y, r);
  return fromParts(
    parts(x, r).map((a, k) => a + b[k]),
    r.p,
  );
};

/** Multiply as polynomials in α, then trade every power of α from the rule’s degree up for lower ones. */
export const qmul = (x: number, y: number, r: Rule) => {
  const n = ruleDegree(r);
  const a = parts(x, r);
  const b = parts(y, r);
  const prod = new Array(2 * n - 1).fill(0);
  a.forEach((ai, i) => b.forEach((bj, j) => (prod[i + j] += ai * bj)));
  const low = ruleLow(r);
  for (let k = 2 * n - 2; k >= n; k--) {
    const c = mod(prod[k], r.p);
    prod[k] = 0;
    if (c) low.forEach((l, i) => (prod[k - n + i] += c * l));
  }
  return fromParts(prod.slice(0, n), r.p);
};

const term = (c: number, power: string) => (c === 1 ? power : `${c}${power}`);

/** How an element is written: 0, 2, α, 2α+1, α²+α+1, … */
export const qname = (x: number, p: number) => {
  const [a, b, c] = [x % p, Math.floor(x / p) % p, Math.floor(x / (p * p)) % p];
  const terms = [c ? term(c, 'α²') : '', b ? term(b, 'α') : '', a ? String(a) : ''].filter(Boolean);
  return terms.length ? terms.join('+') : '0';
};

/** The rule written out: α² = α + 1, α³ = α + 1, … */
export const ruleText = (r: Rule) => {
  const terms = [r.u ? term(r.u, 'α²') : '', r.s ? term(r.s, 'α') : '', r.t ? String(r.t) : ''].filter(Boolean);
  return `α${ruleDegree(r) === 2 ? '²' : '³'} = ${terms.length ? terms.join(' + ') : '0'}`;
};

/** The numbers r in 𝔽ₚ that satisfy the rule in place of α. If there is one, the rule makes zero divisors. */
export const ruleRoots = (r: Rule) => Array.from({ length: r.p }, (_, x) => x).filter((x) => mod(x ** ruleDegree(r) - ruleLow(r).reduce((acc, c, k) => acc + c * x ** k, 0), r.p) === 0);
/** A rule of degree 2 or 3 makes a field exactly when no number in 𝔽ₚ satisfies it: then its polynomial has no factor of degree 1, and so none at all. */
export const isFieldRule = (r: Rule) => ruleRoots(r).length === 0;

export const qinverse = (x: number, r: Rule) => ruleElements(r).find((y) => qmul(x, y, r) === 1) ?? null;
export const qzeroPartners = (x: number, r: Rule) => (x === 0 ? [] : ruleElements(r).filter((y) => y !== 0 && qmul(x, y, r) === 0));

/** x, x², x³, … up to the first repeat. */
export const qpowers = (x: number, r: Rule) => {
  const out: number[] = [];
  let y = x;
  while (!out.includes(y)) {
    out.push(y);
    y = qmul(y, x, r);
  }
  return out;
};

/** The least k ≥ 1 with xᵏ = 1, or null if no power of x is 1. */
export const qorder = (x: number, r: Rule) => {
  const i = qpowers(x, r).indexOf(1);
  return i === -1 ? null : i + 1;
};
