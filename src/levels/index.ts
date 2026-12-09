import type { LevelConfig } from '../components/ChallengeShell';
import type { LevelId } from '../game/content';
import { level1 } from './Level1Connect';
import { level2 } from './Level2Euler';
import { level3 } from './Level3Hamilton';
import { level4 } from './Level4MST';
import { guilds } from './Level5Guilds';
import { banners } from './permutopia/Banners';
import { bridge } from './permutopia/Bridge';
import { dance } from './permutopia/Dance';
import { market } from './permutopia/Market';
import { cauldron } from './ringheim/Cauldron';
import { flasks } from './ringheim/Flasks';
import { lanterns } from './codeholm/Lanterns';
import { distanceLevel } from './codeholm/Distance';
import { tower } from './codeholm/Tower';
import { chart } from './codeholm/Chart';
import { crystals } from './fieldlands/Crystals';
import { mirror } from './fieldlands/Mirror';
import { prism } from './fieldlands/Prism';
import { spire } from './fieldlands/Spire';
import { crucible } from './ringheim/Crucible';
import { keys } from './ringheim/Keys';
import { altars } from './symmetria/Altars';
import { bells } from './symmetria/Bells';
import { sanctum } from './symmetria/Sanctum';
import { seal } from './symmetria/Seal';
import { stair } from './arcanum/Stair';
import { clocks } from './arcanum/Clocks';
import { handshake } from './arcanum/Handshake';
import { seal as royalSeal } from './arcanum/Seal';

/** Challenges that can be played. Planned ones (ready: false in content.ts) have no entry yet. */
export const LEVEL_CONFIGS: Partial<Record<LevelId, LevelConfig>> = {
  'g1-connect': level1,
  'g2-euler': level2,
  'g3-hamilton': level3,
  'g4-mst': level4,
  'g5-guilds': guilds,
  's1-seal': seal,
  's2-altars': altars,
  's3-bells': bells,
  's4-sanctum': sanctum,
  'p1-banners': banners,
  'p2-bridge': bridge,
  'p3-dance': dance,
  'p4-market': market,
  'r1-cauldron': cauldron,
  'r2-flasks': flasks,
  'r3-keys': keys,
  'r4-crucible': crucible,
  'f1-crystals': crystals,
  'f2-mirror': mirror,
  'f3-prism': prism,
  'f4-spire': spire,
  'c1-lanterns': lanterns,
  'c2-distance': distanceLevel,
  'c3-tower': tower,
  'c4-chart': chart,
  'a1-stair': stair,
  'a2-clocks': clocks,
  'a3-handshake': handshake,
  'a4-seal': royalSeal,
};
