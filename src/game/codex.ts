import type { LevelId } from './content';
import type { RegionId } from './regions';

/**
 * The Royal Codex — explanation-panel content for every concept.
 * Each entry moves from intuition to formal statement.
 */
export interface CodexEntry {
  id: string;
  title: string;
  region: RegionId;
  intuition: string;
  definition: string;
  example: string;
  theorem: { name: string; statement: string; why?: string };
  mistakes: string[];
  /** Challenges where the player meets this idea. */
  seenIn: LevelId[];
  figures: CodexFigure[];
}

/**
 * A small drawn graph for a Codex page, in a 300 × 180 frame.
 * Keep vertices within y 25–135 so the labels below them fit.
 */
export interface CodexFigure {
  caption: string;
  /** The section the figure illustrates; it is drawn at the end of that section. */
  after: 'intuition' | 'example' | 'theorem';
  vertices: FigureVertex[];
  edges: FigureEdge[];
}
export interface FigureVertex {
  id: string;
  x: number;
  y: number;
  /** Ring the vertex, e.g. to mark odd degree. */
  ring?: boolean;
  /** Banner colour index, to show components. */
  group?: number;
  /** A small number beside the vertex, e.g. its degree. */
  badge?: number;
  /** Where the name goes; by default above vertices near the top of the frame and below the rest. */
  label?: 'above' | 'below' | 'left' | 'right';
}
export interface FigureEdge {
  u: string;
  v: string;
  style?: 'road' | 'gold' | 'warn' | 'faint';
  /** Cost label on the road. */
  w?: number;
  /** Step number along a route. */
  order?: number;
}

const v = (id: string, x: number, y: number, extra: Partial<FigureVertex> = {}): FigureVertex => ({ id, x, y, ...extra });
/** Edges written compactly: "A-B", "A-B:gold", "A-B:faint:4" (style, then cost or step). */
const e = (spec: string, n: 'w' | 'order' = 'w'): FigureEdge => {
  const [pair, style, num] = spec.split(':');
  const [u, w] = pair.split('-');
  return { u, v: w, style: (style || 'road') as FigureEdge['style'], ...(num ? { [n]: Number(num) } : {}) };
};

