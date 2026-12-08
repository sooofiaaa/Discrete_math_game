import { describe, expect, it } from 'vitest';
import { codeLetter, fewestSteps, isFermatLiar, isPrime, ladderExponents } from '../math/cipher';
import { gcd, powMod } from '../math/ring';
import { BASE, GATES, PREDICTED as STAIR_PREDICTED, RIDDLE_POWER, reading, target } from '../levels/arcanum/Stair';
import { ROUNDS, answersOf, PREDICTED as CLOCKS_PREDICTED, RIDDLE_ANSWER } from '../levels/arcanum/Clocks';
import { CHAOS, CHAOS_KEY, CHAOS_SECRET, ENVOY_SHOUT, G, P, PREDICTED as HANDSHAKE_PREDICTED, SECRETS, keyFor } from '../levels/arcanum/Handshake';
import { E_CHOICES, N, PHI, PHI_CHOICES, PREDICTED as SEAL_PREDICTED, WORD, hiddenKey, sealWord, usable } from '../levels/arcanum/Seal';

describe('The Doubling Stair', () => {
  it('matches the prediction, the hints and the verdicts', () => {
    expect(STAIR_PREDICTED).toBe(4);
    expect(GATES.map((n) => fewestSteps(target(n)))).toEqual([4, 9, 11]);
    expect(GATES.map(reading)).toEqual([1, 64, 1]);
    expect(isPrime(13)).toBe(true);
    expect(isFermatLiar(BASE, 341)).toBe(true);
    expect(RIDDLE_POWER).toBe(1);
    expect(ladderExponents('SSMSMSSMS').pop()).toBe(90);
  });
});

describe('The Two Clock Towers', () => {
  it('has one hour for each true message and none for the forged one', () => {
    expect(ROUNDS.map(answersOf)).toEqual([[18], [23], []]);
    expect(CLOCKS_PREDICTED).toBe(1);
    expect(RIDDLE_ANSWER).toEqual([25]);
  });
});

describe('The Envoys’ Handshake', () => {
  it('gives both sides the same key for every secret', () => {
    expect(HANDSHAKE_PREDICTED).toBe(10);
    expect(ENVOY_SHOUT).toBe(8);
    for (const a of SECRETS) expect(keyFor(a)).toBe(powMod(powMod(G, a, P), 3, P));
    for (const a of SECRETS) {
      const shout = powMod(G, a, P);
      expect(shout, `secret ${a}`).not.toBe(ENVOY_SHOUT);
      expect([1, shout, ENVOY_SHOUT], `secret ${a}`).not.toContain(keyFor(a));
    }
  });
  it('lets the spy find the Chaos secret as the hints say', () => {
    expect(CHAOS).toEqual({ A: 7, B: 9 });
    expect(CHAOS_SECRET).toBe(7);
    expect(CHAOS_KEY).toBe(4);
  });
});

describe('The Royal Seal', () => {
  it('counts φ and the usable exponents', () => {
    expect([N, PHI]).toEqual([55, 40]);
    expect(PHI_CHOICES.filter((v) => v === PHI)).toHaveLength(1);
    expect(E_CHOICES.filter(usable)).toEqual([3, 7, 9]);
    expect(SEAL_PREDICTED).toBe(3);
    expect([3, 7, 9].map(hiddenKey)).toEqual([27, 23, 9]);
  });
  it('opens every letter with every usable exponent', () => {
    for (const e of E_CHOICES.filter(usable)) {
      const d = hiddenKey(e);
      expect(
        sealWord(e)
          .map((c) => codeLetter(powMod(c, d, N)))
          .join(''),
      ).toBe(WORD);
      expect(new Set(sealWord(e)).size).toBe(WORD.length);
    }
    expect(gcd(3, 20)).toBe(1);
    expect((3 * 7) % 20).toBe(1);
  });
});
