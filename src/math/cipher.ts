import { gcd, mod, powMod } from './ring';

/** A number greater than 1 with no factor but 1 and itself. */
export const isPrime = (n: number) => {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
};

/** Euler's φ: how many of 1 … n share no factor with n. */
export const totient = (n: number) => {
  let c = 0;
  for (let k = 1; k <= n; k++) if (gcd(k, n) === 1) c++;
  return c;
};

/* ------------------------------------------------------------------ */
/* The power ladder: squaring doubles the exponent, multiplying adds 1 */
/* ------------------------------------------------------------------ */

/** The exponent after each step of a ladder written as S (square) and M (multiply), starting from b¹. */
export const ladderExponents = (ops: string) => {
  const out = [1];
  for (const op of ops) out.push(op === 'S' ? out[out.length - 1] * 2 : out[out.length - 1] + 1);
  return out;
};

/** The fewest squarings and multiplications that climb from b¹ to bᵏ: one square per binary digit after the first, one multiply per extra 1. */
export const fewestSteps = (k: number) => {
  const bits = k.toString(2);
  return bits.length - 1 + (bits.split('1').length - 2);
};

/** A composite n and a base b with bⁿ⁻¹ = 1 that is not 1 or −1: Fermat's test is fooled. */
export const isFermatLiar = (b: number, n: number) => !isPrime(n) && n > 2 && gcd(b, n) === 1 && mod(b, n) !== 1 && mod(b, n) !== n - 1 && powMod(b, n - 1, n) === 1;

/* ------------------------------------------------------------------ */
/* Two clocks: the Chinese Remainder Theorem                           */
/* ------------------------------------------------------------------ */

/** Every x below m₁·m₂ that reads r₁ on a clock of m₁ and r₂ on a clock of m₂. */
export const crtSolutions = (m1: number, m2: number, r1: number, r2: number) => Array.from({ length: m1 * m2 }, (_, x) => x).filter((x) => x % m1 === r1 && x % m2 === r2);

/* ------------------------------------------------------------------ */
/* RSA                                                                  */
/* ------------------------------------------------------------------ */

export const SEAL_PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];

/** How many messages m < n come back unchanged when sealed with e and unsealed with d. */
export const roundTrips = (n: number, e: number, d: number) => {
  let c = 0;
  for (let m = 0; m < n; m++) if (powMod(powMod(m, e, n), d, n) === m) c++;
  return c;
};

/** The captured letter: a public key and the Chaos's message, letters A = 1 … Z = 26 and a space = 27. */
export const CAPTURED = { n: 323, e: 5 };
export const CAPTURED_TEXT = 'THE CROWN LIVES';
export const letterCode = (ch: string) => (ch === ' ' ? 27 : ch.charCodeAt(0) - 64);
export const codeLetter = (m: number) => (m === 27 ? ' ' : m >= 1 && m <= 26 ? String.fromCharCode(64 + m) : '·');
export const CAPTURED_CIPHER = [...CAPTURED_TEXT].map((ch) => powMod(letterCode(ch), CAPTURED.e, CAPTURED.n));
/** Unseal the captured letter with a guessed d. */
export const unsealCaptured = (d: number) => CAPTURED_CIPHER.map((c) => codeLetter(powMod(c, d, CAPTURED.n))).join('');

/* ------------------------------------------------------------------ */
/* The secret handshake: Diffie–Hellman                                */
/* ------------------------------------------------------------------ */

/** The primes the handshake offers as its public clock. */
export const HANDSHAKE_PRIMES = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101];

/** Shift each letter k places along the alphabet, leaving spaces. */
export const shiftText = (text: string, k: number) => [...text].map((ch) => (ch === ' ' ? ' ' : String.fromCharCode(65 + mod(ch.charCodeAt(0) - 65 + k, 26)))).join('');

/** A handshake the Chaos's envoys made in the open. Their secrets, 29 and 64, are not shown to the player. */
export const OVERHEARD = { p: 101, g: 2, A: powMod(2, 29, 101), B: powMod(2, 64, 101) };
export const OVERHEARD_KEY = powMod(OVERHEARD.B, 29, 101);
export const OVERHEARD_TEXT = 'THE GATE OPENS AT DAWN';
/** The message, each letter shifted by the shared key (counted round 26). */
export const OVERHEARD_CIPHER = shiftText(OVERHEARD_TEXT, OVERHEARD_KEY);
/** A guessed secret x unlocks the key when gˣ is one of the two values sent. */
export const overheardKey = (x: number) => (powMod(OVERHEARD.g, x, OVERHEARD.p) === OVERHEARD.A ? powMod(OVERHEARD.B, x, OVERHEARD.p) : powMod(OVERHEARD.g, x, OVERHEARD.p) === OVERHEARD.B ? powMod(OVERHEARD.A, x, OVERHEARD.p) : null);
