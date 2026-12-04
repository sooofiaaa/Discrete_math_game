import type { RegionId } from './regions';

/* ------------------------------------------------------------------ */
/* Challenges (levels)                                                 */
/* ------------------------------------------------------------------ */

export type LevelId = 'g1-connect' | 'g2-euler' | 'g3-hamilton' | 'g4-mst';

export interface LevelDef {
  id: LevelId;
  region: RegionId;
  order: number;
  title: string;
  questTitle: string;
  concept: string; // codex entry id
  /** Level that must be completed first. */
  requires: LevelId | null;
  building: BuildingId;
  reward: { gold: number; knowledge: number; xp: number; prosperity: number };
}

export const LEVELS: LevelDef[] = [
  {
    id: 'g1-connect',
    region: 'graphoria',
    order: 1,
    title: 'The Connected Kingdom',
    questTitle: 'Reconnect the Five Villages',
    concept: 'trees',
    requires: null,
    building: 'village-halls',
    reward: { gold: 60, knowledge: 30, xp: 120, prosperity: 10 },
  },
  {
    id: 'g2-euler',
    region: 'graphoria',
    order: 2,
    title: 'The Royal Delivery',
    questTitle: 'Deliver the Royal Parcel',
    concept: 'euler',
    requires: 'g1-connect',
    building: 'post-house',
    reward: { gold: 80, knowledge: 40, xp: 160, prosperity: 10 },
  },
  {
    id: 'g3-hamilton',
    region: 'graphoria',
    order: 3,
    title: 'The Lost Royal Route',
    questTitle: 'Retrace the Royal Progress',
    concept: 'hamilton',
    requires: 'g2-euler',
    building: 'waystation',
    reward: { gold: 90, knowledge: 45, xp: 180, prosperity: 10 },
  },
  {
    id: 'g4-mst',
    region: 'graphoria',
    order: 4,
    title: 'The Golden Network',
    questTitle: 'Build the Golden Network',
    concept: 'mst',
    requires: 'g3-hamilton',
    building: 'treasury',
    reward: { gold: 120, knowledge: 60, xp: 240, prosperity: 15 },
  },
];

export const levelById = (id: LevelId) => LEVELS.find((l) => l.id === id)!;

/* ------------------------------------------------------------------ */
/* Buildings                                                           */
/* ------------------------------------------------------------------ */

export type BuildingId = 'village-halls' | 'post-house' | 'waystation' | 'treasury' | 'castle';

export interface BuildingDef {
  id: BuildingId;
  name: string;
  description: string;
  /** Gold cost of each upgrade tier (index = current level). Level 1 = restored. */
  upgradeCosts: number[];
  tiers: string[];
}

export const BUILDINGS: BuildingDef[] = [
  {
    id: 'village-halls',
    name: 'Village Halls',
    description: 'Gathering halls in each of the five villages, rebuilt once the roads return.',
    upgradeCosts: [40, 90],
    tiers: ['Ruined', 'Restored Halls', 'Market Halls', 'Guild Halls'],
  },
  {
    id: 'post-house',
    name: 'Royal Post House',
    description: 'Couriers depart here on routes that never retrace a road.',
    upgradeCosts: [50, 110],
    tiers: ['Ruined', 'Post House', 'Courier Stables', 'Royal Mail Tower'],
  },
  {
    id: 'waystation',
    name: 'Royal Waystation',
    description: 'An inn on the royal progress — the king sleeps in each village once.',
    upgradeCosts: [60, 120],
    tiers: ['Ruined', 'Waystation', 'Coaching Inn', 'Royal Lodge'],
  },
  {
    id: 'treasury',
    name: 'Golden Treasury',
    description: 'Every coin saved on road-building is kept here.',
    upgradeCosts: [70, 140],
    tiers: ['Ruined', 'Treasury', 'Counting House', 'Golden Vault'],
  },
  {
    id: 'castle',
    name: 'Castle Discreta',
    description: 'The seat of the ruler. It shines brighter as Graphoria is restored.',
    upgradeCosts: [100, 200],
    tiers: ['Crumbling', 'Restored Keep', 'Fortified Castle', 'Radiant Citadel'],
  },
];

export const buildingById = (id: BuildingId) => BUILDINGS.find((b) => b.id === id)!;

/* ------------------------------------------------------------------ */
/* Ruler levels & titles                                               */
/* ------------------------------------------------------------------ */

const TITLES = [
  'Exiled Heir',
  'Village Steward',
  'Warden of Roads',
  'Lord of Bridges',
  'Keeper of Networks',
  'Sovereign of Graphoria',
  'High Ruler of Discreta',
];

/** XP needed to reach level L (L>=1): 0, 100, 250, 450, 700, ... */
export function xpForLevel(level: number): number {
  return 25 * (level - 1) * (level + 2);
}

export function levelFromXp(xp: number): { level: number; into: number; span: number } {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  const base = xpForLevel(level);
  return { level, into: xp - base, span: xpForLevel(level + 1) - base };
}

export function titleForLevel(level: number): string {
  return TITLES[Math.min(TITLES.length - 1, Math.floor((level - 1) / 1.5))];
}
