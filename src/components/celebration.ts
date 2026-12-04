import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { BuildingId, LevelId } from '../game/content';
import type { RewardLine } from '../game/state';

export type Counted = 'gold' | 'knowledge' | 'prosperity' | 'xp';

/** What a finished challenge hands back to the region map, which plays the reward moment. */
export interface Celebration {
  level: LevelId;
  title: string;
  building: BuildingId;
  firstTime: boolean;
  /** The region's capital (Castle Discreta, the Great Temple…) was restored by this completion. */
  castle: boolean;
  lines: RewardLine[];
  /** Resource values before the rewards were paid, so the HUD can count up when the coins land. */
  before: Record<Counted, number>;
}

/**
 * While `hold` is true the HUD keeps showing the `from` values (the rewards are
 * already saved), then counts up once the coins have landed.
 */
export const HudHoldContext = createContext<{ hold: boolean; from: Record<Counted, number> | null }>({ hold: false, from: null });

/** A number that counts towards `value`, and waits while the HUD is held. */
export function useCountedValue(value: number, key: Counted) {
  const { hold, from } = useContext(HudHoldContext);
  const [shown, setShown] = useState(hold && from ? from[key] : value);
  const shownRef = useRef(shown);
  shownRef.current = shown;
  useEffect(() => {
    if (hold) return;
    const start = shownRef.current;
    if (start === value) return;
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 900);
      const eased = 1 - Math.pow(1 - k, 3);
      setShown(Math.round(start + (value - start) * eased));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, hold]);
  return shown;
}
