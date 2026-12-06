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

describe('The Clockwork Bridge', () => {
  it('matches the numbers quoted in its text and Codex', async () => {
    const { GEAR_A, GEAR_B, CROSS, RETURN, SWAPPED } = await import('../levels/permutopia/Bridge');
    expect(CROSS).toEqual([3, 2, 5, 1, 4]);
    expect(RETURN).toEqual([4, 2, 1, 5, 3]);
    expect(SWAPPED).toEqual([1, 4, 5, 3, 2]);
    expect(andThen(CROSS, RETURN)).toEqual(identity(5));
    // Undoing goes in reverse order: B⁻¹ then A⁻¹.
    expect(andThen(inverse(GEAR_B), inverse(GEAR_A))).toEqual(RETURN);
    expect(andThen(inverse(GEAR_A), inverse(GEAR_B))).not.toEqual(RETURN);
    // Neither gear keeps a cart in its lane; the crossing keeps exactly cart 2, the swapped crossing cart 1.
    const fixed = (p: number[]) => p.flatMap((x, i) => (x === i + 1 ? [i + 1] : []));
    expect(fixed(GEAR_A)).toEqual([]);
    expect(fixed(GEAR_B)).toEqual([]);
    expect(fixed(CROSS)).toEqual([2]);
    expect(fixed(SWAPPED)).toEqual([1]);
    // The exam: P swaps 1 and 2, Q swaps 2 and 3; P then Q sends 1 to 3.
    expect(andThen([2, 1, 3], [1, 3, 2])[0]).toBe(3);
  });
});

describe("The Dancers' Square", () => {
  it('matches the numbers quoted in its text and Codex', async () => {
    const { FIGURE_ONE, FIGURE_TWO, FIGURE_TWO_CYCLES, RINGS, FIGURE_ORDER } = await import('../levels/permutopia/Dance');
    expect(cycleString(FIGURE_ONE)).toBe('(1 5 2 8)(3 6 7)');
    expect(cycles(FIGURE_ONE)).toEqual([[1, 5, 2, 8], [3, 6, 7], [4]]);
    expect(RINGS).toBe(3);
    expect(FIGURE_ORDER).toBe(12);
    expect(cycleString(FIGURE_TWO)).toBe(FIGURE_TWO_CYCLES.map((c) => `(${c.join(' ')})`).join(''));
    expect(FIGURE_TWO).toEqual([2, 3, 1, 8, 7, 6, 5, 4]);
    // The exam: 1 2 3 4 5 over 3 4 1 5 2 is (1 3)(2 4 5).
    expect(cycleString([3, 4, 1, 5, 2])).toBe('(1 3)(2 4 5)');
  });
});

describe('The Swap Market', () => {
  it('matches the numbers quoted in its text and Codex', async () => {
    const { ROW, FEWEST, GUILD_ROWS } = await import('../levels/permutopia/Market');
    expect(cycles(ROW)).toEqual([[1, 3, 6, 2], [4, 7], [5]]);
    expect(FEWEST).toBe(4);
    expect(ROW.filter((x, i) => x !== i + 1).length).toBe(6);
    expect(parity(ROW)).toBe(0);
    expect(GUILD_ROWS.map(parity)).toEqual([1, 0, 1]);
  });

  it('sorts any row greedily in exactly n − cycles swaps', () => {
    const row = [3, 1, 6, 7, 5, 2, 4];
    let swaps = 0;
    for (let p = 1; p <= row.length; p++) {
      while (row[p - 1] !== p) {
        const g = row[p - 1];
        [row[p - 1], row[g - 1]] = [row[g - 1], row[p - 1]];
        swaps++;
      }
    }
    expect(swaps).toBe(4);
  });
});

it('writes (1 2 3) as swap 1 and 2, then swap 1 and 3, as the Codex says', () => {
  expect(andThen([2, 1, 3], [3, 2, 1])).toEqual([2, 3, 1]);
});
