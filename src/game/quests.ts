import { bipartition, components, degree, eulerInfo, findHamiltonianPath, hasCycle, isBipartite, isConnected, isStronglyConnected, isTree, matchingInfo, type Graph } from '../math/graph';
import type { GroupRule } from '../math/group';
import { andThen, inverse, order, parity, samePerm, type Perm } from '../math/perm';
import { isFermatLiar } from '../math/cipher';
import { isPow2 } from '../math/code';
import { isFieldRule, qorder, qzeroPartners } from '../math/field';
import { isIdempotent, isNilpotent, mul, multOrder, solutions } from '../math/ring';
import type { LevelId } from './content';
import type { RegionId } from './regions';

export type QuestKind = 'main' | 'side' | 'discovery';

export interface QuestReward {
  gold: number;
  knowledge: number;
  xp: number;
}

export interface QuestDef {
  id: string;
  kind: QuestKind;
  title: string;
  objective: string;
  reward: QuestReward;
  /** Main quests complete with a level. */
  level?: LevelId;
  /** Side/discovery quests complete when the Graph Lab graph satisfies this… */
  check?: (g: Graph) => boolean;
  /** …or when the Group Lab's bench does. */
  groupCheck?: (v: GroupLabView) => boolean;
  /** …or when the Permutation Lab's bench does. */
  permCheck?: (v: PermLabView) => boolean;
  /** …or when the Ring Lab's bench does. */
  ringCheck?: (v: RingLabView) => boolean;
  /** …or when the Field Lab's bench does. */
  fieldCheck?: (v: FieldLabView) => boolean;
  /** …or when the Code Lab's bench does. */
  codeCheck?: (v: CodeLabView) => boolean;
  /** …or when the Cipher Lab's bench does. */
  cipherCheck?: (v: CipherView) => boolean;
  hint?: string;
  /** The Royal Codex entry that explains the idea behind the quest. */
  concept?: string;
}

/** What is on the Group Lab's bench, for its quests to check. */
export interface GroupLabView {
  bench: 'explore' | 'rule';
  family: 'cyclic' | 'dihedral';
  n: number;
  selected: string | null;
  selectedOrder: number | null;
  /** How many generators the group on the bench has. */
  generators: number;
  rule: string;
  m: number;
  /** The laws the rule on the bench breaks (null on the explore bench). */
  broken: GroupRule[] | null;
}

/** What is on the Permutation Lab's bench: one permutation to explore, or two to compose. */
export interface PermLabView {
  bench: 'explore' | 'compose';
  n: number;
  /** The permutation being explored, or the first of the pair (σ). */
  p: Perm;
  /** The second of the pair (τ), on the compose bench only. */
  q: Perm | null;
}

/** What is on the Cipher Lab's bench, tool by tool. */
export type CipherView =
  | { tool: 'ladder'; base: number; mod: number; target: number; e: number; steps: number; value: number }
  | { tool: 'crt'; m1: number; m2: number; r1: number; r2: number; x: number | null }
  | { tool: 'seal'; p: number; q: number; e: number; d: number; n: number; roundTrips: number }
  | { tool: 'crack'; factored: boolean; cracked: boolean }
  | { tool: 'dh'; p: number; g: number; a: number; b: number; order: number; key: number }
  | { tool: 'spy'; found: boolean };

/** What is on the Ring Lab's bench: the tables of ℤₙ with one element picked, or an equation a × x = c. */
export interface RingLabView {
  bench: 'tables' | 'solve';
  n: number;
  /** The element picked on the tables bench, or the a of a × x = c. */
  a: number;
  /** The c of a × x = c, on the solve bench only. */
  c: number | null;
}

/** One realm of the two-realms tool: the polynomial read over 𝔽ₚ. */
export interface PolyRealm {
  p: number;
  degree: number;
  irreducible: boolean;
  splits: boolean;
  /** It is (x + a)ᵖ = xᵖ + aᵖ with a ≠ 0. */
  dream: boolean;
}

/** What is on the Field Lab's polynomial bench, tool by tool. */
export type PolyView =
  { tool: 'realms'; realms: PolyRealm[] } | { tool: 'hunt'; p: number; d: number; exact: boolean } | { tool: 'scroll'; matches: number; survivors: number } | { tool: 'keys'; degree: number; holders: number; opened: boolean };

/** What is on the Field Lab's bench: an element of a prime field 𝔽ₚ, a rule α² = sα + t over 𝔽ₚ with one element a + bα picked (numbered a + b·p), or a tool of the polynomial bench. */
export interface FieldLabView {
  bench: 'powers' | 'rule' | 'poly';
  p: number;
  a: number;
  /** The rule, on the rule bench only. */
  s: number | null;
  t: number | null;
  /** The α² coefficient of a rule α³ = uα² + sα + t; null for a rule α² = sα + t. */
  u?: number | null;
  /** The polynomial bench's tool, on that bench only. */
  poly?: PolyView;
}

/** What is on the Code Lab: the Hamming bench, or the Code bench's signal book. */
export type CodeLabView = HammingView | BookView | RsView;

/** What is on the Reed–Solomon bench. */
export interface RsView {
  bench: 'rs';
  p: number;
  /** The message length: f has degree less than k. */
  k: number;
  /** The strips sent. */
  n: number;
  /** Strips torn away, and strips forged to a wrong value. */
  tears: number;
  lies: number;
  /** Whether the strips that survive give back exactly the message sent, and no other. */
  restored: boolean;
}

export interface BookView {
  bench: 'book';
  /** Lanterns per word. */
  len: number;
  words: number[][];
  /** The least distance between two words; null for a book of one word. */
  d: number | null;
  /** Whether the words' mending zones fill every row exactly once. */
  perfect: boolean;
}

