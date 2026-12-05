import {
  components,
  degree,
  eulerInfo,
  findHamiltonianPath,
  hasCycle,
  isBipartite,
  isConnected,
  isStronglyConnected,
  isTree,
  type Graph,
} from '../math/graph';
import type { LevelId } from './content';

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
  /** Side/discovery quests complete when the Graph Lab graph satisfies this. */
  check?: (g: Graph) => boolean;
  hint?: string;
}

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
    objective: 'Find every closed circle of the square\'s moves in the Inner Sanctum.',
    level: 's4-sanctum',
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
    check: (g) =>
      undirected(g) &&
      g.vertices.length >= 3 &&
      isConnected(g) &&
      eulerInfo(g).hasCircuit &&
      findHamiltonianPath(g, { cycle: true }) === null,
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
    check: (g) =>
      undirected(g) && g.vertices.length >= 6 && isTree(g) && g.vertices.filter((v) => degree(g, v) === 1).length === 2,
    hint: 'Every tree with at least two vertices has at least two leaves. Which trees have exactly two?',
  },
];

export const questById = (id: string) => QUESTS.find((q) => q.id === id)!;
