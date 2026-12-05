import { brokenRules, fromRule, type GroupRule, type Magma } from '../../math/group';

/** One altar of the Oracle's Hall: a set of stones and a rule for combining two of them. */
export interface Altar {
  id: string;
  name: string;
  /** Short name for the board. */
  short: string;
  stones: number[];
  /** The rule as a number, which may fall outside the stones. */
  rule: (a: number, b: number) => number;
  /** How the rule is written between two stones. */
  symbol: string;
  /** The rule in words. */
  says: string;
  /** Three stones whose two groupings differ, shown on the scale when Discover explains associativity. */
  witness?: [number, number, number];
}

const mod = (x: number, n: number) => ((x % n) + n) % n;

/** In the order they stand in the hall. */
export const ALTARS: Altar[] = [
  {
    id: 'clock',
    name: 'Altar of the Clock',
    short: 'Clock',
    stones: [0, 1, 2, 3],
    rule: (a, b) => mod(a + b, 4),
    symbol: '+',
    says: 'Add the two stones, going round a 4-hour clock: 3 + 2 is 1.',
  },
  {
    id: 'four',
    name: 'Altar of Four',
    short: 'Four',
    stones: [1, 2, 3],
    rule: (a, b) => mod(a * b, 4),
    symbol: '×',
    says: 'Multiply the two stones and keep the remainder after dividing by 4.',
  },
  {
    id: 'greatest',
    name: 'Altar of the Greatest',
    short: 'Greatest',
    stones: [0, 1, 2, 3],
    rule: Math.max,
    symbol: '∨',
    says: 'Keep the larger of the two stones: 1 ∨ 3 is 3.',
  },
  {
    id: 'eight',
    name: 'Altar of Eight',
    short: 'Eight',
    stones: [1, 3, 5, 7],
    rule: (a, b) => mod(a * b, 8),
    symbol: '×',
    says: 'Multiply the two stones and keep the remainder after dividing by 8: 3 × 5 = 15 leaves 7.',
  },
  {
    id: 'falling',
    name: 'Falling Altar',
    short: 'Falling',
    stones: [0, 1, 2, 3, 4],
    rule: (a, b) => mod(a - b, 5),
    symbol: '−',
    says: 'Take the second stone from the first, going round a 5-hour clock: 1 − 3 is 3.',
    witness: [4, 2, 1],
  },
];

export const altarById = (id: string) => ALTARS.find((a) => a.id === id)!;

export const magmaOf = (a: Altar): Magma => fromRule(a.stones, a.rule);

/** True altars are groups; false ones break at least one rule. */
export const rulesBroken = (a: Altar): GroupRule[] => brokenRules(magmaOf(a));

