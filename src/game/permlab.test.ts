import { describe, expect, it } from 'vitest';
import { andThen, fewestSwaps, fromCycles, inverse, parity, parseCycles, samePerm } from '../math/perm';
import { questById, type PermLabView } from './quests';

const explore = (n: number, cs: number[][]): PermLabView => ({ bench: 'explore', n, p: fromCycles(n, cs), q: null });
const check = (id: string, v: PermLabView) => questById(id).permCheck!(v);

describe('cycle notation', () => {
  it('builds and reads loops', () => {
    expect(
      fromCycles(6, [
        [1, 3, 5, 2],
        [4, 6],
      ]),
    ).toEqual([3, 1, 5, 6, 2, 4]);
    expect(parseCycles('(1 3 5 2)(4 6)', 6)).toEqual({ perm: [3, 1, 5, 6, 2, 4] });
    expect(parseCycles(' (1,2) ', 3)).toEqual({ perm: [2, 1, 3] });
    expect(parseCycles('()', 4)).toEqual({ perm: [1, 2, 3, 4] });
    expect(parseCycles('', 2)).toEqual({ perm: [1, 2] });
  });
  it('refuses what is not a permutation', () => {
    expect(parseCycles('(1 2)(2 3)', 4)).toHaveProperty('error');
    expect(parseCycles('(1 9)', 4)).toHaveProperty('error');
    expect(parseCycles('1 2', 4)).toHaveProperty('error');
  });
  it('counts the fewest swaps', () => {
    expect(fewestSwaps([3, 1, 5, 6, 2, 4])).toBe(4);
    expect(fewestSwaps([1, 2, 3])).toBe(0);
  });
});

describe('Permutation Lab quests', () => {
  it('The Longest Dance wants order 12 on 7', () => {
    expect(
      check(
        'side-long-dance',
        explore(7, [
          [1, 2, 3],
          [4, 5, 6, 7],
        ]),
      ),
    ).toBe(true);
    expect(check('side-long-dance', explore(7, [[1, 2, 3, 4, 5, 6, 7]]))).toBe(false);
  });
  it('Which Gear First? wants two that do not commute', () => {
    const p = fromCycles(3, [[1, 2]]);
    const q = fromCycles(3, [[2, 3]]);
    expect(samePerm(andThen(p, q), andThen(q, p))).toBe(false);
    expect(check('side-order-matters', { bench: 'compose', n: 3, p, q })).toBe(true);
    expect(check('side-order-matters', { bench: 'compose', n: 4, p: fromCycles(4, [[1, 2]]), q: fromCycles(4, [[3, 4]]) })).toBe(false);
  });
  it('Nobody Stays Put wants an even derangement', () => {
    expect(
      check(
        'disc-even-derangement',
        explore(4, [
          [1, 2],
          [3, 4],
        ]),
      ),
    ).toBe(true);
    expect(check('disc-even-derangement', explore(4, [[1, 2, 3, 4]]))).toBe(false);
    expect(check('disc-even-derangement', explore(4, [[1, 2, 3]]))).toBe(false);
    expect(parity(fromCycles(5, [[1, 2, 3, 4, 5]]))).toBe(0);
  });
  it('Its Own Undoing wants only swaps, moving all of at least six', () => {
    const v = explore(6, [
      [1, 4],
      [2, 6],
      [3, 5],
    ]);
    expect(samePerm(inverse(v.p), v.p)).toBe(true);
    expect(check('disc-own-undoing', v)).toBe(true);
    expect(
      check(
        'disc-own-undoing',
        explore(6, [
          [1, 2],
          [3, 4],
        ]),
      ),
    ).toBe(false);
  });
});

describe('the fresh bench', () => {
  it('solves no lab quest by itself', async () => {
    const { QUESTS } = await import('./quests');
    const p = [2, 3, 1, 5, 4];
    const q = [1, 2, 3, 5, 4];
    for (const quest of QUESTS.filter((x) => x.permCheck)) {
      expect(quest.permCheck!({ bench: 'explore', n: 5, p, q: null })).toBe(false);
      expect(quest.permCheck!({ bench: 'compose', n: 5, p, q })).toBe(false);
    }
  });
});
