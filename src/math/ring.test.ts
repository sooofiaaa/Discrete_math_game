import { describe, expect, it } from 'vitest';
import { add, brewMarks, distributes, inverseOf, isDomain, isUnit, isZeroDivisor, mod, mul, overflows, units, zeroDivisors } from './ring';

describe('arithmetic in ℤₙ', () => {
  it('wraps round at n', () => {
    expect(mod(8, 6)).toBe(2);
    expect(mod(-1, 6)).toBe(5);
    expect(add(5, 3, 6)).toBe(2);
    expect(mul(4, 5, 6)).toBe(2);
    expect(mul(4, 3, 6)).toBe(0);
  });
  it('brews as repeated pouring', () => {
    expect(brewMarks(5, 4, 6)).toEqual([5, 4, 3, 2]);
    expect(brewMarks(3, 4, 6)).toEqual([3, 0, 3, 0]);
    expect(overflows(5, 3, 6)).toBe(1);
    expect(overflows(1, 2, 6)).toBe(0);
  });
  it('multiplying distributes over adding', () => {
    for (const n of [2, 5, 6, 8, 12]) expect(distributes(n)).toBe(true);
  });
});

describe('zero divisors and units', () => {
  it('finds them in ℤ₆ and ℤ₁₂', () => {
    expect(zeroDivisors(6)).toEqual([2, 3, 4]);
    expect(units(6)).toEqual([1, 5]);
    expect(zeroDivisors(12)).toEqual([2, 3, 4, 6, 8, 9, 10]);
    expect(units(12)).toEqual([1, 5, 7, 11]);
  });
  it('every non-zero element is a unit or a zero divisor', () => {
    for (let n = 2; n <= 15; n++) for (let a = 1; a < n; a++) expect(isUnit(a, n) !== isZeroDivisor(a, n)).toBe(true);
  });
  it('inverts units', () => {
    expect(inverseOf(5, 6)).toBe(5);
    expect(inverseOf(7, 12)).toBe(7);
    expect(inverseOf(3, 10)).toBe(7);
    expect(inverseOf(4, 6)).toBeNull();
  });
  it('ℤₙ is a domain exactly when n is prime', () => {
    expect([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].filter(isDomain)).toEqual([2, 3, 5, 7, 11, 13]);
  });
});

describe('The Overflowing Cauldron', () => {
  it('quotes the right numbers', async () => {
    const { LEDGER, PREDICTED } = await import('../levels/ringheim/Cauldron');
    expect(PREDICTED).toBe(2);
    for (const line of LEDGER) expect(line.pours.reduce((s, x) => s + x, 0) % 6).toBe(line.answer);
    // Both routes of the alchemist's shortcut agree.
    expect(LEDGER[1].answer).toBe(LEDGER[4].answer);
    // The exam: 7 × 5 + 7 × 3 in an eight-measure cauldron.
    expect(add(mul(7, 5, 8), mul(7, 3, 8), 8)).toBe(0);
    expect(mul(7, add(5, 3, 8), 8)).toBe(0);
  });
});

describe('The Annihilating Flasks', () => {
  it('quotes the right numbers', async () => {
    const { ANNIHILATING, PREDICTED, partnerOf } = await import('../levels/ringheim/Flasks');
    expect(ANNIHILATING).toEqual([2, 3, 4, 6, 8, 9, 10]);
    expect(PREDICTED).toBe(7);
    // Four mixes find them all: 2 × 6, 3 × 4, 8 × 9, 10 × 6.
    const cover = [
      [2, 6],
      [3, 4],
      [8, 9],
      [10, 6],
    ];
    for (const [a, b] of cover) expect(mul(a, b, 12)).toBe(0);
    expect(new Set(cover.flat())).toEqual(new Set(ANNIHILATING));
    // The ten-measure shelf.
    expect(zeroDivisors(10)).toEqual([2, 4, 5, 6, 8]);
    expect(units(10)).toEqual([1, 3, 7, 9]);
    for (const a of [1, 3, 7, 9]) expect(partnerOf(a, 10)).toBeNull();
    for (const a of [2, 4, 5, 6, 8]) expect(mul(a, partnerOf(a, 10)!, 10)).toBe(0);
    // Discovery and Codex: 5 × 5 = 25 leaves 1; 4 × 3 = 4 × 6 = 0; 8 × 3 = 24 leaves 0.
    expect(mul(5, 5, 12)).toBe(1);
    expect(mul(4, 3, 12)).toBe(mul(4, 6, 12));
    expect(mul(8, 3, 12)).toBe(0);
    expect(mul(8, 9, 12)).toBe(0);
    expect(units(12)).toEqual([1, 5, 7, 11]);
    // The exam: in fifteens, 6 × 5 = 30 leaves 0, while 7 is stable (7 × 13 = 91 leaves 1).
    expect(mul(6, 5, 15)).toBe(0);
    expect(isUnit(7, 15)).toBe(true);
    expect(mul(7, 13, 15)).toBe(1);
    expect(mul(7, 8, 15)).toBe(11);
    // The riddle: a shelf of sevens has no annihilating flask.
    expect(zeroDivisors(7)).toEqual([]);
  });
});

