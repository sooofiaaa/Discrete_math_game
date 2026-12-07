import type { CipherView } from '../game/quests';
import {
  CAPTURED,
  CAPTURED_CIPHER,
  CAPTURED_TEXT,
  crtSolutions,
  HANDSHAKE_PRIMES,
  OVERHEARD,
  OVERHEARD_CIPHER,
  OVERHEARD_TEXT,
  overheardKey,
  shiftText,
  fewestSteps,
  isFermatLiar,
  isPrime,
  ladderExponents,
  roundTrips,
  SEAL_PRIMES,
  totient,
  unsealCaptured,
} from '../math/cipher';
import { gcd, mod, multOrder, powMod } from '../math/ring';

/* ------------------------------------------------------------------ */
/* What the cipher bench holds                                          */
/* ------------------------------------------------------------------ */

export type Tool = 'ladder' | 'crt' | 'seal' | 'crack' | 'dh' | 'spy';

export interface CipherState {
  tool: Tool;
  /** The power ladder: base, modulus, target exponent, and the steps so far (S = square, M = multiply). */
  lb: number;
  ln: number;
  lk: number;
  lops: string;
  /** Two clocks: their sizes and the readings picked. */
  cm1: number;
  cm2: number;
  cr1: number;
  cr2: number;
  /** The royal seal: primes p and q, the sealing and unsealing numbers, and a message. */
  sp: number;
  sq: number;
  se: number;
  sd: number;
  sm: number;
  /** The captured letter: a guessed factor of 323, and a guessed unsealing number. */
  kp: number;
  kd: number;
  /** The secret handshake: the public prime and base, and the two envoys' secrets. */
  hp: number;
  hg: number;
  ha: number;
  hb: number;
  /** The overheard handshake: a guessed secret. */
  ox: number;
}

/** No cipher quest is solved from the start. */
export const CIPHER_DEFAULT: CipherState = { tool: 'ladder', lb: 3, ln: 101, lk: 100, lops: '', cm1: 3, cm2: 4, cr1: 0, cr2: 0, sp: 5, sq: 11, se: 3, sd: 1, sm: 42, kp: 2, kd: 1, hp: 23, hg: 2, ha: 6, hb: 15, ox: 1 };

const int = (x: unknown, lo: number, hi: number, dflt: number) => (typeof x === 'number' && Number.isInteger(x) && x >= lo && x <= hi ? x : dflt);

/** Repair a cipher state read from storage, field by field. */
export function sanitizeCipher(raw: Partial<CipherState>): CipherState {
  const d = CIPHER_DEFAULT;
  const tool: Tool = raw.tool === 'crt' || raw.tool === 'seal' || raw.tool === 'crack' || raw.tool === 'dh' || raw.tool === 'spy' ? raw.tool : 'ladder';
  const lk = int(raw.lk, 1, 2000, d.lk);
  const lops = typeof raw.lops === 'string' && /^[SM]*$/.test(raw.lops) && Math.max(...ladderExponents(raw.lops)) <= lk ? raw.lops : '';
  const cm1 = int(raw.cm1, 2, 12, d.cm1);
  const cm2 = int(raw.cm2, 2, 12, d.cm2);
  const sp = SEAL_PRIMES.includes(raw.sp as number) ? (raw.sp as number) : d.sp;
  const sq = SEAL_PRIMES.includes(raw.sq as number) ? (raw.sq as number) : d.sq;
  const hp = HANDSHAKE_PRIMES.includes(raw.hp as number) ? (raw.hp as number) : d.hp;
  return {
    tool,
    lb: int(raw.lb, 2, 999, d.lb),
    ln: int(raw.ln, 2, 1000, d.ln),
    lk,
    lops,
    cm1,
    cm2,
    cr1: int(raw.cr1, 0, cm1 - 1, 0),
    cr2: int(raw.cr2, 0, cm2 - 1, 0),
    sp,
    sq,
    se: int(raw.se, 1, 9999, d.se),
    sd: int(raw.sd, 0, 99999, d.sd),
    sm: int(raw.sm, 0, sp * sq - 1, Math.min(d.sm, sp * sq - 1)),
    kp: int(raw.kp, 1, CAPTURED.n, d.kp),
    kd: int(raw.kd, 0, 99999, d.kd),
    hp,
    hg: int(raw.hg, 2, hp - 1, Math.min(d.hg, hp - 1)),
    ha: int(raw.ha, 1, hp - 2, Math.min(d.ha, hp - 2)),
    hb: int(raw.hb, 1, hp - 2, Math.min(d.hb, hp - 2)),
    ox: int(raw.ox, 1, OVERHEARD.p - 1, d.ox),
  };
}

