/**
 * Permutations of 1..n, written as the bottom row of two-line notation:
 * p[i - 1] is where i goes. Pure functions, no UI.
 */
export type Perm = number[];

export const identity = (n: number): Perm => Array.from({ length: n }, (_, i) => i + 1);

/** Where i goes under p. */
export const apply = (p: Perm, i: number) => p[i - 1];

/** Is p a permutation of 1..n: every place receives exactly one thing? */
export function isPerm(p: Perm): boolean {
  const seen = new Set(p);
  return seen.size === p.length && p.every((x) => Number.isInteger(x) && x >= 1 && x <= p.length);
}

/** p, then q: i goes to q(p(i)). */
export const andThen = (p: Perm, q: Perm): Perm => p.map((x) => q[x - 1]);

/** p applied k times. */
export function power(p: Perm, k: number): Perm {
  let r = identity(p.length);
  for (let i = 0; i < k; i++) r = andThen(r, p);
  return r;
}

/** The permutation that undoes p. */
export function inverse(p: Perm): Perm {
  const r = new Array<number>(p.length);
  p.forEach((x, i) => (r[x - 1] = i + 1));
  return r;
}

/** The loops of p, each starting at its smallest member, fixed points included. */
export function cycles(p: Perm): number[][] {
  const seen = new Set<number>();
  const out: number[][] = [];
  for (let i = 1; i <= p.length; i++) {
    if (seen.has(i)) continue;
    const c: number[] = [];
    for (let j = i; !seen.has(j); j = p[j - 1]) {
      seen.add(j);
      c.push(j);
    }
    out.push(c);
  }
  return out;
}

/** Cycle notation, leaving out fixed points: (1 3 5 2)(4 6). The identity is written (). */
export function cycleString(p: Perm): string {
  const cs = cycles(p).filter((c) => c.length > 1);
  return cs.length ? cs.map((c) => `(${c.join(' ')})`).join('') : '()';
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

/** How many times p must be applied to bring everything home: the lcm of its loop lengths. */
export const order = (p: Perm) => cycles(p).reduce((m, c) => lcm(m, c.length), 1);

/** After how many applications i first comes home: the length of its loop. */
export const returnTime = (p: Perm, i: number) => cycles(p).find((c) => c.includes(i))!.length;

/** Even (0) or odd (1): the number of swaps needed, mod 2. A loop of length L takes L − 1 swaps. */
export const parity = (p: Perm) => cycles(p).reduce((s, c) => s + c.length - 1, 0) % 2;

/** The permutation of 1..n with the given loops; anything not in a loop stays put. */
export function fromCycles(n: number, cs: number[][]): Perm {
  const r = identity(n);
  for (const c of cs) c.forEach((x, i) => (r[x - 1] = c[(i + 1) % c.length]));
  return r;
}

/** Read cycle notation such as "(1 3 5)(2 4)" for a permutation of 1..n. */
export function parseCycles(text: string, n: number): { perm: Perm } | { error: string } {
  const s = text.replace(/\s+/g, ' ').trim();
  if (!/^(\([\d ,]*\) ?)*$/.test(s)) return { error: 'Write loops in brackets, such as (1 3 5)(2 4).' };
  const cs = [...s.matchAll(/\(([^)]*)\)/g)].map((m) => m[1].split(/[ ,]+/).filter(Boolean).map(Number));
  const seen = new Set<number>();
  for (const c of cs)
    for (const x of c) {
      if (x < 1 || x > n) return { error: `Only the numbers 1 to ${n} are on the bench.` };
      if (seen.has(x)) return { error: `${x} appears twice. Each thing belongs to one loop.` };
      seen.add(x);
    }
  return { perm: fromCycles(n, cs) };
}

/** The fewest swaps that make p: n minus the number of loops (fixed points count as loops). */
export const fewestSwaps = (p: Perm) => p.length - cycles(p).length;

export const samePerm = (p: Perm, q: Perm) => p.length === q.length && p.every((x, i) => x === q[i]);