describe("The Alchemist's Keys", () => {
  it('quotes the right numbers', async () => {
    const { LOCKS, VAULT, PREDICTED, keyOf } = await import('../levels/ringheim/Keys');
    expect(PREDICTED).toBe(6);
    expect(LOCKS.map(keyOf)).toEqual([1, 5, null, 7, 2, null, 4, 8]);
    // Story: key 5 on lock 2 strikes 2, 4, 6, 8, 10 → 1.
    expect(brewMarks(2, 5, 9)).toEqual([2, 4, 6, 8, 1]);
    // Keyless locks only ever land on 0, 3 and 6.
    for (const a of [3, 6]) expect(new Set(brewMarks(a, 9, 9))).toEqual(new Set([0, 3, 6]));
    // The vault.
    expect(VAULT.map((l) => l.answer)).toEqual([7, 8, null]);
    for (const l of VAULT) if (l.answer !== null) expect(mul(l.a, l.answer, 9)).toBe(l.c);
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].filter((x) => mul(3, x, 9) === 5)).toEqual([]);
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].filter((x) => mul(3, x, 9) === 6)).toEqual([2, 5, 8]);
    // Discovery: 2 × 4 = 8 stays a unit; φ(9) = 6.
    expect(isUnit(mul(2, 4, 9), 9)).toBe(true);
    expect(units(9)).toEqual([1, 2, 4, 5, 7, 8]);
    // The exam: in ℤ₁₁ the key of 3 is 4, while 8 is its additive inverse.
    expect(inverseOf(3, 11)).toBe(4);
    expect(add(3, 8, 11)).toBe(0);
    // The riddle: every unit of ℤ₁₂ is its own inverse.
    for (const a of units(12)) expect(inverseOf(a, 12)).toBe(a);
  });
});

describe('The Pure Crucible', () => {
  it('quotes the right numbers', async () => {
    const { CRUCIBLES, PURE, PREDICTED, partnerIn, SEVEN_FLASKS } = await import('../levels/ringheim/Crucible');
    expect(PURE).toEqual([5, 7, 11]);
    expect(PREDICTED).toBe(3);
    // Every impure crucible has a zero divisor, and its partner brews it to exactly empty.
    for (const n of CRUCIBLES.filter((m) => !PURE.includes(m))) for (const a of zeroDivisors(n)) expect(mul(a, partnerIn(a, n), n)).toBe(0);
    for (const n of CRUCIBLES.filter((m) => !PURE.includes(m))) for (const a of zeroDivisors(n)) expect(partnerIn(a, n)).toBeLessThan(n);
    // The Seven's keys.
    expect(SEVEN_FLASKS.map((a) => inverseOf(a, 7))).toEqual([1, 4, 5, 2, 3, 6]);
    // The riddle and Codex: 3 × x = 5 in ℤ₇ has x = 4; 2 × 4 = 0 in ℤ₈; 3 × 3 = 0 in ℤ₉.
    expect([0, 1, 2, 3, 4, 5, 6].filter((x) => mul(3, x, 7) === 5)).toEqual([4]);
    expect(mul(5, 5, 7)).toBe(4);
    expect(mul(2, 4, 8)).toBe(0);
    expect(mul(3, 3, 9)).toBe(0);
    // The exam: 91 = 7 × 13 is impure.
    expect(isDomain(91)).toBe(false);
    expect(mul(7, 13, 91)).toBe(0);
  });
});
