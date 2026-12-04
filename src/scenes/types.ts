import type { ComponentType } from 'react';
import type { BuildingId, LevelId } from '../game/content';

export interface SceneArtProps {
  /** The level to draw a building at. During a reward moment the building about to rise still shows as ruined (0). */
  level: (id: BuildingId) => number;
  /** The building is rising in the current reward moment. */
  rising: (id: BuildingId) => boolean;
}

/** Everything the shared region screen needs to know about one region's map. */
export interface RegionScene {
  /** Colour behind the artwork, seen at the edges on wide or tall screens. */
  background: string;
  Art: ComponentType<SceneArtProps>;
  /** Where each challenge's banner stands, in board coordinates (1000 × 640). */
  banners: Partial<Record<LevelId, [number, number]>>;
  /** Where the reward moment centres for each building. */
  anchors: Partial<Record<BuildingId, [number, number]>>;
}
