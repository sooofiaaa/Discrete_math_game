import { describe, expect, it } from 'vitest';
import { isDomain, mul, inverseOf } from './ring';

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
