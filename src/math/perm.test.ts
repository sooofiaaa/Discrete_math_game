import { describe, expect, it } from 'vitest';
import { HOME_AFTER, RIDDLE, RULE } from '../levels/permutopia/Banners';
import { cycleString, cycles, identity, inverse, isPerm, order, parity, power, returnTime, andThen } from './perm';

describe('permutations', () => {
  it('recognises permutations', () => {
    expect(isPerm([3, 1, 5, 6, 2, 4])).toBe(true);
    expect(isPerm([3, 1, 3, 6, 2, 4])).toBe(false);
    expect(isPerm([0, 1])).toBe(false);
  });

  it('composes left to right and inverts', () => {
    const p = [2, 3, 1];
    expect(andThen(p, inverse(p))).toEqual(identity(3));
    expect(andThen([2, 1, 3], [1, 3, 2])).toEqual([3, 1, 2]);
    expect(andThen([1, 3, 2], [2, 1, 3])).toEqual([2, 3, 1]);
  });

  it('finds loops, order and parity', () => {
    expect(cycles([3, 1, 5, 6, 2, 4])).toEqual([
      [1, 3, 5, 2],
      [4, 6],
    ]);
    expect(cycleString([3, 1, 5, 6, 2, 4])).toBe('(1 3 5 2)(4 6)');
    expect(cycleString(identity(4))).toBe('()');
    expect(order([2, 3, 1, 5, 4])).toBe(6);
    expect(parity([2, 1, 3])).toBe(1);
    expect(parity([2, 3, 1])).toBe(0);
  });
});

describe('The Wandering Banners', () => {
  it('uses a permutation whose order is not the number of towers or the sum of its loops', () => {
    expect(isPerm(RULE)).toBe(true);
    expect(HOME_AFTER).toBe(4);
    expect(power(RULE, 4)).toEqual(identity(6));
    expect([1, 2, 3].every((k) => power(RULE, k).some((x, i) => x !== i + 1))).toBe(true);
    expect([1, 2, 3, 4, 5, 6].map((t) => returnTime(RULE, t))).toEqual([4, 4, 4, 2, 4, 2]);
  });

  it('has a riddle whose answer is the lcm, not the sum, of its loops', () => {
    expect(order(RIDDLE)).toBe(6);
    expect(cycles(RIDDLE).map((c) => c.length)).toEqual([3, 2]);
  });
});
