import type { RegionId } from './regions';

/* ------------------------------------------------------------------ */
/* Challenges (levels)                                                 */
/* ------------------------------------------------------------------ */

export type LevelId =
  | 'g1-connect'
  | 'g2-euler'
  | 'g3-hamilton'
  | 'g4-mst'
  | 'g5-guilds'
  | 's1-seal'
  | 's2-altars'
  | 's3-bells'
  | 's4-sanctum'
  | 'p1-banners'
  | 'p2-bridge'
  | 'p3-dance'
  | 'p4-market'
  | 'r1-cauldron'
  | 'r2-flasks'
  | 'r3-keys'
  | 'r4-crucible'
  | 'f1-crystals'
  | 'f2-mirror'
  | 'f3-prism'
  | 'f4-spire'
  | 'c1-lanterns'
  | 'c2-distance'
  | 'c3-tower'
  | 'c4-chart'
  | 'a1-stair'
  | 'a2-clocks'
  | 'a3-handshake'
  | 'a4-seal';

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
  /** False for challenges that are planned but not built yet: listed, never playable. */
  ready?: boolean;
  /** An extra challenge: it does not count towards restoring its region or opening the next. */
  optional?: boolean;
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
  {
    id: 'g5-guilds',
    region: 'graphoria',
    order: 5,
    title: 'The Guild Fair',
    questTitle: 'Give Every Guild a Workshop',
    concept: 'hall',
    requires: 'g4-mst',
    building: 'guild-hall',
    reward: { gold: 130, knowledge: 65, xp: 260, prosperity: 12 },
    optional: true,
  },
  {
    id: 's1-seal',
    region: 'symmetria',
    order: 1,
    title: 'The Turning Seal',
    questTitle: 'Reset the Temple Seal',
    concept: 'symmetry',
    requires: null,
    building: 'temple-gate',
    reward: { gold: 100, knowledge: 50, xp: 200, prosperity: 12 },
  },
  {
    id: 's2-altars',
    region: 'symmetria',
    order: 2,
    title: 'The Five Altars',
    questTitle: 'Light the True Altars',
    concept: 'group-axioms',
    requires: 's1-seal',
    building: 'oracle-hall',
    reward: { gold: 110, knowledge: 55, xp: 220, prosperity: 12 },
  },
  {
    id: 's3-bells',
    region: 'symmetria',
    order: 3,
    title: 'The Bell Tower',
    questTitle: 'Ring Every Bell',
    concept: 'cyclic',
    requires: 's2-altars',
    building: 'bell-tower',
    reward: { gold: 120, knowledge: 60, xp: 240, prosperity: 12 },
  },
  {
    id: 's4-sanctum',
    region: 'symmetria',
    order: 4,
    title: 'The Inner Sanctum',
    questTitle: 'Find Every Closed Circle',
    concept: 'subgroups',
    requires: 's3-bells',
    building: 'inner-sanctum',
    reward: { gold: 140, knowledge: 70, xp: 280, prosperity: 15 },
  },
  {
    id: 'p1-banners',
    region: 'permutopia',
    order: 1,
    title: 'The Wandering Banners',
    questTitle: 'Bring the Banners Home',
    concept: 'permutations',
    requires: null,
    building: 'banner-towers',
    reward: { gold: 150, knowledge: 75, xp: 300, prosperity: 14 },
  },
  {
    id: 'p2-bridge',
    region: 'permutopia',
    order: 2,
    title: 'The Clockwork Bridge',
    questTitle: "Undo the Bridge's Turns",
    concept: 'composition',
    requires: 'p1-banners',
    building: 'clock-bridge',
    reward: { gold: 160, knowledge: 80, xp: 320, prosperity: 14 },
  },
  {
    id: 'p3-dance',
    region: 'permutopia',
    order: 3,
    title: "The Dancers' Square",
    questTitle: 'Write Every Dance',
    concept: 'cycles',
    requires: 'p2-bridge',
    building: 'dance-square',
    reward: { gold: 170, knowledge: 85, xp: 340, prosperity: 14 },
  },
  {
    id: 'p4-market',
    region: 'permutopia',
    order: 4,
    title: 'The Swap Market',
    questTitle: 'Sort the Market Stalls',
    concept: 'parity',
    requires: 'p3-dance',
    building: 'swap-market',
    reward: { gold: 190, knowledge: 95, xp: 380, prosperity: 16 },
  },
  {
    id: 'r1-cauldron',
    region: 'ringheim',
    order: 1,
    title: 'The Overflowing Cauldron',
    questTitle: "Rewrite the Alchemists' Ledger",
    concept: 'rings',
    requires: null,
    building: 'great-cauldron',
    reward: { gold: 200, knowledge: 100, xp: 400, prosperity: 16 },
  },
  {
    id: 'r2-flasks',
    region: 'ringheim',
    order: 2,
    title: 'The Annihilating Flasks',
    questTitle: 'Find the Flasks That Annihilate',
    concept: 'zero-divisors',
    requires: 'r1-cauldron',
    building: 'flask-hall',
    reward: { gold: 210, knowledge: 105, xp: 420, prosperity: 16 },
  },
  {
    id: 'r3-keys',
    region: 'ringheim',
    order: 3,
    title: "The Alchemist's Keys",
    questTitle: 'Forge a Key for Every Lock',
    concept: 'units',
    requires: 'r2-flasks',
    building: 'key-forge',
    reward: { gold: 220, knowledge: 110, xp: 440, prosperity: 16 },
  },
  {
    id: 'r4-crucible',
    region: 'ringheim',
    order: 4,
    title: 'The Pure Crucible',
    questTitle: 'Find the Pure Cauldrons',
    concept: 'domains',
    requires: 'r3-keys',
    building: 'pure-crucible',
    reward: { gold: 240, knowledge: 120, xp: 480, prosperity: 18 },
  },
  {
    id: 'f1-crystals',
    region: 'fieldlands',
    order: 1,
    title: 'The Sleeping Crystals',
    questTitle: 'Wake the Crystals That Are Fields',
    concept: 'fields',
    requires: null,
    building: 'crystal-garden',
    reward: { gold: 250, knowledge: 125, xp: 500, prosperity: 18 },
  },
  {
    id: 'f2-mirror',
    region: 'fieldlands',
    order: 2,
    title: 'The Mirror of Powers',
    questTitle: 'Find Every Inverse by Powers',
    concept: 'fermat',
    requires: 'f1-crystals',
    building: 'mirror-pool',
    reward: { gold: 260, knowledge: 130, xp: 520, prosperity: 18 },
  },
  {
    id: 'f3-prism',
    region: 'fieldlands',
    order: 3,
    title: 'The Turning Prism',
    questTitle: 'Find a Turn That Lights Every Face',
    concept: 'generators',
    requires: 'f2-mirror',
    building: 'turning-prism',
    reward: { gold: 270, knowledge: 135, xp: 540, prosperity: 18 },
  },
  {
    id: 'f4-spire',
    region: 'fieldlands',
    order: 4,
    title: 'The Four-Fold Spire',
    questTitle: 'Build a Field of Four',
    concept: 'finite-fields',
    requires: 'f3-prism',
    building: 'fourfold-spire',
    reward: { gold: 290, knowledge: 145, xp: 580, prosperity: 20 },
  },
  {
    id: 'c1-lanterns',
    region: 'codeholm',
    order: 1,
    title: 'The Parity Lanterns',
    questTitle: 'Catch the Storm-Struck Signals',
    concept: 'parity-check',
    requires: null,
    building: 'parity-beacon',
    reward: { gold: 300, knowledge: 150, xp: 600, prosperity: 20 },
  },
  {
    id: 'c2-distance',
    region: 'codeholm',
    order: 2,
    title: 'The Distance Between Words',
    questTitle: 'Choose Signals the Storm Cannot Confuse',
    concept: 'hamming-distance',
    requires: 'c1-lanterns',
    building: 'word-harbour',
    reward: { gold: 310, knowledge: 155, xp: 620, prosperity: 20 },
  },
  {
    id: 'c3-tower',
    region: 'codeholm',
    order: 3,
    title: 'The Seven-Lantern Tower',
    questTitle: 'Find and Mend the Flipped Lantern',
    concept: 'hamming-code',
    requires: 'c2-distance',
    building: 'hamming-tower',
    reward: { gold: 320, knowledge: 160, xp: 640, prosperity: 20 },
  },
  {
    id: 'c4-chart',
    region: 'codeholm',
    order: 4,
    title: 'The Mended Chart',
    questTitle: 'Rebuild the Torn Sea Chart',
    concept: 'reed-solomon',
    requires: 'c3-tower',
    building: 'chart-hall',
    reward: { gold: 340, knowledge: 170, xp: 680, prosperity: 22 },
  },
  {
    id: 'a1-stair',
    region: 'arcanum',
    order: 1,
    title: 'The Doubling Stair',
    questTitle: 'Climb to the Gatekeepers’ Powers',
    concept: 'fast-powers',
    requires: null,
    building: 'doubling-stair',
    reward: { gold: 350, knowledge: 175, xp: 700, prosperity: 22 },
  },
  {
    id: 'a2-clocks',
    region: 'arcanum',
    order: 2,
    title: 'The Two Clock Towers',
    questTitle: 'Find the Hour Both Clocks Agree On',
    concept: 'crt',
    requires: 'a1-stair',
    building: 'clock-court',
    reward: { gold: 360, knowledge: 180, xp: 720, prosperity: 24 },
  },
  {
    id: 'a3-handshake',
    region: 'arcanum',
    order: 3,
    title: 'The Envoys’ Handshake',
    questTitle: 'Agree on a Key the Spy Cannot Hear',
    concept: 'diffie-hellman',
    requires: 'a2-clocks',
    building: 'envoy-gate',
    reward: { gold: 370, knowledge: 185, xp: 740, prosperity: 24 },
  },
  {
    id: 'a4-seal',
    region: 'arcanum',
    order: 4,
    title: 'The Royal Seal',
    questTitle: 'Forge a Seal Only the Crown Can Open',
    concept: 'rsa',
    requires: 'a3-handshake',
    building: 'seal-house',
    reward: { gold: 390, knowledge: 195, xp: 780, prosperity: 26 },
  },
];

