import { describe, expect, it } from 'vitest';
import { generators, isFieldRule, qinverse, qmul, qname, qorder, qzeroPartners, ruleElements, ruleRoots, ruleSize, ruleText, type Rule } from '../math/field';
import { questById, type FieldLabView } from './quests';

const powers = (p: number, a: number): FieldLabView => ({ bench: 'powers', p, a, s: null, t: null });
const rule = (p: number, s: number, t: number, a: number): FieldLabView => ({ bench: 'rule', p, a, s, t });
const check = (id: string, v: FieldLabView) => questById(id).fieldCheck!(v);
const allRules = (p: number) => Array.from({ length: p * p }, (_, i) => ({ p, s: i % p, t: Math.floor(i / p) }) as Rule);

describe('Field Lab helpers', () => {
  it('finds the generators of prime fields', () => {
    expect(generators(7)).toEqual([3, 5]);
    expect(generators(11)).toEqual([2, 6, 7, 8]);
    expect(generators(13)).toEqual([2, 6, 7, 11]);
    expect(generators(23).length).toBe(10);
  });
  it('builds the field of four from the Four-Fold Spire’s rule', () => {
    const r = { p: 2, s: 1, t: 1 };
    expect(ruleElements(r).map((x) => qname(x, 2))).toEqual(['0', '1', 'α', 'α+1']);
    expect(ruleText(r)).toBe('α² = α + 1');
    expect(isFieldRule(r)).toBe(true);
    expect(qmul(2, 2, r)).toBe(3);
    expect(qmul(2, 3, r)).toBe(1);
    expect(qmul(3, 3, r)).toBe(2);
    expect(qorder(2, r)).toBe(3);
  });
  it('makes a field exactly for the rules with no root, and then every non-zero element is a unit', () => {
    // Over 𝔽₂ only α² = α + 1 works; over 𝔽₃, three of the nine rules work.
    expect(allRules(2).filter(isFieldRule)).toEqual([{ p: 2, s: 1, t: 1 }]);
    expect(allRules(3).filter(isFieldRule).map(ruleText)).toEqual(['α² = α + 1', 'α² = 2α + 1', 'α² = 2']);
    for (const r of [...allRules(2), ...allRules(3)]) {
      const nonzero = ruleElements(r).filter((x) => x !== 0);
      const allUnits = nonzero.every((x) => qinverse(x, r) !== null);
      expect(allUnits).toBe(isFieldRule(r));
      if (!isFieldRule(r)) {
        // α − r is a zero divisor for a root r.
        const root = ruleRoots(r)[0];
        const alphaMinusRoot = ((r.p - root) % r.p) + r.p;
        expect(qzeroPartners(alphaMinusRoot, r).length).toBeGreaterThan(0);
      } else {
        // A field of p² elements has φ(p² − 1) generators.
        expect(nonzero.filter((x) => qorder(x, r) === r.p * r.p - 1).length).toBe(r.p === 2 ? 2 : 4);
      }
    }
  });
  it('writes the elements of nine', () => {
    expect(ruleElements({ p: 3, s: 0, t: 2 }).map((x) => qname(x, 3))).toEqual(['0', '1', '2', 'α', 'α+1', 'α+2', '2α', '2α+1', '2α+2']);
  });
});

