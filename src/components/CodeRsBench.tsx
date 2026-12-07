import { mod } from '../math/ring';
import { polyText, reduce } from '../math/poly';
import { rsDecode, rsEncode } from '../math/rs';

/* ------------------------------------------------------------------ */
/* The Reed–Solomon bench: send a message as strips, tear and forge     */
/* ------------------------------------------------------------------ */

export const RS_PRIMES = [7, 11, 13];
export const RS_MAX_K = 4;

export interface RsState {
  p: number;
  /** The message: the coefficients of f, constant first. */
  msg: number[];
  /** How many strips are sent, at x = 0 … n − 1. */
  n: number;
  /** The strips the storm tore away. */
  torn: number[];
  /** The strips the Chaos forged, and the value each now shows. */
  forged: Record<number, number>;
}

/** The Mended Chart's curve over 𝔽₇ on seven strips, with nothing lost. No lab quest is solved from the start. */
export const RS_DEFAULT: RsState = { p: 7, msg: [1, 1, 2], n: 7, torn: [], forged: {} };

export function sanitizeRs(raw: Partial<RsState>): RsState {
  const s = { ...RS_DEFAULT, ...raw };
  const inField = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) < s.p;
  const ok =
    RS_PRIMES.includes(s.p) &&
    Array.isArray(s.msg) &&
    s.msg.length >= 1 &&
    s.msg.length <= RS_MAX_K &&
    s.msg.every(inField) &&
    Number.isInteger(s.n) &&
    s.n >= s.msg.length &&
    s.n <= s.p &&
    Array.isArray(s.torn) &&
    s.torn.every((x) => Number.isInteger(x) && x >= 0 && x < s.n) &&
    typeof s.forged === 'object' &&
    s.forged !== null &&
    Object.entries(s.forged).every(([x, v]) => Number(x) >= 0 && Number(x) < s.n && inField(v));
  return ok ? (s as RsState) : RS_DEFAULT;
}

/** Everything the bench works out. */
export function rsView(s: RsState) {
  const k = s.msg.length;
  const sent = rsEncode(s.msg, s.n, s.p);
  const received = sent.map((v, x) => (s.torn.includes(x) ? null : (s.forged[x] ?? v)));
  const tears = s.torn.length;
  const lies = received.filter((v, x) => v !== null && v !== sent[x]).length;
  const dec = rsDecode(received, k, s.p);
  const rebuilt = rsEncode(dec.msg, s.n, s.p);
  const unique = dec.ties === 1;
  const restored = unique && dec.msg.every((c, i) => c === s.msg[i]);
  return { k, sent, received, tears, lies, budget: s.n - k, need: 2 * lies + tears, dec, rebuilt, unique, restored };
}

export function RsControls({ s, set }: { s: RsState; set: (p: Partial<RsState>) => void }) {
  const k = s.msg.length;
  const fresh = { torn: [], forged: {} };
  const setP = (p: number) => set({ p, msg: s.msg.map((c) => c % p), n: Math.min(s.n, p), ...fresh });
  const setK = (nk: number) => set({ msg: nk > k ? [...s.msg, 0] : s.msg.slice(0, nk), n: Math.max(s.n, nk), ...fresh });
  return (
    <>
      <span className="segmented" role="radiogroup" aria-label="Which field">
        {RS_PRIMES.map((p) => (
          <button key={p} role="radio" aria-checked={s.p === p} className={`chip ${s.p === p ? 'on' : ''}`} onClick={() => setP(p)}>
            𝔽{p === 7 ? '₇' : p === 11 ? '₁₁' : '₁₃'}
          </button>
        ))}
      </span>
      <Step label="Message length k" value={k} min={1} max={RS_MAX_K} onChange={setK} />
      <Step label="Strips n" value={s.n} min={k} max={s.p} onChange={(n) => set({ n, ...fresh })} />
      <button className="btn small ghost" onClick={() => set(fresh)} disabled={!s.torn.length && !Object.keys(s.forged).length}>
        Calm the storm
      </button>
    </>
  );
}

