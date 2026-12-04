import { describe, expect, it } from 'vitest';
import { computeRewards, initialState, isLevelUnlocked, reduce, type LevelResult } from './state';
import { levelFromXp, xpForLevel } from './content';

const result = (over: Partial<LevelResult> = {}): LevelResult => ({
  level: 'g1-connect',
  hintsUsed: 0,
  revealed: false,
  predictionCorrect: true,
  examCorrect: true,
  bonuses: [],
  signature: 'a-b|b-c|c-d|d-e',
  ...over,
});

describe('progression', () => {
  it('xp curve is monotone and levelFromXp inverts it', () => {
    for (let l = 1; l < 10; l++) {
      expect(xpForLevel(l + 1)).toBeGreaterThan(xpForLevel(l));
      expect(levelFromXp(xpForLevel(l)).level).toBe(l);
    }
  });

  it('first completion pays out and restores the building', () => {
    const s0 = initialState();
    const r = result();
    const lines = computeRewards(s0, r);
    const { state } = reduce(s0, { type: 'completeLevel', result: r, rewards: lines });
    expect(state.levels['g1-connect']).toBeDefined();
    expect(state.buildings['village-halls']).toBe(1);
    expect(state.gold).toBeGreaterThan(s0.gold);
    expect(state.quests).toContain('main-connect');
    expect(state.achievements).toContain('first-road');
    expect(isLevelUnlocked(state, 'g2-euler')).toBe(true);
    expect(isLevelUnlocked(state, 'g3-hamilton')).toBe(false);
  });

  it('replays only reward genuinely new discoveries', () => {
    let s = initialState();
    s = reduce(s, { type: 'completeLevel', result: result(), rewards: computeRewards(s, result()) }).state;
    const same = computeRewards(s, result());
    expect(same.map((l) => l.label)).toEqual(['Practice run']);
    const alt = computeRewards(s, result({ signature: 'a-b|a-c|a-d|a-e' }));
    expect(alt.some((l) => l.label.includes('Alternative'))).toBe(true);
  });

  it('upgrades cost gold and require a restored building', () => {
    let s = { ...initialState(), gold: 1000 };
    expect(reduce(s, { type: 'upgrade', id: 'post-house' }).state.gold).toBe(1000);
    s = { ...s, buildings: { ...s.buildings, 'post-house': 1 } };
    const after = reduce(s, { type: 'upgrade', id: 'post-house' }).state;
    expect(after.buildings['post-house']).toBe(2);
    expect(after.gold).toBe(950);
  });
});
