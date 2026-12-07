import { describe, expect, it } from 'vitest';
import { gcd, isDomain, mul, inverseOf, multOrder, phi, powMod } from './ring';

describe('The Sleeping Crystals', () => {
  it('quotes the right numbers', async () => {
    const { REALMS, PREDICTED, breaks } = await import('../levels/fieldlands/Crystals');
    expect(PREDICTED).toBe(3);
    expect(REALMS.filter((r) => r.field).map((r) => r.symbol)).toEqual(['ℚ', 'ℤ₅', 'ℤ₂']);
    // A realm is a field exactly when none of its testable elements breaks it.
    for (const r of REALMS) expect(r.elements.some(breaks)).toBe(!r.field);
    // 0 never breaks a realm.
    for (const r of REALMS) expect(breaks(r.elements.find((e) => e.label === '0')!)).toBe(false);
    // The clocks quote true inverses and negatives.
    for (const r of REALMS.filter((r) => r.id.startsWith('Z') && r.id.length > 1)) {
      const n = Number(r.id.slice(1));
      for (const e of r.elements) {
        const x = Number(e.label);
        expect((x + Number(e.neg)) % n).toBe(0);
        if (e.inv !== null) expect(mul(x, Number(e.inv), n)).toBe(1);
        else if (x !== 0) expect(inverseOf(x, n)).toBeNull();
      }
    }
    // The fractions: x × x⁻¹ = 1.
    const q = REALMS.find((r) => r.id === 'Q')!;
    const val = (s: string) => {
      const [a, b] = s.replace('−', '-').split('/').map(Number);
      return b ? a / b : a;
    };
    for (const e of q.elements) if (e.inv) expect(val(e.label) * val(e.inv)).toBeCloseTo(1);
    // Discovery, Codex and exam: 2 × 4 = 0 in ℤ₈, 2 × 3 = 1 in ℤ₅, 3 × 3 = 0 in ℤ₉.
    expect(mul(2, 4, 8)).toBe(0);
    expect(mul(2, 3, 5)).toBe(1);
    expect(mul(3, 3, 9)).toBe(0);
    expect(isDomain(9)).toBe(false);
  });
});

describe('The Mirror of Powers', () => {
  it('quotes the right numbers', async () => {
    const { SEVEN, THIRTEEN, MIRROR_POWER, inverted, sup } = await import('../levels/fieldlands/Mirror');
    // Fermat: every a⁶ = 1 in 𝔽₇ and every a¹² = 1 in 𝔽₁₃, so the prediction is all six.
    for (let a = 1; a < SEVEN; a++) expect(powMod(a, SEVEN - 1, SEVEN)).toBe(1);
    for (let a = 1; a < THIRTEEN; a++) expect(powMod(a, THIRTEEN - 1, THIRTEEN)).toBe(1);
    // The orders quoted in the prediction and discovery.
    expect([1, 2, 3, 4, 5, 6].map((a) => multOrder(a, SEVEN))).toEqual([1, 3, 6, 3, 6, 2]);
    // Hint 3: the inverses of 1 to 6, and each is a⁵.
    expect([1, 2, 3, 4, 5, 6].map((a) => inverseOf(a, SEVEN))).toEqual([1, 4, 5, 2, 3, 6]);
    for (let a = 1; a < SEVEN; a++) expect(powMod(a, 5, SEVEN)).toBe(inverseOf(a, SEVEN));
    // Only a¹¹ inverts every stone of the pool of thirteen.
    expect(MIRROR_POWER).toBe(11);
    for (let e = 1; e < THIRTEEN; e++) expect(inverted(e) === 12).toBe(e === MIRROR_POWER);
    // Discovery: 2¹¹ = 2048 leaves 7 on thirteen marks. Codex: 3⁵ = 243 leaves 5 on seven.
    expect(2 ** 11).toBe(2048);
    expect(powMod(2, 11, 13)).toBe(7);
    expect(3 ** 5 % 7).toBe(5);
    // Riddle: 3¹⁰⁰ leaves 4 on seven marks.
    expect(powMod(3, 100, 7)).toBe(4);
    // Exam: a¹⁵ inverts every a in 𝔽₁₇, a¹⁶ = 1 and a¹⁷ = a.
    for (let a = 1; a < 17; a++) {
      expect(mul(a, powMod(a, 15, 17), 17)).toBe(1);
      expect(powMod(a, 16, 17)).toBe(1);
      expect(powMod(a, 17, 17)).toBe(a);
    }
    expect(sup(12)).toBe('¹²');
  });
});