function Step({ label, value, min, max, onChange, aria }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void; aria?: string }) {
  const name = aria ?? label;
  return (
    <span className="stepper">
      <button className="text-btn" aria-label={`Less: ${name}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
        −
      </button>
      <span aria-live="polite">
        {label} <b>{value}</b>
      </span>
      <button className="text-btn" aria-label={`More: ${name}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
        +
      </button>
    </span>
  );
}

const SUB = ['₀', '₁', '₂', '₃'];

export function RsBench({ s, set }: { s: RsState; set: (p: Partial<RsState>) => void }) {
  const v = rsView(s);
  const xs = Array.from({ length: s.n }, (_, x) => x);
  const fresh = { torn: [], forged: {} };
  const setCoef = (i: number, c: number) => set({ msg: s.msg.map((old, j) => (j === i ? mod(c, s.p) : old)), ...fresh });
  const tear = (x: number) => {
    const forged = { ...s.forged };
    delete forged[x];
    set({ torn: s.torn.includes(x) ? s.torn.filter((t) => t !== x) : [...s.torn, x], forged });
  };
  const nudge = (x: number, by: number) => {
    const now = mod((s.forged[x] ?? v.sent[x]) + by, s.p);
    const forged = { ...s.forged };
    if (now === v.sent[x]) delete forged[x];
    else forged[x] = now;
    set({ forged });
  };
  const f = reduce(s.msg, s.p);

  return (
    <div className="lab-bench">
      <div className="rs-message">
        <span className="rs-coefs" role="group" aria-label="The message: the coefficients of f, constant first">
          {s.msg.map((c, i) => (
            <Step key={i} label={`a${SUB[i]} =`} aria={`a${i}, the coefficient of x to the ${i}`} value={c} min={0} max={s.p - 1} onChange={(n) => setCoef(i, n)} />
          ))}
        </span>
        <p className="poly-big">f(x) = {polyText(f)}</p>
      </div>
      <div className="lab-split">
        <div className="cayley-wrap">
          <table className="cayley ring-table rs-table" aria-label="The strips: sent, arrived and rebuilt">
            <thead>
              <tr>
                <th scope="col" className="corner">
                  x
                </th>
                {xs.map((x) => (
                  <th key={x} scope="col">
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">sent</th>
                {xs.map((x) => (
                  <td key={x}>{v.sent[x]}</td>
                ))}
              </tr>
              <tr className="rs-arrived">
                <th scope="row">arrived</th>
                {xs.map((x) => {
                  const y = v.received[x];
                  const lie = y !== null && y !== v.sent[x];
                  return (
                    <td key={x} className={y === null ? 'torn' : lie ? 'lie' : undefined}>
                      <span className="rs-val">{y ?? '✂'}</span>
                      <span className="rs-tools">
                        <button className="text-btn" aria-label={`Strip ${x}: lower its value`} disabled={y === null} onClick={() => nudge(x, -1)}>
                          −
                        </button>
                        <button className="text-btn" aria-label={`Strip ${x}: raise its value`} disabled={y === null} onClick={() => nudge(x, 1)}>
                          +
                        </button>
                        <button className="text-btn" aria-label={y === null ? `Strip ${x}: mend the tear` : `Strip ${x}: tear it away`} onClick={() => tear(x)}>
                          {y === null ? '↺' : '✂'}
                        </button>
                      </span>
                    </td>
                  );
                })}
              </tr>
              <tr>
                <th scope="row">rebuilt</th>
                {xs.map((x) => {
                  const wrong = v.rebuilt[x] !== v.sent[x];
                  const fixed = !wrong && v.received[x] !== v.sent[x];
                  return (
                    <td key={x} className={!v.unique ? 'diag' : wrong ? 'lie' : fixed ? 'pick' : undefined}>
                      {v.unique ? v.rebuilt[x] : '?'}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
          <p className="muted">Press ✂ to tear a strip away, and − or + to forge its value. The bench then tries every message of {v.k} numbers and keeps the one that agrees with the most surviving strips.</p>
        </div>
        <aside className="lab-facts">
          <h3 className="perm-big">
            {v.k} numbers on {s.n} strips
          </h3>
          <p className="muted">
            Any {v.k} strips fix a polynomial of degree less than {v.k}, so {v.budget} strip{v.budget === 1 ? ' is' : 's are'} spare. A torn strip costs one spare; a forged strip costs two, one to outvote it and one because nobody knows
            which it is.
          </p>
          <dl className="lab-facts-list">
            <dt>Torn</dt>
            <dd>{v.tears}</dd>
            <dt>Forged</dt>
            <dd>{v.lies}</dd>
            <dt>Cost</dt>
            <dd>
              2 × {v.lies} + {v.tears} = {v.need} of {v.budget} spare
            </dd>
          </dl>
          {!v.unique ? (
            <p className="verdict no">
              {v.dec.ties} different messages agree with {v.dec.agree} surviving strip{v.dec.agree === 1 ? '' : 's'} each: the strips cannot tell them apart.
            </p>
          ) : v.restored ? (
            <p className="verdict yes">
              {v.tears || v.lies
                ? `Rebuilt: f(x) = ${polyText(f)} is the only message within reach${v.lies ? `, and the ${v.lies === 1 ? 'forgery stands' : `${v.lies} forgeries stand`} out` : ''}.`
                : 'A calm sea: every strip arrives as sent.'}
            </p>
          ) : (
            <p className="verdict no">Fooled: f(x) = {polyText(reduce(v.dec.msg, s.p))} agrees with more surviving strips than the true message, so the forgeries win.</p>
          )}
          {v.need <= v.budget ? <p className="muted">Within budget: rebuilding is guaranteed.</p> : <p className="muted">Over budget: rebuilding may fail, as the storm may now reach another message.</p>}
        </aside>
      </div>
    </div>
  );
}
