import { evalAt, type Poly } from './poly';

/* ------------------------------------------------------------------ */
/* Reed–Solomon: a message of k numbers in 𝔽ₚ, sent as n values          */
/* ------------------------------------------------------------------ */

/** The strips sent: f(0), f(1), …, f(n − 1), where f's coefficients are the message, constant first. */
export const rsEncode = (msg: number[], n: number, p: number) => Array.from({ length: n }, (_, x) => evalAt(msg as Poly, x, p));

export interface RsDecoded {
  /** The message that agrees with the most surviving strips (the first found, on a tie). */
  msg: number[];
  /** How many surviving strips it agrees with. */
  agree: number;
  /** How many messages agree with that many strips. More than 1: the strips cannot tell them apart. */
  ties: number;
}

/** Nearest-codeword decoding by trying every message: fine for p ≤ 13 and k ≤ 4. Torn strips are null. */
export function rsDecode(received: (number | null)[], k: number, p: number): RsDecoded {
  let best: RsDecoded = { msg: Array(k).fill(0), agree: -1, ties: 0 };
  const msg = Array(k).fill(0);
  const total = p ** k;
  for (let m = 0; m < total; m++) {
    let r = m;
    for (let i = 0; i < k; i++) {
      msg[i] = r % p;
      r = Math.floor(r / p);
    }
    let agree = 0;
    received.forEach((y, x) => {
      if (y !== null && evalAt(msg, x, p) === y) agree++;
    });
    if (agree > best.agree) best = { msg: [...msg], agree, ties: 1 };
    else if (agree === best.agree) best.ties++;
  }
  return best;
}