const isFactor = (p: number) => p > 1 && p < CAPTURED.n && CAPTURED.n % p === 0;

/** What the quests see of the bench. */
export function cipherView(c: CipherState): CipherView {
  switch (c.tool) {
    case 'ladder': {
      const es = ladderExponents(c.lops);
      const e = es[es.length - 1];
      return { tool: 'ladder', base: c.lb, mod: c.ln, target: c.lk, e, steps: c.lops.length, value: powMod(c.lb, e, c.ln) };
    }
    case 'crt': {
      const xs = crtSolutions(c.cm1, c.cm2, c.cr1, c.cr2);
      return { tool: 'crt', m1: c.cm1, m2: c.cm2, r1: c.cr1, r2: c.cr2, x: xs.length ? xs[0] : null };
    }
    case 'seal': {
      const n = c.sp * c.sq;
      return { tool: 'seal', p: c.sp, q: c.sq, e: c.se, d: c.sd, n, roundTrips: roundTrips(n, c.se, c.sd) };
    }
    case 'crack':
      return { tool: 'crack', factored: isFactor(c.kp), cracked: isFactor(c.kp) && unsealCaptured(c.kd) === CAPTURED_TEXT };
    case 'dh':
      return { tool: 'dh', p: c.hp, g: c.hg, a: c.ha, b: c.hb, order: multOrder(c.hg, c.hp) ?? 0, key: powMod(c.hg, c.ha * c.hb, c.hp) };
    case 'spy':
      return { tool: 'spy', found: overheardKey(c.ox) !== null };
  }
}

const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
const sup = (k: number) => String(k).replace(/\d/g, (d) => SUP[Number(d)]);

export function NumIn({ label, value, min, max, onChange, width }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void; width?: number }) {
  return (
    <label className="num-in">
      {label}
      <input
        type="number"
        inputMode="numeric"
        value={value}
        min={min}
        max={max}
        style={width ? { width } : undefined}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (e.target.value !== '' && Number.isInteger(n)) onChange(Math.min(max, Math.max(min, n)));
        }}
      />
    </label>
  );
}

const TOOLS: { id: Tool; name: string }[] = [
  { id: 'ladder', name: 'Power ladder' },
  { id: 'crt', name: 'Two clocks' },
  { id: 'seal', name: 'Royal seal' },
  { id: 'crack', name: 'Captured letter' },
  { id: 'dh', name: 'Secret handshake' },
  { id: 'spy', name: 'Overheard handshake' },
];

/* ------------------------------------------------------------------ */
/* The bench                                                            */
/* ------------------------------------------------------------------ */

export function CipherControls({ c, set }: { c: CipherState; set: (p: Partial<CipherState>) => void }) {
  return (
    <span className="segmented" role="radiogroup" aria-label="Which tool">
      {TOOLS.map((t) => (
        <button key={t.id} role="radio" aria-checked={c.tool === t.id} className={`chip ${c.tool === t.id ? 'on' : ''}`} onClick={() => set({ tool: t.id })}>
          {t.name}
        </button>
      ))}
    </span>
  );
}

