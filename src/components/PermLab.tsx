import { useEffect, useState, type FormEvent } from 'react';
import { andThen, cycles, cycleString, fewestSwaps, identity, inverse, isPerm, order, parity, parseCycles, power, samePerm, type Perm } from '../math/perm';
import { QUESTS, type PermLabView } from '../game/quests';
import { useGame } from '../game/store';

/* ------------------------------------------------------------------ */
/* What can be put on the bench                                        */
/* ------------------------------------------------------------------ */

type Bench = 'explore' | 'compose';

interface LabState {
  bench: Bench;
  n: number;
  /** The permutation explored, and the first of the pair (σ). */
  p: Perm;
  /** The second of the pair (τ). */
  q: Perm;
}

/** The Wandering Banners' riddle, (1 2 3)(4 5), and a swap that commutes with it. No lab quest is solved from the start. */
const DEFAULT: LabState = { bench: 'explore', n: 5, p: [2, 3, 1, 5, 4], q: [1, 2, 3, 5, 4] };
const KEY = 'discreta.permlab.v1';
const MIN_N = 2;
const MAX_N = 8;

function load(): LabState {
  try {
    const raw = localStorage.getItem(KEY);
    const s: LabState = raw ? { ...DEFAULT, ...JSON.parse(raw) } : DEFAULT;
    const ok = (x: Perm) => Array.isArray(x) && x.length === s.n && isPerm(x);
    return s.n >= MIN_N && s.n <= MAX_N && ok(s.p) && ok(s.q) ? s : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

/** Resize keeping the shape: new things stay put; a thing that leaves is cut out of its ring. */
function resize(p: Perm, n: number): Perm {
  if (n >= p.length) return [...p, ...identity(n).slice(p.length)];
  let r = p;
  for (let m = p.length; m > n; m--) r = r.slice(0, m - 1).map((x) => (x === m ? r[m - 1] : x));
  return r;
}

function shuffled(n: number): Perm {
  const r = identity(n);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

const RING_COLORS = ['#c0473a', '#3f6fa6', '#4f8a5b', '#e0a83c', '#8a5aa8', '#2f8f8f', '#b5658a', '#7a6a3a'];
const STILL = '#9a8f7c';

/** A colour for each thing: its ring's colour, or grey if it stays put. */
function ringColors(p: Perm): string[] {
  const out = new Array<string>(p.length).fill(STILL);
  cycles(p)
    .filter((c) => c.length > 1)
    .forEach((c, k) => c.forEach((x) => (out[x - 1] = RING_COLORS[k % RING_COLORS.length])));
  return out;
}

const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
const sup = (k: number) => String(k).replace(/\d/g, (d) => SUP[Number(d)]);
const plural = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;

/* ------------------------------------------------------------------ */
/* The lab                                                              */
/* ------------------------------------------------------------------ */

export function PermLab() {
  const { state: game, dispatch } = useGame();
  const [s, setS] = useState<LabState>(load);
  const set = (p: Partial<LabState>) => setS((cur) => ({ ...cur, ...p }));
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(s)), [s]);

  // Lab quests complete themselves as soon as the bench qualifies.
  const view: PermLabView = { bench: s.bench, n: s.n, p: s.p, q: s.bench === 'compose' ? s.q : null };
  useEffect(() => {
    for (const q of QUESTS) {
      if (!q.permCheck || game.quests.includes(q.id)) continue;
      if (q.permCheck(view)) dispatch({ type: 'completeQuest', id: q.id });
    }
  });

  const setN = (n: number) => set({ n, p: resize(s.p, n), q: resize(s.q, n) });

  return (
    <div className="group-lab perm-lab">
      <div className="lab-toolbar" role="tablist" aria-label="Benches">
        <button role="tab" aria-selected={s.bench === 'explore'} className={`chip ${s.bench === 'explore' ? 'on' : ''}`} onClick={() => set({ bench: 'explore' })}>
          Explore a permutation
        </button>
        <button role="tab" aria-selected={s.bench === 'compose'} className={`chip ${s.bench === 'compose' ? 'on' : ''}`} onClick={() => set({ bench: 'compose' })}>
          Compose two
        </button>
      </div>
      <div className="lab-controls">
        <Stepper label="Things n =" value={s.n} min={MIN_N} max={MAX_N} onChange={setN} />
        <span className="muted">Press two places in a bottom row to swap what lands there, or type the loops.</span>
      </div>
      {s.bench === 'explore' ? <Explore p={s.p} onChange={(p) => set({ p })} /> : <Compose p={s.p} q={s.q} onP={(p) => set({ p })} onQ={(q) => set({ q })} />}
    </div>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <span className="stepper">
      <button className="text-btn" aria-label={`Fewer: ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
        −
      </button>
      <span aria-live="polite">
        {label} <b>{value}</b>
      </span>
      <button className="text-btn" aria-label={`More: ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
        +
      </button>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Editing one permutation                                              */
/* ------------------------------------------------------------------ */

/** A permutation in two-line notation, a cycle-notation box, and quick tools. */
function PermEditor({ name, p, onChange }: { name: string; p: Perm; onChange: (p: Perm) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const [text, setText] = useState(cycleString(p));
  const [error, setError] = useState<string | null>(null);
  const shown = cycleString(p);
  useEffect(() => {
    setText(shown);
    setError(null);
    setPicked((k) => (k !== null && k < p.length ? k : null));
  }, [shown, p.length]);

  const colors = ringColors(p);
  const press = (i: number) => {
    if (picked === null) return setPicked(i);
    if (picked !== i) {
      const r = [...p];
      [r[picked], r[i]] = [r[i], r[picked]];
      onChange(r);
    }
    setPicked(null);
  };
  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    const r = parseCycles(text, p.length);
    if ('error' in r) setError(r.error);
    else {
      setError(null);
      onChange(r.perm);
    }
  };

  return (
    <div className="perm-editor">
      <table className="two-line" aria-label={`${name} in two-line notation: each thing on top goes to the place below it`}>
        <tbody>
          <tr>
            <th scope="row" rowSpan={2} className="two-line-name">
              {name}
            </th>
            {p.map((_, i) => (
              <td key={i} className="top">
                {i + 1}
              </td>
            ))}
          </tr>
          <tr>
            {p.map((x, i) => (
              <td key={i}>
                <button
                  className={`two-line-cell ${picked === i ? 'on' : ''}`}
                  style={{ borderColor: colors[i], color: colors[i] === STILL ? undefined : colors[i] }}
                  aria-pressed={picked === i}
                  aria-label={`${i + 1} goes to ${x}${picked === null ? '' : picked === i ? ', chosen' : `: swap with what ${picked + 1} goes to`}`}
                  onClick={() => press(i)}
                  onKeyDown={(ev) => ev.key === 'Escape' && setPicked(null)}
                >
                  {x}
                </button>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <form className="cycle-form" onSubmit={submit}>
        <label>
          Loops <input value={text} onChange={(ev) => setText(ev.target.value)} spellCheck={false} aria-invalid={error !== null} aria-describedby={error ? `${name}-err` : undefined} />
        </label>
        <button className="text-btn" type="submit">
          Set
        </button>
        <span className="tool-row">
          <button type="button" className="text-btn" onClick={() => onChange(identity(p.length))}>
            Identity
          </button>
          <button type="button" className="text-btn" onClick={() => onChange(shuffled(p.length))}>
            Shuffle
          </button>
          <button type="button" className="text-btn" onClick={() => onChange(inverse(p))}>
            Invert
          </button>
        </span>
      </form>
      {error && (
        <p className="form-error" id={`${name}-err`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The wheel: arrows from each thing to where it goes                   */
/* ------------------------------------------------------------------ */

function Wheel({ p, size = 260, label }: { p: Perm; size?: number; label: string }) {
  const n = p.length;
  const c = size / 2;
  const R = size * 0.36;
  const dot = size > 200 ? 13 : 11;
  const at = (i: number) => {
    const a = -Math.PI / 2 + ((i - 1) * 2 * Math.PI) / n;
    return [c + R * Math.cos(a), c + R * Math.sin(a)] as const;
  };
  const colors = ringColors(p);

  return (
    <svg className="perm-wheel" width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label}: ${cycleString(p)}`}>
      {p.map((j, k) => {
        const i = k + 1;
        const [ax, ay] = at(i);
        const col = colors[k];
        if (i === j) {
          const ox = ax + ((ax - c) / R) * (dot + 7);
          const oy = ay + ((ay - c) / R) * (dot + 7);
          return <circle key={i} cx={ox} cy={oy} r={7} fill="none" stroke={col} strokeWidth={1.6} strokeDasharray="3 2" />;
        }
        const [bx, by] = at(j);
        const dx = bx - ax;
        const dy = by - ay;
        const len = Math.hypot(dx, dy);
        // Bend each arrow to its left, so the two arrows of a swap don't overlap.
        const bend = 0.2 * len;
        const cx = (ax + bx) / 2 + (dy / len) * bend;
        const cy = (ay + by) / 2 - (dx / len) * bend;
        const unit = (x: number, y: number) => {
          const l = Math.hypot(x, y);
          return [x / l, y / l] as const;
        };
        const [sx, sy] = unit(cx - ax, cy - ay);
        const [ex, ey] = unit(cx - bx, cy - by);
        const x0 = ax + sx * dot;
        const y0 = ay + sy * dot;
        const x1 = bx + ex * (dot + 3);
        const y1 = by + ey * (dot + 3);
        // Arrowhead pointing along the curve's end direction.
        const hx = -ex;
        const hy = -ey;
        const head = `M${x1} ${y1} L${x1 - hx * 8 - hy * 4.5} ${y1 - hy * 8 + hx * 4.5} L${x1 - hx * 8 + hy * 4.5} ${y1 - hy * 8 - hx * 4.5}Z`;
        return (
          <g key={i}>
            <path d={`M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}`} fill="none" stroke={col} strokeWidth={2} />
            <path d={head} fill={col} />
          </g>
        );
      })}
      {p.map((_, k) => {
        const [x, y] = at(k + 1);
        return (
          <g key={k}>
            <circle cx={x} cy={y} r={dot} fill="#fbf3df" stroke={colors[k]} strokeWidth={2} />
            <text x={x} y={y} textAnchor="middle" dominantBaseline="central" className="wheel-num">
              {k + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Explore one permutation                                              */
/* ------------------------------------------------------------------ */

function Explore({ p, onChange }: { p: Perm; onChange: (p: Perm) => void }) {
  const [k, setK] = useState(1);
  const ord = order(p);
  const shownK = Math.min(k, ord);
  const rings = cycles(p);
  const moving = rings.filter((r) => r.length > 1);
  const still = rings.filter((r) => r.length === 1).map((r) => r[0]);
  const lengths = rings.map((r) => r.length).sort((a, b) => b - a);
  const swaps = fewestSwaps(p);
  const inv = inverse(p);
  const pk = power(p, shownK);

  return (
    <div className="lab-bench">
      <div className="lab-split">
        <div className="perm-left">
          <PermEditor name="σ" p={p} onChange={onChange} />
          <Wheel p={pk} label={shownK === 1 ? 'σ' : `σ${sup(shownK)}`} />
          <p className="muted wheel-cap">{shownK === 1 ? 'Each arrow runs from a thing to where it goes.' : `Showing σ${sup(shownK)}: σ done ${shownK} times.`}</p>
        </div>

        <aside className="lab-facts">
          <h3 className="perm-big">σ = {cycleString(p)}</h3>
          <p className="muted">
            {moving.length === 0
              ? 'The identity: everything stays put.'
              : `${plural(moving.length, 'ring')} of things moving${still.length ? `, and ${still.join(', ')} ${still.length === 1 ? 'stays' : 'stay'} put` : ', and nothing stays put'}.`}
          </p>

          <h4>Order</h4>
          <p>
            Ring lengths {lengths.join(', ')}; their least common multiple is <b>{ord}</b>. After {plural(ord, 'round')} everyone is home together, and not before.
          </p>

          <h4>Parity</h4>
          <p>
            <b>{parity(p) ? 'Odd' : 'Even'}</b>. It can be made from {plural(swaps, 'swap')} ({p.length} things − {rings.length} rings, counting those that stay put), and no fewer. Every way of making it uses an {parity(p) ? 'odd' : 'even'}{' '}
            number.
          </p>

          <h4>Inverse</h4>
          <p>
            σ⁻¹ = {cycleString(inv)}, bottom row {inv.join(' ')}. Read each ring backwards to undo it.
            {samePerm(inv, p) && moving.length > 0 && ' σ is its own inverse: every ring is a swap.'}
          </p>

          <h4>Powers</h4>
          <p className="muted">Press one to show it on the wheel.</p>
          <ul className="sub-list powers">
            {Array.from({ length: ord }, (_, j) => j + 1).map((j) => (
              <li key={j}>
                <button className={`text-btn ${j === shownK ? 'on' : ''}`} onClick={() => setK(j)} aria-pressed={j === shownK}>
                  σ{sup(j)} = {cycleString(power(p, j))}
                </button>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Compose two                                                          */
/* ------------------------------------------------------------------ */

function Compose({ p, q, onP, onQ }: { p: Perm; q: Perm; onP: (p: Perm) => void; onQ: (q: Perm) => void }) {
  const pq = andThen(p, q);
  const qp = andThen(q, p);
  const commute = samePerm(pq, qp);
  const diff = pq.findIndex((x, i) => x !== qp[i]);
  const odd = (x: Perm) => (parity(x) ? 'odd' : 'even');

  return (
    <div className="lab-bench">
      <div className="lab-split">
        <div className="perm-left">
          <PermEditor name="σ" p={p} onChange={onP} />
          <PermEditor name="τ" p={q} onChange={onQ} />
          <Wheel p={pq} size={220} label="σ then τ" />
          <p className="muted wheel-cap">The wheel shows σ then τ.</p>
        </div>

        <aside className="lab-facts">
          <h3>σ then τ</h3>
          <p className="muted">Each thing goes where σ sends it, and then on from there where τ sends it.</p>
          <p className="perm-big">{cycleString(pq)}</p>
          <p>Bottom row {pq.join(' ')}</p>

          <h4>τ then σ</h4>
          <p className="perm-big">{cycleString(qp)}</p>
          <p>Bottom row {qp.join(' ')}</p>

          <p className={`verdict ${commute ? 'yes' : 'no'}`}>{commute ? 'The same either way: σ and τ commute.' : 'Different: the order matters here.'}</p>
          {!commute && (
            <p className="muted">
              Look at {diff + 1}: σ then τ sends it to {pq[diff]}, but τ then σ sends it to {qp[diff]}.
            </p>
          )}

          <h4>Parity adds up</h4>
          <p>
            σ is {odd(p)} and τ is {odd(q)}, so both orders are {odd(pq)}: the swaps of σ and the swaps of τ together make it.
          </p>

          <h4>Undoing</h4>
          <p>To undo σ then τ, undo τ first and then σ: (σ then τ)⁻¹ = τ⁻¹ then σ⁻¹ = {cycleString(inverse(pq))}.</p>
        </aside>
      </div>
    </div>
  );
}