describe('The Turning Prism', () => {
  it('quotes the right numbers', async () => {
    const { ELEVEN, THIRTEEN, BRIGHT13, brightTurns, cycle } = await import('../levels/fieldlands/Prism');
    // The prediction and hint 3: four bright turns of eleven.
    expect(brightTurns(ELEVEN)).toEqual([2, 6, 7, 8]);
    expect(phi(10)).toBe(4);
    // The other orders are 1, 2 and 5, all dividing 10.
    expect([...new Set([1, 3, 4, 5, 9, 10].map((g) => multOrder(g, ELEVEN)))].sort()).toEqual([1, 2, 5]);
    expect(cycle(2, ELEVEN)).toEqual([2, 4, 8, 5, 10, 9, 7, 3, 6, 1]);
    expect(cycle(3, ELEVEN)).toEqual([3, 9, 5, 4, 1]);
    // Discovery: the bright turns of eleven are 2¹, 2³, 2⁷, 2⁹.
    expect([1, 3, 7, 9].map((k) => powMod(2, k, ELEVEN))).toEqual([2, 8, 7, 6]);
    // The prism of thirteen: reasoning gives exactly the generators.
    expect(BRIGHT13).toEqual([2, 6, 11, 7]);
    expect([...BRIGHT13].sort((a, b) => a - b)).toEqual(brightTurns(THIRTEEN));
    expect(phi(12)).toBe(4);
    // A wrong mark lights 12 / gcd(k, 12) faces.
    for (let k = 1; k < 12; k++) expect(multOrder(powMod(2, k, 13), 13)).toBe(12 / gcd(k, 12));
    // Exam: in 𝔽₇, 3 is a generator and 3⁵ = 5 is the other one.
    expect(brightTurns(7)).toEqual([3, 5]);
    expect(powMod(3, 5, 7)).toBe(5);
    expect(cycle(5, 7)).toEqual([5, 4, 6, 2, 3, 1]);
    // Riddle: 𝔽₁₇ has φ(16) = 8 generators. Codex: 2 is not a generator of 𝔽₇.
    expect(brightTurns(17).length).toBe(8);
    expect(multOrder(2, 7)).toBe(3);
    expect(multOrder(10, 11)).toBe(2);
  });
});

describe('The Four-Fold Spire', () => {
  it('has exactly one field table, and explains every other', async () => {
    const { flaw, SOLUTION, Z4_UNITS, table, add4 } = await import('../levels/fieldlands/Spire');
    // The prediction: only 1 and 3 have inverses in ℤ₄.
    expect(Z4_UNITS).toEqual([1, 3]);
    // Of all 64 tables, only the solution makes a field.
    const good: number[][] = [];
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) if (!flaw([a, b, c])) good.push([a, b, c]);
    expect(good).toEqual([SOLUTION]);
    // The solution: α² = α + 1, α(α + 1) = 1, (α + 1)² = α. And it is a field: associative, distributive, with inverses.
    expect(SOLUTION).toEqual([3, 1, 2]);
    const m = table(SOLUTION);
    for (let x = 0; x < 4; x++)
      for (let y = 0; y < 4; y++) {
        expect(m[x][y]).toBe(m[y][x]);
        for (let z = 0; z < 4; z++) {
          expect(m[x][add4(y, z)]).toBe(add4(m[x][y], m[x][z]));
          expect(m[m[x][y]][z]).toBe(m[x][m[y][z]]);
        }
      }
    // α is a generator: α, α² = α + 1, α³ = 1. Riddle: x² = x + 1 for α and α + 1 only.
    expect([2, m[2][2], m[m[2][2]][2]]).toEqual([2, 3, 1]);
    expect([0, 1, 2, 3].filter((x) => m[x][x] === add4(x, 1))).toEqual([2, 3]);
    // Hint 2: α² = α gives α(α + 1) = 0, and α² = 1 gives (α + 1)² = 0.
    expect(flaw([2, 0, 3])).toMatchObject({ kind: 'zero' });
    expect(flaw([1, 3, 0])).toMatchObject({ kind: 'zero' });
    expect(flaw([0, 1, 2])).toMatchObject({ kind: 'zero' });
  });
});
