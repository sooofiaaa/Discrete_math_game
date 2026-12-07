import { describe, expect, it } from 'vitest';
import { bitsLetter, checkCount, closestPair, hammingEncode, hammingValue, syndrome, corrects, detects, distance, nearest, flip, letterBits, parityBit, parityOk, weight, withParity } from './code';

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

describe('the Hamming code', () => {
  it('encodes, finds any single flip, and is perfect', () => {
    expect(hammingEncode(11)).toEqual([0, 1, 1, 0, 0, 1, 1]);
    const words = Array.from({ length: 16 }, (_, n) => hammingEncode(n));
    words.forEach((w, n) => {
      expect(syndrome(w)).toBe(0);
      expect(hammingValue(w)).toBe(n);
      for (let k = 1; k <= 7; k++) expect(syndrome(flip(w, k - 1))).toBe(k);
    });
    expect(closestPair(words).d).toBe(3);
    // Every one of the 128 rows is a codeword or one flip from exactly one.
    for (let r = 0; r < 128; r++) {
      const row = Array.from({ length: 7 }, (_, k) => (r >> (6 - k)) & 1);
      expect(words.filter((w) => distance(w, row) <= 1)).toHaveLength(1);
    }
  });
});

describe('The Seven-Lantern Tower', () => {
  it('quotes the right numbers', async () => {
    const { OUTGOING, SHIPS, PREDICTED, RIDDLE_FLIPS, arrived } = await import('../levels/codeholm/Tower');
    // Hint 3: berth 11 lights only check lantern 2; berth 6 lights 1 and 2.
    const lit = (n: number) => [1, 2, 4].filter((c) => hammingEncode(n)[c - 1]);
    expect(OUTGOING.map(lit)).toEqual([[2], [1, 2]]);
    expect(SHIPS.map((_, i) => syndrome(arrived(i)))).toEqual([6, 1, 0, 7]);
    expect(SHIPS.map((s, i) => hammingValue(flip(arrived(i), ...(s.flipped ? [s.flipped - 1] : []))))).toEqual(SHIPS.map((s) => s.berth));
    expect(2 ** PREDICTED).toBe(8);
    // The riddle: flipping 3 and 5 points at lantern 6.
    expect(syndrome(flip(hammingEncode(0), ...RIDDLE_FLIPS.map((n) => n - 1)))).toBe(6);
    // The Codex example: berth 11 with lantern 6 flipped fails checks 2 and 4.
    const struck = flip(hammingEncode(11), 5);
    expect([1, 2, 4].filter((c) => checkCount(struck, c) % 2)).toEqual([2, 4]);
  });
});

describe('The Mended Chart', () => {
  it('quotes the right numbers', async () => {
    const { CHARTS, P, XS, PREDICTED, RIDDLE_ANSWER, truth, shown, steps } = await import('../levels/codeholm/Chart');
    const { interpolateAt } = await import('./poly');
    // Hint 3 and the Codex example.
    expect(truth(CHARTS[0])).toEqual([2, 5, 1, 4, 0, 3, 6]);
    expect(truth(CHARTS[1])).toEqual([1, 4, 4, 1, 2, 0, 2]);
    expect(steps(truth(CHARTS[1]))).toEqual([3, 0, 4, 1, 5, 2]);
    expect(steps(steps(truth(CHARTS[1])))).toEqual([4, 4, 4, 4, 4]);
    // Hint 2: chart 1 steps +3; chart 2's survivors step +0 then +4.
    expect(steps(shown(CHARTS[0]))[0]).toBe(3);
    expect(steps(shown(CHARTS[1])).slice(1, 3)).toEqual([0, 4]);
    // The surviving strips are exactly enough: they rebuild every torn strip.
    CHARTS.slice(0, 2).forEach((c) => {
      const kept = c.kept!;
      expect(kept).toHaveLength(c.poly.length);
      const ys = kept.map((x) => truth(c)[x]);
      XS.forEach((x) => expect(interpolateAt(kept, ys, x, P)).toBe(truth(c)[x]));
    });
    // Chart 3: only the forged strip breaks the line, and leaving it out leaves six strips on one line.
    const forged = CHARTS[2];
    const vals = shown(forged) as number[];
    expect(vals[forged.forged!.x]).not.toBe(truth(forged)[forged.forged!.x]);
    for (const out of XS) {
      const rest = XS.filter((x) => x !== out);
      const onLine = rest.every((x) => interpolateAt([rest[0], rest[1]], [vals[rest[0]], vals[rest[1]]], x, P) === vals[x]);
      expect(onLine).toBe(out === forged.forged!.x);
    }
    expect(PREDICTED).toBe(CHARTS[0].poly.length);
    expect(RIDDLE_ANSWER).toBe(XS.length - CHARTS[1].poly.length);
  });
});
