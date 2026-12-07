import { describe, expect, it } from 'vitest';
import { hammingView } from '../components/CodeLab';
import { checksOf, dataOf } from '../math/code';
import { bookView, BOOK_DEFAULT } from '../components/CodeBookBench';
import { RS_DEFAULT, rsView, type RsState } from '../components/CodeRsBench';
import { rsDecode, rsEncode } from '../math/rs';
import { labOf, questById, type CodeLabView, type HammingView } from './quests';

const view = (len: 7 | 15, msg: number[], flips: number[]): HammingView => {
  const h = hammingView(len, msg, flips);
  return { bench: 'hamming', len, msg, flips: [...flips].sort((a, b) => a - b), syndrome: h.syndrome, mendedRight: h.right };
};
const check = (id: string, v: CodeLabView) => questById(id).codeCheck!(v);
const M7 = [1, 0, 1, 1];
const M15 = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0];

describe('the Code Lab', () => {
  it('opens with Codeholm', () => {
    expect(labOf(questById('side-checks-point'))).toEqual({ tab: 'code', region: 'codeholm' });
    expect(dataOf(15)).toHaveLength(11);
    expect(checksOf(15)).toEqual([1, 2, 4, 8]);
  });

  it('solves no quest from the start', () => {
    for (const id of ['side-checks-point', 'disc-two-flips-fool', 'disc-silent-storm', 'side-fifteen-lanterns']) expect(check(id, view(7, M7, []))).toBe(false);
  });

  it('mends any single flip, on either tower', () => {
    for (const len of [7, 15] as const)
      for (let n = 1; n <= len; n++) {
        const h = hammingView(len, len === 7 ? M7 : M15, [n]);
        expect(h.syndrome).toBe(n);
        expect(h.right).toBe(true);
      }
  });

  it('checks each quest', () => {
    expect(check('side-checks-point', view(7, M7, [6]))).toBe(true);
    expect(check('side-checks-point', view(7, M7, [4]))).toBe(false); // a check lantern
    expect(check('side-checks-point', view(15, M15, [6]))).toBe(false);
    expect(check('disc-two-flips-fool', view(7, M7, [3, 5]))).toBe(true);
    expect(view(7, M7, [3, 5]).syndrome).toBe(6);
    expect(check('disc-two-flips-fool', view(7, M7, [3]))).toBe(false);
    expect(check('disc-silent-storm', view(7, M7, [1, 2, 3]))).toBe(true);
    expect(check('disc-silent-storm', view(7, M7, [1, 2]))).toBe(false);
    expect(check('side-fifteen-lanterns', view(15, M15, [13]))).toBe(true);
    expect(check('side-fifteen-lanterns', view(15, M15, [8]))).toBe(false); // check 8's own lantern
    expect(check('side-fifteen-lanterns', view(15, M15, [6]))).toBe(false); // check 8 does not watch it
  });
});

const book = (words: number[][]): CodeLabView => {
  const len = words[0].length;
  const v = bookView({ len, words });
  return { bench: 'book', len, words, d: v.d, perfect: v.perfect };
};

describe('the Code bench', () => {
  it('measures a book', () => {
    const b = bookView({
      len: 5,
      words: [
        [0, 0, 0, 0, 0],
        [1, 1, 1, 0, 0],
        [0, 0, 1, 1, 1],
        [1, 1, 0, 1, 1],
      ],
    });
    expect([b.d, b.catches, b.mends, b.room, b.used, b.total, b.perfect]).toEqual([3, 2, 1, 6, 24, 32, false]);
    expect(
      bookView({
        len: 3,
        words: [
          [0, 0, 0],
          [1, 1, 1],
        ],
      }).perfect,
    ).toBe(true);
    expect(
      bookView({
        len: 5,
        words: [
          [0, 0, 0, 0, 0],
          [1, 1, 1, 1, 1],
        ],
      }),
    ).toMatchObject({ d: 5, mends: 2, room: 16, perfect: true });
    expect(bookView({ len: 4, words: [[0, 0, 0, 0]] }).d).toBe(null);
  });

  it('solves no quest from the start, and checks each quest', () => {
    const start = bookView(BOOK_DEFAULT);
    const v0: CodeLabView = { bench: 'book', ...BOOK_DEFAULT, d: start.d, perfect: start.perfect };
    for (const id of ['side-mend-and-catch', 'side-five-times', 'disc-perfect-book', 'disc-even-book']) expect(check(id, v0)).toBe(false);
    const six = [
      [0, 0, 0, 0, 0, 0],
      [1, 1, 1, 1, 0, 0],
      [0, 0, 1, 1, 1, 1],
      [1, 1, 0, 0, 1, 1],
    ];
    expect(check('side-mend-and-catch', book(six))).toBe(true);
    expect(check('side-mend-and-catch', book(six.slice(0, 3)))).toBe(false);
    expect(
      check(
        'side-five-times',
        book([
          [1, 0, 1, 0, 0],
          [0, 1, 0, 1, 1],
        ]),
      ),
    ).toBe(true);
    expect(
      check(
        'side-five-times',
        book([
          [1, 0, 1, 0, 0],
          [0, 1, 0, 1, 0],
        ]),
      ),
    ).toBe(false);
    expect(
      check(
        'disc-perfect-book',
        book([
          [0, 1, 0],
          [1, 0, 1],
        ]),
      ),
    ).toBe(true);
    expect(
      check(
        'disc-perfect-book',
        book([
          [0, 0, 0, 0],
          [1, 1, 1, 1],
        ]),
      ),
    ).toBe(false); // 2 × 5 of 16 rows
    const even = Array.from({ length: 16 }, (_, n) => [3, 2, 1, 0].map((k) => (n >> k) & 1)).filter((w) => w.reduce((a, b) => a + b, 0) % 2 === 0);
    expect(check('disc-even-book', book(even))).toBe(true);
    expect(check('disc-even-book', book([...even.slice(0, 7), even[0]]))).toBe(false); // a word twice
    // The Hamming bench's quests ignore the Code bench.
    expect(check('disc-silent-storm', book(six))).toBe(false);
  });
});

