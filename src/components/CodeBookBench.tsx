import { ballSize, closestPair, corrects, detects, distance, weight, type Bits } from '../math/code';

/* ------------------------------------------------------------------ */
/* The Code bench: write a signal book and measure it                   */
/* ------------------------------------------------------------------ */

export interface BookState {
  /** How many lanterns each word has. */
  len: number;
  words: Bits[];
}

export const BOOK_MIN_LEN = 3;
export const BOOK_MAX_LEN = 7;
export const BOOK_MAX_WORDS = 8;
/** Two words of five, only 2 apart. No lab quest is solved from the start. */
export const BOOK_DEFAULT: BookState = {
  len: 5,
  words: [
    [0, 0, 0, 0, 0],
    [1, 1, 0, 0, 0],
  ],
};

export function sanitizeBook(raw: Partial<BookState>): BookState {
  const len = raw.len;
  const words = raw.words;
  const ok =
    Number.isInteger(len) &&
    len! >= BOOK_MIN_LEN &&
    len! <= BOOK_MAX_LEN &&
    Array.isArray(words) &&
    words.length >= 1 &&
    words.length <= BOOK_MAX_WORDS &&
    words.every((w) => Array.isArray(w) && w.length === len && w.every((b) => b === 0 || b === 1));
  return ok ? { len: len!, words: words! } : BOOK_DEFAULT;
}

/** Everything the bench measures about a book. */
export function bookView(b: BookState) {
  const { d, i, j } = closestPair(b.words);
  const many = b.words.length > 1;
  const t = many ? Math.max(0, corrects(d)) : 0;
  const room = ballSize(b.len, t);
  const used = b.words.length * room;
  const total = 2 ** b.len;
  return { d: many ? d : null, pair: many ? ([i, j] as const) : null, catches: many ? Math.max(0, detects(d)) : 0, mends: t, room, used, total, perfect: many && d >= 3 && used === total };
}

const resize = (w: Bits, len: number) => Array.from({ length: len }, (_, k) => w[k] ?? 0);

export function BookControls({ b, set }: { b: BookState; set: (p: Partial<BookState>) => void }) {
  const add = () => set({ words: [...b.words, Array(b.len).fill(0)] });
  return (
    <>
      <span className="stepper">
        <button className="text-btn" aria-label="Fewer lanterns in each word" disabled={b.len <= BOOK_MIN_LEN} onClick={() => set({ len: b.len - 1, words: b.words.map((w) => resize(w, b.len - 1)) })}>
          −
        </button>
        <span aria-live="polite">
          Lanterns per word <b>{b.len}</b>
        </span>
        <button className="text-btn" aria-label="More lanterns in each word" disabled={b.len >= BOOK_MAX_LEN} onClick={() => set({ len: b.len + 1, words: b.words.map((w) => resize(w, b.len + 1)) })}>
          +
        </button>
      </span>
      <button className="btn small ghost" onClick={add} disabled={b.words.length >= BOOK_MAX_WORDS}>
        Add a word
      </button>
      <span className="muted">Press a lantern to light or darken it.</span>
    </>
  );
}

export function BookBench({ b, set }: { b: BookState; set: (p: Partial<BookState>) => void }) {
  const v = bookView(b);
  const toggle = (i: number, k: number) => set({ words: b.words.map((w, x) => (x === i ? w.map((bit, y) => (y === k ? 1 - bit : bit)) : w)) });
  const remove = (i: number) => set({ words: b.words.filter((_, x) => x !== i) });
  const close = (i: number) => v.pair !== null && (v.pair[0] === i || v.pair[1] === i);

  return (
    <div className="lab-bench">
      <div className="lab-split">
        <div>
          <ol className="book-words" aria-label="The signal book">
            {b.words.map((w, i) => (
              <li key={i} className={close(i) && v.d! < 3 ? 'close' : undefined}>
                <span className="book-name">Word {i + 1}</span>
                <span className="book-lamps" role="group" aria-label={`Word ${i + 1}: ${w.join('')}`}>
                  {w.map((bit, k) => (
                    <button key={k} className={`code-lamp ${bit ? 'on' : ''}`} aria-pressed={bit === 1} aria-label={`Word ${i + 1}, lantern ${k + 1}`} onClick={() => toggle(i, k)} />
                  ))}
                </span>
                <span className="book-weight muted">{weight(w)} lit</span>
                <button className="text-btn" aria-label={`Remove word ${i + 1}`} disabled={b.words.length <= 1} onClick={() => remove(i)}>
                  ×
                </button>
              </li>
            ))}
          </ol>
          {b.words.length > 1 && (
            <div className="cayley-wrap">
              <table className="cayley ring-table book-table" aria-label="How many lanterns each two words differ in">
                <thead>
                  <tr>
                    <th scope="col" className="corner">
                      apart
                    </th>
                    {b.words.map((_, j) => (
                      <th key={j} scope="col">
                        {j + 1}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {b.words.map((a, i) => (
                    <tr key={i}>
                      <th scope="row">{i + 1}</th>
                      {b.words.map((c, j) => {
                        const d = distance(a, c);
                        const least = i !== j && d === v.d;
                        return (
                          <td key={j} className={i === j ? 'diag' : least ? 'pick' : undefined}>
                            {i === j ? '·' : d}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <aside className="lab-facts">
          <h3 className="perm-big">{v.d === null ? 'One word' : `Distance ${v.d}`}</h3>
          {v.d === null ? (
            <p className="muted">A book needs at least two words before they can be confused.</p>
          ) : v.d === 0 ? (
            <p className="verdict no">
              Words {v.pair![0] + 1} and {v.pair![1] + 1} are the same: no ship could tell them apart even on a calm night.
            </p>
          ) : (
            <>
              <dl className="lab-facts-list">
                <dt>Closest</dt>
                <dd>
                  words {v.pair![0] + 1} and {v.pair![1] + 1}, {v.d} apart
                </dd>
                <dt>Catches</dt>
                <dd>{v.catches ? `up to ${v.catches} flip${v.catches > 1 ? 's' : ''} in a word` : 'nothing'}</dd>
                <dt>Mends</dt>
                <dd>{v.mends ? `up to ${v.mends} flip${v.mends > 1 ? 's' : ''} in a word` : 'nothing'}</dd>
              </dl>
              <p className="muted">
                {v.catches === 0 ? 'One flip can turn one word into another.' : `Fewer than ${v.d} flips can never turn a word into another word${v.mends ? `, and after at most ${v.mends} the nearest word is still the one sent` : ''}.`}
              </p>
              {v.mends > 0 && (
                <>
                  <h3>Room on the sea</h3>
                  <p>
                    Each word claims {v.room} rows: itself{v.mends === 1 ? ` and the ${b.len} one flip away` : ` and the ${v.room - 1} within ${v.mends} flips`}. {b.words.length} words claim {v.used} of the {v.total} possible rows.
                  </p>
                  <p className={`verdict ${v.perfect ? 'yes' : ''}`}>
                    {v.perfect
                      ? 'Every row is a word or within reach of exactly one: the book is perfect, and not a single row is wasted.'
                      : v.used + v.room > v.total
                        ? `Another word would need ${v.room} more rows, and only ${v.total - v.used} are left: no book of this length and distance holds ${b.words.length + 1} words.`
                        : `${v.total - v.used} rows are unclaimed. There may be room for another word, if one can be placed far enough from all the rest.`}
                  </p>
                </>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
