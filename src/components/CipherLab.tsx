import { useEffect, useState } from 'react';
import { QUESTS } from '../game/quests';
import { useGame } from '../game/store';
import { CIPHER_DEFAULT, CipherBench, CipherControls, cipherView, sanitizeCipher, type CipherState } from './CipherBench';

const KEY = 'discreta.cipherlab.v1';
/** The cipher bench used to stand in the Ring Lab: carry over what a player left on it there. */
const OLD_KEY = 'discreta.ringlab.v1';

function load(): CipherState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return sanitizeCipher(JSON.parse(raw));
    const old = localStorage.getItem(OLD_KEY);
    return old ? sanitizeCipher(JSON.parse(old).cipher ?? {}) : CIPHER_DEFAULT;
  } catch {
    return CIPHER_DEFAULT;
  }
}

/** The Cipher Lab: the power ladder, two clocks, the RSA seal and the secret handshake. */
export function CipherLab() {
  const { state: game, dispatch } = useGame();
  const [c, setC] = useState<CipherState>(load);
  const set = (p: Partial<CipherState>) => setC((cur) => ({ ...cur, ...p }));
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(c)), [c]);

  // Lab quests complete themselves as soon as the bench qualifies.
  const view = cipherView(c);
  useEffect(() => {
    for (const q of QUESTS) {
      if (!q.cipherCheck || game.quests.includes(q.id)) continue;
      if (q.cipherCheck(view)) dispatch({ type: 'completeQuest', id: q.id });
    }
  });

  return (
    <div className="group-lab ring-lab">
      <div className="lab-controls">
        <CipherControls c={c} set={set} />
      </div>
      <CipherBench c={c} set={set} />
    </div>
  );
}