export const CODEX: CodexEntry[] = [
  {
    id: 'graphs',
    title: 'Vertices, Edges & Degree',
    region: 'graphoria',
    intuition: 'A graph is a map stripped to its bones: places (vertices) and the roads (edges) that join pairs of them. Where things are drawn does not matter — only who is joined to whom.',
    definition: 'A graph G = (V, E) consists of a set V of vertices and a set E of edges, each edge joining two vertices. The degree deg(v) is the number of edge-ends at v (a loop counts twice).',
    example: 'Villages A, B, C with roads A–B and A–C: deg(A) = 2, deg(B) = deg(C) = 1. The degree sum is 4 = 2 · 2 roads.',
    theorem: {
      name: 'Handshake Lemma',
      statement: 'For every graph, Σ deg(v) = 2|E|. Consequently the number of odd-degree vertices is even.',
      why: 'Each edge has exactly two ends and contributes exactly 2 to the degree sum.',
    },
    mistakes: ['Thinking the drawing matters — the same graph can be drawn in many ways.', 'Forgetting that a loop adds 2 to a degree, not 1.'],
    seenIn: ['g2-euler'],
    figures: [
      {
        caption: 'Four villages joined in a ring by four roads.',
        after: 'intuition',
        vertices: [v('A', 70, 35), v('B', 230, 35), v('C', 230, 130), v('D', 70, 130)],
        edges: ['A-B', 'B-C', 'C-D', 'D-A'].map((x) => e(x)),
      },
      {
        caption: 'The same four roads drawn crossed. It is the same graph: only who is joined to whom matters.',
        after: 'intuition',
        vertices: [v('A', 70, 35), v('B', 230, 130), v('C', 230, 35), v('D', 70, 130)],
        edges: ['A-B', 'B-C', 'C-D', 'D-A'].map((x) => e(x)),
      },
      {
        caption: 'Degrees beside each village: 2 + 1 + 1 = 4, twice the 2 roads.',
        after: 'example',
        vertices: [v('A', 150, 35, { badge: 2 }), v('B', 70, 130, { badge: 1 }), v('C', 230, 130, { badge: 1 })],
        edges: ['A-B', 'A-C'].map((x) => e(x)),
      },
    ],
  },
  {
    id: 'connected',
    title: 'Paths & Connectedness',
    region: 'graphoria',
    intuition: 'A kingdom is connected if a traveller can get from any village to any other, perhaps through other villages. When it is not, it falls apart into isolated "islands" called components.',
    definition: 'A path is a sequence of distinct vertices v₀, v₁, …, vₖ with each vᵢ₋₁vᵢ an edge. G is connected if there is a path between every pair of vertices. The maximal connected subgraphs are the connected components.',
    example: 'With roads A–B, B–C and D–E on five villages there are two components: {A, B, C} and {D, E}.',
    theorem: {
      name: 'Edge lower bound',
      statement: 'A connected graph on n vertices has at least n − 1 edges.',
      why: 'Start with n isolated vertices (n components). Each new edge can merge at most two components, so reducing n components to 1 needs at least n − 1 edges.',
    },
    mistakes: ['Believing every vertex needs a direct road to every other — a path through other vertices suffices.', 'Counting edges alone: n − 1 edges do not guarantee connectedness if one of them closes a cycle.'],
    seenIn: ['g1-connect'],
    figures: [
      {
        caption: 'Two components, told apart by banner colour: {A, B, C} and {D, E}. No path leads from one to the other.',
        after: 'example',
        vertices: [v('A', 45, 45, { group: 0 }), v('B', 130, 70, { group: 0 }), v('C', 70, 130, { group: 0 }), v('D', 205, 40, { group: 1 }), v('E', 260, 125, { group: 1 })],
        edges: ['A-B', 'B-C', 'D-E'].map((x) => e(x)),
      },
    ],
  },
  {
    id: 'trees',
    title: 'Trees',
    region: 'graphoria',
    intuition: 'A tree is the leanest possible connected network: everything is reachable, and there is not a single road to spare. Remove any road and the kingdom splits in two.',
    definition: 'A tree is a connected graph with no cycles. A spanning tree of G is a subgraph that is a tree and contains every vertex of G.',
    example: 'Roads A–B, B–C, B–D, D–E on five villages form a tree: 5 vertices, 4 edges, connected, no cycle.',
    theorem: {
      name: 'Characterisation of trees',
      statement:
        'For a graph T on n vertices the following are equivalent: (1) T is connected and acyclic; (2) T is connected with n − 1 edges; (3) T is acyclic with n − 1 edges; (4) there is exactly one path between any two vertices. Moreover, every edge of a tree is a bridge.',
      why: 'Removing an edge uv from a tree leaves no other u–v path (it would form a cycle with uv), so the tree disconnects.',
    },
    mistakes: ['Assuming "n − 1 edges" alone makes a tree — the graph must also be connected (or acyclic).', 'Thinking a tree must look like a tree — a straight line (path graph) and a star are both trees.'],
    seenIn: ['g1-connect', 'g4-mst'],
    figures: [
      {
        caption: 'Five villages, four roads, no loop: a tree.',
        after: 'example',
        vertices: [v('A', 40, 40), v('B', 115, 60), v('C', 70, 132), v('D', 195, 100), v('E', 262, 40)],
        edges: ['A-B', 'B-C', 'B-D', 'D-E'].map((x) => e(x)),
      },
      {
        caption: 'Add any road (red) and it closes exactly one loop, here B–C–D.',
        after: 'theorem',
        vertices: [v('A', 40, 40), v('B', 115, 60), v('C', 70, 132), v('D', 195, 100), v('E', 262, 40)],
        edges: ['A-B', 'B-C:gold', 'B-D:gold', 'D-E', 'C-D:warn'].map((x) => e(x)),
      },
    ],
  },
  {
    id: 'euler',
    title: 'Euler Trails & Circuits',
    region: 'graphoria',
    intuition: 'Every time a courier passes through a village they use one road in and one road out — roads at a middle village come in pairs. Only the start and the finish can have a road left unpaired.',
    definition: 'A trail is a walk with no repeated edges. An Euler trail uses every edge exactly once; an Euler circuit is an Euler trail that starts and ends at the same vertex.',
    example: 'If exactly two villages have odd degree, every Euler trail must start at one of them and end at the other.',
    theorem: {
      name: "Euler's Theorem",
      statement: 'Let G be connected (ignoring isolated vertices). G has an Euler circuit iff every vertex has even degree. G has an Euler trail iff it has exactly 0 or 2 vertices of odd degree; with 2, the trail starts and ends at them.',
      why: "Passing through a vertex consumes edges in pairs, so interior vertices need even degree. Hierholzer's algorithm shows the condition is also sufficient.",
    },
    mistakes: [
      'Starting at an even-degree vertex when two odd ones exist — you will always be stranded.',
      'Confusing "every edge once" (Euler) with "every vertex once" (Hamilton).',
      'Crossing a bridge too early: if the only remaining road back is used up, the rest of the network becomes unreachable.',
    ],
    seenIn: ['g2-euler'],
    figures: [
      {
        caption: 'The two ringed villages have three roads each, an odd number. The numbered trail starts at one, ends at the other and uses all 8 roads once.',
        after: 'example',
        vertices: [v('T', 150, 25), v('L', 85, 72, { label: 'left' }), v('R', 215, 72, { label: 'right' }), v('P', 85, 135, { ring: true }), v('Q', 215, 135, { ring: true })],
        edges: ['P-L::1', 'L-T::2', 'T-R::3', 'R-L::4', 'L-Q::5', 'Q-R::6', 'R-P::7', 'P-Q::8'].map((x) => e(x, 'order')),
      },
    ],
  },
  {
    id: 'hamilton',
    title: 'Hamiltonian Paths & Cycles',
    region: 'graphoria',
    intuition: 'Now the king cares about places, not roads: sleep in each village exactly once. Some roads may never be travelled at all.',
    definition: 'A Hamiltonian path visits every vertex exactly once. A Hamiltonian cycle does so and returns to its start along an edge.',
    example: 'A graph can be Hamiltonian but not Eulerian (a cycle with an extra chord), or Eulerian but not Hamiltonian (two triangles sharing one vertex — the "bow-tie").',
    theorem: {
      name: "Dirac's Theorem (sufficient condition)",
      statement:
        "If G has n ≥ 3 vertices and every vertex has degree ≥ n/2, then G has a Hamiltonian cycle. Unlike Euler's theorem, no simple condition that is both necessary and sufficient is known — deciding Hamiltonicity is NP-complete.",
      why: 'A useful necessary condition: a vertex of degree 1 can only be an endpoint of a Hamiltonian path, and a graph with a degree-1 vertex has no Hamiltonian cycle.',
    },
    mistakes: ['Expecting every road to be used — Hamiltonian routes usually skip roads.', "Looking for a degree test like Euler's — Dirac's condition is sufficient, not necessary."],
    seenIn: ['g3-hamilton'],
    figures: [
      {
        caption: 'A Hamiltonian cycle (gold) sleeps once in each village. The diagonal road is never travelled.',
        after: 'example',
        vertices: [v('A', 70, 35), v('B', 230, 35), v('C', 230, 130), v('D', 70, 130)],
        edges: ['A-B:gold', 'B-C:gold', 'C-D:gold', 'D-A:gold', 'A-C:faint'].map((x) => e(x)),
      },
      {
        caption: 'The bow-tie. Every degree is even, so an Euler circuit exists, but any route through all five must pass the centre twice: no Hamiltonian cycle.',
        after: 'example',
        vertices: [v('A', 40, 35), v('B', 40, 130), v('M', 150, 82, { ring: true }), v('C', 260, 35), v('D', 260, 130)],
        edges: ['A-B', 'A-M', 'B-M', 'M-C', 'M-D', 'C-D'].map((x) => e(x)),
      },
    ],
  },
  {
    id: 'mst',
    title: 'Minimum Spanning Trees',
    region: 'graphoria',
    intuition:
      'To connect everything as cheaply as possible you never want a loop (one road in a loop is always redundant), and you want the cheap roads. Greedily taking the cheapest road that does not close a loop turns out to be perfect.',
    definition: 'In a weighted connected graph, a minimum spanning tree (MST) is a spanning tree whose total edge weight is as small as possible.',
    example: "Kruskal's algorithm: sort roads by cost; take each road unless it would close a cycle with those already taken; stop after n − 1 roads.",
    theorem: {
      name: 'Cycle property & cut property',
      statement:
        "Cut property: for any division of the vertices into two groups, a cheapest edge crossing between them belongs to some MST. Cycle property: the most expensive edge on any cycle (if unique) belongs to no MST. Hence Kruskal's greedy algorithm is optimal.",
      why: 'If a spanning tree T skips a cheaper road e, adding e creates a cycle; removing the most expensive road on that cycle gives a spanning tree cheaper than T.',
    },
    mistakes: ['Taking the cheapest road even when it closes a cycle — it adds cost but no new connection.', 'Thinking the MST gives shortest routes between villages — it minimises total building cost, not travel distance.'],
    seenIn: ['g4-mst'],
    figures: [
      {
        caption: 'Kruskal keeps the roads costing 1, 2 and 3 (gold) and skips 4 and 5, which would close loops. Total cost: 6.',
        after: 'example',
        vertices: [v('A', 60, 35), v('B', 240, 35), v('C', 60, 132), v('D', 240, 132)],
        edges: ['A-C:gold:1', 'B-D:gold:2', 'C-D:gold:3', 'A-B:faint:4', 'A-D:faint:5'].map((x) => e(x)),
      },
      {
        caption: 'Road 4 (red) would close the loop A–C–D–B. It is the dearest road on that loop, so no cheapest network uses it.',
        after: 'theorem',
        vertices: [v('A', 60, 35), v('B', 240, 35), v('C', 60, 132), v('D', 240, 132)],
        edges: ['A-C:gold:1', 'B-D:gold:2', 'C-D:gold:3', 'A-B:warn:4'].map((x) => e(x)),
      },
    ],
  },
  {
    id: 'hall',
    title: 'Matchings & Hall’s Theorem',
    region: 'graphoria',
    intuition:
      'When every guild needs its own workshop, the trouble is never one guild alone but a crowd: a few guilds that all want the same few workshops. Hall’s theorem says that crowds are the only trouble there is.',
    definition:
      'In a bipartite graph with sides X and Y, a matching is a set of edges no two of which share a vertex. It saturates X if every vertex of X is matched. For a set S ⊆ X, N(S) is the set of vertices of Y joined to some vertex of S.',
    example:
      'Guilds A, B, C and workshops x, y, z with A–x, A–y, B–x, C–x: the group {B, C} accepts only {x}, so |N({B, C})| = 1 < 2 and B and C cannot both be housed.',
    theorem: {
      name: 'Hall’s Marriage Theorem',
      statement: 'A bipartite graph has a matching that saturates X if and only if |N(S)| ≥ |S| for every subset S of X.',
      why: 'If some S has |N(S)| < |S|, its members cannot all get different partners. Conversely, take a largest matching and an unmatched x. The vertices of X reachable from x by paths that alternate unmatched and matched edges form a set S whose neighbourhood is exactly their partners, one fewer than |S|. So if no crowded group exists, there is always a swap chain that houses one more.',
    },
    mistakes: [
      'Checking only single guilds: every guild may have two choices and still no plan exists.',
      'Giving up when a greedy plan gets stuck: a chain of swaps may still house everyone.',
      'Thinking |X| ≤ |Y| is enough: the whole side is just one of the groups Hall’s condition checks.',
    ],
    seenIn: ['g5-guilds'],
    figures: [
      {
        caption: 'A swap chain: B is stuck, but A moves from x to w, and B takes x. Every guild is housed (gold).',
        after: 'example',
        vertices: [v('A', 70, 35, { label: 'left' }), v('B', 70, 82, { label: 'left' }), v('C', 70, 130, { label: 'left' }), v('w', 230, 35, { label: 'right' }), v('x', 230, 82, { label: 'right' }), v('y', 230, 130, { label: 'right' })],
        edges: ['A-w:gold', 'A-x:faint', 'B-x:gold', 'C-x:faint', 'C-y:gold'].map((x) => e(x)),
      },
      {
        caption: 'Every guild accepts two workshops, yet B, C and D share only x and y: |N(S)| = 2 < 3, so no plan houses all four.',
        after: 'theorem',
        vertices: [v('A', 70, 30, { label: 'left' }), v('B', 70, 65, { label: 'left' }), v('C', 70, 100, { label: 'left' }), v('D', 70, 135, { label: 'left' }), v('w', 230, 30, { label: 'right' }), v('x', 230, 65, { label: 'right' }), v('y', 230, 100, { label: 'right' }), v('z', 230, 135, { label: 'right' })],
        edges: ['A-w', 'A-z', 'B-x:warn', 'B-y:warn', 'C-x:warn', 'C-y:warn', 'D-x:warn', 'D-y:warn'].map((x) => e(x)),
      },
    ],
  },
  {
    id: 'symmetry',
    title: 'Symmetries & Combining Moves',
    region: 'symmetria',
    intuition:
      'A symmetry is a move that puts a shape back in its own outline: afterwards only its markings show that anything happened. Do one symmetry and then another, and the result is again a symmetry. Moves can be combined, like numbers.',
    definition:
      'A symmetry of a shape is a rigid motion that maps the shape onto itself. A binary operation ∗ on a set S combines any a, b ∈ S into a ∗ b. S is closed under ∗ when a ∗ b always lies in S again. Symmetries, combined by doing one after the other, are closed.',
    example: 'The square has 8 symmetries: Rest, three turns (¼, ½, ¾) and four flips, across the vertical, the horizontal and the two diagonal lines. Flip ↔ then Turn ¼ equals Flip ⟋, while Turn ¼ then Flip ↔ equals Flip ⟍.',
    theorem: {
      name: 'Counting symmetries',
      statement: 'A regular polygon with n corners has exactly 2n symmetries: n turns (including Rest) and n flips. Together they form the dihedral group Dₙ.',
      why: 'A symmetry is fixed once you know where one corner goes (n choices) and whether the shape is mirrored (2 choices), giving n × 2.',
    },
    mistakes: [
      'Assuming the order of moves does not matter: Flip then Turn is a different move from Turn then Flip.',
      'Forgetting the move that does nothing. Rest is a symmetry too, the identity.',
      'Counting the same position twice: four quarter turns are the same move as Rest.',
    ],
    seenIn: ['s1-seal'],
    figures: [
      {
        caption: 'The square, with two of its four mirror lines (dashed) running corner to corner. The other two cross the middles of opposite sides.',
        after: 'example',
        vertices: [v('A', 100, 35), v('B', 200, 35), v('C', 200, 130), v('D', 100, 130)],
        edges: ['A-B', 'B-C', 'C-D', 'D-A', 'A-C:faint', 'B-D:faint'].map((x) => e(x)),
      },
      {
        caption: 'A triangle has 3 corners, so 3 turns and 3 flips: 6 symmetries.',
        after: 'theorem',
        vertices: [v('A', 150, 30), v('B', 225, 135), v('C', 75, 135)],
        edges: ['A-B', 'B-C', 'C-A'].map((x) => e(x)),
      },
    ],
  },
  {
    id: 'group-axioms',
    title: 'Groups & Their Four Laws',
    region: 'symmetria',
    intuition:
      'Many things can be combined: numbers by adding, moves by doing one after another. Some ways of combining behave especially well. You never leave the set, brackets do not matter, there is a do-nothing element, and everything can be undone. Those are groups.',
    definition:
      'A group is a set G with an operation ∗ such that: (1) closure: a ∗ b is in G for all a, b in G; (2) associativity: (a ∗ b) ∗ c = a ∗ (b ∗ c); (3) identity: there is an e with e ∗ a = a ∗ e = a for every a; (4) inverses: every a has an a⁻¹ with a ∗ a⁻¹ = a⁻¹ ∗ a = e.',
    example:
      'Adding on a 4-hour clock is a group: 0 is the identity and 1 and 3 undo each other. The stones 1, 3, 5, 7, multiplied with remainders after dividing by 8, form a group in which every stone is its own inverse. But 1, 2, 3 multiplied with remainders by 4 is not closed (2 × 2 leaves 0), subtraction is not associative, and "take the larger" has no inverses.',
    theorem: {
      name: 'The identity and inverses are unique',
      statement: 'A group has exactly one identity, and each element has exactly one inverse.',
      why: 'If e and f were both identities, then e = e ∗ f = f. If b and c both undo a, then b = b ∗ (a ∗ c) = (b ∗ a) ∗ c = c, using associativity in the middle.',
    },
    mistakes: [
      'Checking only a few results: one combination outside the set is enough to break closure.',
      'Checking the identity on one side only. In subtraction, a − 0 = a, but 0 − a is not a.',
      "Assuming the order of combining never matters. Groups need not be commutative: in the square's symmetries, Flip then Turn differs from Turn then Flip.",
    ],
    seenIn: ['s2-altars'],
    figures: [],
  },
  {
    id: 'cyclic',
    title: 'Cyclic Groups & Generators',
    region: 'symmetria',
    intuition: 'Some groups can be built from a single element: keep combining it with itself and you reach everything. Adding hours on a clock is like this. Step one hour at a time and you visit every hour.',
    definition:
      'The order of an element a is the smallest n ≥ 1 with aⁿ = e. The cyclic subgroup generated by a is ⟨a⟩ = {e, a, a², …}. A group G is cyclic if G = ⟨g⟩ for some g; such a g is a generator. ℤₙ, adding on an n-hour clock, is cyclic.',
    example: 'In ℤ₁₂, stride 5 visits 0, 5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7: all twelve, so 5 generates ℤ₁₂. Stride 4 visits only 0, 4, 8: its order is 3, and {0, 4, 8} is a subgroup. The generators of ℤ₁₂ are 1, 5, 7 and 11.',
    theorem: {
      name: 'Orders and generators in ℤₙ',
      statement: 'In ℤₙ the element k has order n ÷ gcd(k, n). So k generates ℤₙ exactly when gcd(k, n) = 1.',
      why: 'Stepping by k returns to 0 after m steps when n divides mk, and the smallest such m is n ÷ gcd(k, n).',
    },
    mistakes: [
      'Thinking only 1 generates ℤₙ: any k coprime to n does, it just visits the hours in a different order.',
      'Counting 0 as a generator: it never moves, so its order is 1.',
      'Assuming prime strides always generate: 3 is prime, but shares the factor 3 with 12 and rings only 0, 3, 6, 9.',
    ],
    seenIn: ['s3-bells'],
    figures: [],
  },
  {
    id: 'subgroups',
    title: "Subgroups & Lagrange's Theorem",
    region: 'symmetria',
    intuition:
      'Inside a group there can be smaller groups: a few of its elements that, combined among themselves, never lead outside. The turns of the square are such a family inside all its moves. Surprisingly, their sizes cannot be just anything.',
    definition: 'A subgroup of a group G is a subset H that is itself a group under the same operation. For a finite, non-empty subset it is enough that H is closed: a ∗ b lies in H whenever a and b do.',
    example:
      "The square's 8 moves, D₄, have 10 subgroups: {Rest}; Rest with Turn ½ or with any one flip (five of size 2); the four turns; {Rest, Turn ½, Flip ↔, Flip ↕}; {Rest, Turn ½, Flip ⟋, Flip ⟍}; and all of D₄. Their sizes are 1, 2, 4 and 8.",
    theorem: {
      name: "Lagrange's theorem",
      statement: 'If H is a subgroup of a finite group G, then the number of elements of H divides the number of elements of G.',
      why: 'Shifting H by any element g gives a coset gH with as many elements as H. Two cosets are either equal or share nothing, and every element lies in one, so G splits into equal-sized pieces of size |H|.',
    },
    mistakes: [
      'Believing every divisor gives a subgroup: Lagrange says sizes must divide, not that every divisor occurs. (For D₄ they all do, but not for every group.)',
      'Forgetting the identity: a closed set of moves always contains Rest.',
      'Testing only some pairs: closure needs every pair, in both orders.',
    ],
    seenIn: ['s4-sanctum'],
    figures: [],
  },
  {
    id: 'permutations',
    title: 'Permutations & Their Order',
    region: 'permutopia',
    intuition:
      'A permutation is a rule for rearranging things: every item moves to a new place, and every place receives exactly one item. Nothing is lost and nothing doubles up. Repeat the same rearrangement again and again, and sooner or later everything is back where it started.',
    definition:
      'A permutation of {1, …, n} is a bijection σ from the set to itself. In two-line notation the top row lists 1 to n and the bottom row lists σ(1) to σ(n), so each number in the top row is written above the place it goes to. The order of σ is the smallest k ≥ 1 for which applying σ k times gives the identity.',
    example:
      'The bell rule of the Banner Towers is 1 2 3 4 5 6 over 3 1 5 6 2 4. Following it from 1 gives the loop 1 → 3 → 5 → 2 → 1, of length 4; and 4 and 6 swap, a loop of length 2. Banners in the first loop are home every 4 bells, the others every 2, so all six are home together after lcm(4, 2) = 4 bells.',
    theorem: {
      name: 'The order is the least common multiple of the loop lengths',
      statement: 'Every permutation splits its items into disjoint loops (cycles). If the loops have lengths L₁, …, Lₘ, the order of the permutation is lcm(L₁, …, Lₘ).',
      why: 'An item in a loop of length L is home after k steps exactly when L divides k. All items are home at once when every Lᵢ divides k, and the smallest such k is the least common multiple.',
    },
    mistakes: [
      'Adding the loop lengths instead of taking their least common multiple: loops of 4 and 2 are all home after 4 steps, not 6.',
      'Reading two-line notation upside down: the bottom row says where each item goes, not where it came from.',
      'Writing a bottom row with a repeated number: two items cannot move to the same place, so that is not a permutation.',
    ],
    seenIn: ['p1-banners'],
    figures: [],
  },
  {
    id: 'composition',
    title: 'Composition & Inverses',
    region: 'permutopia',
    intuition:
      'Two rearrangements done one after the other make a single rearrangement. Every rearrangement can also be undone: just send each item back where it came from. But the order you do things in matters, and undoing goes in reverse order.',
    definition:
      'The composition of permutations σ and τ, "σ then τ", sends i to τ(σ(i)); it is often written τ ∘ σ. The inverse σ⁻¹ sends σ(i) back to i, so σ then σ⁻¹ is the identity. In two-line notation, σ⁻¹ is σ with its two rows swapped and the columns re-sorted.',
    example:
      'On the Clockwork Bridge, gear A is 2 1 4 5 3 and gear B is 2 3 4 5 1. Crossing, A then B, is 3 2 5 1 4. With the gears the other way round, B then A is 1 4 5 3 2: a different permutation. The return gear is the inverse of the crossing, 4 2 1 5 3.',
    theorem: {
      name: 'Undoing goes in reverse order',
      statement: 'For permutations σ and τ, the inverse of "σ then τ" is "τ⁻¹ then σ⁻¹". Composition is associative, but in general not commutative.',
      why: 'Doing σ, then τ, then τ⁻¹, then σ⁻¹: the middle two cancel, then the outer two do. So τ⁻¹ then σ⁻¹ undoes σ then τ.',
    },
    mistakes: [
      'Applying the permutations in the wrong order: "σ then τ" means σ first, even though it is written τ ∘ σ.',
      'Undoing in the same order as doing: the inverse of σ then τ is not σ⁻¹ then τ⁻¹.',
      'Writing the inverse by reading the same card forwards: that applies the permutation again instead of undoing it.',
    ],
    seenIn: ['p2-bridge'],
    figures: [],
  },
  {
    id: 'cycles',
    title: 'Cycle Notation',
    region: 'permutopia',
    intuition:
      'Follow one item of a permutation: it moves, then moves again, and sooner or later comes back. The items it passes on the way form a ring, and rings never share an item. Writing down the rings tells you at a glance how the permutation behaves.',
    definition:
      'A cycle (a₁ a₂ … aₖ) is the permutation that sends a₁ to a₂, a₂ to a₃, …, and aₖ back to a₁, leaving everything else in place. Its length is k. Cycles are disjoint when they share no element. Cycles of length 1 are usually left out.',
    example: "The first figure of the Dancers' Square, 1 2 3 4 5 6 7 8 over 5 8 6 4 2 7 3 1, is (1 5 2 8)(3 6 7), with 4 standing still. The second figure, (1 2 3)(4 8)(5 7), leaves out 6, so its two-line card is 2 3 1 8 7 6 5 4.",
    theorem: {
      name: 'Every permutation is a product of disjoint cycles',
      statement: 'Every permutation of a finite set can be written as a product of disjoint cycles, and this is unique up to the order of the cycles and where each cycle starts. Disjoint cycles commute.',
      why: 'Start anywhere and follow the permutation: since the set is finite and the permutation is a bijection, you must return to the start, closing a cycle. Repeat with an element not yet used. Disjoint cycles move different elements, so the order in which they are applied makes no difference.',
    },
    mistakes: [
      'Reading a cycle backwards: in (1 5 2 8), 1 goes to 5, not 5 to 1.',
      'Forgetting the last step of a cycle: the last element goes back to the first.',
      'Thinking a number missing from the cycle notation is lost: it stays where it is.',
    ],
    seenIn: ['p3-dance'],
    figures: [],
  },
  {
    id: 'parity',
    title: 'Transpositions & Parity',
    region: 'permutopia',
    intuition:
      'Any jumble can be sorted by swapping two things at a time. There are many ways to do it, using different numbers of swaps. Yet for a given jumble those numbers are either all even or all odd: no clever trick can change that.',
    definition:
      'A transposition (a b) swaps two elements and leaves the rest in place. A permutation is even if it is a product of an even number of transpositions and odd otherwise; its sign is +1 for even and −1 for odd. A cycle of length k can be written as k − 1 transpositions: for (1 2 3), swap 1 and 2, then swap 1 and 3.',
    example:
      'The Swap Market row 3 1 6 7 5 2 4 has rings (1 3 6 2)(4 7)(5). It needs at least (4 − 1) + (2 − 1) = 4 swaps, and every way of sorting it takes an even number. The guild rows 2 1 3 4 5, 3 1 2 4 5 and 2 3 4 1 5 are odd, even and odd.',
    theorem: {
      name: 'Parity is well defined',
      statement:
        'A permutation of n elements with c cycles (counting fixed points) can be sorted in n − c transpositions and no fewer, and every way of writing it as a product of transpositions uses a number of the same parity as n − c. Exactly half of the n! permutations (n ≥ 2) are even, and the even ones form a group, the alternating group Aₙ.',
      why: 'Each transposition either joins two cycles into one or splits one into two, so it changes the number of cycles by exactly 1. Going from c cycles to the n cycles of the sorted row takes at least n − c swaps, and the count of swaps always has the parity of n − c.',
    },
    mistakes: [
      'Counting misplaced items to find the fewest swaps: one swap can put two items in place.',
      'Thinking a longer cycle is always odd: a cycle of length k is odd exactly when k is even.',
      'Believing extra swaps can change parity: swapping two things back and forth adds two.',
    ],
    seenIn: ['p4-market'],
    figures: [],
  },
  {
    id: 'rings',
    title: 'Rings & Arithmetic Modulo n',
    region: 'ringheim',
    intuition:
      'Some collections come with two ways of combining things, like adding and multiplying. A ring is such a collection where both behave sensibly together. The everyday example with a twist is clock arithmetic: count round a dial of n marks, and every sum or product wraps back round once it passes n.',
    definition:
      'A ring is a set R with two operations, + and ×, such that (R, +) is an abelian group with identity 0; × is associative; and × distributes over +: a × (b + c) = a × b + a × c and (b + c) × a = b × a + c × a. ℤₙ is the set {0, 1, …, n − 1} with + and × taken modulo n: add or multiply as usual, then keep the remainder on division by n.',
    example:
      'In the six-measure Great Cauldron, 5 + 3 = 8 overflows to 2, so 5 + 3 = 2 in ℤ₆. Brewing 4 × 5 is four helpings of 5: 5, 10, 15, 20, which wrap to 5, 4, 3, 2, so 4 × 5 = 2. Both routes of the alchemists’ shortcut agree: 4 × (5 + 3) = 4 × 2 = 2, and 4 × 5 + 4 × 3 = 2 + 0 = 2.',
    theorem: {
      name: 'ℤₙ is a ring',
      statement: 'For every n ≥ 2, the numbers 0, 1, …, n − 1 with addition and multiplication modulo n form a commutative ring with identity 1.',
      why: 'Taking remainders respects sums and products: the remainder of a + b depends only on the remainders of a and b, and likewise for a × b. So every law that holds for ordinary whole numbers, associativity, commutativity and the distributive law among them, still holds after wrapping round.',
    },
    mistakes: [
      'Forgetting to wrap round: in ℤ₆ there is no 8, only 2.',
      'Expecting a product to be empty only when one factor is: in ℤ₆, 4 × 3 = 0 although neither 4 nor 3 is 0.',
      'Thinking the distributive law might fail once numbers wrap: it never does, because remainders respect both + and ×.',
    ],
    seenIn: ['r1-cauldron'],
    figures: [],
  },
  {
    id: 'zero-divisors',
    title: 'Zero Divisors',
    region: 'ringheim',
    intuition:
      'With ordinary numbers, a product is zero only when one of the factors is. Arithmetic that wraps round breaks this habit: two numbers, neither of them zero, can multiply to a whole number of laps round the dial and leave nothing at all.',
    definition:
      'In a ring, a non-zero element a is a zero divisor if a × b = 0 for some non-zero b. An element a is a unit if some b undoes it: a × b = 1. In ℤₙ, a non-zero a is a zero divisor exactly when it shares a factor with n, and a unit exactly when it shares none.',
    example:
      'In the twelve-measure Hall of Flasks, 3 × 4 = 12 and 8 × 9 = 72 = 6 × 12 both leave 0, so 3, 4, 8 and 9 are zero divisors. All of 2, 3, 4, 6, 8, 9 and 10 are. The stable flasks 1, 5, 7 and 11 are units: 5 × 5 = 25 leaves 1. On the ten-measure shelf the zero divisors are 2, 4, 5, 6 and 8.',
    theorem: {
      name: 'Zero divisor or unit',
      statement: 'Every non-zero element a of ℤₙ is exactly one of the two: a zero divisor if gcd(a, n) > 1, and a unit if gcd(a, n) = 1.',
      why: 'If a shares the factor d > 1 with n, then a × (n ÷ d) is a multiple of n, so it is 0, while n ÷ d is not 0. If a shares no factor with n, the multiples a, 2a, …, na all leave different remainders, so one of them leaves 1; and a unit can never be a zero divisor, since a × b = 0 would give b = (a⁻¹ × a) × b = a⁻¹ × 0 = 0.',
    },
    mistakes: [
      'Thinking only even numbers annihilate: in ℤ₁₅, 6 × 5 = 30 leaves 0, and in ℤ₁₂, 3 × 4 = 0 and 9 × 4 = 0.',
      'Cancelling with a zero divisor: in ℤ₁₂, 4 × 3 = 4 × 6, yet 3 ≠ 6.',
      'Thinking a flask can be both: if a × b = 1, then a × c = 0 forces c = 0, so a unit never annihilates.',
    ],
    seenIn: ['r2-flasks'],
    figures: [],
  },
  {
    id: 'units',
    title: 'Units & Inverses',
    region: 'ringheim',
    intuition:
      'Some elements can be undone by multiplying: multiply by the right partner and you are back at 1. Those partners let you divide, even where fractions make no sense. Others can never be undone, and dividing by them breaks down.',
    definition:
      'In a ring with identity 1, an element a is a unit if some b has a × b = b × a = 1. Then b is unique; it is the inverse of a, written a⁻¹. In ℤₙ, a is a unit exactly when gcd(a, n) = 1. The units form a group under ×, written ℤₙ^×, whose size is Euler’s φ(n).',
    example:
      'On the nine-mark wheel of the Key Forge, 2 × 5 = 10 and 4 × 7 = 28 both leave 1, and so do 1 × 1 and 8 × 8 = 64. So the units of ℤ₉ are 1, 2, 4, 5, 7 and 8, and φ(9) = 6. 3 and 6 have no inverse: their multiples are only 0, 3 and 6. To solve 7 × x = 4, multiply by 7⁻¹ = 4: x = 16, which leaves 7.',
    theorem: {
      name: 'The units of ℤₙ',
      statement: 'a is a unit of ℤₙ exactly when gcd(a, n) = 1. For a unit a, the equation a × x = c has exactly one solution, x = a⁻¹ × c.',
      why: 'If gcd(a, n) = 1, the multiples 0, a, 2a, …, (n − 1)a all leave different remainders: if ia and ja left the same one, n would divide (i − j)a, and as n shares no factor with a, n would divide i − j. So they leave every remainder once, 1 among them. If a shares a factor d > 1 with n, every multiple of a leaves a multiple of d, and 1 is not one. For a unit, multiplying a × x = c by a⁻¹ gives x = a⁻¹ × c, and that x does solve it.',
    },
    mistakes: [
      'Confusing the inverse for × with the inverse for +: in ℤ₁₁, 3 + 8 = 0, but the key of 3 is 4, since 3 × 4 = 12 leaves 1.',
      'Thinking 1 ÷ 3 cannot exist because it is not a whole number: in ℤₙ, dividing by a unit means multiplying by its inverse.',
      'Dividing by a non-unit: in ℤ₉, 3 × x = 5 has no solution and 3 × x = 6 has three.',
    ],
    seenIn: ['r3-keys'],
    figures: [],
  },
  {
    id: 'domains',
    title: 'Integral Domains & Fields',
    region: 'ringheim',
    intuition: 'Ordinary numbers have two comforts: a product is zero only when a factor is, and you can divide by anything but zero. Arithmetic that wraps round keeps both comforts exactly when the dial has a prime number of marks.',
    definition:
      'An integral domain is a commutative ring with 1 ≠ 0 and no zero divisors: a × b = 0 forces a = 0 or b = 0. A field is a commutative ring with 1 ≠ 0 in which every non-zero element is a unit. Every field is a domain, and every finite domain is a field. ℤₙ is a domain, and then a field 𝔽ₙ, exactly when n is prime.',
    example:
      'Of the crucibles of 4 to 12 measures only 5, 7 and 11 are pure. The others split: 8 = 2 × 4, so 2 × 4 = 0 in ℤ₈, and 9 = 3 × 3. In the Seven-Crucible every non-zero flask has a key: 1 ↔ 1, 2 ↔ 4, 3 ↔ 5, 6 ↔ 6, so ℤ₇ is the field 𝔽₇, and 3 × x = 5 has the single answer x = 5 × 5 = 25, which leaves 4.',
    theorem: {
      name: 'Every finite domain is a field',
      statement: 'If a ring R is finite, commutative, and has no zero divisors, then every non-zero element of R has an inverse. In particular ℤₚ is a field for every prime p.',
      why: 'Fix a non-zero a and multiply every element of R by it. Two different elements x ≠ y cannot land in the same place: then a × (x − y) = 0 with x − y ≠ 0, a zero divisor. So multiplying by a shuffles the finitely many elements of R, and some x lands on 1: that x is a’s inverse.',
    },
    mistakes: [
      'Judging primality by eye: 91 = 7 × 13, so the crucible of 91 is impure.',
      'Thinking an odd size must be pure: 9 = 3 × 3, so 3 × 3 = 0 in ℤ₉.',
      'Forgetting that 0 still has no inverse in a field: you can divide by anything except 0.',
    ],
    seenIn: ['r4-crucible'],
    figures: [],
  },
  {
    id: 'fast-powers',
    title: 'Fast Powers & Fermat’s Test',
    region: 'arcanum',
    intuition:
      'Multiplying 3 by itself a hundred times is slow. Squaring doubles the exponent in one stroke, so a handful of squarings climbs to 3¹⁰⁰. Fast powers turn Fermat’s little theorem into a test that can tell, in moments, that a huge number is not prime.',
    definition:
      'Square-and-multiply computes bᵏ on a clock of n by reading k in binary. Start from b¹. For each binary digit after the first, square (doubling the exponent), and if that digit is 1, also multiply by b (adding 1). Reduce after every step so the numbers stay small. It takes one squaring per digit after the first and one multiplication per extra 1.',
    example:
      '100 = 1100100₂. b¹ → square b² → multiply b³ → square b⁶ → square b¹² → square b²⁴ → multiply b²⁵ → square b⁵⁰ → square b¹⁰⁰: 8 steps instead of 99. With b = 3 on a clock of 101, the last step gives 3¹⁰⁰ = 1, just as Fermat’s little theorem promises for the prime 101.',
    theorem: {
      name: 'Fermat’s test',
      statement: 'If bⁿ⁻¹ ≠ 1 on a clock of n for some b that shares no factor with n, then n is not prime.',
      why: 'If n were prime, Fermat’s little theorem would force bⁿ⁻¹ = 1. So a single failing base proves n composite, without finding any factor. With fast powers the test needs only about twice as many multiplications as n has binary digits.',
    },
    mistakes: [
      'Taking bⁿ⁻¹ = 1 as proof that n is prime: 4¹⁴ = 1 on a clock of 15, and 2³⁴⁰ = 1 on a clock of 341 = 11 × 31. Such bases are lying witnesses.',
      'Hoping enough bases will always expose a liar: the Carmichael number 561 = 3 × 11 × 17 fools the test for every base sharing no factor with it. Real primality tests use a stronger check (Miller–Rabin).',
      'Forgetting to reduce after each step: 3¹⁰⁰ has 48 digits, but nothing on the ladder ever needs to exceed 100 × 100.',
    ],
    seenIn: ['a1-stair'],
    figures: [],
  },
  {
    id: 'crt',
    title: 'The Chinese Remainder Theorem',
    region: 'arcanum',
    intuition: 'Two clocks tick together, one of 3 marks and one of 5. Every number from 0 to 14 shows a different pair of readings, so the pair tells you the number. One clock of 15 is the same as two small clocks side by side.',
    definition:
      'If m and n share no factor, then for any readings r and s there is exactly one x among 0, …, mn − 1 with x ≡ r (mod m) and x ≡ s (mod n). In the language of rings, ℤₘₙ ≅ ℤₘ × ℤₙ: adding and multiplying on the big clock is the same as doing it on both small clocks at once.',
    example:
      'x ≡ 2 (mod 3) and x ≡ 4 (mod 5). The numbers below 15 that read 4 on the clock of 5 are 4, 9 and 14, and only 14 leaves 2 on the clock of 3. So x = 14, and also 29, 44, and so on. On clocks of 4 and 6, which share the factor 2, no number reads 1 and 2: the first reading says odd, the second says even.',
    theorem: {
      name: 'Chinese Remainder Theorem',
      statement: 'If m and n share no factor, then x ↦ (x mod m, x mod n) matches the numbers of ℤₘₙ one to one with the pairs of ℤₘ × ℤₙ, and it respects + and ×.',
      why: 'If x and y below mn gave the same pair, m and n would both divide x − y, and so would mn, since they share no factor. Then x = y. So different numbers give different pairs, and as there are mn of each, every pair is met.',
    },
    mistakes: [
      'Using clocks that share a factor: on clocks of 4 and 6 only 12 of the 24 pairs are met, each by two numbers below 24.',
      'Stopping at one answer: 14 is the only answer below 15, but 29, 44, … read the same on both clocks.',
      'Thinking ℤ₄ is ℤ₂ × ℤ₂: 2 and 2 share a factor, and ℤ₄ has an element of order 4 while ℤ₂ × ℤ₂ has none.',
    ],
    seenIn: ['a2-clocks'],
    figures: [],
  },
  {
    id: 'rsa',
    title: 'RSA: Sealing with Primes',
    region: 'arcanum',
    intuition: 'A seal that anyone can close but only one person can open. Multiplying two primes is easy; recovering them from their product is so hard that the product can be shown to the whole world, and the secret stays safe.',
    definition:
      'Choose two different primes p and q, and let n = pq and φ(n) = (p − 1)(q − 1). Pick e sharing no factor with φ(n), and d with e × d ≡ 1 (mod φ(n)). The public key is (n, e): a message m below n is sealed as c = mᵉ on a clock of n. The private key is d: unsealing computes cᵈ, which is m again.',
    example: 'p = 11 and q = 13 give n = 143 and φ(n) = 120. With e = 7, d must satisfy 7d ≡ 1 (mod 120): 721 = 7 × 103, so d = 103. The message 42 seals to 42⁷ = 81 on a clock of 143, and 81¹⁰³ = 42 again.',
    theorem: {
      name: 'Euler’s theorem',
      statement: 'If m shares no factor with n, then mᵠ⁽ⁿ⁾ = 1 on a clock of n, where φ(n) counts the numbers from 1 to n that share no factor with n.',
      why: 'Multiplying the φ(n) units of ℤₙ by m only shuffles them, so their product P satisfies mᵠ⁽ⁿ⁾ × P = P, and P, a unit, can be cancelled. So mᵉᵈ = m¹⁺ᵏᵠ⁽ⁿ⁾ = m × (mᵠ⁽ⁿ⁾)ᵏ = m. For n = pq it holds even when m is a multiple of p or q, by the Chinese Remainder Theorem.',
    },
    mistakes: [
      'Choosing e with a factor in common with φ(n): with n = 143 and e = 3, 3 divides 120, no d exists, and different messages seal to the same number.',
      'Inverting e on a clock of n instead of φ(n): d must undo e in the exponent, and exponents count round φ(n).',
      'Trusting small primes: the captured key 323 = 17 × 19 falls to a few trial divisions, after which φ(n) = 288 and d = 173 follow at once. Real keys use primes hundreds of digits long.',
    ],
    seenIn: ['a4-seal'],
    figures: [],
  },
  {
    id: 'diffie-hellman',
    title: 'The Secret Handshake: Diffie–Hellman',
    region: 'arcanum',
    intuition:
      'Two people who have never met can agree on a secret while everyone listens. Each mixes a private ingredient into a public one and shouts the result. Mixing is easy; unmixing is hopeless, and yet both end up holding the same mixture.',
    definition:
      'Publicly choose a prime p and a generator g of 𝔽ₚ. The first party picks a secret a and announces A = gᵃ; the second picks a secret b and announces B = gᵇ. The first computes Bᵃ, the second Aᵇ, and both equal gᵃᵇ: the shared key. A listener knows p, g, A and B, but neither a nor b.',
    example:
      'On a clock of 23 with g = 5, take secrets a = 6 and b = 15. The envoys shout A = 5⁶ = 8 and B = 5¹⁵ = 19. Then 19⁶ = 2 and 8¹⁵ = 2: both hold the key 2, which is 5⁹⁰. The listener’s best guess from what was shouted, 8 × 19 = 152, leaves 14: the wrong key.',
    theorem: {
      name: 'The discrete logarithm',
      statement: 'If g is a generator of 𝔽ₚ, every non-zero y equals gˣ for exactly one x among 1, …, p − 1: the discrete logarithm of y. Computing gˣ from x is fast; no fast way is known to find x from gˣ when p is large.',
      why: 'g has order p − 1, so its powers g, g², …, gᵖ⁻¹ are p − 1 different non-zero values: all of them, each once. Fast powers climb from x to gˣ in about twice as many steps as x has binary digits, but going back seems to need a search through a large share of the exponents.',
    },
    mistakes: [
      'Choosing a g that is not a generator: if its order is 4, the key can take only four values, and the listener simply tries them all.',
      'Thinking the shouted numbers combine into the key: gᵃ × gᵇ = gᵃ⁺ᵇ, not gᵃᵇ. Without one of the secrets the key stays out of reach.',
      'Using a small prime: the overheard handshake on a clock of 101 falls to one page of powers, where 59 = 2²⁹. Real handshakes use primes hundreds of digits long, or elliptic curves.',
    ],
    seenIn: ['a3-handshake'],
    figures: [],
  },
  {
    id: 'fields',
    title: 'Fields & Their Axioms',
    region: 'fieldlands',
    intuition:
      'A field is a number system where all four kinds of arithmetic work: you can add, subtract, multiply, and divide by anything except 0. The fractions are the everyday example, but some fields are finite, like the clocks with a prime number of marks.',
    definition:
      'A field is a set F with two operations + and × such that (F, +) is an abelian group with identity 0; (F ∖ {0}, ×) is an abelian group with identity 1; and × distributes over +. Equivalently: a commutative ring with 1 ≠ 0 in which every non-zero element has a multiplicative inverse.',
    example:
      'ℚ, ℝ and ℤ₅ are fields: in ℤ₅, 2 × 3 = 6 leaves 1, so 2⁻¹ = 3. ℤ₂ = {0, 1} with 1 + 1 = 0 is the smallest field. ℕ is not a field, since 2 has no negative; ℤ is not, since 2 has no inverse; and ℤ₈ is not, since 2 × 4 = 0 leaves 2 without an inverse.',
    theorem: {
      name: 'A field has no zero divisors',
      statement: 'In a field, a × b = 0 only when a = 0 or b = 0. So every field is an integral domain, and ℤₙ can only be a field when n is prime.',
      why: 'Suppose a × b = 0 and a ≠ 0. Multiply both sides by a⁻¹: b = a⁻¹ × a × b = a⁻¹ × 0 = 0.',
    },
    mistakes: [
      'Asking 0 for an inverse: 0 × x is always 0, so no field gives 0 an inverse, and none needs to.',
      'Thinking a bigger realm is more likely to be a field: ℤ₉ has more elements than ℤ₅ but is not a field, since 3 × 3 = 0.',
      'Forgetting the negatives: ℕ fails as a field before division even comes up.',
    ],
    seenIn: ['f1-crystals'],
    figures: [],
  },
  {
    id: 'fermat',
    title: "Fermat's Little Theorem",
    region: 'fieldlands',
    intuition:
      'Take any non-zero number on a clock with a prime number p of marks and keep multiplying it by itself. Sooner or later it comes back to 1, and it is always back at 1 by the (p − 1)th power. One step before that sits its inverse.',
    definition: 'For a prime p and any a not divisible by p, aᵖ⁻¹ = 1 in 𝔽ₚ (that is, aᵖ⁻¹ ≡ 1 mod p). The order of a is the least k ≥ 1 with aᵏ = 1; it always divides p − 1.',
    example: 'In 𝔽₇: 2, 4, 1 (order 3), 3, 2, 6, 4, 5, 1 (order 6), and 6, 1 (order 2). Every a⁶ = 1, so a⁻¹ = a⁵: 3⁵ = 243 leaves 5, and 3 × 5 = 15 leaves 1. In 𝔽₁₃, a⁻¹ = a¹¹.',
    theorem: {
      name: 'Inverses by powers',
      statement: 'In 𝔽ₚ, the inverse of every non-zero a is aᵖ⁻².',
      why: 'The non-zero elements form a group of p − 1 elements under ×. The powers of a form a subgroup whose size is the order of a, so by Lagrange the order divides p − 1, and aᵖ⁻¹ = 1. Then a × aᵖ⁻² = aᵖ⁻¹ = 1.',
    },
    mistakes: [
      'Taking aᵖ⁻¹ for the inverse: aᵖ⁻¹ is 1 itself. The inverse is one power earlier, aᵖ⁻².',
      'Thinking every element needs all p − 1 steps to return: in 𝔽₇, 2³ = 1 already. The order only has to divide p − 1.',
      'Using it on a clock that is not prime: in ℤ₈, 2 never comes back to 1, since its powers reach 0.',
    ],
    seenIn: ['f2-mirror'],
    figures: [],
  },
  {
    id: 'generators',
    title: 'Generators & Primitive Roots',
    region: 'fieldlands',
    intuition: 'In a finite field, some elements are so restless that multiplying by them again and again visits every non-zero element before coming home to 1. One such element is enough to build all the others as its powers.',
    definition:
      'A generator (or primitive root) of 𝔽ₚ is an element g whose order is p − 1: its powers g, g², …, gᵖ⁻¹ = 1 are all the non-zero elements. The non-zero elements of every finite field form a cyclic group under ×, so a generator always exists.',
    example: 'In 𝔽₁₁, the powers of 2 are 2, 4, 8, 5, 10, 9, 7, 3, 6, 1: every non-zero element, so 2 is a generator. 3 is not: 3, 9, 5, 4, 1 stops after five. The generators of 𝔽₁₁ are 2, 6, 7 and 8.',
    theorem: {
      name: 'Counting generators',
      statement: 'If g is a generator of 𝔽ₚ, then gᵏ is a generator exactly when gcd(k, p − 1) = 1. So 𝔽ₚ has exactly φ(p − 1) generators.',
      why: 'The order of gᵏ is (p − 1) / gcd(k, p − 1): its powers land only on the multiples of gcd(k, p − 1) among the exponents. That is all p − 1 of them exactly when the gcd is 1.',
    },
    mistakes: [
      'Expecting every element other than 1 to be a generator: in 𝔽₁₁, 10 = −1 has order 2.',
      'Counting generators with φ(p) instead of φ(p − 1): 𝔽₁₁ has φ(10) = 4 generators, not 10.',
      'Thinking 2 is always a generator: it is in 𝔽₁₁ and 𝔽₁₃, but in 𝔽₇, 2³ = 1.',
    ],
    seenIn: ['f3-prism'],
    figures: [],
  },
  {
    id: 'finite-fields',
    title: 'Finite Fields of Every Prime Power',
    region: 'fieldlands',
    intuition:
      'The clocks with a prime number of marks are fields, but they are not the only finite ones. By adding a new element α that obeys a single rule, such as α² = α + 1, you can build a field with four elements, eight, nine, or any power of a prime.',
    definition:
      'For every prime p and every n ≥ 1 there is a field with pⁿ elements, written GF(pⁿ), and it is unique up to renaming. It can be built as the polynomials over 𝔽ₚ of degree less than n, multiplied modulo an irreducible polynomial of degree n. No other sizes are possible.',
    example:
      '𝔽₄ = {0, 1, α, α + 1}, with x + x = 0 and α² = α + 1. Then α(α + 1) = α² + α = 1 and (α + 1)² = α² + 1 = α. ℤ₄ is a different ring of four elements, and not a field, since 2 × 2 = 0. With α³ = α + 1 over 𝔽₂ you get 𝔽₈, where α⁷ = 1 and every element other than 0 and 1 is a generator, since 7 is prime.',
    theorem: {
      name: 'The size of a finite field',
      statement: 'Every finite field has pⁿ elements for some prime p and some n ≥ 1, and for every such pⁿ there is exactly one field of that size, up to renaming.',
      why: 'Adding 1 to itself must reach 0 after some prime number p of steps (if p factored, its factors would be zero divisors). The field is then a vector space over 𝔽ₚ, so it has pⁿ elements, one for each choice of n coordinates.',
    },
    mistakes: [
      'Thinking the field of four is ℤ₄: in ℤ₄, 2 × 2 = 0, so it is not a field at all.',
      'Expecting a field of any size: there is no field with 6 or 10 elements.',
      'Forgetting that in 𝔽₄ every x + x = 0, so subtracting is the same as adding.',
    ],
    seenIn: ['f4-spire'],
    figures: [],
  },
  {
    id: 'irreducibles',
    title: 'Irreducible Polynomials',
    region: 'fieldlands',
    intuition: 'Polynomials can be multiplied and factored just like whole numbers. The ones that cannot be split into smaller pieces play the part of the primes, but which ones they are depends on the field you count in.',
    definition:
      'A polynomial f of degree at least 1 over a field F is irreducible if it cannot be written as g × h with g and h of lower degree. A root r in F, where f(r) = 0, splits off the factor x − r, so a polynomial of degree 2 or 3 is irreducible exactly when it has no root in F. An irreducible of degree n over 𝔽ₚ, used as the rule for α, builds the field of pⁿ elements.',
    example:
      'x² + 1 has no root in 𝔽₃: 0² + 1 = 1, 1² + 1 = 2 and 2² + 1 = 5, which leaves 2. So it is irreducible there. In 𝔽₅, 2² + 1 = 5 = 0, and x² + 1 = (x + 2)(x + 3). Over 𝔽₂ the only irreducible cubics are x³ + x + 1 and x³ + x² + 1.',
    theorem: {
      name: 'Unique factorisation',
      statement: 'Every polynomial of degree at least 1 over a field is a constant times a product of monic irreducible polynomials, and these are unique apart from their order.',
      why: 'Over a field, polynomials can be divided with a remainder just like whole numbers, so Euclid’s algorithm works, and an irreducible that divides a product must divide one of its factors. From there the proof is the same as for the prime factorisation of numbers.',
    },
    mistakes: [
      'Judging degree 4 by its roots alone: x⁴ + x² + 1 has no root in 𝔽₂, yet it is (x² + x + 1)².',
      'Forgetting the field: x² + 1 is irreducible over 𝔽₃ and 𝔽₇, but splits over 𝔽₅ and 𝔽₁₃.',
      'Expanding (x + a)ᵖ term by term in 𝔽ₚ: every middle coefficient is a multiple of p, so (x + a)ᵖ = xᵖ + aᵖ. The freshman’s dream comes true.',
    ],
    seenIn: ['f4-spire'],
    figures: [],
  },
  {
    id: 'interpolation',
    title: 'Interpolation & Secret Sharing',
    region: 'fieldlands',
    intuition: 'Two points fix a line, and three fix a parabola. This works just as well in a finite field, and it has two uses: rebuilding values that were lost, and splitting a secret so that only a group together can recover it.',
    definition:
      'Given k points (x₁, y₁), …, (xₖ, yₖ) with different xᵢ in a field, exactly one polynomial of degree less than k passes through them all. Lagrange’s formula builds it: f(x) = Σ yᵢ × Lᵢ(x), where Lᵢ(x) = Π (x − xⱼ) / (xᵢ − xⱼ), over j ≠ i, is 1 at xᵢ and 0 at the other points.',
    example:
      'The torn scroll’s spell 2x² + 5x + 3 over 𝔽₇ has the values 3, 3, 0, 1, 6 at x = 0 to 4. Any three of the four that survived rebuild it, the fourth checks it, and the torn value f(3) = 1 follows. To share the code 7 among five keyholders over 𝔽₁₃, use f(x) = 5x² + 3x + 7: keyholders 2, 3 and 5 hold 7, 9 and 4, and Lagrange gives f(0) = 7 × 5 + 9 × 8 + 4 × 1 = 111, which leaves 7.',
    theorem: {
      name: 'Uniqueness of interpolation',
      statement: 'Over a field, a polynomial of degree less than k is fixed by its values at any k different points.',
      why: 'If two such polynomials agreed at k points, their difference would have degree less than k but k roots. A non-zero polynomial of degree d has at most d roots, since each root splits off a factor x − r. So the difference is 0.',
    },
    mistakes: [
      'Interpolating in ℤₙ when n is not prime: Lagrange divides by xᵢ − xⱼ, which may have no inverse, and the answer need not be unique. In ℤ₄, 2x and 0 agree at both x = 0 and x = 2.',
      'Thinking two shares narrow down the secret: for every guess s there is exactly one quadratic through (0, s) and the two shares, so no guess is better than another.',
      'Hiding the secret in a line (a₂ = 0) for a three-of-five vault: then any two keyholders already know it.',
    ],
    seenIn: ['c4-chart'],
    figures: [],
  },
  {
    id: 'parity-check',
    title: 'Parity Checks & Error Detection',
    region: 'codeholm',
    intuition:
      'Add one extra lantern to a message so that the number of lit lanterns is always even. If a single lantern flips on the way, the count turns odd, and the receiver knows something went wrong, even without knowing the message.',
    definition:
      'A parity bit is added to a message of bits so that the number of 1s is even: in 𝔽₂, the bits of every codeword add up to 0. The receiver adds them up again, and a sum of 1 shows an error. This is the simplest error-detecting code: of the 2⁸ = 256 words of eight bits, exactly the 128 of even weight are codewords.',
    example:
      'In the harbour’s signal book, I is 1001001: three 1s, so its parity bit is 1, and it is sent as 1001001 1, with four 1s. If the storm flips its third bit, 1011001 1 arrives with five 1s, an odd count, and the keeper asks for it again. S is 1010011, with four 1s already, so its parity bit is 0.',
    theorem: {
      name: 'What parity can and cannot see',
      statement: 'A parity check detects every error that flips an odd number of bits, and misses every error that flips an even number. It never says which bit flipped.',
      why: 'Each flip changes the number of 1s by one, up or down, and so changes whether it is even. An odd number of flips leaves it changed; an even number changes it back. Any single flip turns the sum to 1 in the same way, wherever it is.',
    },
    mistakes: [
      'Thinking an even count proves a signal clean: two flips cancel, and the wrong letter slips through.',
      'Thinking the parity bit itself is safe: if it flips, the count turns odd too, and the signal is sent again even though its letter was right.',
      'Expecting parity to mend an error: it only says that something flipped, not where. Mending needs more checks, as in the Seven-Lantern Tower.',
    ],
    seenIn: ['c1-lanterns'],
    figures: [],
  },
  {
    id: 'hamming-distance',
    title: 'Hamming Distance & Minimum Distance',
    region: 'codeholm',
    intuition:
      'Count the lanterns in which two signals differ: that is how far apart they are. A storm that flips one lantern moves a signal one step. If every two words of a signal book stand at least three steps apart, a signal moved by one step is still nearest to the word that was sent, and the keeper can mend it.',
    definition:
      'The Hamming distance d(x, y) between two words of the same length is the number of positions where they differ; it equals the weight of x + y over 𝔽₂. The minimum distance d of a code is the smallest distance between two different codewords. Decoding to the nearest codeword reads every received word as the codeword closest to it.',
    example:
      'The book Calm 00000, Anchor 11100, Sail 00111, Help 11011 has distances 3, 3, 4, 4, 3 and 3, so its minimum distance is 3. If 01111 arrives, it is 1 from Sail and at least 2 from every other word: it is read as Sail, and its second lantern is mended.',
    theorem: {
      name: 'What a distance buys',
      statement: 'A code of minimum distance d detects every error of at most d − 1 flips, and nearest-codeword decoding corrects every error of at most ⌊(d − 1)/2⌋ flips.',
      why: 'Fewer than d flips cannot turn one codeword into another, so the received word is not a codeword and the error shows. If t flips with 2t < d happen, the received word is t from the codeword sent and, by the triangle inequality, at least d − t > t from any other, so the nearest codeword is the right one.',
    },
    mistakes: [
      'Counting lit lanterns instead of differing ones: two signals with three lit lanterns each can be 0, 2, 4 or 6 apart, depending on which lanterns they share.',
      'Thinking distance 2 is enough to mend one flip: a single flip can land exactly halfway, one step from each word.',
      'Mixing up catching and mending: distance 3 catches two flips but mends only one.',
    ],
    seenIn: ['c2-distance'],
    figures: [],
  },
  {
    id: 'hamming-code',
    title: 'The Hamming Code',
    region: 'codeholm',
    intuition:
      'Number seven lanterns 1 to 7 and give the tower three checks, numbered 1, 2 and 4. Each check watches the lanterns whose number uses it when written as a sum of 1, 2 and 4. If one lantern flips, the checks that turn odd add up to its number, so the keeper knows exactly which lantern to mend.',
    definition:
      'The Hamming code of length 7 sends 4 message bits in positions 3, 5, 6 and 7 and 3 check bits in positions 1, 2 and 4. Check c is set so that the bits in the positions whose binary writing contains c add up to 0 in 𝔽₂. The syndrome of a received word is the sum of the failing checks; it is 0 for a codeword and equals the position of the error when one bit has flipped.',
    example:
      'Berth 11 is 1011 in binary, written on lanterns 3, 5, 6 and 7 as 1, 0, 1, 1. Check 1 sees lanterns 3, 5, 7: 1 + 0 + 1, even, so lantern 1 stays dark. Check 2 sees 3, 6, 7: three lit, so lantern 2 is lit. Check 4 sees 5, 6, 7: two lit, so lantern 4 stays dark. The signal is 0110011. If lantern 6 flips, checks 2 and 4 turn odd, and 2 + 4 = 6.',
    theorem: {
      name: 'The Hamming code is perfect',
      statement: 'The Hamming code has 16 codewords of length 7 and minimum distance 3. Every one of the 2⁷ = 128 words of length 7 is a codeword or lies at distance 1 from exactly one codeword.',
      why: 'A flip at position n changes exactly the checks in the binary writing of n, so different single flips give different syndromes, and none gives 0: two codewords cannot be one or two flips apart. Each codeword and its 7 neighbours make 8 words, and 16 × 8 = 128, so these groups fill every word without overlapping.',
    },
    mistakes: [
      'Thinking a check lantern cannot flip: if it does, only its own check turns odd, and the keeper mends the check lantern while the message was right.',
      'Mending after two flips: the odd checks then point at a third lantern, and the mend adds a third error.',
      'Forgetting that the check lanterns count in their own circle: each check wants the whole circle even, its gold-rimmed lantern included.',
    ],
    seenIn: ['c3-tower'],
    figures: [],
  },
  {
    id: 'reed-solomon',
    title: 'Reed–Solomon Codes',
    region: 'codeholm',
    intuition:
      'Write a message as a polynomial and send more of its values than the polynomial needs. A line is fixed by two of its points, a curve of degree 2 by three, so the extra values repeat the message in a way that survives losing some of them, and even exposes a value that lies.',
    definition:
      'Over a finite field 𝔽_q, a Reed–Solomon code turns a message of k numbers into a polynomial f of degree less than k and sends its values f(x₁), …, f(xₙ) at n different points, n ≤ q. Any k of the values give f back by interpolation, so up to n − k lost values (erasures) can be rebuilt. Its minimum distance is n − k + 1.',
    example:
      'Over 𝔽₇, the line f(x) = 2 + 3x sent at x = 0, …, 6 is 2, 5, 1, 4, 0, 3, 6. If only the first two survive, the step 5 − 2 = 3 gives every other value. The curve 2x² + x + 1 gives 1, 4, 4, 1, 2, 0, 2: its steps are +3, +0, +4, +1, +5, +2, and they grow by +4 each time, so any three values rebuild the rest.',
    theorem: {
      name: 'The Singleton bound is met',
      statement:
        'Two different polynomials of degree less than k agree in at most k − 1 points, so a Reed–Solomon code of length n has minimum distance n − k + 1, the largest any code with k message symbols and length n can have. It rebuilds n − k erasures and corrects ⌊(n − k)/2⌋ errors.',
      why: 'If f and g agree at k points, f − g has degree less than k and k roots, so it is the zero polynomial. Hence two codewords differ in at least n − (k − 1) places. No code can do better: deleting any n − k positions must still tell all qᵏ messages apart.',
    },
    mistakes: [
      'Forgetting to wrap round: in 𝔽₇ the step from 5 to 1 is +3, because 5 + 3 = 8, which is 1 once a 7 is taken away.',
      'Thinking the lost values must be at the end: any k surviving values, wherever they stand, fix the polynomial.',
      'Expecting errors to be as easy as erasures: a lost value announces itself, a wrong one hides, so mending errors needs twice the spare values.',
    ],
    seenIn: ['c4-chart'],
    figures: [],
  },
];

export const codexById = (id: string) => CODEX.find((c) => c.id === id)!;
