// ─────────────────────────────────────────────────────────────
// LEVEL MANAGER
// The ordered library of levels. Maps the save's 1-based currentLevel
// to level data and builds a runtime Level. New content = append to
// the registry. When the player runs past the last authored level we
// loop the final one for now (endgame sequence lands in a later phase).
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../core/types';
import { Level } from './Level';
import { LEVEL_01 } from './levels/level01';
import { LEVEL_02 } from './levels/level02';
import { LEVEL_03 } from './levels/level03';
import { LEVEL_04 } from './levels/level04';
import { LEVEL_05 } from './levels/level05';

const REGISTRY: LevelData[] = [LEVEL_01, LEVEL_02, LEVEL_03, LEVEL_04, LEVEL_05];

export class LevelManager {
  get count(): number {
    return REGISTRY.length;
  }

  /** Data for a 1-based level number, clamped to the authored range. */
  dataFor(level: number): LevelData {
    const idx = Math.min(Math.max(1, level), REGISTRY.length) - 1;
    return REGISTRY[idx];
  }

  /** Build a fresh runtime Level for a 1-based level number. */
  build(level: number): Level {
    return new Level(this.dataFor(level));
  }

  /** Is this the final authored level? (used for the endgame later) */
  isLast(level: number): boolean {
    return level >= REGISTRY.length;
  }

  /** The checkpoint level you fall back to when you run out of hearts.
   *  Checkpoints sit at 1, 10, 20, 30, … — the largest one at or below
   *  the current level. */
  checkpointFor(level: number): number {
    if (level < 10) return 1;
    return Math.floor(level / 10) * 10;
  }
}
