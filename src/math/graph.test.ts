import { describe, expect, it } from 'vitest';
import {
  applyAugmentingPath,
  augmentingPath,
  bipartition,
  bridges,
  components,
  degree,
  degreeSum,
  eulerInfo,
  findCycle,
  findEulerTrail,
  findHamiltonianPath,
  findImprovingSwap,
  hallViolator,
  hasCycle,
  isBipartite,
  isConnected,
  isEulerCircuit,
  isEulerTrail,
  isHamiltonianCycle,
  isHamiltonianPath,
  isSpanningTree,
  isStronglyConnected,
  isTree,
  kruskal,
  makeGraph,
  matchingInfo,
  maximumMatching,
  neighbourhood,
  shortestPath,
  traceTrail,
} from './graph';

const V5 = ['a', 'b', 'c', 'd', 'e'];

describe('degrees', () => {
  it('counts edge-ends and obeys the handshake lemma', () => {
    const g = makeGraph(V5, [['a', 'b'], ['a', 'c'], ['a', 'd'], ['d', 'e']]);
    expect(degree(g, 'a')).toBe(3);
    expect(degree(g, 'e')).toBe(1);
    expect(degreeSum(g)).toBe(2 * g.edges.length);
  });
  it('counts a loop twice', () => {
    const g = makeGraph(['a'], [['a', 'a']]);
    expect(degree(g, 'a')).toBe(2);
  });
});

describe('connectivity', () => {
  it('finds components', () => {
    const g = makeGraph(V5, [['a', 'b'], ['c', 'd']]);
    expect(components(g)).toHaveLength(3);
    expect(isConnected(g)).toBe(false);
  });
  it('empty-edge graph on one vertex is connected', () => {
    expect(isConnected(makeGraph(['x'], []))).toBe(true);
  });
  it('strong connectivity in directed graphs', () => {
    const cyc = makeGraph(['a', 'b', 'c'], [['a', 'b'], ['b', 'c'], ['c', 'a']], true);
    const line = makeGraph(['a', 'b', 'c'], [['a', 'b'], ['b', 'c']], true);
    expect(isStronglyConnected(cyc)).toBe(true);
    expect(isStronglyConnected(line)).toBe(false);
    expect(isConnected(line)).toBe(true); // weakly
  });
});

