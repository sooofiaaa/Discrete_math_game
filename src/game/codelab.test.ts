import { describe, expect, it } from 'vitest';
import { hammingView } from '../components/CodeLab';
import { checksOf, dataOf } from '../math/code';
import { bookView, BOOK_DEFAULT } from '../components/CodeBookBench';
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
