/**
 * Pure graph-theory toolkit for The Kingdom of Discreta.
 * No UI code lives here — every function is deterministic and unit-tested.
 */

export type VertexId = string;

export interface Edge {
  id: string;
  u: VertexId;
  v: VertexId;
  /** Optional weight (construction cost in gold). */
  w?: number;
}

export interface Graph {
  vertices: VertexId[];
  edges: Edge[];
  directed?: boolean;
}

/* ------------------------------------------------------------------ */
/* Construction helpers                                                */
/* ------------------------------------------------------------------ */

export function edgeKey(u: VertexId, v: VertexId, directed = false): string {
  if (directed) return `${u}->${v}`;
  return u < v ? `${u}-${v}` : `${v}-${u}`;
}

export function makeGraph(
  vertices: VertexId[],
  pairs: Array<[VertexId, VertexId] | [VertexId, VertexId, number]>,
  directed = false,
): Graph {
  const seen = new Map<string, number>();
  const edges: Edge[] = pairs.map(([u, v, w]) => {
    const base = edgeKey(u, v, directed);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return { id: n === 0 ? base : `${base}#${n}`, u, v, ...(w !== undefined ? { w } : {}) };
  });
  return { vertices: [...vertices], edges, directed };
}

export function withEdges(g: Graph, edges: Edge[]): Graph {
  return { ...g, edges };
}

export function removeEdge(g: Graph, edgeId: string): Graph {
  return { ...g, edges: g.edges.filter((e) => e.id !== edgeId) };
}

export function findEdge(g: Graph, u: VertexId, v: VertexId): Edge | undefined {
  return g.edges.find(
    (e) => (e.u === u && e.v === v) || (!g.directed && e.u === v && e.v === u),
  );
}

export function otherEnd(e: Edge, x: VertexId): VertexId {
  return e.u === x ? e.v : e.u;
}

/* ------------------------------------------------------------------ */
/* Degrees                                                             */
/* ------------------------------------------------------------------ */

/** Undirected degree: number of edge-ends at v (a loop counts twice). */
export function degree(g: Graph, v: VertexId): number {
  let d = 0;
  for (const e of g.edges) {
    if (e.u === v) d++;
    if (e.v === v) d++;
  }
  return d;
}

export function outDegree(g: Graph, v: VertexId): number {
  return g.edges.filter((e) => e.u === v).length;
}

export function inDegree(g: Graph, v: VertexId): number {
  return g.edges.filter((e) => e.v === v).length;
}

export function degreeMap(g: Graph): Record<VertexId, number> {
  const m: Record<VertexId, number> = {};
  for (const v of g.vertices) m[v] = degree(g, v);
  return m;
}

export function oddVertices(g: Graph): VertexId[] {
  return g.vertices.filter((v) => degree(g, v) % 2 === 1);
}

/** Handshake lemma: sum of degrees = 2|E|. */
export function degreeSum(g: Graph): number {
  return g.vertices.reduce((s, v) => s + degree(g, v), 0);
}

/* ------------------------------------------------------------------ */
/* Adjacency & connectivity                                            */
/* ------------------------------------------------------------------ */

/** Adjacency ignoring direction (used for weak connectivity). */
export function neighbours(g: Graph, v: VertexId): VertexId[] {
  const out: VertexId[] = [];
  for (const e of g.edges) {
    if (e.u === v) out.push(e.v);
    else if (e.v === v) out.push(e.u);
  }
  return out;
}

/** Neighbours respecting edge direction. */
export function successors(g: Graph, v: VertexId): VertexId[] {
  if (!g.directed) return neighbours(g, v);
  return g.edges.filter((e) => e.u === v).map((e) => e.v);
}

/**
 * Connected components (weak components for directed graphs).
 * Returned in the order of g.vertices for stable colouring.
 */
