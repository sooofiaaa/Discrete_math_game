import { useEffect, useState } from 'react';
import { checkCount, checksOf, dataOf, flip, hammingEncodeBits, hammingMessage, isPow2, syndrome, type Bits } from '../math/code';
import { QUESTS, type CodeLabView } from '../game/quests';
import { useGame } from '../game/store';
import { pressable } from '../levels/pressable';
import { RS_DEFAULT, RsBench, RsControls, rsView, sanitizeRs, type RsState } from './CodeRsBench';
import { BOOK_DEFAULT, BookBench, BookControls, bookView, sanitizeBook, type BookState } from './CodeBookBench';

/* ------------------------------------------------------------------ */
/* What can be put on the bench                                        */
/* ------------------------------------------------------------------ */

type Bench = 'hamming' | 'book' | 'rs';

interface LabState {
  bench: Bench;
  /** The tower: 7 lanterns with 3 checks, or 15 with 4. */
  len: 7 | 15;
  /** The message bits, one for each message lantern. */
  msg: Bits;
  /** The lanterns (1 … len) the storm has flipped. */
  flips: number[];
  /** The Code bench's signal book. */
  book: BookState;
  /** The Reed–Solomon bench's message and strips. */
  rs: RsState;
}

const DEFAULT_MSG: Record<7 | 15, Bits> = { 7: [1, 0, 1, 1], 15: [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0] };
/** Berth 11 on the seven-lantern tower, with a calm sea. No lab quest is solved from the start. */
const DEFAULT: LabState = { bench: 'hamming', len: 7, msg: DEFAULT_MSG[7], flips: [], book: BOOK_DEFAULT, rs: RS_DEFAULT };
const KEY = 'discreta.codelab.v1';