export interface HammingView {
  bench: 'hamming';
  /** 7 lanterns with 3 checks, or 15 with 4. */
  len: 7 | 15;
  msg: number[];
  /** The lanterns the storm flipped, in order. */
  flips: number[];
  /** The odd checks added up: the lantern the tower would mend, or 0. */
  syndrome: number;
  /** Whether mending gives back the word that was sent. */
  mendedRight: boolean;
}

export type LabTab = 'graph' | 'group' | 'perm' | 'ring' | 'field' | 'code' | 'cipher';
export const LAB_NAME: Record<LabTab, string> = { graph: 'Graph Lab', group: 'Group Lab', perm: 'Permutation Lab', ring: 'Ring Lab', field: 'Field Lab', code: 'Code Lab', cipher: 'Cipher Lab' };

const ruleOf = (v: FieldLabView) => (v.bench === 'rule' && v.s !== null && v.t !== null ? (v.u != null ? { p: v.p, s: v.s, t: v.t, u: v.u } : { p: v.p, s: v.s, t: v.t }) : null);

/** The lab a side or discovery quest is built in, and the region that opens it. */
export const labOf = (q: QuestDef): { tab: LabTab; region: RegionId } | null =>
  q.cipherCheck
    ? { tab: 'cipher', region: 'arcanum' }
    : q.codeCheck
      ? { tab: 'code', region: 'codeholm' }
      : q.fieldCheck
        ? { tab: 'field', region: 'fieldlands' }
        : q.ringCheck
          ? { tab: 'ring', region: 'ringheim' }
          : q.permCheck
            ? { tab: 'perm', region: 'permutopia' }
            : q.groupCheck
              ? { tab: 'group', region: 'symmetria' }
              : q.check
                ? { tab: 'graph', region: 'graphoria' }
                : null;

const undirected = (g: Graph) => !g.directed;

