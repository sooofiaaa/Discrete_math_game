import { describe, expect, it } from 'vitest';
import { applyAugmentingPath, hallViolator, makeGraph, matchingInfo, neighbourhood } from '../math/graph';
import { CROWDED, FAIRS, GREEDY, PREDICTED, RESCUE, graphOf, mostHoused } from '../levels/Level5Guilds';
import { LEVELS, coreLevels } from './content';
import { QUESTS } from './quests';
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

describe('matching quests in the Graph Lab', () => {
  const quest = (id: string) => QUESTS.find((q) => q.id === id)!.check!;
  const g = (vs: string, es: string) => makeGraph([...vs], es.split(' ').map((p) => [p[0], p[1]] as [string, string]));

  it('Pairs for Everyone wants a connected bipartite graph with a perfect matching', () => {
    expect(quest('disc-pairs')(g('abcdef', 'ab bc cd de ef'))).toBe(true);
    expect(quest('disc-pairs')(g('abcdef', 'ab cd ef'))).toBe(false); // not connected
    expect(quest('disc-pairs')(g('abcdef', 'ab ac ad ae af'))).toBe(false); // a star pairs only one
  });
  it('Choosy but Crowded is possible, as the hint describes', () => {
    // a, b, c share v and w; d and e reach x, y and z; d also reaches v to join everything up.
    const crowded = g('abcdevwxyz', 'av aw bv bw cv cw dx dy dz dv ex ey ez');
    expect(quest('disc-crowded')(crowded)).toBe(true);
    // The guild fair itself has one-choice workshops, so it does not qualify.
    expect(quest('disc-crowded')(graphOf(FAIRS[1]))).toBe(false);
    expect(quest('disc-crowded')(g('abcdef', 'ad ae bd bf ce cf'))).toBe(false); // a 6-cycle pairs off
  });
  it('The Matchmaker’s Promise: every 3-regular bipartite graph pairs off', () => {
    const k33 = g('abcxyz', 'ax ay az bx by bz cx cy cz');
    expect(quest('side-regular-match')(k33)).toBe(true);
    expect(matchingInfo(k33)!.perfect).toBe(true);
  });
});