export function components(g: Graph): VertexId[][] {
  const seen = new Set<VertexId>();
  const comps: VertexId[][] = [];
  for (const start of g.vertices) {
    if (seen.has(start)) continue;
    const comp: VertexId[] = [];
    const stack = [start];
    seen.add(start);
    while (stack.length) {
      const x = stack.pop()!;
      comp.push(x);
      for (const y of neighbours(g, x)) {
        if (!seen.has(y) && g.vertices.includes(y)) {
          seen.add(y);
          stack.push(y);
        }
      }
    }
    comps.push(comp);
  }
  return comps;
}

export function componentIndex(g: Graph): Record<VertexId, number> {
  const idx: Record<VertexId, number> = {};
  components(g).forEach((c, i) => c.forEach((v) => (idx[v] = i)));
  return idx;
}

/** A graph is connected if there is a path between every pair of vertices. */
export function isConnected(g: Graph): boolean {
  if (g.vertices.length === 0) return true;
  return components(g).length === 1;
}

/** Strong connectivity for directed graphs (every vertex reaches every other). */
export function isStronglyConnected(g: Graph): boolean {
  if (g.vertices.length === 0) return true;
  const reach = (from: VertexId, rev: boolean) => {
    const seen = new Set([from]);
    const stack = [from];
    while (stack.length) {
      const x = stack.pop()!;
      for (const e of g.edges) {
        const [a, b] = rev ? [e.v, e.u] : [e.u, e.v];
        if (a === x && !seen.has(b)) {
          seen.add(b);
          stack.push(b);
        }
      }
    }
    return seen.size;
  };
  const s = g.vertices[0];
  return reach(s, false) === g.vertices.length && reach(s, true) === g.vertices.length;
}

/* ------------------------------------------------------------------ */
/* Cycles, trees, bridges                                              */
/* ------------------------------------------------------------------ */

/**
 * Cycle detection. Undirected: a forest has exactly |V| - c edges
 * (c = number of components); any extra edge (incl. loops and parallel
 * edges) creates a cycle. Directed: DFS with colours.
 */
export function hasCycle(g: Graph): boolean {
  if (!g.directed) {
    return g.edges.length > g.vertices.length - components(g).length;
  }
  return findDirectedCycle(g) !== null;
}

/** Returns one cycle as a closed list of vertices [v0, v1, ..., v0], or null. */
export function findCycle(g: Graph): VertexId[] | null {
  if (g.directed) return findDirectedCycle(g);
  const visited = new Set<VertexId>();
  const stack: VertexId[] = [];
  let result: VertexId[] | null = null;
  const dfs = (x: VertexId, viaEdge: string | null): boolean => {
    visited.add(x);
    stack.push(x);
    for (const e of g.edges) {
      if (e.id === viaEdge || (e.u !== x && e.v !== x)) continue;
      const y = otherEnd(e, x);
      if (visited.has(y)) {
        const i = stack.indexOf(y);
        if (i >= 0) {
          result = [...stack.slice(i), y];
          return true;
        }
        continue;
      }
      if (dfs(y, e.id)) return true;
    }
    stack.pop();
    return false;
  };
  for (const v of g.vertices) if (!visited.has(v) && dfs(v, null)) return result;
  return null;
}

function findDirectedCycle(g: Graph): VertexId[] | null {
  const WHITE = 0,
    GREY = 1,
    BLACK = 2;
  const colour = new Map<VertexId, number>(g.vertices.map((v) => [v, WHITE]));
  const stack: VertexId[] = [];
  let result: VertexId[] | null = null;
  const dfs = (x: VertexId): boolean => {
    colour.set(x, GREY);
    stack.push(x);
    for (const y of successors(g, x)) {
      if (colour.get(y) === GREY) {
        result = [...stack.slice(stack.indexOf(y)), y];
        return true;
      }
      if (colour.get(y) === WHITE && dfs(y)) return true;
    }
    stack.pop();
    colour.set(x, BLACK);
    return false;
  };
  for (const v of g.vertices) if (colour.get(v) === WHITE && dfs(v)) return result;
  return null;
}