export const levelById = (id: LevelId) => LEVELS.find((l) => l.id === id)!;

/* ------------------------------------------------------------------ */
/* Buildings                                                           */
/* ------------------------------------------------------------------ */

export type BuildingId =
  | 'village-halls'
  | 'post-house'
  | 'waystation'
  | 'treasury'
  | 'guild-hall'
  | 'castle'
  | 'temple-gate'
  | 'oracle-hall'
  | 'bell-tower'
  | 'inner-sanctum'
  | 'great-temple'
  | 'banner-towers'
  | 'clock-bridge'
  | 'dance-square'
  | 'swap-market'
  | 'still-tower'
  | 'great-cauldron'
  | 'flask-hall'
  | 'key-forge'
  | 'pure-crucible'
  | 'great-athanor'
  | 'crystal-garden'
  | 'mirror-pool'
  | 'turning-prism'
  | 'fourfold-spire'
  | 'crystal-throne'
  | 'parity-beacon'
  | 'word-harbour'
  | 'hamming-tower'
  | 'chart-hall'
  | 'great-lighthouse'
  | 'doubling-stair'
  | 'clock-court'
  | 'envoy-gate'
  | 'seal-house'
  | 'cipher-keep';

export interface BuildingDef {
  id: BuildingId;
  region: RegionId;
  /** The region's capital: restored when every challenge in the region is done. */
  capital?: boolean;
  name: string;
  description: string;
  /** Gold cost of each upgrade tier (index = current level). Level 1 = restored. */
  upgradeCosts: number[];
  tiers: string[];
}