const rs = (st: Partial<RsState>): CodeLabView => {
  const full = { ...RS_DEFAULT, ...st };
  const v = rsView(full);
  return { bench: 'rs', p: full.p, k: v.k, n: full.n, tears: v.tears, lies: v.lies, restored: v.restored };
};

describe('the Reed–Solomon bench', () => {
  it('encodes and decodes', () => {
    expect(rsEncode([1, 1, 2], 7, 7)).toEqual([1, 4, 4, 1, 2, 0, 2]); // the Mended Chart's curve
    expect(rsDecode([1, 4, null, null, null, 0, null], 3, 7)).toMatchObject({ msg: [1, 1, 2], ties: 1 });
    expect(rsDecode([1, 4, null, null, null, null, null], 3, 7).ties).toBe(7); // k − 1 strips: a whole family fits
    expect(rsDecode([1, 4, 4, 1, 5, 0, 2], 3, 7)).toMatchObject({ msg: [1, 1, 2], agree: 6, ties: 1 }); // one forgery outvoted
  });

  it('keeps its promise: within budget the message always comes back', () => {
    // Every pattern of tears and forgeries with 2 × lies + tears ≤ n − k, on 𝔽₇ with k = 3 and n = 7.
    const sent = rsEncode([1, 1, 2], 7, 7);
    for (let mask = 0; mask < 3 ** 7; mask++) {
      const kinds = Array.from({ length: 7 }, (_, x) => Math.floor(mask / 3 ** x) % 3); // 0 kept, 1 torn, 2 forged
      const tears = kinds.filter((t) => t === 1).length;
      const lies = kinds.filter((t) => t === 2).length;
      if (2 * lies + tears > 4) continue;
      const received = sent.map((y, x) => (kinds[x] === 1 ? null : kinds[x] === 2 ? ((y + 1 + x) % 7 === y ? (y + 2) % 7 : (y + 1 + x) % 7) : y));
      expect(rsDecode(received, 3, 7)).toMatchObject({ msg: [1, 1, 2], ties: 1 });
    }
  });

  it('solves no quest from the start, and checks each quest', () => {
    for (const id of ['side-fewest-strips', 'side-two-forgers', 'disc-one-too-many', 'disc-tears-and-lies']) expect(check(id, rs({}))).toBe(false);
    expect(check('side-fewest-strips', rs({ torn: [0, 2, 4, 6] }))).toBe(true);
    expect(check('side-fewest-strips', rs({ torn: [0, 2, 4] }))).toBe(false);
    expect(check('side-two-forgers', rs({ forged: { 1: 0, 5: 3 } }))).toBe(true);
    expect(check('side-two-forgers', rs({ forged: { 1: 0, 5: 3, 6: 6 } }))).toBe(false); // three forgeries cost 6 of 4 spares
    expect(check('disc-one-too-many', rs({ torn: [0, 1, 2, 3, 4] }))).toBe(true);
    expect(check('disc-tears-and-lies', rs({ torn: [0, 3], forged: { 5: 6 } }))).toBe(true);
    expect(check('disc-tears-and-lies', rs({ torn: [0], forged: { 5: 6 } }))).toBe(false); // a spare left over
    expect(check('side-checks-point', rs({ torn: [0, 2, 4, 6] }))).toBe(false);
  });
});