/** A tree is a connected graph with no cycles (equivalently: connected with |V|-1 edges). */
export function isTree(g: Graph): boolean {
  if (g.directed) return isTree({ ...g, directed: false });
  return g.vertices.length > 0 && isConnected(g) && g.edges.length === g.vertices.length - 1;
}

export function isForest(g: Graph): boolean {
  return !hasCycle({ ...g, directed: false });
}

/** An edge is a bridge if removing it increases the number of components. */
export function isBridge(g: Graph, edgeId: string): boolean {
  const before = components(g).length;
  return components(removeEdge(g, edgeId)).length > before;
}

export function bridges(g: Graph): Edge[] {
  return g.edges.filter((e) => isBridge(g, e.id));
}

/** The two sides of a bipartite graph (each component coloured from its first vertex), or null if an odd cycle forbids it. */
export function bipartition(g: Graph): [VertexId[], VertexId[]] | null {
  const side = new Map<VertexId, number>();
  for (const s of g.vertices) {
    if (side.has(s)) continue;
    side.set(s, 0);
    const q = [s];
    while (q.length) {
      const x = q.shift()!;
      for (const y of neighbours(g, x)) {
        if (!side.has(y)) {
          side.set(y, 1 - side.get(x)!);
          q.push(y);
        } else if (side.get(y) === side.get(x)) return null;
      }
    }
  }
  return [g.vertices.filter((v) => side.get(v) === 0), g.vertices.filter((v) => side.get(v) === 1)];
}

export function isBipartite(g: Graph): boolean {
  return bipartition(g) !== null;
}

/* ------------------------------------------------------------------ */
/* Walks: Euler & Hamilton                                             */
/* ------------------------------------------------------------------ */

export interface EulerInfo {
  odd: VertexId[];
  /** Connected once isolated vertices are ignored. */
  edgeConnected: boolean;
  hasCircuit: boolean;
  hasTrail: boolean;
}

export function eulerInfo(g: Graph): EulerInfo {
  const active = g.vertices.filter((v) => degree(g, v) > 0);
  const sub: Graph = { ...g, vertices: active, directed: false };
  const edgeConnected = active.length === 0 || isConnected(sub);
  const odd = oddVertices(g);
  return {
    odd,
    edgeConnected,
    hasCircuit: edgeConnected && g.edges.length > 0 && odd.length === 0,
    hasTrail: edgeConnected && g.edges.length > 0 && (odd.length === 0 || odd.length === 2),
  };
}

export type WalkStepResult =
  | { ok: true; edge: Edge }
  | { ok: false; reason: 'no-road' | 'road-used' | 'vertex-visited' };

/**
 * Validate a walk that must not repeat edges (a trail).
 * Returns the edges used, or the index and reason of the first illegal step.
 */
export function traceTrail(
  g: Graph,
  walk: VertexId[],
): { used: Edge[]; error?: { at: number; reason: 'no-road' | 'road-used' } } {
  const used: Edge[] = [];
  const usedIds = new Set<string>();
  for (let i = 1; i < walk.length; i++) {
    const a = walk[i - 1],
      b = walk[i];
    const between = g.edges.filter(
      (e) => (e.u === a && e.v === b) || (!g.directed && e.u === b && e.v === a),
    );
    if (between.length === 0) return { used, error: { at: i, reason: 'no-road' } };
    const free = between.find((e) => !usedIds.has(e.id));
    if (!free) return { used, error: { at: i, reason: 'road-used' } };
    usedIds.add(free.id);
    used.push(free);
  }
  return { used };
}

/** Is this walk an Euler trail (uses every edge exactly once)? */
export function isEulerTrail(g: Graph, walk: VertexId[]): boolean {
  const { used, error } = traceTrail(g, walk);
  return !error && used.length === g.edges.length && g.edges.length > 0;
}

