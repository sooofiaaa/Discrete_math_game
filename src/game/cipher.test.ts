import { describe, expect, it } from 'vitest';
import { cipherView, CIPHER_DEFAULT, sanitizeCipher, type CipherState } from '../components/CipherBench';
import {
  CAPTURED,
  CAPTURED_CIPHER,
  CAPTURED_TEXT,
  crtSolutions,
  OVERHEARD,
  OVERHEARD_CIPHER,
  OVERHEARD_KEY,
  OVERHEARD_TEXT,
  overheardKey,
  shiftText,
  fewestSteps,
  isFermatLiar,
  isPrime,
  ladderExponents,
  roundTrips,
  totient,
  unsealCaptured,
} from '../math/cipher';
import { powMod } from '../math/ring';
import { questById, type RingLabView } from './quests';

const on = (p: Partial<CipherState>): RingLabView => ({ bench: 'cipher', n: 6, a: 2, c: null, cipher: cipherView({ ...CIPHER_DEFAULT, ...p }) });
const check = (id: string, v: RingLabView) => questById(id).ringCheck!(v);
const IDS = ['side-quick-ladder', 'side-two-clocks', 'side-royal-seal', 'side-cracked-seal', 'disc-colliding-clocks', 'disc-lying-witness', 'side-secret-handshake', 'side-overheard-handshake', 'disc-weak-handshake'];

describe('cipher helpers', () => {
  it('computes powers fast and correctly', () => {
    expect(powMod(3, 100, 101)).toBe(1);
    expect(powMod(2, 340, 341)).toBe(1);
    expect(powMod(2, 10, 1000)).toBe(24);
    expect(powMod(5, 0, 7)).toBe(1);
  });
  it('climbs the ladder', () => {
    expect(ladderExponents('SMSSSMSS')).toEqual([1, 2, 3, 6, 12, 24, 25, 50, 100]);
    expect(fewestSteps(100)).toBe(8);
    expect(fewestSteps(1)).toBe(0);
    expect(fewestSteps(340)).toBe(8 + 3);
  });
  it('knows primes, φ and Fermat liars', () => {
    expect([2, 3, 97, 101].every(isPrime)).toBe(true);
    expect([1, 4, 91, 341, 561].some(isPrime)).toBe(false);
    expect(totient(323)).toBe(288);
    expect(isFermatLiar(2, 341)).toBe(true);
    expect(isFermatLiar(4, 15)).toBe(true);
    expect(isFermatLiar(2, 15)).toBe(false);
    expect(isFermatLiar(3, 101)).toBe(false); // 101 is prime: no lie
    expect(isFermatLiar(14, 15)).toBe(false); // n − 1 does not count
  });
  it('solves two clocks', () => {
    expect(crtSolutions(3, 5, 2, 4)).toEqual([14]);
    expect(crtSolutions(4, 6, 1, 2)).toEqual([]);
    expect(crtSolutions(4, 6, 1, 3)).toEqual([9, 21]);
  });
  it('seals and unseals', () => {
    expect(roundTrips(55, 3, 27)).toBe(55); // φ(55) = 40, 3 × 27 = 81 leaves 1
    expect(roundTrips(55, 3, 1)).toBeLessThan(55);
    expect(CAPTURED).toEqual({ n: 323, e: 5 });
    expect(unsealCaptured(173)).toBe(CAPTURED_TEXT);
    expect(unsealCaptured(1)).not.toBe(CAPTURED_TEXT);
    expect(CAPTURED_CIPHER.length).toBe(CAPTURED_TEXT.length);
  });
});

