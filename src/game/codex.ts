/**
 * The Royal Codex — explanation-panel content for every concept.
 * Each entry moves from intuition to formal statement.
 */
export interface CodexEntry {
  id: string;
  title: string;
  region: 'graphoria';
  intuition: string;
  definition: string;
  example: string;
  theorem: { name: string; statement: string; why?: string };
  mistakes: string[];
}

export const CODEX: CodexEntry[] = [
  {
    id: 'graphs',
    title: 'Vertices, Edges & Degree',
    region: 'graphoria',
    intuition:
      'A graph is a map stripped to its bones: places (vertices) and the roads (edges) that join pairs of them. Where things are drawn does not matter — only who is joined to whom.',
    definition:
      'A graph G = (V, E) consists of a set V of vertices and a set E of edges, each edge joining two vertices. The degree deg(v) is the number of edge-ends at v (a loop counts twice).',
    example:
      'Villages A, B, C with roads A–B and A–C: deg(A) = 2, deg(B) = deg(C) = 1. The degree sum is 4 = 2 · 2 roads.',
    theorem: {
      name: 'Handshake Lemma',
      statement: 'For every graph, Σ deg(v) = 2|E|. Consequently the number of odd-degree vertices is even.',
      why: 'Each edge has exactly two ends and contributes exactly 2 to the degree sum.',
    },
    mistakes: [
      'Thinking the drawing matters — the same graph can be drawn in many ways.',
      'Forgetting that a loop adds 2 to a degree, not 1.',
    ],
  },
  {
    id: 'connected',
    title: 'Paths & Connectedness',
    region: 'graphoria',
    intuition:
      'A kingdom is connected if a traveller can get from any village to any other, perhaps through other villages. When it is not, it falls apart into isolated "islands" called components.',
    definition:
      'A path is a sequence of distinct vertices v₀, v₁, …, vₖ with each vᵢ₋₁vᵢ an edge. G is connected if there is a path between every pair of vertices. The maximal connected subgraphs are the connected components.',
    example: 'With roads A–B, B–C and D–E on five villages there are two components: {A, B, C} and {D, E}.',
    theorem: {
      name: 'Edge lower bound',
      statement: 'A connected graph on n vertices has at least n − 1 edges.',
      why: 'Start with n isolated vertices (n components). Each new edge can merge at most two components, so reducing n components to 1 needs at least n − 1 edges.',
    },
    mistakes: [
      'Believing every vertex needs a direct road to every other — a path through other vertices suffices.',
      'Counting edges alone: n − 1 edges do not guarantee connectedness if one of them closes a cycle.',
    ],
  },
  {
    id: 'trees',
    title: 'Trees',
    region: 'graphoria',
    intuition:
      'A tree is the leanest possible connected network: everything is reachable, and there is not a single road to spare. Remove any road and the kingdom splits in two.',
    definition: 'A tree is a connected graph with no cycles. A spanning tree of G is a subgraph that is a tree and contains every vertex of G.',
    example: 'Roads A–B, B–C, B–D, D–E on five villages form a tree: 5 vertices, 4 edges, connected, no cycle.',
    theorem: {
      name: 'Characterisation of trees',
      statement:
        'For a graph T on n vertices the following are equivalent: (1) T is connected and acyclic; (2) T is connected with n − 1 edges; (3) T is acyclic with n − 1 edges; (4) there is exactly one path between any two vertices. Moreover, every edge of a tree is a bridge.',
      why: 'Removing an edge uv from a tree leaves no other u–v path (it would form a cycle with uv), so the tree disconnects.',
    },
    mistakes: [
      'Assuming "n − 1 edges" alone makes a tree — the graph must also be connected (or acyclic).',
      'Thinking a tree must look like a tree — a straight line (path graph) and a star are both trees.',
    ],
  },
  {
    id: 'euler',
    title: 'Euler Trails & Circuits',
    region: 'graphoria',
    intuition:
      'Every time a courier passes through a village they use one road in and one road out — roads at a middle village come in pairs. Only the start and the finish can have a road left unpaired.',
    definition:
      'A trail is a walk with no repeated edges. An Euler trail uses every edge exactly once; an Euler circuit is an Euler trail that starts and ends at the same vertex.',
    example:
      'If exactly two villages have odd degree, every Euler trail must start at one of them and end at the other.',
    theorem: {
      name: "Euler's Theorem",
      statement:
        'Let G be connected (ignoring isolated vertices). G has an Euler circuit iff every vertex has even degree. G has an Euler trail iff it has exactly 0 or 2 vertices of odd degree; with 2, the trail starts and ends at them.',
      why: 'Passing through a vertex consumes edges in pairs, so interior vertices need even degree. Hierholzer\'s algorithm shows the condition is also sufficient.',
    },
    mistakes: [
      'Starting at an even-degree vertex when two odd ones exist — you will always be stranded.',
      'Confusing "every edge once" (Euler) with "every vertex once" (Hamilton).',
      'Crossing a bridge too early: if the only remaining road back is used up, the rest of the network becomes unreachable.',
    ],
  },
  {
    id: 'hamilton',
    title: 'Hamiltonian Paths & Cycles',
    region: 'graphoria',
    intuition:
      'Now the king cares about places, not roads: sleep in each village exactly once. Some roads may never be travelled at all.',
    definition:
      'A Hamiltonian path visits every vertex exactly once. A Hamiltonian cycle does so and returns to its start along an edge.',
    example:
      'A graph can be Hamiltonian but not Eulerian (a cycle with an extra chord), or Eulerian but not Hamiltonian (two triangles sharing one vertex — the "bow-tie").',
    theorem: {
      name: "Dirac's Theorem (sufficient condition)",
      statement:
        'If G has n ≥ 3 vertices and every vertex has degree ≥ n/2, then G has a Hamiltonian cycle. Unlike Euler\'s theorem, no simple condition that is both necessary and sufficient is known — deciding Hamiltonicity is NP-complete.',
      why: 'A useful necessary condition: a vertex of degree 1 can only be an endpoint of a Hamiltonian path, and a graph with a degree-1 vertex has no Hamiltonian cycle.',
    },
    mistakes: [
      'Expecting every road to be used — Hamiltonian routes usually skip roads.',
      'Looking for a degree test like Euler\'s — Dirac\'s condition is sufficient, not necessary.',
    ],
  },
  {
    id: 'mst',
    title: 'Minimum Spanning Trees',
    region: 'graphoria',
    intuition:
      'To connect everything as cheaply as possible you never want a loop (one road in a loop is always redundant), and you want the cheap roads. Greedily taking the cheapest road that does not close a loop turns out to be perfect.',
    definition:
      'In a weighted connected graph, a minimum spanning tree (MST) is a spanning tree whose total edge weight is as small as possible.',
    example:
      "Kruskal's algorithm: sort roads by cost; take each road unless it would close a cycle with those already taken; stop after n − 1 roads.",
    theorem: {
      name: 'Cycle property & cut property',
      statement:
        'Cut property: for any division of the vertices into two groups, a cheapest edge crossing between them belongs to some MST. Cycle property: the most expensive edge on any cycle (if unique) belongs to no MST. Hence Kruskal\'s greedy algorithm is optimal.',
      why: 'If a spanning tree T skips a cheaper road e, adding e creates a cycle; removing the most expensive road on that cycle gives a spanning tree cheaper than T.',
    },
    mistakes: [
      'Taking the cheapest road even when it closes a cycle — it adds cost but no new connection.',
      'Thinking the MST gives shortest routes between villages — it minimises total building cost, not travel distance.',
    ],
  },
];

export const codexById = (id: string) => CODEX.find((c) => c.id === id)!;
