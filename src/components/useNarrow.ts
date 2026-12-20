import { useEffect, useState } from 'react';

const QUERY = '(max-width: 560px)';

/** Below this width a challenge stacks its panel under the board instead of beside it. */
export const STACKED = '(max-width: 900px)';

/** True on phone-width screens (or whatever `query` names), where boards are cropped to the part that holds the villages. */
export function useNarrow(query = QUERY) {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return narrow;
}
