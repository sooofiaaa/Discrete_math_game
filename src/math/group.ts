/**
 * Finite binary operations and groups, for Symmetria.
 *
 * Elements are strings. `op(a, b)` is "a, then b" — the way a player
 * performs moves one after another — and returns null when the result
 * falls outside the set (the operation is not closed).
 */

export interface Magma {
  elements: string[];
  op: (a: string, b: string) => string | null;
}

export interface Group extends Magma {
  op: (a: string, b: string) => string;
  identity: string;
}

/* ------------------------------------------------------------------ */
/* Constructions                                                       */
/* ------------------------------------------------------------------ */

/** Adding on an n-hour clock: ℤₙ with elements "0" … "n−1". */
export function cyclic(n: number): Group {
  const elements = Array.from({ length: n }, (_, i) => String(i));
  return { elements, identity: '0', op: (a, b) => String((Number(a) + Number(b)) % n) };
}

/**
 * The symmetries of a regular n-gon, Dₙ.
 * "rk" turns the shape k/n of a full turn clockwise.
 * "mk" mirrors it left–right (across the vertical axis), then turns it by rk.
 * Writing an element as (k, f) for Rᵏ∘Mᶠ, doing a then b is b∘a.
 */
export function dihedral(n: number): Group {
  const elements = [...Array.from({ length: n }, (_, k) => `r${k}`), ...Array.from({ length: n }, (_, k) => `m${k}`)];
  const op = (a: string, b: string) => {
    const [ka, fa] = parseDihedral(a);
    const [kb, fb] = parseDihedral(b);
    const k = (((kb + (fb ? -ka : ka)) % n) + n) % n;
    return `${fa !== fb ? 'm' : 'r'}${k}`;
  };
  return { elements, identity: 'r0', op };
}

export function parseDihedral(x: string): [number, boolean] {
  return [Number(x.slice(1)), x[0] === 'm'];
}

/** An operation given by its table: table[i][j] = elements[i] then elements[j]. Entries outside the set break closure. */
export function fromTable(elements: string[], table: string[][]): Magma {
  const idx = new Map(elements.map((e, i) => [e, i]));
  return {
    elements,
    op: (a, b) => {
      const r = table[idx.get(a)!]?.[idx.get(b)!];
      return r !== undefined && idx.has(r) ? r : null;
    },
  };
}

/** An operation given by a rule on numbers, e.g. multiplying and keeping the remainder. */
export function fromRule(elements: number[], rule: (a: number, b: number) => number): Magma {
  const set = new Set(elements);
  return {
    elements: elements.map(String),
    op: (a, b) => {
      const r = rule(Number(a), Number(b));
      return set.has(r) ? String(r) : null;
    },
  };
}

/** The full table of results (null where the result leaves the set). */
export function cayleyTable(m: Magma): (string | null)[][] {
  return m.elements.map((a) => m.elements.map((b) => m.op(a, b)));
}

/* ------------------------------------------------------------------ */
/* The group rules                                                     */
/* ------------------------------------------------------------------ */

/** First pair whose result leaves the set, or null if closed. */
export function closureFailure(m: Magma): [string, string] | null {
  for (const a of m.elements) for (const b of m.elements) if (m.op(a, b) === null) return [a, b];
  return null;
}

/** First triple with (a·b)·c ≠ a·(b·c), or null if associative (on the closed part). */
export function associativityFailure(m: Magma): [string, string, string] | null {
  for (const a of m.elements)
    for (const b of m.elements)
      for (const c of m.elements) {
        const ab = m.op(a, b),
          bc = m.op(b, c);
        if (ab === null || bc === null) continue;
        if (m.op(ab, c) !== m.op(a, bc)) return [a, b, c];
      }
  return null;
}

/** An element that leaves every element unchanged on both sides, if there is one. */
export function findIdentity(m: Magma): string | null {
  return m.elements.find((e) => m.elements.every((x) => m.op(e, x) === x && m.op(x, e) === x)) ?? null;
}

/** Each element's two-sided inverse (null where it has none). Requires an identity. */
export function inverses(m: Magma): Record<string, string | null> {
  const e = findIdentity(m);
  return Object.fromEntries(m.elements.map((x) => [x, e === null ? null : (m.elements.find((y) => m.op(x, y) === e && m.op(y, x) === e) ?? null)]));
}

export type GroupRule = 'closure' | 'associativity' | 'identity' | 'inverses';

/** Checks the rules in the order they are taught; reports the first that fails, or null for a group. */
export function firstBrokenRule(m: Magma): GroupRule | null {
  if (closureFailure(m)) return 'closure';
  if (associativityFailure(m)) return 'associativity';
  if (findIdentity(m) === null) return 'identity';
  if (Object.values(inverses(m)).some((v) => v === null)) return 'inverses';
  return null;
}

/** Every rule the operation breaks. Inverses only count as broken when there is an identity to return to. */
export function brokenRules(m: Magma): GroupRule[] {
  const out: GroupRule[] = [];
  if (closureFailure(m)) out.push('closure');
  if (associativityFailure(m)) out.push('associativity');
  if (findIdentity(m) === null) out.push('identity');
  else if (Object.values(inverses(m)).some((v) => v === null)) out.push('inverses');
  return out;
}

export const isGroup = (m: Magma) => firstBrokenRule(m) === null;

export function isAbelian(m: Magma): boolean {
  return m.elements.every((a) => m.elements.every((b) => m.op(a, b) === m.op(b, a)));
}

/* ------------------------------------------------------------------ */
/* Inside a group                                                      */
/* ------------------------------------------------------------------ */

/** a, a·a, a·a·a, … until it returns to the identity: [identity, a, a², …]. */
export function powers(g: Group, a: string): string[] {
  const out = [g.identity];
  let x = a;
  while (x !== g.identity) {
    out.push(x);
    x = g.op(x, a);
  }
  return out;
}

/** The order of a: how many times it must be repeated to get back to the identity. */
export const order = (g: Group, a: string) => powers(g, a).length;

/** Everything reachable by combining the given elements: the subgroup they generate. */
export function generate(g: Group, gens: string[]): string[] {
  const seen = new Set([g.identity, ...gens]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const a of [...seen])
      for (const b of [...seen]) {
        const c = g.op(a, b);
        if (!seen.has(c)) {
          seen.add(c);
          grew = true;
        }
      }
  }
  return g.elements.filter((x) => seen.has(x));
}

export const isCyclic = (g: Group) => g.elements.some((a) => order(g, a) === g.elements.length);

/** Is this subset closed (and so, being finite and non-empty, a subgroup)? */
export function isSubgroup(g: Group, subset: string[]): boolean {
  if (!subset.includes(g.identity)) return false;
  const s = new Set(subset);
  return subset.every((a) => subset.every((b) => s.has(g.op(a, b))));
}

/** Every subgroup, each listed in the group's element order, smallest first. */
export function subgroups(g: Group): string[][] {
  // Enough for the groups in the game: every subgroup of a cyclic or dihedral group is generated by at most two elements.
  const found = new Map<string, string[]>();
  for (const a of g.elements)
    for (const b of g.elements) {
      const h = generate(g, [a, b]);
      found.set(h.join(','), h);
    }
  return [...found.values()].sort((x, y) => x.length - y.length || x.join().localeCompare(y.join()));
}
