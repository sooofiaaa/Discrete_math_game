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
