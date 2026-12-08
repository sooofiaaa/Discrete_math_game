/**
 * Region registry. Adding a new mathematical region means adding an entry
 * here plus its challenges in src/levels — the map, HUD, quests and progress
 * screens all read from this list.
 */
export type RegionId = 'graphoria' | 'symmetria' | 'permutopia' | 'ringheim' | 'fieldlands' | 'codeholm' | 'arcanum';

export interface RegionDef {
  id: RegionId;
  name: string;
  epithet: string;
  subject: string;
  blurb: string;
  concepts: string[];
  /** Region that must be fully restored first. */
  requires: RegionId | null;
  /** Is gameplay implemented in this build? */
  playable: boolean;
  accent: string;
}

export const REGIONS: RegionDef[] = [
  {
    id: 'graphoria',
    name: 'Graphoria',
    epithet: 'The Land of Roads',
    subject: 'Graph Theory',
    blurb: 'Villages, rivers and castles bound together by roads. The Chaos has torn the network apart — restore it and the kingdom breathes again.',
    concepts: ['Vertices & edges', 'Degree', 'Connectedness', 'Trees', 'Euler trails', 'Hamiltonian paths', 'Minimum spanning trees'],
    requires: null,
    playable: true,
    accent: '#7FA36B',
  },
  {
    id: 'symmetria',
    name: 'Symmetria',
    epithet: 'The Land of Temples',
    subject: 'Group Theory',
    blurb: 'Ancient temples whose symmetries have shattered. Their operations no longer close, associate or invert.',
    concepts: ['Binary operations', 'Closure', 'Associativity', 'Identity', 'Inverses', 'Subgroups', 'Cyclic groups'],
    requires: 'graphoria',
    playable: true,
    accent: '#9B86B8',
  },
  {
    id: 'permutopia',
    name: 'Permutopia',
    epithet: 'The Shifting Towers',
    subject: 'Permutations',
    blurb: 'Towers and townsfolk swap places at every bell. Only one who reads cycles can still them.',
    concepts: ['Two-line notation', 'Composition', 'Inverses', 'Cycle notation', 'Transpositions', 'Parity'],
    requires: 'symmetria',
    playable: true,
    accent: '#C98F5C',
  },
  {
    id: 'ringheim',
    name: 'Ringheim',
    epithet: "The Alchemist's Kingdom",
    subject: 'Rings',
    blurb: 'Alembics bubble with arithmetic modulo n. Some ingredients annihilate one another — zero divisors lurk.',
    concepts: ['Rings', 'ℤₙ arithmetic', 'Units', 'Zero divisors', 'Integral domains'],
    requires: 'permutopia',
    playable: true,
    accent: '#B9A15A',
  },
  {
    id: 'fieldlands',
    name: 'Fieldlands',
    epithet: 'The Crystal Kingdom',
    subject: 'Fields',
    blurb: 'Great crystals that power the world. They glow only where every non-zero element has an inverse.',
    concepts: ['Field axioms', 'Multiplicative inverses', 'Finite fields 𝔽ₚ', 'Modular arithmetic'],
    requires: 'ringheim',
    playable: true,
    accent: '#7FB3C8',
  },
  {
    id: 'codeholm',
    name: 'Codeholm',
    epithet: 'The Lighthouse Isle',
    subject: 'Coding Theory',
    blurb: 'A fortress isle whose lanterns carry the kingdom’s messages across a stormy sea. The Chaos flips their lights: only a code that catches its own mistakes gets through.',
    concepts: ['Parity checks', 'Hamming distance', 'Error correction', 'Hamming codes', 'Reed–Solomon codes'],
    requires: 'fieldlands',
    playable: true,
    accent: '#5F8FA8',
  },
  {
    id: 'arcanum',
    name: 'Arcanum',
    epithet: 'The Keep of Secrets',
    subject: 'Number Theory & Ciphers',
    blurb: 'A walled isle where the kingdom’s secrets are kept. Its powers, clocks and seals once guarded every royal letter; now the Chaos reads them all.',
    concepts: ['Fast powers', 'Fermat’s test', 'The Chinese Remainder Theorem', 'Diffie–Hellman', 'RSA'],
    requires: 'codeholm',
    playable: true,
    accent: '#8A6A8E',
  },
];

export const regionById = (id: RegionId) => REGIONS.find((r) => r.id === id)!;
