import { BUILDINGS, LEVELS, buildingById, capitalOf, levelById, levelFromXp, type BuildingId, type LevelId } from './content';
import { QUESTS, questById } from './quests';
import { REGIONS, regionById, type RegionId } from './regions';

export interface LevelRecord {
  completedAt: number;
  noHints: boolean;
  bonuses: string[];
  plays: number;
}

export interface GameState {
  version: 1;
  rulerName: string;
  gold: number;
  knowledge: number;
  prosperity: number;
  xp: number;
  levels: Partial<Record<LevelId, LevelRecord>>;
  quests: string[];
  achievements: string[];
  buildings: Record<BuildingId, number>;
  conceptsRead: string[];
  predictions: { correct: number; total: number };
  /** Distinct solutions discovered, keyed by level. */
  solutions: Partial<Record<LevelId, string[]>>;
  introSeen: boolean;
}

export const initialState = (): GameState => ({
  version: 1,
  rulerName: 'Ruler',
  gold: 50,
  knowledge: 0,
  prosperity: 5,
  xp: 0,
  levels: {},
  quests: [],
  achievements: [],
  buildings: Object.fromEntries(BUILDINGS.map((b) => [b.id, 0])) as Record<BuildingId, number>,
  conceptsRead: [],
  predictions: { correct: 0, total: 0 },
  solutions: {},
  introSeen: false,
});

/* ------------------------------------------------------------------ */
/* Rewards                                                             */
/* ------------------------------------------------------------------ */

export interface RewardLine {
  label: string;
  gold?: number;
  knowledge?: number;
  xp?: number;
}

export interface LevelResult {
  level: LevelId;
  hintsUsed: number;
  revealed: boolean;
  predictionCorrect: boolean;
  examCorrect: boolean | null;
  /** Optional challenges completed: ids like 'circuit', 'cycle', 'optimal-first'. */
  bonuses: { id: string; label: string; knowledge: number }[];
  /** Solution signature, to detect alternative solutions on replay. */
  signature?: string;
}

export function computeRewards(s: GameState, r: LevelResult): RewardLine[] {
  const def = levelById(r.level);
  const prev = s.levels[r.level];
  const lines: RewardLine[] = [];
  if (!prev) {
    lines.push({ label: 'Challenge complete', gold: def.reward.gold, knowledge: def.reward.knowledge, xp: def.reward.xp });
  } else {
    lines.push({ label: 'Practice run', xp: 20 });
  }
  if (r.predictionCorrect && !prev) lines.push({ label: 'Accurate prediction', knowledge: 10, xp: 15 });
  if (r.hintsUsed === 0 && !r.revealed && !prev?.noHints) lines.push({ label: 'Solved without the Scholar’s hints', knowledge: 15, xp: 30 });
  if (r.examCorrect && !prev) lines.push({ label: 'Correct explanation at the Royal Examination', knowledge: 15, xp: 20 });
  for (const b of r.bonuses) {
    if (prev?.bonuses.includes(b.id)) continue;
    lines.push({ label: b.label, knowledge: b.knowledge, gold: Math.round(b.knowledge / 2), xp: b.knowledge * 2 });
  }
  const known = s.solutions[r.level] ?? [];
  if (r.signature && prev && !known.includes(r.signature)) lines.push({ label: 'Alternative solution discovered', knowledge: 15, xp: 30 });
  return lines;
}

export function sumRewards(lines: RewardLine[]) {
  return lines.reduce((a, l) => ({ gold: a.gold + (l.gold ?? 0), knowledge: a.knowledge + (l.knowledge ?? 0), xp: a.xp + (l.xp ?? 0) }), { gold: 0, knowledge: 0, xp: 0 });
}

/* ------------------------------------------------------------------ */
/* Achievements                                                        */
/* ------------------------------------------------------------------ */

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  test: (s: GameState) => boolean;
}