/** Is this walk an Euler circuit (Euler trail that returns to its start)? */
export function isEulerCircuit(g: Graph, walk: VertexId[]): boolean {
  return isEulerTrail(g, walk) && walk[0] === walk[walk.length - 1];
}

/** Every consecutive pair is adjacent and no vertex repeats. */
export function isPath(g: Graph, walk: VertexId[]): boolean {
  if (new Set(walk).size !== walk.length) return false;
  return !traceTrail(g, walk).error;
}

export function isHamiltonianPath(g: Graph, walk: VertexId[]): boolean {
  return walk.length === g.vertices.length && isPath(g, walk) && g.vertices.every((v) => walk.includes(v));
}

/** walk = [v0, ..., v_{n-1}, v0] */
export function isHamiltonianCycle(g: Graph, walk: VertexId[]): boolean {
  if (walk.length !== g.vertices.length + 1 || walk[0] !== walk[walk.length - 1]) return false;
  if (g.vertices.length < 3) return false;
  return isHamiltonianPath(g, walk.slice(0, -1)) && !traceTrail(g, walk).error;
}

/** Backtracking search; fine for the small graphs used in the game. */
export function findHamiltonianPath(
  g: Graph,
  opts: { cycle?: boolean; start?: VertexId } = {},
): VertexId[] | null {
  const n = g.vertices.length;
  if (n === 0) return null;
  const starts = opts.start ? [opts.start] : g.vertices;
  for (const s of starts) {
    const path = [s];
    const seen = new Set([s]);
    const go = (): boolean => {
      if (path.length === n) {
        if (!opts.cycle) return true;
        return n >= 3 && successors(g, path[n - 1]).includes(s);
      }
      for (const y of successors(g, path[path.length - 1])) {
        if (seen.has(y)) continue;
        seen.add(y);
        path.push(y);
        if (go()) return true;
        path.pop();
        seen.delete(y);
      }
      return false;
    };
    if (go()) return opts.cycle ? [...path, s] : path;
  }
  return null;
}

/** Hierholzer's algorithm. Returns an Euler trail/circuit or null. */
export function findEulerTrail(g: Graph, start?: VertexId): VertexId[] | null {
  const info = eulerInfo(g);
  if (!info.hasTrail) return null;
  const s = start ?? (info.odd.length === 2 ? info.odd[0] : g.vertices.find((v) => degree(g, v) > 0)!);
  if (info.odd.length === 2 && !info.odd.includes(s)) return null;
  const used = new Set<string>();
  const stack: VertexId[] = [s];
  const out: VertexId[] = [];
  while (stack.length) {
    const x = stack[stack.length - 1];
    const e = g.edges.find((e) => !used.has(e.id) && (e.u === x || e.v === x));
    if (e) {
      used.add(e.id);
      stack.push(otherEnd(e, x));
    } else {
      out.push(stack.pop()!);
    }
  }
  return out.reverse();
}

/* ------------------------------------------------------------------ */
/* Weighted graphs: shortest paths & spanning trees                    */
/* ------------------------------------------------------------------ */

export function totalWeight(edges: Edge[]): number {
  return edges.reduce((s, e) => s + (e.w ?? 1), 0);
}

export interface KruskalStep {
  edge: Edge;
  accepted: boolean;
  /** When rejected: the vertices already joined (would form a cycle). */
  reason: 'joins-components' | 'would-form-cycle';
}

/** Kruskal's algorithm with a full ledger of decisions (for explanations). */
export function kruskal(g: Graph): { tree: Edge[]; weight: number; steps: KruskalStep[] } {
  const parent = new Map<VertexId, VertexId>(g.vertices.map((v) => [v, v]));
  const find = (x: VertexId): VertexId => {
    while (parent.get(x) !== x) {
      parent.set(x, parent.get(parent.get(x)!)!);
      x = parent.get(x)!;
    }
    return x;
  };
  const sorted = [...g.edges].sort((a, b) => (a.w ?? 1) - (b.w ?? 1) || a.id.localeCompare(b.id));
  const tree: Edge[] = [];
  const steps: KruskalStep[] = [];
  for (const e of sorted) {
    const ru = find(e.u),
      rv = find(e.v);
    if (ru !== rv) {
      parent.set(ru, rv);
      tree.push(e);
      steps.push({ edge: e, accepted: true, reason: 'joins-components' });
    } else {
      steps.push({ edge: e, accepted: false, reason: 'would-form-cycle' });
    }
  }
  return { tree, weight: totalWeight(tree), steps };
}

