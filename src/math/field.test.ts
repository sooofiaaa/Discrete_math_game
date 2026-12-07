import { describe, expect, it } from 'vitest';
import { isDomain, mul, inverseOf, multOrder, powMod } from './ring';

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