/** Every challenge of the region is complete (planned challenges count, so a region is never done early). */
export const regionDone = (s: GameState, r: RegionId) => LEVELS.filter((l) => l.region === r).every((l) => s.levels[l.id]);

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-road', title: 'First Road', description: 'Restore your first challenge.', test: (s) => Object.keys(s.levels).length >= 1 },
  {
    id: 'clear-mind',
    title: 'Clear Mind',
    description: 'Complete a challenge without any hints.',
    test: (s) => Object.values(s.levels).some((l) => l?.noHints),
  },
  {
    id: 'oracle',
    title: 'Royal Oracle',
    description: 'Make three correct predictions.',
    test: (s) => s.predictions.correct >= 3,
  },
  { id: 'scholar', title: 'Codex Scholar', description: 'Study four entries of the Royal Codex.', test: (s) => s.conceptsRead.length >= 4 },
  {
    id: 'explorer',
    title: 'Curious Explorer',
    description: 'Complete three discovery quests.',
    test: (s) => s.quests.filter((q) => questById(q)?.kind === 'discovery').length >= 3,
  },
  { id: 'builder', title: 'Master Builder', description: 'Upgrade a building.', test: (s) => Object.values(s.buildings).some((v) => v >= 2) },
  {
    id: 'polymath',
    title: 'Two Roads Diverged',
    description: 'Discover an alternative solution to a solved challenge.',
    test: (s) => Object.values(s.solutions).some((x) => (x?.length ?? 0) >= 2),
  },
  { id: 'graphoria', title: 'Sovereign of Graphoria', description: 'Restore all of Graphoria.', test: (s) => regionDone(s, 'graphoria') },
  { id: 'symmetria', title: 'Sovereign of Symmetria', description: 'Restore all of Symmetria.', test: (s) => regionDone(s, 'symmetria') },
  { id: 'permutopia', title: 'Sovereign of Permutopia', description: 'Restore all of Permutopia.', test: (s) => regionDone(s, 'permutopia') },
  { id: 'ringheim', title: 'Sovereign of Ringheim', description: 'Restore all of Ringheim.', test: (s) => regionDone(s, 'ringheim') },
  { id: 'fieldlands', title: 'Sovereign of the Fieldlands', description: 'Restore all of the Fieldlands.', test: (s) => regionDone(s, 'fieldlands') },
  { id: 'codeholm', title: 'Keeper of Codeholm', description: 'Restore all of Codeholm.', test: (s) => regionDone(s, 'codeholm') },
  { id: 'arcanum', title: 'Keeper of Secrets', description: 'Restore all of Arcanum.', test: (s) => regionDone(s, 'arcanum') },
];

/* ------------------------------------------------------------------ */
/* Reducer                                                             */
/* ------------------------------------------------------------------ */

export type Notice = { id: number; kind: 'quest' | 'achievement' | 'level' | 'info'; title: string; detail?: string };

export type Action =
  | { type: 'completeLevel'; result: LevelResult; rewards: RewardLine[] }
  | { type: 'completeQuest'; id: string }
  | { type: 'upgrade'; id: BuildingId }
  | { type: 'readConcept'; id: string }
  | { type: 'prediction'; correct: boolean }
  | { type: 'setName'; name: string }
  | { type: 'introSeen' }
  | { type: 'reset' };

export interface ReduceOutput {
  state: GameState;
  notices: Omit<Notice, 'id'>[];
}

