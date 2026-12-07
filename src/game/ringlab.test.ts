import { describe, expect, it } from 'vitest';
import { isNilpotent, multOrder, phi, powersOf, solutions } from '../math/ring';
import { questById, type RingLabView } from './quests';

const tables = (n: number, a: number): RingLabView => ({ bench: 'tables', n, a, c: null });
const solve = (n: number, a: number, c: number): RingLabView => ({ bench: 'solve', n, a, c });
const check = (id: string, v: RingLabView) => questById(id).ringCheck!(v);

describe('Ring Lab helpers', () => {
  it('counts units, powers and orders', () => {
    expect([2, 6, 7, 9, 12, 16].map(phi)).toEqual([1, 2, 6, 6, 4, 8]);
    expect(powersOf(2, 6)).toEqual([2, 4]);
    expect(powersOf(3, 7)).toEqual([3, 2, 6, 4, 5, 1]);
    expect(multOrder(3, 7)).toBe(6);
    expect(multOrder(2, 6)).toBeNull();
    expect(isNilpotent(2, 8)).toBe(true);
    expect(isNilpotent(2, 6)).toBe(false);
    expect(isNilpotent(6, 12)).toBe(true);
  });
  it('solves a × x = c by the gcd rule', () => {
    expect(solutions(7, 4, 9)).toEqual([7]);
    expect(solutions(3, 5, 9)).toEqual([]);
    expect(solutions(3, 6, 9)).toEqual([2, 5, 8]);
    expect(solutions(4, 0, 8)).toEqual([0, 2, 4, 6]);
    expect(solutions(2, 4, 6)).toEqual([2, 5]);
  });
});

describe('Ring Lab quests', () => {
  it('starts with no quest solved', () => {
    for (const id of ['side-own-key', 'side-steady-brew', 'disc-vanishing-powers']) expect(check(id, tables(6, 2))).toBe(false);
    expect(check('disc-many-answers', solve(6, 2, 4))).toBe(false);
  });
  it('a key that opens itself', () => {
    expect(check('side-own-key', tables(8, 3))).toBe(true);
    expect(check('side-own-key', tables(12, 5))).toBe(true);
    expect(check('side-own-key', tables(8, 7))).toBe(false); // n − 1 does not count
    expect(check('side-own-key', tables(8, 1))).toBe(false);
    expect(check('side-own-key', solve(8, 3, 1))).toBe(false);
  });
  it('the steady brew', () => {
    expect(check('side-steady-brew', tables(6, 3))).toBe(true);
    expect(check('side-steady-brew', tables(6, 4))).toBe(true);
    expect(check('side-steady-brew', tables(7, 1))).toBe(false);
    expect(check('side-steady-brew', tables(8, 4))).toBe(false);
  });
  it('the vanishing powers', () => {
    expect(check('disc-vanishing-powers', tables(4, 2))).toBe(true);
    expect(check('disc-vanishing-powers', tables(9, 3))).toBe(true);
    expect(check('disc-vanishing-powers', tables(9, 0))).toBe(false);
    expect(check('disc-vanishing-powers', tables(10, 5))).toBe(false);
  });
  it('four answers at once', () => {
    expect(check('disc-many-answers', solve(8, 4, 0))).toBe(true);
    expect(check('disc-many-answers', solve(12, 4, 8))).toBe(true);
    expect(check('disc-many-answers', solve(12, 4, 6))).toBe(false);
    expect(check('disc-many-answers', tables(8, 4))).toBe(false);
  });
});
