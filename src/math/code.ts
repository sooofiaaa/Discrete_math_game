/* ------------------------------------------------------------------ */
/* Codes over 𝔽₂: words of bits, lit (1) or dark (0)                    */
/* ------------------------------------------------------------------ */

export type Bits = number[];

/** A letter as seven lanterns, the way the harbour's signal book writes it (its 7-bit ASCII code, highest bit first). */
export const letterBits = (ch: string): Bits => Array.from({ length: 7 }, (_, i) => (ch.charCodeAt(0) >> (6 - i)) & 1);

/** The letter seven lanterns spell, if any. */
export const bitsLetter = (bits: Bits) => String.fromCharCode(bits.slice(0, 7).reduce((acc, b) => acc * 2 + b, 0));

/** How many bits are 1. */
export const weight = (bits: Bits) => bits.reduce((a, b) => a + b, 0);

/** The parity bit: 1 exactly when that makes the number of 1s even. It is the sum of the bits in 𝔽₂. */
export const parityBit = (bits: Bits) => weight(bits) % 2;

/** A message with its parity bit added. */
export const withParity = (bits: Bits): Bits => [...bits, parityBit(bits)];

/** A word passes the parity check when its number of 1s is even. */
export const parityOk = (word: Bits) => weight(word) % 2 === 0;

/** Flip the bits at the given places. */
export const flip = (word: Bits, ...at: number[]): Bits => word.map((b, i) => (at.includes(i) ? 1 - b : b));

/** How many places two words of the same length differ in: their Hamming distance. */
export const distance = (a: Bits, b: Bits) => a.reduce((d, x, i) => d + (x !== b[i] ? 1 : 0), 0);

/** The two closest words of a code and how far apart they are: its minimum distance. */
export const closestPair = (words: Bits[]) => {
  let best = { d: Infinity, i: 0, j: 1 };
  words.forEach((a, i) =>
    words.forEach((b, j) => {
      if (j > i && distance(a, b) < best.d) best = { d: distance(a, b), i, j };
    }),
  );
  return best;
};

/** The index of the codeword nearest to a received word (the first, on a tie). */
export const nearest = (word: Bits, code: Bits[]) => code.reduce((best, c, i) => (distance(word, c) < distance(word, code[best]) ? i : best), 0);

/** A code of minimum distance d catches every error of up to d − 1 flips, and mends every error of up to ⌊(d − 1)/2⌋. */
export const detects = (d: number) => d - 1;
export const corrects = (d: number) => Math.floor((d - 1) / 2);

/* ------------------------------------------------------------------ */
/* The Hamming code: seven lanterns, four for the message, three checks */
/* ------------------------------------------------------------------ */

export const isPow2 = (n: number) => n > 0 && (n & (n - 1)) === 0;
/** The checks of a Hamming code of length 7 or 15: the powers of 2 up to its length. */
export const checksOf = (len: number) => [1, 2, 4, 8].filter((c) => c <= len);
/** The lanterns that carry the message: every number up to the length that is not a power of 2. */
export const dataOf = (len: number) => Array.from({ length: len }, (_, i) => i + 1).filter((n) => !isPow2(n));

/** The checks are numbered 1, 2 and 4. Check c watches the lanterns whose number (1 … 7) has c in its binary writing. */
export const HAMMING_CHECKS = checksOf(7);
/** The lanterns that carry the message, highest place first. */
export const HAMMING_DATA = dataOf(7);
export const watchedBy = (check: number, len = 7) => Array.from({ length: len }, (_, i) => i + 1).filter((n) => n & check);

/** The number of lit lanterns check c sees in a word (lantern n is word[n − 1]). */
export const checkCount = (word: Bits, check: number) => watchedBy(check, word.length).reduce((a, n) => a + word[n - 1], 0);

/** The checks that fail, added up: the number of the flipped lantern, or 0 if every check passes. */
export const syndrome = (word: Bits) => checksOf(word.length).reduce((s, c) => s + (checkCount(word, c) % 2 ? c : 0), 0);

/** Message bits written on the message lanterns of a word of length 7 or 15, with every check lantern set so its check is even. */
export const hammingEncodeBits = (msg: Bits, len: number): Bits => {
  const word = Array(len).fill(0);
  dataOf(len).forEach((pos, i) => (word[pos - 1] = msg[i] ?? 0));
  checksOf(len).forEach((c) => (word[c - 1] = checkCount(word, c) % 2));
  return word;
};

/** The message bits a word carries. */
export const hammingMessage = (word: Bits) => dataOf(word.length).map((pos) => word[pos - 1]);

/** A number from 0 to 15 written on the four message lanterns, with the three check lanterns set so every check is even. */
export const hammingEncode = (n: number): Bits =>
  hammingEncodeBits(
    [3, 2, 1, 0].map((k) => (n >> k) & 1),
    7,
  );

/** The number the message lanterns spell. */
export const hammingValue = (word: Bits) => hammingMessage(word).reduce((v, b) => v * 2 + b, 0);

/** How many ways to choose k of n. */
export const binom = (n: number, k: number): number => (k < 0 || k > n ? 0 : k === 0 ? 1 : (binom(n - 1, k - 1) * n) / k);
/** The rows of length n within t flips of a given row: the room a word claims when it mends up to t flips. */
export const ballSize = (n: number, t: number) => Array.from({ length: t + 1 }, (_, i) => binom(n, i)).reduce((a, b) => a + b, 0);