function apply(s: GameState, a: Action): ReduceOutput {
  const notices: Omit<Notice, 'id'>[] = [];
  switch (a.type) {
    case 'completeLevel': {
      const { result } = a;
      const def = levelById(result.level);
      const prev = s.levels[result.level];
      const total = sumRewards(a.rewards);
      const solutions = { ...s.solutions };
      if (result.signature) {
        const list = solutions[result.level] ?? [];
        if (!list.includes(result.signature)) solutions[result.level] = [...list, result.signature];
      }
      const buildings = { ...s.buildings };
      let prosperity = s.prosperity;
      if (!prev) {
        buildings[def.building] = Math.max(1, buildings[def.building]);
        prosperity += def.reward.prosperity;
        notices.push({ kind: 'level', title: `${buildingById(def.building).name} restored`, detail: `Prosperity rises across ${regionById(def.region).name}.` });
      }
      let quests = s.quests;
      const q = QUESTS.find((q) => q.level === result.level);
      if (q && !quests.includes(q.id)) {
        quests = [...quests, q.id];
        notices.push({ kind: 'quest', title: `Main quest complete`, detail: q.title });
      }
      // The region's capital restores when every one of its challenges is done
      let next: GameState = {
        ...s,
        gold: s.gold + total.gold,
        knowledge: s.knowledge + total.knowledge,
        xp: s.xp + total.xp,
        prosperity,
        buildings,
        quests,
        solutions,
        levels: {
          ...s.levels,
          [result.level]: {
            completedAt: prev?.completedAt ?? Date.now(),
            noHints: (prev?.noHints ?? false) || (result.hintsUsed === 0 && !result.revealed),
            bonuses: [...new Set([...(prev?.bonuses ?? []), ...result.bonuses.map((b) => b.id)])],
            plays: (prev?.plays ?? 0) + 1,
          },
        },
      };
      const capital = capitalOf(def.region);
      if (regionDone(next, def.region) && next.buildings[capital.id] === 0) {
        next = { ...next, buildings: { ...next.buildings, [capital.id]: 1 }, prosperity: next.prosperity + 20 };
        const following = REGIONS.find((r) => r.requires === def.region);
        notices.push({ kind: 'level', title: `${capital.name} restored!`, detail: following ? `The fog over ${following.name} begins to thin…` : undefined });
      }
      return { state: next, notices };
    }
    case 'completeQuest': {
      if (s.quests.includes(a.id)) return { state: s, notices };
      const q = questById(a.id);
      notices.push({
        kind: 'quest',
        title: `${q.kind === 'side' ? 'Side' : 'Discovery'} quest complete`,
        detail: `${q.title} · +${q.reward.gold} gold · +${q.reward.knowledge} knowledge`,
      });
      return {
        state: {
          ...s,
          quests: [...s.quests, a.id],
          gold: s.gold + q.reward.gold,
          knowledge: s.knowledge + q.reward.knowledge,
          xp: s.xp + q.reward.xp,
          prosperity: s.prosperity + 2,
        },
        notices,
      };
    }
    case 'upgrade': {
      const b = buildingById(a.id);
      const cur = s.buildings[a.id];
      const cost = b.upgradeCosts[cur - 1];
      if (cur < 1 || cost === undefined || s.gold < cost) return { state: s, notices };
      notices.push({ kind: 'info', title: `${b.name} upgraded`, detail: b.tiers[cur + 1] });
      return {
        state: { ...s, gold: s.gold - cost, buildings: { ...s.buildings, [a.id]: cur + 1 }, prosperity: s.prosperity + 6, xp: s.xp + 25 },
        notices,
      };
    }
    case 'readConcept':
      if (s.conceptsRead.includes(a.id)) return { state: s, notices };
      return { state: { ...s, conceptsRead: [...s.conceptsRead, a.id], knowledge: s.knowledge + 2 }, notices };
    case 'prediction':
      return {
        state: { ...s, predictions: { correct: s.predictions.correct + (a.correct ? 1 : 0), total: s.predictions.total + 1 } },
        notices,
      };
    case 'setName':
      return { state: { ...s, rulerName: a.name.trim().slice(0, 24) || 'Ruler' }, notices };
    case 'introSeen':
      return { state: { ...s, introSeen: true }, notices };
    case 'reset':
      return { state: initialState(), notices: [{ kind: 'info', title: 'A new reign begins' }] };
  }
}

export function reduce(s: GameState, a: Action): ReduceOutput {
  const before = levelFromXp(s.xp).level;
  const out = apply(s, a);
  let state = out.state;
  const newly = ACHIEVEMENTS.filter((ach) => !state.achievements.includes(ach.id) && ach.test(state));
  if (newly.length) {
    state = { ...state, achievements: [...state.achievements, ...newly.map((n) => n.id)], knowledge: state.knowledge + 5 * newly.length };
    for (const n of newly) out.notices.push({ kind: 'achievement', title: `Achievement: ${n.title}`, detail: n.description });
  }
  const after = levelFromXp(state.xp).level;
  if (after > before) out.notices.push({ kind: 'level', title: `Ruler level ${after}!`, detail: 'Your renown grows.' });
  return { state, notices: out.notices };
}

/* ------------------------------------------------------------------ */
/* Derived queries                                                     */
/* ------------------------------------------------------------------ */

export function isLevelUnlocked(s: GameState, id: LevelId): boolean {
  const def = levelById(id);
  if (def.ready === false || !isRegionUnlocked(s, def.region)) return false;
  return !def.requires || !!s.levels[def.requires];
}

export function regionProgress(s: GameState, id: RegionId): number {
  const ls = LEVELS.filter((l) => l.region === id);
  if (!ls.length) return 0;
  return ls.filter((l) => s.levels[l.id]).length / ls.length;
}

export function isRegionUnlocked(s: GameState, id: RegionId): boolean {
  const r = REGIONS.find((r) => r.id === id)!;
  return !r.requires || regionProgress(s, r.requires) === 1;
}

/* ------------------------------------------------------------------ */
/* Persistence                                                         */
/* ------------------------------------------------------------------ */

const KEY = 'discreta.save.v1';

export function loadState(): GameState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (parsed.version !== 1) return initialState();
    const base = initialState();
    return { ...base, ...parsed, buildings: { ...base.buildings, ...(parsed.buildings ?? {}) } };
  } catch {
    return initialState();
  }
}

export function saveState(s: GameState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable — play continues unsaved */
  }
}