describe('Field Lab quests', () => {
  it('starts with no quest solved', () => {
    for (const id of ['side-short-turn', 'side-field-of-nine', 'disc-false-spire', 'disc-ninefold-turn']) {
      expect(check(id, powers(7, 2))).toBe(false);
      expect(check(id, rule(2, 1, 1, 2))).toBe(false);
    }
  });
  it('the turn that stops short', () => {
    expect(check('side-short-turn', powers(17, 2))).toBe(true);
    expect(check('side-short-turn', powers(23, 2))).toBe(true);
    expect(check('side-short-turn', powers(11, 2))).toBe(false);
    expect(check('side-short-turn', powers(13, 2))).toBe(false);
    expect(check('side-short-turn', powers(7, 2))).toBe(false); // p must be at least 11
    expect(check('side-short-turn', powers(17, 3))).toBe(false);
  });
  it('a field of nine', () => {
    expect(check('side-field-of-nine', rule(3, 0, 2, 0))).toBe(true);
    expect(check('side-field-of-nine', rule(3, 1, 1, 4))).toBe(true);
    expect(check('side-field-of-nine', rule(3, 1, 2, 4))).toBe(false); // α² = α + 2 is no field: x² − x − 2 = (x + 1)²
    expect(check('side-field-of-nine', rule(3, 0, 1, 0))).toBe(false);
    expect(check('side-field-of-nine', rule(2, 1, 1, 0))).toBe(false);
  });
  it('a spire that cannot stand', () => {
    expect(check('disc-false-spire', rule(2, 0, 1, 3))).toBe(true); // α² = 1: (α + 1)² = 0
    expect(check('disc-false-spire', rule(2, 0, 1, 2))).toBe(false); // α is a unit there
    expect(check('disc-false-spire', rule(2, 0, 1, 0))).toBe(false);
    expect(check('disc-false-spire', rule(2, 1, 1, 3))).toBe(false);
  });
  it('the ninefold turn', () => {
    expect(check('disc-ninefold-turn', rule(3, 1, 1, 3))).toBe(true); // α² = α + 1: α has order 8
    expect(check('disc-ninefold-turn', rule(3, 0, 2, 3))).toBe(false); // α² = 2: α has order 4
    expect(check('disc-ninefold-turn', rule(3, 0, 2, 4))).toBe(true); // α + 1 has order 8 there
  });
});

describe('the field of eight', () => {
  it('multiplies with a rule of degree 3', () => {
    const r = { p: 2, s: 1, t: 1, u: 0 }; // α³ = α + 1
    expect(ruleText(r)).toBe('α³ = α + 1');
    expect(ruleSize(r)).toBe(8);
    expect(isFieldRule(r)).toBe(true);
    expect(qname(qmul(4, 2, r), 2)).toBe('α+1'); // α² × α = α³ = α + 1
    expect(qname(qmul(4, 4, r), 2)).toBe('α²+α'); // α⁴ = α² + α
    expect(qorder(2, r)).toBe(7);
    for (let x = 2; x < 8; x++) expect(qorder(x, r)).toBe(7);
    for (let x = 1; x < 8; x++) expect(qmul(x, qinverse(x, r)!, r)).toBe(1);
    expect(isFieldRule({ p: 2, s: 0, t: 1, u: 1 })).toBe(true); // α³ = α² + 1
    const bad = { p: 2, s: 0, t: 1, u: 0 }; // α³ = 1: 1 satisfies it, and α + 1 divides zero
    expect(isFieldRule(bad)).toBe(false);
    expect(qzeroPartners(3, bad)).toEqual([7]); // (α + 1)(α² + α + 1) = α³ + 1 = 0
  });
  it('completes the spire quests', () => {
    const v = (a: number, u: number, s: number, t: number) => ({ bench: 'rule' as const, p: 2, a, s, t, u });
    expect(questById('side-eightfold-spire').fieldCheck!(v(2, 0, 1, 1))).toBe(true);
    expect(questById('side-eightfold-spire').fieldCheck!(v(2, 0, 0, 1))).toBe(false); // not a field
    expect(questById('side-eightfold-spire').fieldCheck!(v(4, 0, 1, 1))).toBe(false); // α², not α
    expect(questById('side-eightfold-spire').fieldCheck!({ ...v(2, 0, 1, 1), u: null })).toBe(false); // the field of four
    expect(questById('disc-every-light').fieldCheck!(v(5, 1, 0, 1))).toBe(true);
    expect(questById('disc-every-light').fieldCheck!(v(2, 1, 0, 1))).toBe(false);
    expect(questById('disc-every-light').fieldCheck!(v(1, 1, 0, 1))).toBe(false);
  });
});