export const BUILDINGS: BuildingDef[] = [
  {
    id: 'village-halls',
    region: 'graphoria',
    name: 'Village Halls',
    description: 'Gathering halls in each of the five villages, rebuilt once the roads return.',
    upgradeCosts: [40, 90],
    tiers: ['Ruined', 'Restored Halls', 'Market Halls', 'Guild Halls'],
  },
  {
    id: 'post-house',
    region: 'graphoria',
    name: 'Royal Post House',
    description: 'Couriers depart here on routes that never retrace a road.',
    upgradeCosts: [50, 110],
    tiers: ['Ruined', 'Post House', 'Courier Stables', 'Royal Mail Tower'],
  },
  {
    id: 'waystation',
    region: 'graphoria',
    name: 'Royal Waystation',
    description: 'An inn on the royal progress — the king sleeps in each village once.',
    upgradeCosts: [60, 120],
    tiers: ['Ruined', 'Waystation', 'Coaching Inn', 'Royal Lodge'],
  },
  {
    id: 'treasury',
    region: 'graphoria',
    name: 'Golden Treasury',
    description: 'Every coin saved on road-building is kept here.',
    upgradeCosts: [70, 140],
    tiers: ['Ruined', 'Treasury', 'Counting House', 'Golden Vault'],
  },
  {
    id: 'guild-hall',
    region: 'graphoria',
    name: 'Guild Hall',
    description: 'Where the guilds of Graphoria draw lots for the market workshops, and every guild leaves with one.',
    upgradeCosts: [70, 140],
    tiers: ['Ruined', 'Guild Hall', 'Guild Exchange', 'Hall of Crafts'],
  },
  {
    id: 'castle',
    region: 'graphoria',
    capital: true,
    name: 'Castle Discreta',
    description: 'The seat of the ruler. It shines brighter as Graphoria is restored.',
    upgradeCosts: [100, 200],
    tiers: ['Crumbling', 'Restored Keep', 'Fortified Castle', 'Radiant Citadel'],
  },
  {
    id: 'temple-gate',
    region: 'symmetria',
    name: 'Temple Gate',
    description: 'The great door of Symmetria, sealed by a square stone that fits its frame eight ways.',
    upgradeCosts: [60, 120],
    tiers: ['Fallen', 'Temple Gate', 'Carved Gate', 'Gilded Gate'],
  },
  {
    id: 'oracle-hall',
    region: 'symmetria',
    name: "Oracle's Hall",
    description: 'Where the five altars keep their tables of combination.',
    upgradeCosts: [70, 130],
    tiers: ['Fallen', "Oracle's Hall", 'Hall of Tables', 'Hall of Laws'],
  },
  {
    id: 'bell-tower',
    region: 'symmetria',
    name: 'Bell Tower',
    description: 'Twelve bells in a ring, struck by a ringer who always steps the same way.',
    upgradeCosts: [80, 140],
    tiers: ['Fallen', 'Bell Tower', 'Carillon', 'Singing Spire'],
  },
  {
    id: 'inner-sanctum',
    region: 'symmetria',
    name: 'Inner Sanctum',
    description: 'Chambers that light only when the moves inside them are closed.',
    upgradeCosts: [90, 160],
    tiers: ['Fallen', 'Inner Sanctum', 'Lit Sanctum', 'Radiant Sanctum'],
  },
  {
    id: 'great-temple',
    region: 'symmetria',
    capital: true,
    name: 'The Great Temple',
    description: 'The heart of Symmetria. It rises again when every temple is restored.',
    upgradeCosts: [120, 220],
    tiers: ['Shattered', 'Great Temple', 'Temple of Order', 'Temple of Perfect Symmetry'],
  },
  {
    id: 'banner-towers',
    region: 'permutopia',
    name: 'Banner Towers',
    description: 'Six watchtowers whose banners trade places at every bell.',
    upgradeCosts: [90, 160],
    tiers: ['Toppled', 'Banner Towers', 'Pennant Towers', 'Towers of the Watch'],
  },
  {
    id: 'clock-bridge',
    region: 'permutopia',
    name: 'Clockwork Bridge',
    description: 'A bridge of turning gears: every crossing reorders the carts upon it.',
    upgradeCosts: [100, 170],
    tiers: ['Jammed', 'Clockwork Bridge', 'Geared Bridge', 'Bridge of Returns'],
  },
  {
    id: 'dance-square',
    region: 'permutopia',
    name: "Dancers' Square",
    description: 'Where the townsfolk dance in rings, each ring turning on its own.',
    upgradeCosts: [110, 180],
    tiers: ['Deserted', "Dancers' Square", 'Festival Square', 'Square of Rings'],
  },
  {
    id: 'swap-market',
    region: 'permutopia',
    name: 'Swap Market',
    description: 'Stalls that may only trade places two at a time.',
    upgradeCosts: [120, 190],
    tiers: ['Abandoned', 'Swap Market', 'Busy Market', 'Grand Exchange'],
  },
  {
    id: 'still-tower',
    region: 'permutopia',
    capital: true,
    name: 'The Still Tower',
    description: 'The one tower in Permutopia that never moves. It stands again when the town is restored.',
    upgradeCosts: [140, 240],
    tiers: ['Twisted', 'Still Tower', 'Tower of Order', 'Tower of Perfect Stillness'],
  },
  {
    id: 'great-cauldron',
    region: 'ringheim',
    name: 'Great Cauldron',
    description: 'It holds six measures. Pour in more and it overflows back to empty, still counting.',
    upgradeCosts: [110, 190],
    tiers: ['Cold', 'Great Cauldron', 'Gilded Cauldron', 'Cauldron of Perfect Measure'],
  },
  {
    id: 'flask-hall',
    region: 'ringheim',
    name: 'Hall of Flasks',
    description: 'Shelves of reagents, some of which annihilate one another.',
    upgradeCosts: [120, 200],
    tiers: ['Shattered', 'Hall of Flasks', 'Hall of Reagents', 'Hall of Pure Reagents'],
  },
  {
    id: 'key-forge',
    region: 'ringheim',
    name: 'Key Forge',
    description: 'Where every brew is given the key that undoes it, if it has one.',
    upgradeCosts: [130, 210],
    tiers: ['Quenched', 'Key Forge', 'Locksmiths’ Forge', 'Forge of Every Key'],
  },
  {
    id: 'pure-crucible',
    region: 'ringheim',
    name: 'Pure Crucible',
    description: 'A crucible in which nothing non-empty can ever brew to nothing.',
    upgradeCosts: [140, 220],
    tiers: ['Cracked', 'Pure Crucible', 'Shining Crucible', 'Crucible of the Primes'],
  },
  {
    id: 'great-athanor',
    region: 'ringheim',
    capital: true,
    name: 'The Great Athanor',
    description: 'The furnace at the heart of the ring, which keeps every workshop burning. It lights again when Ringheim is restored.',
    upgradeCosts: [160, 260],
    tiers: ['Cold', 'Great Athanor', 'Athanor of Gold', 'Athanor of the Philosophers'],
  },
  {
    id: 'crystal-garden',
    region: 'fieldlands',
    name: 'Crystal Garden',
    description: 'A ring of stones round crystals that wake only for a field.',
    upgradeCosts: [150, 230],
    tiers: ['Sleeping', 'Crystal Garden', 'Garden of Lights', 'Garden of Every Field'],
  },
  {
    id: 'mirror-pool',
    region: 'fieldlands',
    name: 'Mirror Pool',
    description: 'A still pool before a mirror that shows each element its inverse.',
    upgradeCosts: [160, 240],
    tiers: ['Clouded', 'Mirror Pool', 'Silver Mirror', 'Mirror of Fermat'],
  },
  {
    id: 'turning-prism',
    region: 'fieldlands',
    name: 'Turning Prism',
    description: 'A prism that turns, face by face, through every non-zero element.',
    upgradeCosts: [170, 250],
    tiers: ['Still', 'Turning Prism', 'Bright Prism', 'Prism of Every Face'],
  },
  {
    id: 'fourfold-spire',
    region: 'fieldlands',
    name: 'Four-Fold Spire',
    description: 'Four spires that make a field of four, though four is not prime.',
    upgradeCosts: [180, 270],
    tiers: ['Fallen', 'Four-Fold Spire', 'Spire of Galois', 'Spire of Every Power'],
  },
  {
    id: 'crystal-throne',
    region: 'fieldlands',
    capital: true,
    name: 'The Crystal Throne',
    description: 'The great crystal that powers the world. It glows again when the Fieldlands are restored.',
    upgradeCosts: [200, 300],
    tiers: ['Dark', 'Crystal Throne', 'Throne of Light', 'Throne of the Kingdom'],
  },
  {
    id: 'parity-beacon',
    region: 'codeholm',
    name: 'Parity Beacon',
    description: 'A row of lanterns, one of which is lit only to make the count of lit lanterns even.',
    upgradeCosts: [190, 280],
    tiers: ['Storm-Dark', 'Parity Beacon', 'Bright Beacon', 'Beacon of Every Check'],
  },
  {
    id: 'word-harbour',
    region: 'codeholm',
    name: 'Harbour of Words',
    description: 'Where every signal the isle may send is chosen far apart from every other.',
    upgradeCosts: [200, 290],
    tiers: ['Silted', 'Harbour of Words', 'Harbour of Far Words', 'Harbour of Hamming'],
  },
  {
    id: 'hamming-tower',
    region: 'codeholm',
    name: 'Seven-Lantern Tower',
    description: 'Seven lanterns watched by three circles of keepers, who can name the one the storm has flipped.',
    upgradeCosts: [210, 300],
    tiers: ['Toppled', 'Seven-Lantern Tower', 'Tower of Three Circles', 'Tower of Perfect Signals'],
  },
  {
    id: 'chart-hall',
    region: 'codeholm',
    name: 'Chart Hall',
    description: 'A hall of sea charts, each kept with more points than it needs, so a torn one can be mended.',
    upgradeCosts: [220, 320],
    tiers: ['Flooded', 'Chart Hall', 'Hall of Mended Charts', 'Hall of Reed and Solomon'],
  },
  {
    id: 'great-lighthouse',
    region: 'codeholm',
    capital: true,
    name: 'The Great Lighthouse',
    description: 'The light that guides every ship to the kingdom. It shines again when Codeholm is restored.',
    upgradeCosts: [240, 340],
    tiers: ['Dark', 'Great Lighthouse', 'Lighthouse of Gold', 'Light of the Kingdom'],
  },
  {
    id: 'doubling-stair',
    region: 'arcanum',
    name: 'Doubling Stair',
    description: 'A stair where every landing squares the power below it, so the highest powers are reached in a handful of steps.',
    upgradeCosts: [250, 350],
    tiers: ['Crumbled', 'Doubling Stair', 'Stair of Swift Powers', 'Stair of Fermat'],
  },
  {
    id: 'clock-court',
    region: 'arcanum',
    name: 'Clock Court',
    description: 'Two clock towers of different sizes, whose readings together name every hour of the long day.',
    upgradeCosts: [260, 360],
    tiers: ['Stopped', 'Clock Court', 'Court of Agreeing Clocks', 'Court of the Remainder'],
  },
  {
    id: 'envoy-gate',
    region: 'arcanum',
    name: 'Envoys’ Gate',
    description: 'Where envoys shout their numbers across the square in plain hearing, and still leave with a key nobody else knows.',
    upgradeCosts: [270, 370],
    tiers: ['Barred', 'Envoys’ Gate', 'Gate of Open Secrets', 'Gate of the Handshake'],
  },
  {
    id: 'seal-house',
    region: 'arcanum',
    name: 'Seal House',
    description: 'Where the crown’s open seal is hung for all to use, and its hidden key is kept for the crown alone.',
    upgradeCosts: [280, 380],
    tiers: ['Broken', 'Seal House', 'House of Two Primes', 'House of the Royal Seal'],
  },
  {
    id: 'cipher-keep',
    region: 'arcanum',
    capital: true,
    name: 'The Cipher Keep',
    description: 'The keep that guards every secret of the kingdom. Its doors close again when Arcanum is restored.',
    upgradeCosts: [300, 400],
    tiers: ['Breached', 'Cipher Keep', 'Keep of Hidden Keys', 'Keep of the Kingdom'],
  },
];

/** A region's capital building, restored when the whole region is. */
/** The challenges that restore a region: every one except the optional extras. */
export const coreLevels = (region: RegionId) => LEVELS.filter((l) => l.region === region && !l.optional);

export const capitalOf = (region: RegionId) => BUILDINGS.find((b) => b.region === region && b.capital)!;

export const buildingById = (id: BuildingId) => BUILDINGS.find((b) => b.id === id)!;

/* ------------------------------------------------------------------ */
/* Ruler levels & titles                                               */
/* ------------------------------------------------------------------ */

const TITLES = ['Exiled Heir', 'Village Steward', 'Warden of Roads', 'Lord of Bridges', 'Keeper of Networks', 'Sovereign of Graphoria', 'High Ruler of Discreta'];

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