describe('trees and cycles', () => {
  it('a connected graph on n vertices with n-1 edges is a tree', () => {
    const path = makeGraph(V5, [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e']]);
    expect(isTree(path)).toBe(true);
    expect(hasCycle(path)).toBe(false);
    expect(bridges(path)).toHaveLength(4);
  });
  it('four edges are not enough if one closes a cycle', () => {
    const g = makeGraph(V5, [['a', 'b'], ['b', 'c'], ['c', 'a'], ['d', 'e']]);
    expect(isTree(g)).toBe(false);
    expect(isConnected(g)).toBe(false);
    expect(hasCycle(g)).toBe(true);
    const c = findCycle(g)!;
    expect(c[0]).toBe(c[c.length - 1]);
    expect(new Set(c.slice(0, -1))).toEqual(new Set(['a', 'b', 'c']));
  });
  it('detects parallel edges as a cycle', () => {
    const g = makeGraph(['a', 'b'], [['a', 'b'], ['a', 'b']]);
    expect(hasCycle(g)).toBe(true);
    expect(findCycle(g)).not.toBeNull();
  });
  it('directed cycle detection', () => {
    const dag = makeGraph(['a', 'b', 'c'], [['a', 'b'], ['a', 'c'], ['b', 'c']], true);
    expect(hasCycle(dag)).toBe(false);
    const cyc = makeGraph(['a', 'b', 'c'], [['a', 'b'], ['b', 'c'], ['c', 'a']], true);
    expect(findCycle(cyc)).toEqual(['a', 'b', 'c', 'a']);
  });
  it('bipartite check', () => {
    expect(isBipartite(makeGraph(['a', 'b', 'c', 'd'], [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'a']]))).toBe(true);
    expect(isBipartite(makeGraph(['a', 'b', 'c'], [['a', 'b'], ['b', 'c'], ['c', 'a']]))).toBe(false);
  });
});

describe('Euler', () => {
  // Level 2 network: odd vertices A and E.
  const g = makeGraph(
    ['A', 'T', 'B', 'C', 'D', 'E'],
    [['A', 'T'], ['A', 'B'], ['A', 'C'], ['T', 'C'], ['D', 'C'], ['D', 'E'], ['E', 'C'], ['B', 'E']],
  );
  it('classifies via odd degrees', () => {
    const info = eulerInfo(g);
    expect(info.odd.sort()).toEqual(['A', 'E']);
    expect(info.hasTrail).toBe(true);
    expect(info.hasCircuit).toBe(false);
  });
  it('Hierholzer finds a valid trail between the odd vertices', () => {
    const t = findEulerTrail(g)!;
    expect(isEulerTrail(g, t)).toBe(true);
    expect(['A', 'E']).toContain(t[0]);
    expect(['A', 'E']).toContain(t[t.length - 1]);
  });
  it('rejects re-used roads', () => {
    const r = traceTrail(g, ['A', 'T', 'A']);
    expect(r.error?.reason).toBe('road-used');
  });
  it('rejects non-roads', () => {
    expect(traceTrail(g, ['A', 'D']).error?.reason).toBe('no-road');
  });
  it('adding an edge between the odd vertices yields a circuit', () => {
    const g2 = makeGraph(g.vertices, [...g.edges.map((e) => [e.u, e.v] as [string, string]), ['A', 'E']]);
    expect(eulerInfo(g2).hasCircuit).toBe(true);
    const c = findEulerTrail(g2)!;
    expect(isEulerCircuit(g2, c)).toBe(true);
  });
});

describe('Hamilton', () => {
  const g = makeGraph(
    ['A', 'T', 'D', 'E', 'B', 'C'],
    [['A', 'T'], ['T', 'D'], ['D', 'E'], ['E', 'B'], ['B', 'A'], ['C', 'A'], ['C', 'D'], ['C', 'E'], ['C', 'T']],
  );
  it('validates paths and cycles', () => {
    expect(isHamiltonianPath(g, ['A', 'T', 'C', 'D', 'E', 'B'])).toBe(true);
    expect(isHamiltonianCycle(g, ['A', 'T', 'C', 'D', 'E', 'B', 'A'])).toBe(true);
    expect(isHamiltonianPath(g, ['A', 'T', 'D', 'E', 'B'])).toBe(false); // misses C
    expect(isHamiltonianPath(g, ['A', 'T', 'A', 'C', 'D', 'E'])).toBe(false); // repeats
  });
  it('search finds a cycle; graph is not Eulerian', () => {
    const c = findHamiltonianPath(g, { cycle: true })!;
    expect(isHamiltonianCycle(g, c)).toBe(true);
    expect(eulerInfo(g).hasTrail).toBe(false);
  });
  it('a star has no Hamiltonian path', () => {
    const star = makeGraph(['c', 'x', 'y', 'z'], [['c', 'x'], ['c', 'y'], ['c', 'z']]);
    expect(findHamiltonianPath(star)).toBeNull();
  });
});

describe('weighted graphs', () => {
  const g = makeGraph(
    ['A', 'T', 'B', 'C', 'D', 'E'],
    [
      ['A', 'T', 4], ['A', 'B', 6], ['A', 'C', 7], ['T', 'C', 3], ['T', 'D', 9],
      ['D', 'C', 2], ['D', 'E', 5], ['C', 'E', 8], ['B', 'C', 10], ['B', 'E', 11],
    ],
  );
  it('Kruskal builds a minimum spanning tree', () => {
    const { tree, weight } = kruskal(g);
    expect(weight).toBe(20);
    expect(tree).toHaveLength(5);
    expect(isSpanningTree(g, tree.map((e) => e.id))).toBe(true);
    expect(findImprovingSwap(g, tree.map((e) => e.id))).toBeNull();
  });
  it('suggests an improving swap for a non-minimal tree', () => {
    const ids = ['A-C', 'C-T', 'C-D', 'D-E', 'A-B'];
    expect(isSpanningTree(g, ids)).toBe(true);
    const swap = findImprovingSwap(g, ids)!;
    expect(swap.add.id).toBe('A-T');
    expect(swap.remove.id).toBe('A-C');
    expect(swap.saving).toBe(3);
  });
  it('Dijkstra', () => {
    const r = shortestPath(g, 'A', 'E')!;
    expect(r.distance).toBe(14); // A-T-C-D-E or A-C-D-E
  });
});

describe('bipartite matchings', () => {
  // Left: guilds A, B, C, D. Right: workshops w, x, y, z.
  const L = ['A', 'B', 'C', 'D'];
  const R = ['w', 'x', 'y', 'z'];
  const full = makeGraph([...L, ...R], [['A', 'w'], ['A', 'x'], ['B', 'x'], ['C', 'x'], ['C', 'y'], ['D', 'y'], ['D', 'z']]);
  const crowded = makeGraph([...L, ...R], [['A', 'w'], ['A', 'x'], ['B', 'x'], ['B', 'y'], ['C', 'x'], ['C', 'y'], ['D', 'x'], ['D', 'y']]);

  it('finds a swap chain that houses one more', () => {
    const m = { A: 'x', C: 'y' };
    const path = augmentingPath(full, m, 'B')!;
    expect(path).toEqual(['B', 'x', 'A', 'w']);
    expect(applyAugmentingPath(m, path)).toEqual({ A: 'w', B: 'x', C: 'y' });
  });
  it('builds a perfect matching when one exists', () => {
    const m = maximumMatching(full, L);
    expect(Object.keys(m).sort()).toEqual(L);
    expect(new Set(Object.values(m)).size).toBe(4);
    for (const [l, r] of Object.entries(m)) expect(neighbourhood(full, [l])).toContain(r);
    expect(hallViolator(full, L)).toBeNull();
  });
  it('names a crowded group when Hall’s condition fails', () => {
    expect(Object.keys(maximumMatching(crowded, L))).toHaveLength(3);
    const s = hallViolator(crowded, L)!;
    expect(neighbourhood(crowded, s).length).toBeLessThan(s.length);
    expect(s).toEqual(['B', 'C', 'D']);
    expect(neighbourhood(crowded, ['B', 'C', 'D']).sort()).toEqual(['x', 'y']);
  });
  it('never augments past a matched vertex with nowhere to go', () => {
    expect(augmentingPath(crowded, { B: 'x', C: 'y', A: 'w' }, 'D')).toBeNull();
  });
  it('splits a bipartite graph into sides and reports its matching', () => {
    expect(bipartition(makeGraph(['a', 'b', 'c'], [['a', 'b'], ['b', 'c'], ['c', 'a']]))).toBeNull();
    const info = matchingInfo(full)!;
    expect(info.sides.map((x) => x.length)).toEqual([4, 4]);
    expect(info.perfect).toBe(true);
    expect(info.crowded).toBeNull();
    const short = matchingInfo(crowded)!;
    expect(short.size).toBe(3);
    expect(short.perfect).toBe(false);
    expect(neighbourhood(crowded, short.crowded!).length).toBeLessThan(short.crowded!.length);
  });
  it('finds the crowd on the other side when the first is saturated', () => {
    // a and b on one side, x, y, z on the other: three cannot all be matched to two.
    const g = makeGraph(['a', 'b', 'x', 'y', 'z'], [['a', 'x'], ['a', 'y'], ['b', 'y'], ['b', 'z']]);
    const info = matchingInfo(g)!;
    expect(info.size).toBe(2);
    expect(info.crowded!.length).toBeGreaterThan(neighbourhood(g, info.crowded!).length);
  });
});
