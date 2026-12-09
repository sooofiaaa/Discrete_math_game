import { describe, expect, it } from 'vitest';
import { applyAugmentingPath, hallViolator, neighbourhood } from '../math/graph';
import { CROWDED, FAIRS, GREEDY, PREDICTED, RESCUE, graphOf, mostHoused } from '../levels/Level5Guilds';
import { LEVELS, coreLevels } from './content';
import { initialState, isLevelUnlocked, isRegionUnlocked, reduce, regionDone, regionProgress } from './state';

describe('The Guild Fair', () => {
  it('houses everyone at the first and third fairs, and all but one at the second', () => {
    expect(FAIRS.map(mostHoused)).toEqual([5, 5, 6]);
    expect(PREDICTED).toBe(5);
    for (const f of FAIRS) for (const g of f.guilds) for (const s of f.accepts[g]) expect(f.shops).toContain(s);
  });
  it('crowds four guilds of the second fair into three workshops, though each accepts two', () => {
    const f = FAIRS[1];
    for (const g of f.guilds) expect(f.accepts[g]).toHaveLength(2);
    expect(CROWDED.sort()).toEqual(['B', 'D', 'T', 'W']);
    expect(neighbourhood(graphOf(f), CROWDED).sort()).toEqual(['l', 'm', 'w']);
    // No smaller group is crowded, so the player must find all four.
    const g = graphOf(f);
    for (let mask = 1; mask < 1 << f.guilds.length; mask++) {
      const s = f.guilds.filter((_, i) => mask & (1 << i));
      if (neighbourhood(g, s).length < s.length) expect(s.length).toBeGreaterThanOrEqual(4);
    }
    expect(hallViolator(graphOf(FAIRS[0]), FAIRS[0].guilds)).toBeNull();
    expect(hallViolator(graphOf(FAIRS[2]), FAIRS[2].guilds)).toBeNull();
  });
  it('rescues the greedy start with the swap chain the Discovery describes', () => {
    expect(RESCUE).toEqual(['T', 'l', 'W', 'f', 'S', 'm']);
    expect(applyAugmentingPath(GREEDY, RESCUE)).toEqual({ S: 'm', W: 'f', B: 'o', M: 'q', T: 'l' });
  });
});

describe('optional challenges', () => {
  it('do not hold back their region', () => {
    const optional = LEVELS.filter((l) => l.optional);
    expect(optional.map((l) => l.id)).toEqual(['g5-guilds']);
    let s = initialState();
    for (const l of coreLevels('graphoria'))
      s = reduce(s, { type: 'completeLevel', result: { level: l.id, hintsUsed: 0, revealed: false, predictionCorrect: false, examCorrect: null, bonuses: [] }, rewards: [] }).state;
    expect(regionDone(s, 'graphoria')).toBe(true);
    expect(regionProgress(s, 'graphoria')).toBe(1);
    expect(s.buildings.castle).toBe(1);
    expect(isRegionUnlocked(s, 'symmetria')).toBe(true);
    expect(isLevelUnlocked(s, 'g5-guilds')).toBe(true);
    s = reduce(s, { type: 'completeLevel', result: { level: 'g5-guilds', hintsUsed: 0, revealed: false, predictionCorrect: false, examCorrect: null, bonuses: [] }, rewards: [] }).state;
    expect(s.buildings['guild-hall']).toBe(1);
    expect(regionProgress(s, 'graphoria')).toBe(1);
  });
});