function load(): LabState {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const s: LabState = { ...DEFAULT, ...parsed, book: sanitizeBook(parsed.book ?? {}), rs: sanitizeRs(parsed.rs ?? {}) };
    const bit = (b: unknown) => b === 0 || b === 1;
    const okLen = s.len === 7 || s.len === 15;
    return (s.bench === 'hamming' || s.bench === 'book' || s.bench === 'rs') &&
      okLen &&
      Array.isArray(s.msg) &&
      s.msg.length === dataOf(s.len).length &&
      s.msg.every(bit) &&
      Array.isArray(s.flips) &&
      s.flips.every((n) => Number.isInteger(n) && n >= 1 && n <= s.len)
      ? s
      : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

/** Everything the bench shows, worked out from its state. */
export function hammingView(len: 7 | 15, msg: Bits, flips: number[]) {
  const sent = hammingEncodeBits(msg, len);
  const arrived = flip(sent, ...flips.map((n) => n - 1));
  const s = syndrome(arrived);
  const mended = s ? flip(arrived, s - 1) : arrived;
  const odd = checksOf(len).filter((c) => checkCount(arrived, c) % 2);
  const right = mended.every((b, i) => b === sent[i]);
  return { sent, arrived, mended, syndrome: s, odd, right };
}

/** What the quests see of the Reed–Solomon bench. */
const rsQuestView = (rs: RsState): CodeLabView => {
  const v = rsView(rs);
  return { bench: 'rs', p: rs.p, k: v.k, n: rs.n, tears: v.tears, lies: v.lies, restored: v.restored };
};

const binary = (n: number, width: number) => n.toString(2).padStart(width, '0');
const list = (xs: number[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const value = (bits: Bits) => bits.reduce((v, b) => v * 2 + b, 0);

/* ------------------------------------------------------------------ */
/* The lab                                                              */
/* ------------------------------------------------------------------ */

export function CodeLab() {
  const { state: game, dispatch } = useGame();
  const [s, setS] = useState<LabState>(load);
  const set = (p: Partial<LabState>) => setS((cur) => ({ ...cur, ...p }));
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(s)), [s]);

  const h = hammingView(s.len, s.msg, s.flips);
  // Lab quests complete themselves as soon as the bench qualifies.
  const bv = bookView(s.book);
  const view: CodeLabView =
    s.bench === 'hamming'
      ? { bench: 'hamming', len: s.len, msg: s.msg, flips: [...s.flips].sort((a, b) => a - b), syndrome: h.syndrome, mendedRight: h.right }
      : s.bench === 'book'
        ? { bench: 'book', len: s.book.len, words: s.book.words, d: bv.d, perfect: bv.perfect }
        : rsQuestView(s.rs);
  const setBook = (p: Partial<BookState>) => setS((cur) => ({ ...cur, book: { ...cur.book, ...p } }));
  const setRs = (p: Partial<RsState>) => setS((cur) => ({ ...cur, rs: { ...cur.rs, ...p } }));
  useEffect(() => {
    for (const q of QUESTS) {
      if (!q.codeCheck || game.quests.includes(q.id)) continue;
      if (q.codeCheck(view)) dispatch({ type: 'completeQuest', id: q.id });
    }
  });

  const setLen = (len: 7 | 15) => set({ len, msg: DEFAULT_MSG[len], flips: [] });
  const toggleMsg = (pos: number) =>
    setS((cur) => {
      const i = dataOf(cur.len).indexOf(pos);
      return i < 0 ? cur : { ...cur, msg: cur.msg.map((b, k) => (k === i ? 1 - b : b)) };
    });
  const toggleFlip = (pos: number) => setS((cur) => ({ ...cur, flips: cur.flips.includes(pos) ? cur.flips.filter((n) => n !== pos) : [...cur.flips, pos] }));

  return (
    <div className="group-lab ring-lab code-lab">
      <div className="lab-toolbar" role="tablist" aria-label="Benches">
        <button role="tab" aria-selected={s.bench === 'hamming'} className={`chip ${s.bench === 'hamming' ? 'on' : ''}`} onClick={() => set({ bench: 'hamming' })}>
          Hamming bench
        </button>
        <button role="tab" aria-selected={s.bench === 'book'} className={`chip ${s.bench === 'book' ? 'on' : ''}`} onClick={() => set({ bench: 'book' })}>
          Code bench
        </button>
        <button role="tab" aria-selected={s.bench === 'rs'} className={`chip ${s.bench === 'rs' ? 'on' : ''}`} onClick={() => set({ bench: 'rs' })}>
          Reed–Solomon bench
        </button>
      </div>
      <div className="lab-controls">
        {s.bench === 'rs' ? (
          <RsControls s={s.rs} set={setRs} />
        ) : s.bench === 'book' ? (
          <BookControls b={s.book} set={setBook} />
        ) : (
          <>
            <span className="segmented" role="radiogroup" aria-label="Which tower">
              {([7, 15] as const).map((len) => (
                <button key={len} role="radio" aria-checked={s.len === len} className={`chip ${s.len === len ? 'on' : ''}`} onClick={() => setLen(len)}>
                  {len} lanterns · {checksOf(len).length} checks
                </button>
              ))}
            </span>
            <button className="btn small ghost" onClick={() => set({ flips: [] })} disabled={!s.flips.length}>
              Calm the storm
            </button>
            <span className="muted">Press a plain lantern in the top row to change the message, and any lantern in the middle row to flip it.</span>
          </>
        )}
      </div>
      {s.bench === 'rs' ? (
        <RsBench s={s.rs} set={setRs} />
      ) : s.bench === 'book' ? (
        <BookBench b={s.book} set={setBook} />
      ) : (
        <div className="lab-bench">
          <div className="code-split">
            <HammingBoard len={s.len} h={h} flips={s.flips} onMsg={toggleMsg} onFlip={toggleFlip} />
            <HammingFacts len={s.len} msg={s.msg} flips={s.flips} h={h} />
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The board: three rows of lanterns and the grid of checks             */
/* ------------------------------------------------------------------ */

const LAMP = '#f3d27a';
const DARK = '#6d6a63';
const GOLD = '#c69b52';
const BAD = '#a4493d';
const GOOD = '#2f5a2c';
const INK = '#3e3022';
const X0 = 150;
const X1 = 962;
const Y_NUM = 22;
const Y_BIN = 40;
const ROWS = { sent: 82, arrived: 158, mended: 234 };
const CHECK_Y = (k: number) => 300 + k * 36;

function HammingBoard({ len, h, flips, onMsg, onFlip }: { len: 7 | 15; h: ReturnType<typeof hammingView>; flips: number[]; onMsg: (n: number) => void; onFlip: (n: number) => void }) {
  const xs = (n: number) => X0 + ((n - 1) * (X1 - X0)) / (len - 1);
  const r = len === 7 ? 20 : 15;
  const width = checksOf(len).length;
  const height = CHECK_Y(width) + 4;
  const positions = Array.from({ length: len }, (_, i) => i + 1);

  const lamp = (n: number, on: boolean, opts: { ring?: string; dash?: boolean; label: string; onPress?: () => void }) => {
    const x = xs(n);
    const check = isPow2(n);
    const body = (
      <g>
        {on && <circle cx={x} r={r + 8} fill="url(#gold-glow)" />}
        <circle cx={x} r={r} fill={on ? LAMP : DARK} stroke={check ? GOLD : '#4a463f'} strokeWidth={check ? 3 : 1.5} />
        {opts.ring && <circle cx={x} r={r + 6} fill="none" stroke={opts.ring} strokeWidth="2.5" strokeDasharray={opts.dash ? '4 3' : undefined} />}
      </g>
    );
    return opts.onPress ? (
      <g key={n} {...pressable(opts.label, opts.onPress)}>
        {body}
      </g>
    ) : (
      <g key={n} aria-label={opts.label}>
        {body}
      </g>
    );
  };

  return (
    <svg className="code-board" viewBox={`0 0 1000 ${height}`} role="group" aria-label={`A Hamming code of ${len} lanterns`}>
      <defs>
        <radialGradient id="gold-glow">
          <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
        </radialGradient>
      </defs>
      {positions.map((n) => (
        <g key={n}>
          <text x={xs(n)} y={Y_NUM} textAnchor="middle" fontFamily="Cinzel" fontWeight="700" fontSize="14" fill={isPow2(n) ? GOLD : INK}>
            {n}
          </text>
          <text x={xs(n)} y={Y_BIN} textAnchor="middle" fontSize="11" fill="#7a6648" style={{ fontFamily: 'var(--font-ui)', letterSpacing: 1 }}>
            {binary(n, width)}
          </text>
          {h.syndrome === n && <rect x={xs(n) - r - 10} y={ROWS.sent - r - 12} width={2 * r + 20} height={ROWS.mended - ROWS.sent + 2 * r + 24} rx="10" fill="rgba(47, 90, 44, 0.08)" stroke={GOOD} strokeDasharray="5 4" />}
        </g>
      ))}

      {(['sent', 'arrived', 'mended'] as const).map((row) => (
        <text key={row} x={12} y={ROWS[row] + 5} fontFamily="Cinzel" fontWeight="700" fontSize="15" fill={INK}>
          {row === 'sent' ? 'Sent' : row === 'arrived' ? 'Arrived' : 'Mended'}
        </text>
      ))}
      <g transform={`translate(0 ${ROWS.sent})`}>
        {positions.map((n) =>
          lamp(n, h.sent[n - 1] === 1, {
            label: isPow2(n) ? `Sent, check lantern ${n}: ${h.sent[n - 1] ? 'lit' : 'dark'}` : `Sent, message lantern ${n}: ${h.sent[n - 1] ? 'lit' : 'dark'}. Press to change the message`,
            onPress: isPow2(n) ? undefined : () => onMsg(n),
          }),
        )}
      </g>
      <g transform={`translate(0 ${ROWS.arrived})`}>
        {positions.map((n) =>
          lamp(n, h.arrived[n - 1] === 1, {
            ring: flips.includes(n) ? BAD : undefined,
            label: `Arrived, lantern ${n}: ${h.arrived[n - 1] ? 'lit' : 'dark'}${flips.includes(n) ? ', flipped by the storm' : ''}. Press to ${flips.includes(n) ? 'undo the flip' : 'flip it'}`,
            onPress: () => onFlip(n),
          }),
        )}
      </g>
      <g transform={`translate(0 ${ROWS.mended})`}>
        {positions.map((n) => {
          const wrong = h.mended[n - 1] !== h.sent[n - 1];
          return lamp(n, h.mended[n - 1] === 1, {
            ring: wrong ? BAD : h.syndrome === n ? GOOD : undefined,
            dash: wrong,
            label: `Mended, lantern ${n}: ${h.mended[n - 1] ? 'lit' : 'dark'}${wrong ? ', still wrong' : h.syndrome === n ? ', mended' : ''}`,
          });
        })}
      </g>

      {checksOf(len).map((c, k) => {
        const odd = h.odd.includes(c);
        const y = CHECK_Y(k);
        return (
          <g key={c}>
            <rect x={4} y={y - 16} width={992} height={32} rx="6" fill={odd ? 'rgba(164, 73, 61, 0.12)' : 'rgba(47, 90, 44, 0.05)'} />
            <text x={12} y={y + 5} fontFamily="Cinzel" fontWeight="700" fontSize="13" fill={odd ? BAD : GOOD}>
              Check {c} · {odd ? 'odd' : 'even'}
            </text>
            {positions.map((n) =>
              n & c ? <circle key={n} cx={xs(n)} cy={y} r="8" fill={h.arrived[n - 1] ? LAMP : DARK} stroke={isPow2(n) ? GOLD : '#4a463f'} strokeWidth={isPow2(n) ? 2 : 1} /> : <circle key={n} cx={xs(n)} cy={y} r="2" fill="#c9b48a" />,
            )}
          </g>
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* What the bench says                                                  */
/* ------------------------------------------------------------------ */

function HammingFacts({ len, msg, flips, h }: { len: 7 | 15; msg: Bits; flips: number[]; h: ReturnType<typeof hammingView> }) {
  const sorted = [...flips].sort((a, b) => a - b);
  const got = hammingMessage(h.mended);
  return (
    <aside className="lab-facts">
      <h3 className="perm-big">
        Message {msg.join('')} = {value(msg)}
      </h3>
      <p className="muted">
        {msg.length} message lanterns and {checksOf(len).length} checks: {2 ** msg.length} possible messages. Check c watches every lantern whose number has c in its binary writing.
      </p>
      <dl className="lab-facts-list">
        <dt>Storm</dt>
        <dd>{sorted.length ? `flipped lantern${sorted.length > 1 ? 's' : ''} ${list(sorted)}` : 'calm: nothing flipped'}</dd>
        <dt>Odd checks</dt>
        <dd>{h.odd.length ? `${list(h.odd)}, which add up to ${h.syndrome} (${binary(h.syndrome, checksOf(len).length)} in binary)` : 'none'}</dd>
        <dt>The tower mends</dt>
        <dd>{h.syndrome ? `lantern ${h.syndrome}` : 'nothing'}</dd>
      </dl>
      {!sorted.length ? (
        <p className="verdict yes">A calm sea: every check is even, and the message arrives as sent.</p>
      ) : h.syndrome === 0 ? (
        <p className="verdict no">
          Every check is even, yet {sorted.length} lanterns flipped. The storm turned one codeword into another, and the tower sees nothing: message {got.join('')} arrives instead of {msg.join('')}.
        </p>
      ) : h.right ? (
        <p className="verdict yes">
          The odd checks point at lantern {h.syndrome}, the one that flipped{isPow2(h.syndrome) ? ': a check lantern, so the message itself was never touched' : ''}. Mended, the message is {msg.join('')} again.
        </p>
      ) : (
        <p className="verdict no">
          {sorted.length} flips point at lantern {h.syndrome}, which never flipped. Mending it makes {sorted.length + (sorted.includes(h.syndrome) ? -1 : 1)} wrong lanterns, and message {got.join('')} comes out instead of {msg.join('')}.
        </p>
      )}
    </aside>
  );
}
