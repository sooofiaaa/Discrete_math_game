import { describe, expect, it } from 'vitest';
import { BUILDINGS, LEVELS, coreLevels } from './content';
import { CODEX } from './codex';
import { QUESTS } from './quests';
import { REGIONS } from './regions';
import { LEVEL_CONFIGS } from '../levels';

describe('content integrity', () => {
  it('every level is ready, registered, and points at real things', () => {
    for (const l of LEVELS) {
      expect(l.ready, l.id).not.toBe(false);
      const cfg = LEVEL_CONFIGS[l.id];
      expect(cfg, l.id).toBeDefined();
      expect(cfg!.id).toBe(l.id);
      expect(cfg!.hints.length, l.id).toBe(3);
      expect(cfg!.story.length, l.id).toBeGreaterThan(0);
      expect(
        cfg!.exam.options.map((o) => o.id),
        l.id,
      ).toContain(cfg!.exam.correct);
      expect(new Set(cfg!.exam.options.map((o) => o.id)).size, l.id).toBe(cfg!.exam.options.length);
      expect(
        CODEX.some((c) => c.id === l.concept),
        `${l.id} concept ${l.concept}`,
      ).toBe(true);
      expect(
        BUILDINGS.some((b) => b.id === l.building && b.region === l.region),
        l.id,
      ).toBe(true);
      if (l.requires) expect(LEVELS.some((m) => m.id === l.requires)).toBe(true);
    }
  });

  it('each region has four core levels in order, any optional ones after, and one capital', () => {
    for (const r of REGIONS) {
      const ls = LEVELS.filter((l) => l.region === r.id);
      expect(coreLevels(r.id).length, r.id).toBe(4);
      expect(
        ls.map((l) => l.order),
        r.id,
      ).toEqual(ls.map((_, i) => i + 1));
      expect(
        ls.slice(4).every((l) => l.optional),
        r.id,
      ).toBe(true);
      expect(BUILDINGS.filter((b) => b.region === r.id && b.capital).length, r.id).toBe(1);
      expect(
        CODEX.some((c) => c.region === r.id),
        r.id,
      ).toBe(true);
    }
  });

  it('ids are unique and cross references resolve', () => {
    for (const list of [LEVELS, BUILDINGS, CODEX, QUESTS] as { id: string }[][]) expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
    for (const q of QUESTS) {
      if (q.level)
        expect(
          LEVELS.some((l) => l.id === q.level),
          q.id,
        ).toBe(true);
      if (q.concept)
        expect(
          CODEX.some((c) => c.id === q.concept),
          `${q.id} concept ${q.concept}`,
        ).toBe(true);
      expect(q.level || q.check || q.groupCheck || q.permCheck || q.ringCheck || q.fieldCheck || q.codeCheck || q.cipherCheck, q.id).toBeTruthy();
    }
    for (const c of CODEX)
      for (const s of c.seenIn)
        expect(
          LEVELS.some((l) => l.id === s),
          `${c.id} seenIn ${s}`,
        ).toBe(true);
    for (const b of BUILDINGS) expect(b.tiers.length, b.id).toBe(b.upgradeCosts.length + 2);
    for (const l of LEVELS) expect(CODEX.find((c) => c.id === l.concept)!.seenIn, `${l.concept} seenIn ${l.id}`).toContain(l.id);
    for (const l of LEVELS)
      expect(
        QUESTS.some((q) => q.level === l.id),
        `main quest for ${l.id}`,
      ).toBe(true);
  });
});
