import { describe, expect, it } from 'vitest';
import { POLY_DEFAULT, polyView, sanitizePoly, type PolyState } from '../components/PolyBench';
import { factor, factorText, interpolateAt, irreducibleIndices, isIrreducible, monicAt, polyDivMod, polyText, reduce, roots, SCROLL_SPELL, SCROLL_TORN, scrollValue, splits } from '../math/poly';
import { questById, type FieldLabView } from './quests';

const on = (p: Partial<PolyState>): FieldLabView => ({ bench: 'poly', p: 0, a: 0, s: null, t: null, poly: polyView({ ...POLY_DEFAULT, ...p }) });
const check = (id: string, v: FieldLabView) => questById(id).fieldCheck!(v);
const IDS = ['side-two-realms', 'side-hidden-square', 'side-torn-scroll', 'side-three-keys', 'disc-irreducible-hunt', 'disc-freshmans-dream'];

describe('polynomial helpers', () => {
  it('writes and divides polynomials', () => {
    expect(polyText([1, 2, 0, 1])).toBe('x³ + 2x + 1');
    expect(polyText([])).toBe('0');
    expect(reduce([5, 0, 3], 5)).toEqual([0, 0, 3]);
    const { q, r } = polyDivMod([1, 0, 0, 1], [1, 1], 2); // x³ + 1 = (x + 1)(x² + x + 1)
    expect(q).toEqual([1, 1, 1]);
    expect(r).toEqual([]);
  });
  it('factors over a prime field', () => {
    expect(roots([1, 0, 1], 5)).toEqual([2, 3]);
    expect(factorText(factor([1, 0, 1], 5).lead, factor([1, 0, 1], 5).factors)).toBe('(x + 2)(x + 3)');
    expect(isIrreducible([1, 0, 1], 3)).toBe(true);
    expect(splits([1, 0, 1], 5)).toBe(true);
    const sq = factor([1, 0, 1, 0, 1], 2); // x⁴ + x² + 1 = (x² + x + 1)²
    expect(sq.factors).toEqual([{ poly: [1, 1, 1], mult: 2 }]);
    expect(factorText(2, factor([2, 4, 2], 7).factors)).toBe('2(x + 1)²');
    expect(factor([1, 0, 0, 1], 3).factors).toEqual([{ poly: [1, 1], mult: 3 }]);
  });
  it('counts the irreducibles', () => {
    expect(irreducibleIndices(2, 2).map((i) => polyText(monicAt(i, 2, 2)))).toEqual(['x² + x + 1']);
    expect(
      irreducibleIndices(3, 2)
        .map((i) => polyText(monicAt(i, 3, 2)))
        .sort(),
    ).toEqual(['x³ + x + 1', 'x³ + x² + 1']);
    expect(irreducibleIndices(4, 2)).toHaveLength(3);
    expect(irreducibleIndices(2, 3)).toHaveLength(3);
    expect(irreducibleIndices(3, 3)).toHaveLength(8);
  });
  it('interpolates', () => {
    expect(interpolateAt([0, 1, 2], [0, 1, 2].map(scrollValue), SCROLL_TORN, 7)).toBe(scrollValue(SCROLL_TORN));
    expect(
      interpolateAt(
        [1, 3, 5],
        [1, 3, 5].map((x) => (7 + 3 * x + 5 * x * x) % 13),
        0,
        13,
      ),
    ).toBe(7);
  });
});

describe('polynomial quests', () => {
  it('none is solved from the start', () => {
    for (const tool of ['realms', 'hunt', 'scroll', 'keys'] as const) for (const id of IDS) expect(check(id, on({ tool }))).toBe(false);
  });
  it('two realms', () => {
    expect(check('side-two-realms', on({ fp1: 3, fp2: 5 }))).toBe(true);
    expect(check('side-two-realms', on({ fc: [1, 0, 3, 0, 0, 0], fp1: 3, fp2: 5 }))).toBe(false); // the degree drops over 𝔽₃
    expect(check('disc-freshmans-dream', on({ fc: [1, 0, 0, 1, 0, 0], fp1: 3 }))).toBe(true);
    expect(check('disc-freshmans-dream', on({ fc: [2, 0, 0, 0, 0, 1], fp1: 2, fp2: 5 }))).toBe(true);
    expect(check('disc-freshmans-dream', on({ fc: [0, 0, 0, 1, 0, 0], fp1: 3 }))).toBe(false);
  });
  it('the hunt', () => {
    const marks = (d: number) => irreducibleIndices(d, 2);
    expect(check('disc-irreducible-hunt', on({ tool: 'hunt', hp: 2, hd: 3, hmarks: marks(3) }))).toBe(true);
    expect(check('disc-irreducible-hunt', on({ tool: 'hunt', hp: 2, hd: 3, hmarks: [...marks(3), 0] }))).toBe(false);
    expect(check('side-hidden-square', on({ tool: 'hunt', hp: 2, hd: 4, hmarks: marks(4) }))).toBe(true);
    expect(check('side-hidden-square', on({ tool: 'hunt', hp: 2, hd: 4, hmarks: [...marks(4), 5] }))).toBe(false); // x⁴ + x² + 1
  });
  it('the scroll and the keys', () => {
    expect(check('side-torn-scroll', on({ tool: 'scroll', sc: SCROLL_SPELL }))).toBe(true);
    expect(check('side-torn-scroll', on({ tool: 'scroll', sc: [3, 5, 1] }))).toBe(false);
    expect(check('side-three-keys', on({ tool: 'keys', kh: [1, 4, 5] }))).toBe(true);
    expect(check('side-three-keys', on({ tool: 'keys', kh: [1, 4] }))).toBe(false);
    expect(check('side-three-keys', on({ tool: 'keys', kh: [1, 2, 3, 4] }))).toBe(false);
    expect(check('side-three-keys', on({ tool: 'keys', k2: 0, kh: [1, 2, 3] }))).toBe(false);
  });
  it('repairs a broken state', () => {
    expect(sanitizePoly({})).toEqual(POLY_DEFAULT);
    const s = sanitizePoly({ tool: 'hunt', hp: 3, hd: 4, hmarks: [3, 3, 99], fc: [1, 2], kh: [1, 9, 1] } as unknown as PolyState);
    expect(s.hd).toBe(2);
    expect(s.hmarks).toEqual([3]);
    expect(s.fc).toEqual(POLY_DEFAULT.fc);
    expect(s.kh).toEqual([1]);
  });
});