export function CipherBench({ c, set }: { c: CipherState; set: (p: Partial<CipherState>) => void }) {
  return (
    <div className="lab-bench cipher-bench">
      {c.tool === 'ladder' ? (
        <Ladder c={c} set={set} />
      ) : c.tool === 'crt' ? (
        <Clocks c={c} set={set} />
      ) : c.tool === 'seal' ? (
        <Seal c={c} set={set} />
      ) : c.tool === 'crack' ? (
        <Crack c={c} set={set} />
      ) : c.tool === 'dh' ? (
        <Handshake c={c} set={set} />
      ) : (
        <Overheard c={c} set={set} />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The power ladder                                                     */
/* ------------------------------------------------------------------ */

function Ladder({ c, set }: { c: CipherState; set: (p: Partial<CipherState>) => void }) {
  const es = ladderExponents(c.lops);
  const e = es[es.length - 1];
  const v = powMod(c.lb, e, c.ln);
  const done = e === c.lk;
  const best = fewestSteps(c.lk);
  const bits = c.lk.toString(2);
  const liar = done && c.lk === c.ln - 1 && isFermatLiar(c.lb, c.ln);
  const fermat = done && c.lk === c.ln - 1 && isPrime(c.ln) && gcd(c.lb, c.ln) === 1;

  return (
    <div className="lab-split">
      <div>
        <div className="cipher-row">
          <NumIn label="base b" value={c.lb} min={2} max={999} onChange={(lb) => set({ lb, lops: '' })} />
          <NumIn label="clock n" value={c.ln} min={2} max={1000} onChange={(ln) => set({ ln, lops: '' })} />
          <NumIn label="target k" value={c.lk} min={1} max={2000} onChange={(lk) => set({ lk, lops: '' })} />
        </div>
        <p className="perm-big ladder-now">
          {c.lb}
          {sup(e)} = <b>{v}</b> <span className="muted">on a clock of {c.ln}</span>
        </p>
        <div className="cipher-row">
          <button className="btn small" disabled={e * 2 > c.lk} onClick={() => set({ lops: c.lops + 'S' })}>
            Square: {e} → {e * 2}
          </button>
          <button className="btn small" disabled={e + 1 > c.lk} onClick={() => set({ lops: c.lops + 'M' })}>
            Multiply by {c.lb}: {e} → {e + 1}
          </button>
          <button className="btn small ghost" disabled={!c.lops} onClick={() => set({ lops: c.lops.slice(0, -1) })}>
            Undo
          </button>
          <button className="btn small ghost" disabled={!c.lops} onClick={() => set({ lops: '' })}>
            Start over
          </button>
        </div>
        <ol className="ladder-trail" aria-label="The steps so far">
          {es.map((x, i) => (
            <li key={i} className={x === c.lk ? 'goal' : undefined}>
              <span className="muted">{i === 0 ? 'start' : c.lops[i - 1] === 'S' ? 'square' : `× ${c.lb}`}</span>
              <b>
                {c.lb}
                {sup(x)}
              </b>{' '}
              = {powMod(c.lb, x, c.ln)}
            </li>
          ))}
        </ol>
      </div>

      <aside className="lab-facts">
        <h3 className="perm-big">
          Steps: {c.lops.length}
          {done && <span className="muted"> · fewest: {best}</span>}
        </h3>
        <p className={`verdict ${done ? (c.lops.length <= best ? 'yes' : 'no') : ''}`}>
          {done ? (c.lops.length <= best ? `You reached ${c.lb}${sup(c.lk)} in the fewest steps possible.` : `You reached ${c.lb}${sup(c.lk)}. It can be done in ${best} steps.`) : `Climb to the exponent ${c.lk}.`}
        </p>
        <h4>Read k in binary</h4>
        <p>
          {c.lk} = <b className="bits">{bits}</b>₂. After the first 1, <b>square</b> for every digit, and also <b>multiply</b> for every 1. That is {bits.length - 1} squarings and {bits.split('1').length - 2} multiplications: {best} steps,
          where multiplying {c.lk - 1} times would take {c.lk - 1}.
        </p>
        {fermat && (
          <p className="verdict yes">
            {c.ln} is prime, and {c.lb}
            {sup(c.lk)} = 1: Fermat’s little theorem.
          </p>
        )}
        {liar && (
          <p className="verdict yes">
            A lying witness! {c.ln} is not prime, yet {c.lb}
            {sup(c.lk)} = 1. Fermat’s test is fooled.
          </p>
        )}
        {done && !fermat && !liar && c.lk === c.ln - 1 && !isPrime(c.ln) && v !== 1 && (
          <p className="verdict no">
            {c.lb}
            {sup(c.lk)} ≠ 1, so Fermat’s test proves {c.ln} is not prime, without finding a factor.
          </p>
        )}
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Two clocks                                                           */
/* ------------------------------------------------------------------ */

function Clocks({ c, set }: { c: CipherState; set: (p: Partial<CipherState>) => void }) {
  const { cm1: m1, cm2: m2, cr1: r1, cr2: r2 } = c;
  const N = m1 * m2;
  const g = gcd(m1, m2);
  const xs = crtSolutions(m1, m2, r1, r2);
  const cell = (i: number, j: number) => crtSolutions(m1, m2, i, j);

  return (
    <div className="lab-split">
      <div>
        <div className="cipher-row">
          <NumIn label="first clock" value={m1} min={2} max={12} onChange={(cm1) => set({ cm1, cr1: Math.min(r1, cm1 - 1) })} />
          <NumIn label="second clock" value={m2} min={2} max={12} onChange={(cm2) => set({ cm2, cr2: Math.min(r2, cm2 - 1) })} />
        </div>
        <div className="cayley-wrap">
          <table className={`cayley ring-table ${m2 > 9 ? 'big' : ''}`} aria-label={`Each number below ${N}, placed by its reading on a clock of ${m1} (row) and a clock of ${m2} (column)`}>
            <thead>
              <tr>
                <th scope="col" className="corner">
                  ↓{m1} →{m2}
                </th>
                {Array.from({ length: m2 }, (_, j) => (
                  <th key={j} scope="col" className={j === r2 ? 'pick' : undefined}>
                    {j}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: m1 }, (_, i) => (
                <tr key={i}>
                  <th scope="row" className={i === r1 ? 'pick' : undefined}>
                    {i}
                  </th>
                  {Array.from({ length: m2 }, (_, j) => {
                    const here = cell(i, j);
                    const on = i === r1 && j === r2;
                    return (
                      <td key={j} className={`crt-cell ${here.length ? '' : 'empty'} ${on ? 'row-pick one' : ''}`}>
                        <button onClick={() => set({ cr1: i, cr2: j })} aria-pressed={on} aria-label={`Reads ${i} and ${j}: ${here.length ? here.join(' and ') : 'no number'}`}>
                          {here.length ? here.join(',') : '–'}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted wheel-cap">Each number from 0 to {N - 1} sits where its two readings meet. Press a cell to pick a pair of readings.</p>
      </div>

      <aside className="lab-facts">
        <h3 className="perm-big">
          x ≡ {r1} (mod {m1}), x ≡ {r2} (mod {m2})
        </h3>
        <p className={`verdict ${xs.length ? 'yes' : 'no'}`}>
          {xs.length === 1 ? `x = ${xs[0]}, and then every ${N} after it.` : xs.length ? `x = ${xs.join(' or ')}: ${xs.length} answers below ${N}.` : `No number reads ${r1} and ${r2} at once.`}
        </p>
        <h4>Why</h4>
        {g === 1 ? (
          <p>
            {m1} and {m2} share no factor, so every pair of readings is met by exactly one number below {N}. Counting on a clock of {N} is the same as counting on both clocks side by side: ℤ<sub>{N}</sub> is ℤ<sub>{m1}</sub> × ℤ
            <sub>{m2}</sub>.
          </p>
        ) : (
          <p>
            {m1} and {m2} share the factor {g}. Both readings of a number leave the same remainder on a clock of {g}, so only pairs with {r1} and {r2} alike mod {g} are met:{' '}
            {r1 % g === r2 % g ? 'yours are' : `yours, ${r1 % g} and ${r2 % g}, are not`}. Only {N / g} of the {N} cells are full.
          </p>
        )}
        <h4>In ciphers</h4>
        <p className="muted">RSA works with n = p × q. Splitting a calculation into one clock of p and one of q, then rejoining it, makes unsealing about four times faster.</p>
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The royal seal                                                       */
/* ------------------------------------------------------------------ */

function PrimePick({ label, value, onChange }: { label: string; value: number; onChange: (p: number) => void }) {
  return (
    <label className="num-in">
      {label}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {SEAL_PRIMES.map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </select>
    </label>
  );
}

function Seal({ c, set }: { c: CipherState; set: (p: Partial<CipherState>) => void }) {
  const n = c.sp * c.sq;
  const phi = totient(n);
  const g = gcd(c.se, phi);
  const ed = mod(c.se * c.sd, phi);
  const sealed = powMod(c.sm, c.se, n);
  const back = powMod(sealed, c.sd, n);
  const trips = roundTrips(n, c.se, c.sd);
  const tries = Array.from({ length: Math.min(c.se, 12) }, (_, i) => (i + 1) * phi + 1);
  const setPrimes = (p: Partial<CipherState>) => {
    const sp = p.sp ?? c.sp;
    const sq = p.sq ?? c.sq;
    set({ ...p, sm: Math.min(c.sm, sp * sq - 1) });
  };

  return (
    <div className="lab-split">
      <div>
        <div className="cipher-row">
          <PrimePick label="prime p" value={c.sp} onChange={(sp) => setPrimes({ sp })} />
          <PrimePick label="prime q" value={c.sq} onChange={(sq) => setPrimes({ sq })} />
          <span className="cipher-eq">
            n = {c.sp} × {c.sq} = <b>{n}</b>
          </span>
        </div>
        <div className="cipher-row">
          <NumIn label="seal with e" value={c.se} min={1} max={9999} onChange={(se) => set({ se })} />
          <NumIn label="unseal with d" value={c.sd} min={0} max={99999} onChange={(sd) => set({ sd })} width={84} />
        </div>
        <ol className="seal-steps">
          <li>
            The public key is <b>n = {n}</b> and <b>e = {c.se}</b>: anyone may seal with it.
          </li>
          <li>
            <NumIn label="A message m =" value={c.sm} min={0} max={n - 1} onChange={(sm) => set({ sm })} /> seals to m<sup>e</sup> = {c.sm}
            {sup(c.se)} → <b>{sealed}</b> on a clock of {n}.
          </li>
          <li>
            Unsealing with d: {sealed}
            {sup(c.sd)} → <b>{back}</b>. {back === c.sm ? 'The message is back.' : 'That is not the message.'}
          </li>
        </ol>
        <p className={`verdict ${trips === n ? 'yes' : 'no'}`}>
          {trips} of the {n} messages come back when sealed and unsealed.
        </p>
      </div>

      <aside className="lab-facts">
        <h3 className="perm-big">φ(n) = {c.sp === c.sq ? `${phi}` : `(${c.sp} − 1)(${c.sq} − 1) = ${phi}`}</h3>
        <ul className="seal-checks">
          <li className={c.sp !== c.sq ? 'ok' : 'bad'}>{c.sp !== c.sq ? 'p and q are different primes.' : 'p and q are the same: choose two different primes.'}</li>
          <li className={c.se > 1 && g === 1 ? 'ok' : 'bad'}>
            {c.se <= 1 ? 'e = 1 seals nothing: every message stays as it is.' : g === 1 ? `e = ${c.se} shares no factor with ${phi}.` : `e = ${c.se} shares the factor ${g} with ${phi}: it has no inverse there.`}
          </li>
          <li className={ed === 1 ? 'ok' : 'bad'}>
            e × d = {c.se * c.sd} leaves <b>{ed}</b> on a clock of {phi}
            {ed === 1 ? ': d undoes e.' : ', not 1.'}
          </li>
        </ul>
        {g === 1 && c.se > 1 && (
          <>
            <h4>Finding d</h4>
            <p>
              d × {c.se} must be one more than a multiple of {phi}. Look for one that {c.se} divides:
            </p>
            <p className="seal-tries">
              {tries.map((t) => (
                <span key={t} className={t % c.se === 0 ? 'hit' : undefined}>
                  {t}
                  {t % c.se === 0 ? ` = ${c.se} × ${t / c.se}` : ''}
                </span>
              ))}
            </p>
          </>
        )}
        <h4>Why it works</h4>
        <p className="muted">
          Euler’s theorem: m<sup>φ(n)</sup> = 1 for every m sharing no factor with n. So m<sup>e·d</sup> = m<sup>1 + k·φ(n)</sup> = m. The secret is d, and finding d needs φ(n), which needs the factors of n.
        </p>
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The captured letter                                                  */
/* ------------------------------------------------------------------ */

function Crack({ c, set }: { c: CipherState; set: (p: Partial<CipherState>) => void }) {
  const { n, e } = CAPTURED;
  const factored = isFactor(c.kp);
  const q = factored ? n / c.kp : null;
  const phi = q ? (c.kp - 1) * (q - 1) : null;
  const text = unsealCaptured(c.kd);
  const cracked = factored && text === CAPTURED_TEXT;

  return (
    <div className="lab-split">
      <div>
        <p className="story">
          A scout has seized a letter of the Chaos, sealed with the public key n = {n}, e = {e}. Each letter of it was a number, A = 1 to Z = 26, with 27 for a space.
        </p>
        <p className="seal-tries cipher-text" aria-label="The sealed letter">
          {CAPTURED_CIPHER.map((x, i) => (
            <span key={i}>{x}</span>
          ))}
        </p>
        <div className="cipher-row">
          <NumIn label={`a factor of ${n}:`} value={c.kp} min={1} max={n} onChange={(kp) => set({ kp })} />
          <span className="cipher-eq">{factored ? `${n} = ${c.kp} × ${q}` : `${n} ÷ ${c.kp} = ${(n / c.kp).toFixed(2)}`}</span>
        </div>
        <div className="cipher-row">
          <NumIn label="unseal with d" value={c.kd} min={0} max={99999} onChange={(kd) => set({ kd })} width={84} />
        </div>
        <p className={`perm-big unsealed ${cracked ? 'cracked' : ''}`} aria-live="polite">
          {text}
        </p>
      </div>

      <aside className="lab-facts">
        <h3 className="perm-big">{cracked ? 'The seal is broken' : factored ? 'Factored' : 'Sealed'}</h3>
        <ul className="seal-checks">
          <li className={factored ? 'ok' : 'bad'}>{factored ? `${n} = ${c.kp} × ${q}: both prime.` : `Find a factor: try the primes up to √${n} ≈ ${Math.floor(Math.sqrt(n))}.`}</li>
          <li className={phi ? 'ok' : 'bad'}>{phi ? `φ(n) = (${c.kp} − 1)(${q} − 1) = ${phi}.` : 'φ(n) needs the factors.'}</li>
          <li className={phi && mod(e * c.kd, phi) === 1 ? 'ok' : 'bad'}>
            {phi ? `${e} × ${c.kd} = ${e * c.kd} leaves ${mod(e * c.kd, phi)} on a clock of ${phi}${mod(e * c.kd, phi) === 1 ? ': the right d.' : '.'}` : 'Then d is the inverse of 5 on a clock of φ(n).'}
          </li>
        </ul>
        <h4>The lesson</h4>
        <p className="muted">
          Anyone could read this letter once {n} was factored. Real seals use primes hundreds of digits long: multiplying them takes a moment, but no one knows how to factor their product in a lifetime. Multiplying is easy; undoing it is
          hard.
        </p>
        {cracked && <p className="verdict yes">The Chaos was wrong to trust a small key.</p>}
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The secret handshake                                                 */
/* ------------------------------------------------------------------ */

function Handshake({ c, set }: { c: CipherState; set: (p: Partial<CipherState>) => void }) {
  const { hp: p, hg: g, ha: a, hb: b } = c;
  const A = powMod(g, a, p);
  const B = powMod(g, b, p);
  const keyA = powMod(B, a, p);
  const keyB = powMod(A, b, p);
  const ord = multOrder(g, p) ?? 0;
  const gen = ord === p - 1;
  const setP = (hp: number) => set({ hp, hg: Math.min(g, hp - 1), ha: Math.min(a, hp - 2), hb: Math.min(b, hp - 2) });

  return (
    <div className="lab-split">
      <div>
        <p className="story">Two envoys of the Crown must agree on a secret key, but every word they say carries across the square, where the Chaos is listening.</p>
        <div className="cipher-row">
          <label className="num-in">
            clock p
            <select value={p} onChange={(e) => setP(Number(e.target.value))}>
              {HANDSHAKE_PRIMES.map((q) => (
                <option key={q} value={q}>
                  {q}
                </option>
              ))}
            </select>
          </label>
          <NumIn label="base g" value={g} min={2} max={p - 1} onChange={(hg) => set({ hg })} />
          <span className="muted">Both are shouted aloud.</span>
        </div>
        <div className="envoy-cards">
          <section className="envoy-card">
            <h4>The first envoy</h4>
            <NumIn label="secret a" value={a} min={1} max={p - 2} onChange={(ha) => set({ ha })} />
            <p>
              shouts g<sup>a</sup> = {g}
              {sup(a)} = <b>{A}</b>
            </p>
            <p>
              hears {B}, and raises it to a: {B}
              {sup(a)} = <b className="key">{keyA}</b>
            </p>
          </section>
          <section className="envoy-card">
            <h4>The second envoy</h4>
            <NumIn label="secret b" value={b} min={1} max={p - 2} onChange={(hb) => set({ hb })} />
            <p>
              shouts g<sup>b</sup> = {g}
              {sup(b)} = <b>{B}</b>
            </p>
            <p>
              hears {A}, and raises it to b: {A}
              {sup(b)} = <b className="key">{keyB}</b>
            </p>
          </section>
        </div>
        <p className="verdict yes">
          Both envoys hold the key {keyA}, and it never crossed the square. The Chaos heard only p = {p}, g = {g}, {A} and {B}.
        </p>
      </div>

      <aside className="lab-facts">
        <h3 className="perm-big">The key: {keyA}</h3>
        <h4>Why both agree</h4>
        <p>
          The first envoy computes (g<sup>b</sup>)<sup>a</sup>, the second (g<sup>a</sup>)<sup>b</sup>. Both are g<sup>ab</sup> = {g}
          {sup(a * b)} = {keyA}.
        </p>
        <h4>How many keys?</h4>
        <p className={`verdict ${gen ? 'yes' : 'no'}`}>
          {gen
            ? `g = ${g} is a generator: its powers reach all ${p - 1} non-zero values, so the key could be any of them.`
            : `g = ${g} has order ${ord}: its powers reach only ${ord} of the ${p - 1} non-zero values, so the Chaos has only ${ord} keys to try.`}
        </p>
        <h4>Why the Chaos is stuck</h4>
        <p className="muted">
          To learn the key, the Chaos must find a from g<sup>a</sup>: the discrete logarithm. On a clock of {p} it can simply try every power. On a clock hundreds of digits long, no one knows a way that ends in a lifetime. This is the
          Diffie–Hellman key exchange, which opens most secure connections on the internet.
        </p>
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The overheard handshake                                              */
/* ------------------------------------------------------------------ */

function Overheard({ c, set }: { c: CipherState; set: (p: Partial<CipherState>) => void }) {
  const { p, g, A, B } = OVERHEARD;
  const x = c.ox;
  const gx = powMod(g, x, p);
  const key = overheardKey(x);
  const which = gx === A ? 'first' : gx === B ? 'second' : null;

  return (
    <div className="lab-split">
      <div>
        <p className="story">
          Your scouts overheard two envoys of the Chaos make a handshake in the open: p = {p}, g = {g}. The first shouted <b>{A}</b>, the second <b>{B}</b>. Then they sent a message with every letter moved along the alphabet by their key.
        </p>
        <p className="perm-big unsealed">{key !== null ? shiftText(OVERHEARD_CIPHER, -key) : OVERHEARD_CIPHER}</p>
        <div className="cipher-row">
          <NumIn label="guess a secret x" value={x} min={1} max={p - 1} onChange={(ox) => set({ ox })} />
          <span className="cipher-eq">
            {g}
            {sup(x)} = <b>{gx}</b>
          </span>
        </div>
        <p className="muted">
          Every power of {g} on a clock of {p}. Press one to try it as the secret.
        </p>
        <div className="power-grid" role="group" aria-label={`The powers of ${g} on a clock of ${p}`}>
          {Array.from({ length: p - 1 }, (_, i) => i + 1).map((k) => (
            <button key={k} className={k === x ? 'on' : undefined} aria-pressed={k === x} onClick={() => set({ ox: k })} aria-label={`${g} to the ${k}: ${powMod(g, k, p)}`}>
              <small>{k}</small>
              {powMod(g, k, p)}
            </button>
          ))}
        </div>
      </div>

      <aside className="lab-facts">
        <h3 className="perm-big">{key !== null ? 'The handshake is broken' : 'Listening'}</h3>
        <ul className="seal-checks">
          <li className={which ? 'ok' : 'bad'}>{which ? `${g}${sup(x)} = ${gx}: x = ${x} is the ${which} envoy’s secret.` : `${g}${sup(x)} = ${gx}, not ${A} or ${B}.`}</li>
          <li className={key !== null ? 'ok' : 'bad'}>{key !== null ? `The key is ${which === 'first' ? B : A}${sup(x)} = ${key}.` : 'With a secret, the key follows: raise the other envoy’s number to it.'}</li>
          <li className={key !== null ? 'ok' : 'bad'}>{key !== null ? `${key} = ${Math.floor(key / 26)} × 26 + ${key % 26}: each letter was moved ${key % 26} places.` : 'Then move every letter back by the key.'}</li>
        </ul>
        <h4>The lesson</h4>
        <p className="muted">Here every power fits on one page, so the discrete logarithm is found by looking. Real handshakes use clocks so large that listing their powers would outlast the stars. Small keys, again, are no keys at all.</p>
        {key !== null && shiftText(OVERHEARD_CIPHER, -key) === OVERHEARD_TEXT && <p className="verdict yes">The Chaos’s message is read. Send riders to the gate.</p>}
      </aside>
    </div>
  );
}