/** Is the given subset of edges a spanning tree of g? */
export function isSpanningTree(g: Graph, edgeIds: string[]): boolean {
  const sub = withEdges(g, g.edges.filter((e) => edgeIds.includes(e.id)));
  return isTree(sub);
}

/** Unique path between two vertices in a tree (as edges), or null. */
export function treePath(tree: Graph, from: VertexId, to: VertexId): Edge[] | null {
  const prev = new Map<VertexId, Edge | null>([[from, null]]);
  const q = [from];
  while (q.length) {
    const x = q.shift()!;
    if (x === to) break;
    for (const e of tree.edges) {
      if (e.u !== x && e.v !== x) continue;
      const y = otherEnd(e, x);
      if (!prev.has(y)) {
        prev.set(y, e);
        q.push(y);
      }
    }
  }
  if (!prev.has(to)) return null;
  const path: Edge[] = [];
  let cur = to;
  while (cur !== from) {
    const e = prev.get(cur)!;
    path.push(e);
    cur = otherEnd(e, cur);
  }
  return path.reverse();
}

/**
 * Cycle-property improvement: find a non-tree edge e whose weight is below
 * the heaviest edge on the tree path between e's endpoints. Swapping them
 * yields a cheaper spanning tree. Returns null when the tree is minimal.
 */
export function findImprovingSwap(
  g: Graph,
  treeIds: string[],
): { add: Edge; remove: Edge; saving: number } | null {
  const tree = withEdges(g, g.edges.filter((e) => treeIds.includes(e.id)));
  let best: { add: Edge; remove: Edge; saving: number } | null = null;
  for (const e of g.edges) {
    if (treeIds.includes(e.id)) continue;
    const path = treePath(tree, e.u, e.v);
    if (!path || path.length === 0) continue;
    const heaviest = path.reduce((m, p) => ((p.w ?? 1) > (m.w ?? 1) ? p : m));
    const saving = (heaviest.w ?? 1) - (e.w ?? 1);
    if (saving > 0 && (!best || saving > best.saving)) best = { add: e, remove: heaviest, saving };
  }
  return best;
}

/** Dijkstra (non-negative weights; unweighted edges count as 1). */
export function shortestPath(
  g: Graph,
  from: VertexId,
  to: VertexId,
): { path: VertexId[]; distance: number } | null {
  const dist = new Map<VertexId, number>(g.vertices.map((v) => [v, Infinity]));
  const prev = new Map<VertexId, VertexId>();
  dist.set(from, 0);
  const open = new Set(g.vertices);
  while (open.size) {
    let x: VertexId | null = null;
    for (const v of open) if (x === null || dist.get(v)! < dist.get(x)!) x = v;
    if (x === null || dist.get(x) === Infinity) break;
    open.delete(x);
    if (x === to) break;
    for (const e of g.edges) {
      let y: VertexId | null = null;
      if (e.u === x) y = e.v;
      else if (!g.directed && e.v === x) y = e.u;
      if (y === null || !open.has(y)) continue;
      const nd = dist.get(x)! + (e.w ?? 1);
      if (nd < dist.get(y)!) {
        dist.set(y, nd);
        prev.set(y, x);
      }
    }
  }
  if (dist.get(to) === Infinity) return null;
  const path = [to];
  while (path[0] !== from) path.unshift(prev.get(path[0])!);
  return { path, distance: dist.get(to)! };
}

