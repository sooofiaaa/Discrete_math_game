import type { LevelConfig } from '../components/ChallengeShell';
import type { LevelId } from '../game/content';
import { level1 } from './Level1Connect';
import { level2 } from './Level2Euler';
import { level3 } from './Level3Hamilton';
import { level4 } from './Level4MST';

export const LEVEL_CONFIGS: Record<LevelId, LevelConfig> = {
  'g1-connect': level1,
  'g2-euler': level2,
  'g3-hamilton': level3,
  'g4-mst': level4,
};
