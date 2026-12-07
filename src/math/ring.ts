/**
 * Arithmetic in ℤₙ, the integers 0 … n − 1 where everything wraps round at n:
 * a cauldron that holds n measures and overflows back to empty. Pure functions, no UI.
 */

/** The remainder on division by n, always in 0 … n − 1 (also for negative x). */
export const mod = (x: number, n: number) => ((x % n) + n) % n;

/** Pouring: a + b in ℤₙ. */
export const add = (a: number, b: number, n: number) => mod(a + b, n);

/** Brewing: a × b in ℤₙ. */
export const mul = (a: number, b: number, n: number) => mod(a * b, n);

/** The elements 0 … n − 1. */
export const elements = (n: number) => Array.from({ length: n }, (_, i) => i);

export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

/**
 * The marks the dial passes through while brewing k × a, poured as k helpings of a
 * from empty: a, 2a, 3a, … ka, each wrapped round at n.
 */
export const brewMarks = (a: number, k: number, n: number) => Array.from({ length: k }, (_, i) => mod((i + 1) * a, n));

/** How many times the dial passes the empty mark while pouring b onto a: the overflows. */
export const overflows = (a: number, b: number, n: number) => Math.floor((mod(a, n) + b) / n);

/** a is a zero divisor: a ≠ 0, yet a × b = 0 for some b ≠ 0. */
export const isZeroDivisor = (a: number, n: number) => mod(a, n) !== 0 && elements(n).some((b) => b !== 0 && mul(a, b, n) === 0);

/** a is a unit: some b undoes it, a × b = 1. Exactly when a shares no factor with n. */
export const isUnit = (a: number, n: number) => n > 1 && elements(n).some((b) => mul(a, b, n) === 1);

/** The b with a × b = 1 in ℤₙ, or null if a is not a unit. */
export const inverseOf = (a: number, n: number) => elements(n).find((b) => mul(a, b, n) === 1) ?? null;

export const zeroDivisors = (n: number) => elements(n).filter((a) => isZeroDivisor(a, n));
export const units = (n: number) => elements(n).filter((a) => isUnit(a, n));

/** ℤₙ has no zero divisors (an integral domain): exactly when n is prime. */
export const isDomain = (n: number) => n > 1 && zeroDivisors(n).length === 0;

/** Does a × (b + c) equal a × b + a × c for every a, b, c in ℤₙ? (It always does; the challenge checks it.) */
export const distributes = (n: number) => elements(n).every((a) => elements(n).every((b) => elements(n).every((c) => mul(a, add(b, c, n), n) === add(mul(a, b, n), mul(a, c, n), n))));

/** Euler's φ(n): how many units ℤₙ has. */
export const phi = (n: number) => units(n).length;

/** a, a², a³, … in ℤₙ, up to the first power that repeats an earlier one. */
export const powersOf = (a: number, n: number) => {
  const out: number[] = [];
  let x = mod(a, n);
  while (!out.includes(x)) {
    out.push(x);
    x = mul(x, a, n);
  }
  return out;
};

/** The least k ≥ 1 with aᵏ = 1, for a unit a; null otherwise. */
export const multOrder = (a: number, n: number) => {
  if (!isUnit(a, n)) return null;
  const i = powersOf(a, n).indexOf(mod(1, n));
  return i === -1 ? null : i + 1;
};

/** a ≠ 0, yet some power of a is 0. */
export const isNilpotent = (a: number, n: number) => mod(a, n) !== 0 && powersOf(a, n).includes(0);

/** a × a = a. */
export const isIdempotent = (a: number, n: number) => mul(a, a, n) === mod(a, n);

/** Every x in ℤₙ with a × x = c. */
export const solutions = (a: number, c: number, n: number) => elements(n).filter((x) => mul(a, x, n) === mod(c, n));

/** aᵏ in ℤₙ, for k ≥ 0, by repeated squaring. */
export const powMod = (a: number, k: number, n: number) => {
  let x = mod(1, n);
  let b = mod(a, n);
  for (let e = k; e > 0; e = Math.floor(e / 2)) {
    if (e % 2) x = mul(x, b, n);
    b = mul(b, b, n);
  }
  return x;
};