/** Canonical signature of an edge set (order-independent), e.g. to detect alternative solutions. */
export function edgeSetSignature(edges: Edge[]): string {
  return edges
    .map((e) => edgeKey(e.u, e.v))
    .sort()
    .join('|');
}

/* ------------------------------------------------------------------ */
/* Matchings in bipartite graphs                                       */
/* ------------------------------------------------------------------ */

/** A matching from the left side of a bipartite graph: each left vertex to its partner. */
export type Matching = Record<VertexId, VertexId>;

/** Every vertex joined to at least one of the group: N(S). */
export function neighbourhood(g: Graph, group: VertexId[]): VertexId[] {
  const out = new Set<VertexId>();
  for (const x of group) for (const y of neighbours(g, x)) out.add(y);
  return [...out];
}

/**
 * A path from the unmatched left vertex `from` that alternates unmatched and matched edges and ends at a free
 * right vertex, as [left, right, left, right, …]. Flipping it houses one more left vertex.
 */
export function augmentingPath(g: Graph, matching: Matching, from: VertexId): VertexId[] | null {
  const owner = new Map(Object.entries(matching).map(([l, r]) => [r, l]));
  const seen = new Set<VertexId>();
  const walk = (x: VertexId): VertexId[] | null => {
    for (const y of neighbours(g, x)) {
      if (seen.has(y)) continue;
      seen.add(y);
      const next = owner.get(y);
      if (next === undefined) return [x, y];
      const rest = walk(next);
      if (rest) return [x, y, ...rest];
    }
    return null;
  };
  return walk(from);
}

/** Flip an augmenting path: every left vertex on it takes the right vertex after it. */
export function applyAugmentingPath(matching: Matching, path: VertexId[]): Matching {
  const out = { ...matching };
  for (let i = 0; i < path.length; i += 2) out[path[i]] = path[i + 1];
  return out;
}

/** A largest matching, grown one augmenting path at a time (Kuhn's algorithm). */
export function maximumMatching(g: Graph, left: VertexId[], start: Matching = {}): Matching {
  let m = { ...start };
  for (const x of left) {
    if (m[x] !== undefined) continue;
    const path = augmentingPath(g, m, x);
    if (path) m = applyAugmentingPath(m, path);
  }
  return m;
}

/**
 * Hall's condition fails for a group S of left vertices when |N(S)| < |S|. Returns such a group, or null when
 * every left vertex can be matched. The group is everything an unmatched vertex reaches by alternating paths.
 */
export function hallViolator(g: Graph, left: VertexId[]): VertexId[] | null {
  const m = maximumMatching(g, left);
  const free = left.find((x) => m[x] === undefined);
  if (free === undefined) return null;
  const owner = new Map(Object.entries(m).map(([l, r]) => [r, l]));
  const group = new Set([free]);
  const queue = [free];
  while (queue.length) {
    for (const y of neighbours(g, queue.shift()!)) {
      const next = owner.get(y)!;
      if (!group.has(next)) {
        group.add(next);
        queue.push(next);
      }
    }
  }
  return left.filter((x) => group.has(x));
}

export interface MatchingInfo {
  sides: [VertexId[], VertexId[]];
  /** A largest matching, from the first side. */
  matching: Matching;
  size: number;
  /** Every vertex is matched. */
  perfect: boolean;
  /** When the matching is not perfect: a group on either side with fewer neighbours than members. */
  crowded: VertexId[] | null;
}

/** A largest matching of a bipartite graph and, if it leaves anyone out, the crowded group that explains why. */
export function matchingInfo(g: Graph): MatchingInfo | null {
  const sides = bipartition(g);
  if (!sides) return null;
  const matching = maximumMatching(g, sides[0]);
  const size = Object.keys(matching).length;
  const perfect = 2 * size === g.vertices.length;
  return { sides, matching, size, perfect, crowded: perfect ? null : (hallViolator(g, sides[0]) ?? hallViolator(g, sides[1])) };
}
