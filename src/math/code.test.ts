import { describe, expect, it } from 'vitest';
import { bitsLetter, closestPair, corrects, detects, distance, nearest, flip, letterBits, parityBit, parityOk, weight, withParity } from './code';

describe('codes over 𝔽₂', () => {
  it('reads and writes the signal book', () => {
    expect(letterBits('A')).toEqual([1, 0, 0, 0, 0, 0, 1]);
    expect(letterBits('S')).toEqual([1, 0, 1, 0, 0, 1, 1]);
    expect(bitsLetter(letterBits('Q'))).toBe('Q');
    expect(bitsLetter(withParity(letterBits('Q')))).toBe('Q');
  });
  it('adds and checks parity', () => {
    expect(parityBit(letterBits('I'))).toBe(1);
    expect(parityBit(letterBits('S'))).toBe(0);
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
      const w = withParity(letterBits(ch));
      expect(parityOk(w)).toBe(true);
      for (let i = 0; i < 8; i++) expect(parityOk(flip(w, i))).toBe(false);
      expect(parityOk(flip(w, 0, 5))).toBe(true); // two flips slip through
    }
  });
  it('measures distance', () => {
    expect(distance([1, 0, 1], [0, 0, 1])).toBe(1);
    expect(weight([1, 1, 0, 1])).toBe(3);
  });
});

describe('The Parity Lanterns', () => {
  it('quotes the right numbers', async () => {
    const { ARRIVED, INCOMING, OUTGOING, OUT_PARITY, STRUCK, PREDICTED, clean } = await import('../levels/codeholm/Lanterns');
    // Hint 3: S and A go out with the parity lantern dark, I and L with it lit.
    expect(OUTGOING).toBe('SAIL');
    expect(OUT_PARITY).toEqual([0, 0, 1, 1]);
    // The struck signals are exactly the second and fifth, and only they fail the check.
    expect(ARRIVED.map(parityOk)).toEqual([true, false, true, true, false, true]);
    expect(Object.keys(STRUCK).map(Number)).toEqual([1, 4]);
    // The struck A reads Q; the struck O still reads O, because only its parity lantern flipped.
    expect(bitsLetter(ARRIVED[1])).toBe('Q');
    expect(bitsLetter(ARRIVED[4])).toBe('O');
    expect(
      INCOMING.split('')
        .map((ch) => bitsLetter(clean(ch)))
        .join(''),
    ).toBe('HARBOR');
    expect(PREDICTED).toBe(8);
    // Codex: I is 1001001 with three 1s, sent with parity 1; its third bit flipped gives five 1s.
    expect(withParity(letterBits('I'))).toEqual([1, 0, 0, 1, 0, 0, 1, 1]);
    expect(weight(flip(withParity(letterBits('I')), 2))).toBe(5);
    // Exam: lit, dark, lit, lit, dark has three lit: odd.
    expect(parityOk([1, 0, 1, 1, 0])).toBe(false);
  });
});

describe('distance and nearest-word decoding', () => {
  it('finds the closest pair and the nearest word', () => {
    expect(
      closestPair([
        [0, 0, 0],
        [1, 1, 0],
        [1, 1, 1],
      ]),
    ).toEqual({ d: 1, i: 1, j: 2 });
    expect(
      nearest(
        [0, 1, 1],
        [
          [0, 0, 0],
          [1, 1, 1],
        ],
      ),
    ).toBe(1);
    expect([detects(3), corrects(3), detects(5), corrects(5), corrects(2)]).toEqual([2, 1, 4, 2, 0]);
  });
});

describe('The Distance Between Words', () => {
  it('quotes the right numbers', async () => {
    const { SOLUTION, SHIPS, NEEDED, PREDICTED, RIDDLE_ANSWER, LENGTH, arrivals } = await import('../levels/codeholm/Distance');
    // The third hint's book works, and its distances are the Codex example's.
    expect(closestPair(SOLUTION).d).toBe(NEEDED);
    const pairs: number[] = [];
    SOLUTION.forEach((a, i) => SOLUTION.forEach((b, j) => j > i && pairs.push(distance(a, b))));
    expect(pairs).toEqual([3, 3, 4, 4, 3, 3]);
    expect(arrivals(SOLUTION)[0]).toEqual([0, 1, 1, 1, 1]);
    expect(PREDICTED).toBe(3);
    expect(RIDDLE_ANSWER).toBe(detects(NEEDED));
    // Three of the four ships are struck, each by one flip.
    expect(SHIPS.filter((s) => s.flipped !== null)).toHaveLength(3);
    // Any book that passes the seal reads every ship back correctly, and four words is the most a book of distance 3 can hold.
    const all = Array.from({ length: 2 ** LENGTH }, (_, n) => Array.from({ length: LENGTH }, (_, k) => (n >> (LENGTH - 1 - k)) & 1));
    const far = all.filter((w) => w.reduce((a, b) => a + b, 0) >= NEEDED);
    let books = 0;
    for (const a of far)
      for (const b of far)
        for (const c of far) {
          const book = [all[0], a, b, c];
          if (closestPair(book).d < NEEDED) continue;
          books++;
          arrivals(book).forEach((got, i) => expect(nearest(got, book)).toBe(SHIPS[i].word));
          expect(all.some((w) => closestPair([...book, w]).d >= NEEDED)).toBe(false);
        }
    expect(books).toBeGreaterThan(0);
  });
});