describe('cipher quests', () => {
  it('starts with none solved, on every tool', () => {
    for (const tool of ['ladder', 'crt', 'seal', 'crack', 'dh', 'spy'] as const) for (const id of IDS) expect(check(id, on({ tool }))).toBe(false);
  });
  it('the quick ladder', () => {
    expect(check('side-quick-ladder', on({ lops: 'SMSSSMSS' }))).toBe(true);
    expect(check('side-quick-ladder', on({ lops: 'MMSSSMSS' }))).toBe(true); // 2, 3, 6, … also 8 steps
    expect(check('side-quick-ladder', on({ lops: 'SSSSSS' }))).toBe(false); // 64, not 100
    expect(check('side-quick-ladder', on({ lops: 'M'.repeat(99) }))).toBe(false);
  });
  it('two clocks at once', () => {
    expect(check('side-two-clocks', on({ tool: 'crt', cm1: 3, cm2: 5, cr1: 2, cr2: 4 }))).toBe(true);
    expect(check('side-two-clocks', on({ tool: 'crt', cm1: 5, cm2: 3, cr1: 4, cr2: 2 }))).toBe(true);
    expect(check('side-two-clocks', on({ tool: 'crt', cm1: 3, cm2: 5, cr1: 2, cr2: 3 }))).toBe(false);
  });
  it('forge a royal seal', () => {
    expect(check('side-royal-seal', on({ tool: 'seal', sp: 11, sq: 13, se: 7, sd: 103 }))).toBe(true); // φ = 120, 7 × 103 = 721 leaves 1
    expect(check('side-royal-seal', on({ tool: 'seal', sp: 5, sq: 11, se: 3, sd: 27 }))).toBe(false); // n = 55 is too small
    expect(check('side-royal-seal', on({ tool: 'seal', sp: 11, sq: 13, se: 1, sd: 1 }))).toBe(false);
    expect(check('side-royal-seal', on({ tool: 'seal', sp: 11, sq: 13, se: 7, sd: 7 }))).toBe(false);
  });
  it('the cracked seal', () => {
    expect(check('side-cracked-seal', on({ tool: 'crack', kp: 17, kd: 173 }))).toBe(true);
    expect(check('side-cracked-seal', on({ tool: 'crack', kp: 19, kd: 173 }))).toBe(true);
    expect(check('side-cracked-seal', on({ tool: 'crack', kp: 2, kd: 173 }))).toBe(false); // d without the factors
  });
  it('when clocks collide', () => {
    expect(check('disc-colliding-clocks', on({ tool: 'crt', cm1: 4, cm2: 6, cr1: 1, cr2: 2 }))).toBe(true);
    expect(check('disc-colliding-clocks', on({ tool: 'crt', cm1: 4, cm2: 6, cr1: 1, cr2: 3 }))).toBe(false);
  });
  it('the lying witness', () => {
    // 4¹⁴ on a clock of 15: 1 → 2 → 3 → 6 → 7 → 14.
    expect(check('disc-lying-witness', on({ lb: 4, ln: 15, lk: 14, lops: 'SMSMS' }))).toBe(true);
    expect(check('disc-lying-witness', on({ lb: 2, ln: 15, lk: 14, lops: 'SMSMS' }))).toBe(false);
    expect(check('disc-lying-witness', on({ lb: 4, ln: 15, lk: 14, lops: 'SMSM' }))).toBe(false); // not at the top yet
  });
  it('the secret handshake', () => {
    expect(check('side-secret-handshake', on({ tool: 'dh', hp: 23, hg: 5, ha: 6, hb: 15 }))).toBe(true);
    expect(cipherView({ ...CIPHER_DEFAULT, tool: 'dh', hp: 23, hg: 5, ha: 6, hb: 15 })).toMatchObject({ key: 2, order: 22 });
    expect(check('side-secret-handshake', on({ tool: 'dh', hp: 23, hg: 2, ha: 6, hb: 15 }))).toBe(false); // 2 has order 11
    expect(check('side-secret-handshake', on({ tool: 'dh', hp: 19, hg: 2, ha: 6, hb: 15 }))).toBe(false); // the clock is too small
    expect(check('side-secret-handshake', on({ tool: 'dh', hp: 23, hg: 5, ha: 1, hb: 15 }))).toBe(false);
    expect(check('disc-weak-handshake', on({ tool: 'dh', hp: 13, hg: 5 }))).toBe(true); // order 4
    expect(check('disc-weak-handshake', on({ tool: 'dh', hp: 23, hg: 22 }))).toBe(true); // −1 has order 2
    expect(check('disc-weak-handshake', on({ tool: 'dh', hp: 13, hg: 3 }))).toBe(true); // order 3
    expect(check('disc-weak-handshake', on({ tool: 'dh', hp: 13, hg: 2 }))).toBe(false); // a generator
  });
  it('the overheard handshake', () => {
    expect(OVERHEARD).toEqual({ p: 101, g: 2, A: 59, B: 79 });
    expect(OVERHEARD_KEY).toBe(37);
    expect(overheardKey(29)).toBe(37);
    expect(overheardKey(64)).toBe(37);
    expect(overheardKey(30)).toBeNull();
    expect(shiftText(OVERHEARD_CIPHER, -37)).toBe(OVERHEARD_TEXT);
    expect(check('side-overheard-handshake', on({ tool: 'spy', ox: 29 }))).toBe(true);
    expect(check('side-overheard-handshake', on({ tool: 'spy', ox: 64 }))).toBe(true);
  });
  it('repairs a broken saved bench', () => {
    expect(sanitizeCipher({})).toEqual(CIPHER_DEFAULT);
    expect(sanitizeCipher({ tool: 'nope' as never, lops: 'SSSSSSSSSSSS', sp: 4, cm1: 40 })).toMatchObject({ tool: 'ladder', lops: '', sp: 5, cm1: 3 });
    expect(sanitizeCipher({ tool: 'dh', hp: 11, hg: 30, ha: 10, hb: 9 })).toMatchObject({ tool: 'dh', hp: 11, hg: 2, ha: 6, hb: 9 });
    expect(sanitizeCipher({ hp: 12 }).hp).toBe(23);
  });
});