export const QUESTS: QuestDef[] = [
  {
    id: 'main-connect',
    kind: 'main',
    title: 'Reconnect the Five Villages',
    objective: 'Link all five villages of Graphoria using as few roads as possible.',
    level: 'g1-connect',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-euler',
    kind: 'main',
    title: 'Deliver the Royal Parcel',
    objective: 'Find a courier route that travels every road exactly once.',
    level: 'g2-euler',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-hamilton',
    kind: 'main',
    title: 'Retrace the Royal Progress',
    objective: 'Find a route through every village exactly once.',
    level: 'g3-hamilton',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-mst',
    kind: 'main',
    title: 'Build the Golden Network',
    objective: 'Connect every settlement for the least gold possible.',
    level: 'g4-mst',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-guilds',
    kind: 'main',
    title: 'Give Every Guild a Workshop',
    objective: 'House every guild in a workshop it can use, or prove that no plan can.',
    level: 'g5-guilds',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-seal',
    kind: 'main',
    title: 'Reset the Temple Seal',
    objective: 'Find every way the square seal of Symmetria can sit in its frame.',
    level: 's1-seal',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-altars',
    kind: 'main',
    title: 'Light the True Altars',
    objective: "Judge the five altars of the Oracle's Hall: which are true groups, and which law each false one breaks.",
    level: 's2-altars',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-bells',
    kind: 'main',
    title: 'Ring Every Bell',
    objective: 'Find every stride that rings all twelve bells of the Bell Tower.',
    level: 's3-bells',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-sanctum',
    kind: 'main',
    title: 'Find Every Closed Circle',
    objective: "Find every closed circle of the square's moves in the Inner Sanctum.",
    level: 's4-sanctum',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-banners',
    kind: 'main',
    title: 'Bring the Banners Home',
    objective: 'Write down the bell rule of the Banner Towers, then ring until every banner is home.',
    level: 'p1-banners',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-bridge',
    kind: 'main',
    title: "Undo the Bridge's Turns",
    objective: 'Work out where the Clockwork Bridge sends each cart, then build the return gear that brings them all home.',
    level: 'p2-bridge',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-dance',
    kind: 'main',
    title: 'Write Every Dance',
    objective: "Trace the rings of the Dancers' Square, and turn a figure written in rings back into a two-line card.",
    level: 'p3-dance',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-market',
    kind: 'main',
    title: 'Sort the Market Stalls',
    objective: 'Sort the Swap Market two stalls at a time, and tell the guild which rows are even and which are odd.',
    level: 'p4-market',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-cauldron',
    kind: 'main',
    title: "Rewrite the Alchemists' Ledger",
    objective: 'Work out where each recipe leaves the Great Cauldron, then test the alchemists’ shortcut on recipes of your own.',
    level: 'r1-cauldron',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-flasks',
    kind: 'main',
    title: 'Find the Flasks That Annihilate',
    objective: 'Mix flasks in the Hall of Flasks until you have found every one that can annihilate, then sort the ten-measure shelf by reasoning alone.',
    level: 'r2-flasks',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-keys',
    kind: 'main',
    title: 'Forge a Key for Every Lock',
    objective: 'Forge a key for every lock in the Key Forge that has one, name the locks that have none, then use the keys to open the vault door.',
    level: 'r3-keys',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-crucible',
    kind: 'main',
    title: 'Find the Pure Cauldrons',
    objective: 'Put every crucible from 4 to 12 measures to the trial, name the pure ones, then forge a key for every flask of the Seven-Crucible.',
    level: 'r4-crucible',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-crystals',
    kind: 'main',
    title: 'Wake the Crystals That Are Fields',
    objective: 'Test the realms held by the sleeping crystals, wake every one that is a field, and find an element that breaks each of the others.',
    level: 'f1-crystals',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-mirror',
    kind: 'main',
    title: 'Find Every Inverse by Powers',
    objective: 'Raise each stone of the Mirror Pool until it comes back to 1 and find its inverse, then find the one power that inverts every stone of the pool of thirteen.',
    level: 'f2-mirror',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-prism',
    kind: 'main',
    title: 'Find a Turn That Lights Every Face',
    objective: 'Turn the prism of eleven until you have found every turn that lights all ten faces, then name the bright turns of the prism of thirteen by reasoning alone.',
    level: 'f3-prism',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-spire',
    kind: 'main',
    title: 'Build a Field of Four',
    objective: 'Choose how α and α + 1 multiply so that the four spires make a field, and raise the Four-Fold Spire.',
    level: 'f4-spire',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-lanterns',
    kind: 'main',
    title: 'Catch the Storm-Struck Signals',
    objective: 'Set the parity lantern of each signal the isle sends, then judge every signal that comes in: accept the clean ones and ask again for any the storm has struck.',
    level: 'c1-lanterns',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-distance',
    kind: 'main',
    title: 'Choose Signals the Storm Cannot Confuse',
    objective: 'Write a signal book of four words in which every two differ in at least three lanterns, then mend each struck signal by reading it as the nearest word.',
    level: 'c2-distance',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-tower',
    kind: 'main',
    title: 'Find and Mend the Flipped Lantern',
    objective: 'Set the three check lanterns of each berth the tower sends, then mend every struck signal by finding the one lantern inside exactly the odd circles.',
    level: 'c3-tower',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-chart',
    kind: 'main',
    title: 'Rebuild the Torn Sea Chart',
    objective: 'Find the line or curve that wrote each chart from the strips that survived, rebuild the torn strips, and unmask the strip the Chaos forged.',
    level: 'c4-chart',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-stair',
    kind: 'main',
    title: 'Climb to the Gatekeepers’ Powers',
    objective: 'Climb the Doubling Stair to each gatekeeper’s power by squaring and multiplying, and judge from what you reach whether the gate’s number can be prime.',
    level: 'a1-stair',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-clocks',
    kind: 'main',
    title: 'Find the Hour Both Clocks Agree On',
    objective: 'For each message, find the one hour of the long day that shows both clock readings, or show that no hour can.',
    level: 'a2-clocks',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-handshake',
    kind: 'main',
    title: 'Agree on a Key the Spy Cannot Hear',
    objective: 'Shout your public number, build the shared key from the envoy’s answer, then see how the spy could break a handshake on so small a clock.',
    level: 'a3-handshake',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'main-royal-seal',
    kind: 'main',
    title: 'Forge a Seal Only the Crown Can Open',
    objective: 'Choose the open number of the crown’s seal, find its hidden key, and unseal the letters sent to the crown.',
    level: 'a4-seal',
    reward: { gold: 0, knowledge: 0, xp: 0 },
  },
  {
    id: 'side-tree5',
    kind: 'side',
    title: 'The Lean Kingdom',
    objective: 'In the Graph Lab, build a connected graph with exactly five vertices and four edges.',
    reward: { gold: 30, knowledge: 15, xp: 50 },
    check: (g) => undirected(g) && g.vertices.length === 5 && g.edges.length === 4 && isConnected(g),
    hint: 'Such a graph is automatically a tree. Try a star, then a path.',
  },
  {
    id: 'side-regular',
    kind: 'side',
    title: 'The Fair Roads Charter',
    objective: 'Build a graph on at least four vertices where every vertex has degree exactly 3.',
    reward: { gold: 40, knowledge: 20, xp: 60 },
    check: (g) => undirected(g) && g.vertices.length >= 4 && g.vertices.every((v) => degree(g, v) === 3),
    hint: 'By the Handshake Lemma, 3·n must be even — so n must be even. Four vertices all joined to each other works (K₄).',
  },
  {
    id: 'side-euler-circuit',
    kind: 'side',
    title: "The Courier's Loop",
    objective: 'Build a connected graph on at least five vertices that has an Euler circuit.',
    reward: { gold: 40, knowledge: 20, xp: 60 },
    check: (g) => undirected(g) && g.vertices.length >= 5 && isConnected(g) && eulerInfo(g).hasCircuit,
    hint: 'Every vertex needs even degree.',
  },
  {
    id: 'side-bowtie',
    kind: 'side',
    title: 'The Bow-Tie Riddle',
    objective: 'Build a connected graph that has an Euler circuit but no Hamiltonian cycle.',
    reward: { gold: 50, knowledge: 30, xp: 80 },
    check: (g) => undirected(g) && g.vertices.length >= 3 && isConnected(g) && eulerInfo(g).hasCircuit && findHamiltonianPath(g, { cycle: true }) === null,
    hint: 'Two triangles that share a single vertex.',
  },
  {
    id: 'disc-cycle5',
    kind: 'discovery',
    title: 'A Loop in the Kingdom',
    objective: 'Can you create a graph with five vertices that is connected but contains a cycle?',
    reward: { gold: 20, knowledge: 20, xp: 50 },
    check: (g) => undirected(g) && g.vertices.length === 5 && isConnected(g) && hasCycle(g),
    hint: 'How many edges must it have, at least?',
  },
  {
    id: 'disc-forest',
    kind: 'discovery',
    title: 'Three Islands',
    objective: 'Build a graph with exactly three connected components and no cycles, on at least six vertices.',
    reward: { gold: 20, knowledge: 20, xp: 50 },
    check: (g) => undirected(g) && g.vertices.length >= 6 && components(g).length === 3 && !hasCycle(g),
    hint: 'A forest with c trees on n vertices has exactly n − c edges.',
  },
  {
    id: 'disc-odd-cycle',
    kind: 'discovery',
    title: 'The Two-Banner Test',
    objective: 'Build a connected graph that cannot be split into two groups with all roads running between the groups (not bipartite).',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    check: (g) => undirected(g) && g.vertices.length >= 3 && isConnected(g) && !isBipartite(g),
    hint: 'A graph is bipartite exactly when it has no cycle of odd length.',
  },
  {
    id: 'disc-directed',
    kind: 'discovery',
    title: 'One-Way Streets',
    objective: 'In directed mode, build a graph on at least four vertices where every vertex can reach every other.',
    reward: { gold: 25, knowledge: 25, xp: 60 },
    check: (g) => !!g.directed && g.vertices.length >= 4 && isStronglyConnected(g),
    hint: 'A single directed loop through all vertices does it.',
  },
  {
    id: 'disc-tree-leaves',
    kind: 'discovery',
    title: 'Every Tree Has Leaves',
    objective: 'Build a tree on at least six vertices with exactly two vertices of degree 1.',
    reward: { gold: 20, knowledge: 20, xp: 50 },
    check: (g) => undirected(g) && g.vertices.length >= 6 && isTree(g) && g.vertices.filter((v) => degree(g, v) === 1).length === 2,
    hint: 'Every tree with at least two vertices has at least two leaves. Which trees have exactly two?',
  },
  {
    id: 'disc-pairs',
    kind: 'discovery',
    title: 'Pairs for Everyone',
    objective: 'Build a connected bipartite graph on at least six vertices with a perfect matching: a set of edges that pairs off every vertex. Highlight the matching to see it.',
    reward: { gold: 20, knowledge: 20, xp: 50 },
    check: (g) => undirected(g) && g.vertices.length >= 6 && isConnected(g) && !!matchingInfo(g)?.perfect,
    hint: 'The Matching property lists the pairs. A path on six vertices is the simplest answer; try one with a cycle.',
    concept: 'hall',
  },
  {
    id: 'disc-crowded',
    kind: 'discovery',
    title: 'Choosy but Crowded',
    objective:
      'Build a connected bipartite graph with as many vertices on each side, where every vertex has degree at least 2, yet there is no perfect matching.',
    reward: { gold: 30, knowledge: 30, xp: 70 },
    check: (g) => {
      const sides = undirected(g) ? bipartition(g) : null;
      return !!sides && isConnected(g) && sides[0].length === sides[1].length && g.vertices.every((v) => degree(g, v) >= 2) && !matchingInfo(g)!.perfect;
    },
    hint: 'Hall’s theorem: a crowded group is the only obstacle. Let three vertices on one side share just two neighbours, then give everyone else a second edge.',
    concept: 'hall',
  },
  {
    id: 'side-regular-match',
    kind: 'side',
    title: 'The Matchmaker’s Promise',
    objective: 'Build a bipartite graph on at least six vertices where every vertex has degree exactly 3. Does it have a perfect matching?',
    reward: { gold: 40, knowledge: 20, xp: 60 },
    check: (g) => undirected(g) && g.vertices.length >= 6 && isBipartite(g) && g.vertices.every((v) => degree(g, v) === 3),
    hint: 'K₃,₃ is the smallest. Any k vertices on one side send out 3k edges, which need at least k vertices on the other side to land in: no group is ever crowded.',
    concept: 'hall',
  },
  {
    id: 'side-triangle',
    kind: 'side',
    title: "The Triangle's Turn",
    objective: 'In the Group Lab, open the symmetries of the triangle, D₃, and choose a move of order 3.',
    reward: { gold: 30, knowledge: 15, xp: 50 },
    groupCheck: (v) => v.bench === 'explore' && v.family === 'dihedral' && v.n === 3 && v.selectedOrder === 3,
    hint: 'Turns of a third undo themselves after three goes; flips after two.',
  },
  {
    id: 'side-new-altar',
    kind: 'side',
    title: 'A New True Altar',
    objective: "On the Group Lab's rule bench, find a rule other than adding that makes a group.",
    reward: { gold: 40, knowledge: 20, xp: 60 },
    groupCheck: (v) => v.bench === 'rule' && v.rule !== 'add' && v.broken !== null && v.broken.length === 0,
    hint: 'Remember the Altar of Eight: multiplying works when no number shares a factor with m.',
  },
  {
    id: 'disc-prime-clock',
    kind: 'discovery',
    title: 'The Clock of Many Keys',
    objective: 'Find a clock of at least five hours where every hour except 0 is a generator.',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    groupCheck: (v) => v.bench === 'explore' && v.family === 'cyclic' && v.n >= 5 && v.generators === v.n - 1,
    hint: 'A stride generates when it shares no factor with the number of hours. When does no hour share a factor?',
  },
  {
    id: 'disc-almost-altar',
    kind: 'discovery',
    title: 'The Almost-Altar',
    objective: 'Find a rule that keeps closure, associativity and an identity, yet breaks only the law of inverses.',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    groupCheck: (v) => v.bench === 'rule' && v.broken !== null && v.broken.length === 1 && v.broken[0] === 'inverses',
    hint: 'Think of the Altar of the Greatest, or of multiplying when 0 is allowed.',
  },
  {
    id: 'side-long-dance',
    kind: 'side',
    title: 'The Longest Dance',
    objective: 'In the Permutation Lab, build a figure for 7 dancers that takes 12 rounds to bring everyone home.',
    reward: { gold: 30, knowledge: 15, xp: 50 },
    permCheck: (v) => v.bench === 'explore' && v.n === 7 && order(v.p) === 12,
    hint: 'The figure comes home after the lcm of its ring lengths. Which ring lengths fit in 7 and have lcm 12?',
  },
  {
    id: 'side-order-matters',
    kind: 'side',
    title: 'The Gear That Goes First',
    objective: "On the Permutation Lab's compose bench, find two shuffles where doing them in the other order gives a different result.",
    reward: { gold: 30, knowledge: 15, xp: 50 },
    permCheck: (v) => v.bench === 'compose' && v.q !== null && !samePerm(andThen(v.p, v.q), andThen(v.q, v.p)),
    hint: 'Remember the Clockwork Bridge: gear A then gear B was not gear B then gear A. Two swaps that share one thing will do.',
  },
  {
    id: 'disc-even-derangement',
    kind: 'discovery',
    title: 'Nobody Stays Put',
    objective: 'Find an even permutation of at least four things that moves every single one of them.',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    permCheck: (v) => v.bench === 'explore' && v.n >= 4 && v.p.every((x, i) => x !== i + 1) && parity(v.p) === 0,
    hint: 'A ring of length L takes L − 1 swaps. A single ring through all four is odd; what about two rings?',
  },
  {
    id: 'disc-own-undoing',
    kind: 'discovery',
    title: 'Its Own Undoing',
    objective: 'Find a permutation of at least six things that moves every one of them, yet is its own inverse.',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    permCheck: (v) => v.bench === 'explore' && v.n >= 6 && v.p.every((x, i) => x !== i + 1) && samePerm(inverse(v.p), v.p),
    hint: 'Doing it twice must bring everyone home. How long can its rings be?',
  },
  {
    id: 'side-own-key',
    kind: 'side',
    title: 'A Key That Opens Itself',
    objective: 'In the Ring Lab, pick an element other than 1 and n − 1 that is its own inverse: a × a = 1.',
    reward: { gold: 30, knowledge: 15, xp: 50 },
    ringCheck: (v) => v.bench === 'tables' && v.a !== 1 && v.a !== v.n - 1 && mul(v.a, v.a, v.n) === 1,
    hint: 'Remember the riddle of the twelve-mark wheel. Look for 1s on the diagonal of the × table.',
  },
  {
    id: 'side-steady-brew',
    kind: 'side',
    title: 'The Steady Brew',
    objective: 'In the Ring Lab, pick an element other than 0 and 1 that brews to itself: a × a = a.',
    reward: { gold: 30, knowledge: 15, xp: 50 },
    ringCheck: (v) => v.bench === 'tables' && v.a !== 0 && v.a !== 1 && isIdempotent(v.a, v.n),
    hint: 'a × a = a means a × (a − 1) = 0. Try a modulus that is the product of two different primes, like 6 or 10.',
  },
  {
    id: 'disc-vanishing-powers',
    kind: 'discovery',
    title: 'The Vanishing Powers',
    objective: 'Find a non-zero element some power of which is 0: brew it with itself often enough and nothing is left.',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    ringCheck: (v) => v.bench === 'tables' && isNilpotent(v.a, v.n),
    hint: 'a must share every prime factor of n. Try n = 4, 8 or 9.',
  },
  {
    id: 'disc-many-answers',
    kind: 'discovery',
    title: 'Four Answers at Once',
    objective: "On the Ring Lab's solve bench, set up an equation a × x = c with exactly four answers.",
    reward: { gold: 20, knowledge: 25, xp: 60 },
    ringCheck: (v) => v.bench === 'solve' && v.c !== null && solutions(v.a, v.c, v.n).length === 4,
    hint: 'With d = gcd(a, n), the equation has either no answers or exactly d of them.',
  },
  {
    id: 'side-quick-ladder',
    kind: 'side',
    title: 'The Quick Ladder',
    objective: 'On the Cipher Lab’s power ladder, climb from b¹ to b¹⁰⁰ in 8 steps or fewer.',
    reward: { gold: 40, knowledge: 20, xp: 70 },
    cipherCheck: (v) => v.tool === 'ladder' && v.e === 100 && v.steps <= 8,
    hint: 'Write 100 in binary: 1100100. After the first 1, square for every digit, and multiply as well for every 1.',
    concept: 'fast-powers',
  },
  {
    id: 'side-two-clocks',
    kind: 'side',
    title: 'Two Clocks at Once',
    objective: 'On the Cipher Lab’s two clocks, find the number that reads 2 on a clock of 3 and 4 on a clock of 5.',
    reward: { gold: 40, knowledge: 20, xp: 70 },
    cipherCheck: (c) => {
      if (c.tool !== 'crt' || c.x !== 14) return false;
      return (c.m1 === 3 && c.r1 === 2 && c.m2 === 5 && c.r2 === 4) || (c.m1 === 5 && c.r1 === 4 && c.m2 === 3 && c.r2 === 2);
    },
    hint: 'Set the clocks to 3 and 5 marks, then find the cell where the readings 2 and 4 meet.',
    concept: 'crt',
  },
  {
    id: 'side-royal-seal',
    kind: 'side',
    title: 'Forge a Royal Seal',
    objective: 'Forge an RSA seal from two different primes with n above 100, where every message comes back when you unseal it.',
    reward: { gold: 50, knowledge: 25, xp: 90 },
    cipherCheck: (v) => v.tool === 'seal' && v.p !== v.q && v.n > 100 && v.e > 1 && v.roundTrips === v.n,
    hint: 'Choose e sharing no factor with φ(n) = (p − 1)(q − 1). Then d is the inverse of e on a clock of φ(n): e × d must leave 1.',
    concept: 'rsa',
  },
  {
    id: 'side-cracked-seal',
    kind: 'side',
    title: 'The Cracked Seal',
    objective: 'Factor the captured public key n = 323, find its unsealing number d, and read the Chaos’s letter.',
    reward: { gold: 50, knowledge: 25, xp: 90 },
    cipherCheck: (v) => v.tool === 'crack' && v.cracked,
    hint: 'Try dividing 323 by the primes up to 18. Once you have p and q, φ(n) = (p − 1)(q − 1), and d is the inverse of 5 on that clock.',
    concept: 'rsa',
  },
  {
    id: 'disc-colliding-clocks',
    kind: 'discovery',
    title: 'When Clocks Collide',
    objective: 'Set two clocks whose sizes share a factor, and pick a pair of readings that no number shows at once.',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    cipherCheck: (v) => v.tool === 'crt' && v.x === null && v.m1 > 1 && v.m2 > 1,
    hint: 'On clocks of 4 and 6, an even number reads even on both. Can a number read 1 on the first and 2 on the second?',
    concept: 'crt',
  },
  {
    id: 'disc-lying-witness',
    kind: 'discovery',
    title: 'The Lying Witness',
    objective: 'On the Cipher Lab’s power ladder, find a composite n and a base b, not 1 or n − 1, with bⁿ⁻¹ = 1: a number that fools Fermat’s test.',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    cipherCheck: (v) => v.tool === 'ladder' && v.e === v.target && v.target === v.mod - 1 && isFermatLiar(v.base, v.mod),
    hint: 'Try n = 341 = 11 × 31 with base 2, climbing to the exponent 340. Or a small one: n = 15 with base 4.',
    concept: 'fast-powers',
  },
  {
    id: 'side-secret-handshake',
    kind: 'side',
    title: 'The Secret Handshake',
    objective: 'In the Cipher Lab, let two envoys agree on a key over a clock of at least 23, with a base g that is a generator and secrets of at least 2.',
    reward: { gold: 40, knowledge: 20, xp: 70 },
    cipherCheck: (v) => v.tool === 'dh' && v.p >= 23 && v.order === v.p - 1 && v.a >= 2 && v.b >= 2,
    hint: 'A generator’s powers reach every non-zero value. On a clock of 23, 2 stops after 11 steps, but 5 goes all the way round.',
    concept: 'diffie-hellman',
  },
  {
    id: 'side-overheard-handshake',
    kind: 'side',
    title: 'The Overheard Handshake',
    objective: 'Find a secret of the Chaos’s envoys from the numbers they shouted, rebuild their key, and read their message.',
    reward: { gold: 50, knowledge: 25, xp: 90 },
    cipherCheck: (v) => v.tool === 'spy' && v.found,
    hint: 'Look for 59 or 79 among the powers of 2 on the clock of 101. Its exponent is a secret.',
    concept: 'diffie-hellman',
  },
  {
    id: 'disc-weak-handshake',
    kind: 'discovery',
    title: 'A Weak Handshake',
    objective: 'Choose a clock of at least 11 and a base g whose powers reach at most four values, so the Chaos has only a handful of keys to try.',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    cipherCheck: (v) => v.tool === 'dh' && v.p >= 11 && v.order >= 1 && v.order <= 4,
    hint: 'p − 1 = −1 always has order 2. Or, on a clock of 13, try 5: 5² = 25 leaves 12.',
    concept: 'diffie-hellman',
  },
  {
    id: 'side-short-turn',
    kind: 'side',
    title: 'The Turn That Stops Short',
    objective: 'In the Field Lab, pick 2 in a prime field 𝔽ₚ with p at least 11 where 2 is not a generator.',
    reward: { gold: 30, knowledge: 15, xp: 50 },
    fieldCheck: (v) => v.bench === 'powers' && v.p >= 11 && v.a === 2 && multOrder(2, v.p) !== v.p - 1,
    hint: '2 lit every face of the prisms of eleven and thirteen. Keep climbing through the primes.',
    concept: 'generators',
  },
  {
    id: 'side-field-of-nine',
    kind: 'side',
    title: 'A Field of Nine',
    objective: 'On the Field Lab’s second bench, choose a rule α² = sα + t over 𝔽₃ that makes a field of nine elements.',
    reward: { gold: 30, knowledge: 15, xp: 50 },
    fieldCheck: (v) => {
      const r = ruleOf(v);
      return r !== null && r.p === 3 && isFieldRule(r);
    },
    hint: 'The rule makes a field exactly when no number r in 𝔽₃ satisfies r² = s·r + t. Test r = 0, 1 and 2.',
    concept: 'finite-fields',
  },
  {
    id: 'disc-false-spire',
    kind: 'discovery',
    title: 'A Spire That Cannot Stand',
    objective: 'Choose a rule α² = sα + t that does not make a field, and pick an element other than 0 that has no inverse.',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    fieldCheck: (v) => {
      const r = ruleOf(v);
      return r !== null && !isFieldRule(r) && qzeroPartners(v.a, r).length > 0;
    },
    hint: 'Over 𝔽₂, try α² = 1: then (α + 1)² = α² + 1 = 0.',
    concept: 'finite-fields',
  },
  {
    id: 'disc-ninefold-turn',
    kind: 'discovery',
    title: 'The Ninefold Turn',
    objective: 'In a field of nine elements, pick an element whose powers reach all eight non-zero elements.',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    fieldCheck: (v) => {
      const r = ruleOf(v);
      return r !== null && r.p === 3 && isFieldRule(r) && qorder(v.a, r) === 8;
    },
    hint: 'A field of nine has φ(8) = 4 generators. Build one first, then look for an element of order 8.',
    concept: 'generators',
  },
  {
    id: 'side-eightfold-spire',
    kind: 'side',
    title: 'The Eight-Fold Spire',
    objective: 'On the Field Lab’s rule bench, build a field of eight elements with a rule α³ = uα² + sα + t over 𝔽₂, then pick α and show that its powers reach all seven non-zero elements.',
    reward: { gold: 50, knowledge: 25, xp: 90 },
    fieldCheck: (v) => {
      const r = ruleOf(v);
      return r !== null && r.u !== undefined && r.p === 2 && isFieldRule(r) && v.a === 2 && qorder(2, r) === 7;
    },
    hint: 'The rule makes a field when neither 0 nor 1 satisfies it in place of α. Try α³ = α + 1: for 1 it would say 1 = 1 + 1 = 0.',
    concept: 'finite-fields',
  },
  {
    id: 'disc-every-light',
    kind: 'discovery',
    title: 'Every Light Shines',
    objective: 'In a field of eight elements, pick a generator other than α. Then count the generators: why are there so many?',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    fieldCheck: (v) => {
      const r = ruleOf(v);
      return r !== null && r.u !== undefined && r.p === 2 && isFieldRule(r) && v.a > 2 && qorder(v.a, r) === 7;
    },
    hint: 'The order of an element divides 7, the number of non-zero elements. Which orders can it have?',
    concept: 'generators',
  },
  {
    id: 'side-two-realms',
    kind: 'side',
    title: 'Same Spell, Different Realm',
    objective: 'On the Field Lab’s polynomial bench, find a polynomial of degree 2 or more that is irreducible in one prime field but splits into lines in another.',
    reward: { gold: 40, knowledge: 20, xp: 70 },
    fieldCheck: (v) => {
      if (v.poly?.tool !== 'realms') return false;
      const [a, b] = v.poly.realms;
      return a.p !== b.p && a.degree === b.degree && a.degree >= 2 && ((a.irreducible && b.splits) || (b.irreducible && a.splits));
    },
    hint: 'x² + 1 has no root in 𝔽₃ or 𝔽₇. Try it over 𝔽₅ or 𝔽₁₃, where some number squares to −1.',
    concept: 'irreducibles',
  },
  {
    id: 'side-hidden-square',
    kind: 'side',
    title: 'The Hidden Square',
    objective: 'Mark every irreducible polynomial of degree 4 over 𝔽₂, and nothing else.',
    reward: { gold: 40, knowledge: 20, xp: 70 },
    fieldCheck: (v) => v.poly?.tool === 'hunt' && v.poly.p === 2 && v.poly.d === 4 && v.poly.exact,
    hint: 'No root is not enough at degree 4: one polynomial without roots is the square of x² + x + 1.',
    concept: 'irreducibles',
  },
  {
    id: 'side-torn-scroll',
    kind: 'side',
    title: 'The Torn Scroll',
    objective: 'Rebuild the spell on the torn scroll: find the quadratic over 𝔽₇ that matches every surviving value.',
    reward: { gold: 40, knowledge: 20, xp: 70 },
    fieldCheck: (v) => v.poly?.tool === 'scroll' && v.poly.matches === v.poly.survivors,
    hint: 'f(0) = c can be read straight off the scroll. Then f(1) and f(2) give two equations for a and b.',
    concept: 'interpolation',
  },
  {
    id: 'side-three-keys',
    kind: 'side',
    title: 'Three Keys of Five',
    objective: 'Hide a secret in a quadratic over 𝔽₁₃, then open the vault with exactly three of the five keyholders.',
    reward: { gold: 50, knowledge: 25, xp: 90 },
    fieldCheck: (v) => v.poly?.tool === 'keys' && v.poly.degree === 2 && v.poly.holders === 3 && v.poly.opened,
    hint: 'Keep a₂ above 0, so the curve is a true quadratic, and call any three keyholders.',
    concept: 'interpolation',
  },
  {
    id: 'disc-irreducible-hunt',
    kind: 'discovery',
    title: 'Hunt the Irreducibles',
    objective: 'Mark every irreducible polynomial of degree 3 over 𝔽₂, and nothing else.',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    fieldCheck: (v) => v.poly?.tool === 'hunt' && v.poly.p === 2 && v.poly.d === 3 && v.poly.exact,
    hint: 'At degree 3, a polynomial is irreducible exactly when it has no root. Over 𝔽₂, test x = 0 and x = 1.',
    concept: 'irreducibles',
  },
  {
    id: 'disc-freshmans-dream',
    kind: 'discovery',
    title: 'The Freshman’s Dream',
    objective: 'Find a realm where a polynomial of two terms is a single line raised to the power p: (x + a)ᵖ = xᵖ + aᵖ.',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    fieldCheck: (v) => v.poly?.tool === 'realms' && v.poly.realms.some((r) => r.dream),
    hint: 'Try x³ + 1 over 𝔽₃, or x⁵ + 2 over 𝔽₅.',
    concept: 'irreducibles',
  },
  {
    id: 'side-checks-point',
    kind: 'side',
    title: 'The Checks Point the Way',
    objective: 'On the Code Lab’s Hamming bench, let the storm flip one message lantern of the seven-lantern tower, and watch the odd checks add up to its number.',
    reward: { gold: 40, knowledge: 20, xp: 70 },
    codeCheck: (v) => v.bench === 'hamming' && v.len === 7 && v.flips.length === 1 && !isPow2(v.flips[0]) && v.syndrome === v.flips[0],
    hint: 'The plain lanterns are 3, 5, 6 and 7. Press one of them in the Arrived row.',
    concept: 'hamming-code',
  },
  {
    id: 'disc-two-flips-fool',
    kind: 'discovery',
    title: 'Two Flips Fool the Tower',
    objective: 'Let the storm flip two lanterns of the same signal. Where do the checks point, and what does mending do?',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    codeCheck: (v) => v.bench === 'hamming' && v.flips.length === 2 && v.syndrome !== 0 && !v.mendedRight,
    hint: 'Each flip turns its own checks odd; a check that both flips touch turns odd twice, and is even again.',
    concept: 'hamming-code',
  },
  {
    id: 'disc-silent-storm',
    kind: 'discovery',
    title: 'The Silent Storm',
    objective: 'Flip lanterns so that every check stays even, yet the message changes: turn one codeword into another.',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    codeCheck: (v) => v.bench === 'hamming' && v.flips.length > 0 && v.syndrome === 0,
    hint: 'The checks add up the numbers of the flipped lanterns in binary, without carrying. Which three numbers cancel out? Try 1, 2 and 3.',
    concept: 'hamming-distance',
  },
  {
    id: 'side-fifteen-lanterns',
    kind: 'side',
    title: 'The Fifteen-Lantern Tower',
    objective: 'Switch the bench to fifteen lanterns, write a message of eleven, and let the storm flip a message lantern that check 8 watches. Watch four checks find it.',
    reward: { gold: 50, knowledge: 25, xp: 90 },
    codeCheck: (v) => v.bench === 'hamming' && v.len === 15 && v.flips.length === 1 && !isPow2(v.flips[0]) && (v.flips[0] & 8) !== 0 && v.mendedRight,
    hint: 'Check 8 watches lanterns 8 to 15. Any of them except 8 itself carries the message.',
    concept: 'hamming-code',
  },
  {
    id: 'side-mend-and-catch',
    kind: 'side',
    title: 'A Book That Mends and Catches',
    objective: 'On the Code Lab’s Code bench, write a book of four words of six lanterns in which every two words differ in at least four. It mends one flip and catches two.',
    reward: { gold: 50, knowledge: 25, xp: 90 },
    codeCheck: (v) => v.bench === 'book' && v.len === 6 && v.words.length >= 4 && v.d !== null && v.d >= 4,
    hint: 'Start from the all-dark word. Every other word then needs at least four lit lanterns, and two words with four lit each may share only two of them.',
    concept: 'hamming-distance',
  },
  {
    id: 'side-five-times',
    kind: 'side',
    title: 'Five Times Over',
    objective: 'Write a book of five-lantern words that mends two flips in a word.',
    reward: { gold: 40, knowledge: 20, xp: 70 },
    codeCheck: (v) => v.bench === 'book' && v.len === 5 && v.d !== null && v.d >= 5,
    hint: 'To mend two flips the words must be at least 5 apart, and with five lanterns that means differing in every one.',
    concept: 'hamming-distance',
  },
  {
    id: 'disc-perfect-book',
    kind: 'discovery',
    title: 'A Perfect Little Book',
    objective: 'Write a book that mends a flip and leaves no row unclaimed: every row is a word or within reach of exactly one.',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    codeCheck: (v) => v.bench === 'book' && v.perfect,
    hint: 'Shrink the words to three lanterns. How many rows does each word claim, and how many rows are there?',
    concept: 'hamming-code',
  },
  {
    id: 'disc-even-book',
    kind: 'discovery',
    title: 'The Book of Even Counts',
    objective: 'Write all eight words of four lanterns with an even count of lit lanterns. How far apart are they, and what can such a book do?',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    codeCheck: (v) => v.bench === 'book' && v.len === 4 && v.words.length === 8 && v.d !== null && v.d >= 2 && v.words.every((w) => w.reduce((a, b) => a + b, 0) % 2 === 0),
    hint: 'There are eight such words: the dark one, six with two lit lanterns, and the one with all four lit.',
    concept: 'parity-check',
  },
  {
    id: 'side-fewest-strips',
    kind: 'side',
    title: 'Rebuild from the Fewest',
    objective: 'On the Code Lab’s Reed–Solomon bench, send a message of at least three numbers, tear away every spare strip, and rebuild it from exactly k survivors.',
    reward: { gold: 40, knowledge: 20, xp: 70 },
    codeCheck: (v) => v.bench === 'rs' && v.k >= 3 && v.lies === 0 && v.tears === v.n - v.k && v.restored,
    hint: 'With k numbers on n strips, n − k strips are spare. Tear exactly that many.',
    concept: 'reed-solomon',
  },
  {
    id: 'side-two-forgers',
    kind: 'side',
    title: 'Unmask Two Forgers',
    objective: 'Forge two strips, tear none, and still get the true message back.',
    reward: { gold: 50, knowledge: 25, xp: 90 },
    codeCheck: (v) => v.bench === 'rs' && v.tears === 0 && v.lies >= 2 && v.restored,
    hint: 'Each forgery costs two spare strips. Send enough strips that n − k is at least 4.',
    concept: 'reed-solomon',
  },
  {
    id: 'disc-one-too-many',
    kind: 'discovery',
    title: 'One Strip Too Many',
    objective: 'Tear one strip more than the spares allow, forging none. What can the survivors still say?',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    codeCheck: (v) => v.bench === 'rs' && v.lies === 0 && v.tears === v.n - v.k + 1 && !v.restored,
    hint: 'With only k − 1 strips left, how many polynomials of degree less than k pass through them?',
    concept: 'reed-solomon',
  },
  {
    id: 'disc-tears-and-lies',
    kind: 'discovery',
    title: 'Trade Tears for Lies',
    objective: 'Tear some strips and forge others, spending every spare strip exactly, and still rebuild the message.',
    reward: { gold: 20, knowledge: 25, xp: 60 },
    codeCheck: (v) => v.bench === 'rs' && v.tears >= 1 && v.lies >= 1 && 2 * v.lies + v.tears === v.n - v.k && v.restored,
    hint: 'A tear costs one spare and a forgery two. With 4 spares, try one forgery and two tears.',
    concept: 'reed-solomon',
  },
];

export const questById = (id: string) => QUESTS.find((q) => q.id === id)!;
