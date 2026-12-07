import { mod, multOrder } from './ring';

/** The primes the Field Lab's powers bench offers. */
export const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23];

/** The generators of 𝔽ₚ: the elements whose powers reach every non-zero element. */
export const generators = (p: number) => Array.from({ length: p - 1 }, (_, i) => i + 1).filter((a) => multOrder(a, p) === p - 1);

/* ------------------------------------------------------------------ */
/* Fields of p² elements: a + bα with a rule α² = sα + t               */
/* ------------------------------------------------------------------ */

/** The rule α² = sα + t over 𝔽ₚ. Element a + bα is numbered a + b·p. */
export interface Rule {
  p: number;
  s: number;
  t: number;
}

export const ruleSize = (r: Rule) => r.p * r.p;
export const ruleElements = (r: Rule) => Array.from({ length: ruleSize(r) }, (_, i) => i);
const parts = (x: number, p: number) => [x % p, Math.floor(x / p)];

export const qadd = (x: number, y: number, r: Rule) => {
  const [a, b] = parts(x, r.p);
  const [c, d] = parts(y, r.p);
  return mod(a + c, r.p) + mod(b + d, r.p) * r.p;
};

/** (a + bα)(c + dα) = ac + (ad + bc)α + bd·α², with α² = sα + t. */
export const qmul = (x: number, y: number, r: Rule) => {
  const [a, b] = parts(x, r.p);
  const [c, d] = parts(y, r.p);
  const bd = b * d;
  return mod(a * c + bd * r.t, r.p) + mod(a * d + b * c + bd * r.s, r.p) * r.p;
};

/** How an element is written: 0, 2, α, 2α + 1, … */
export const qname = (x: number, p: number) => {
  const [a, b] = parts(x, p);
  if (b === 0) return String(a);
  const al = b === 1 ? 'α' : `${b}α`;
  return a === 0 ? al : `${al}+${a}`;
};

/** The rule written out: α² = α + 1, α² = 2, … */
export const ruleText = (r: Rule) => {
  const terms = [r.s ? (r.s === 1 ? 'α' : `${r.s}α`) : '', r.t ? String(r.t) : ''].filter(Boolean);
  return `α² = ${terms.length ? terms.join(' + ') : '0'}`;
};

/** The numbers r in 𝔽ₚ with r² = sr + t. If there is one, the rule makes zero divisors. */
export const ruleRoots = (r: Rule) => Array.from({ length: r.p }, (_, x) => x).filter((x) => mod(x * x - r.s * x - r.t, r.p) === 0);
/** The rule makes a field exactly when x² − sx − t has no root in 𝔽ₚ. */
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
