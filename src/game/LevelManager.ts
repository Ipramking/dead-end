// ─────────────────────────────────────────────────────────────
// LEVEL MANAGER
// Maps the save's 1-based currentLevel to level data. The first few are
// hand-authored tutorials that introduce mechanics cleanly; the rest of
// the 250 are assembled deterministically by the composer (design §15).
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../core/types';
import { Level } from './Level';
import { dataFor, TOTAL_LEVELS } from './registry';

export class LevelManager {
  get count(): number {
    return TOTAL_LEVELS;
  }

  /** Data for a 1-based level number: tutorial from the registry, else the
   *  deterministic composer (see game/registry). */
  dataFor(level: number): LevelData {
    return dataFor(level);
  }

  /** Build a fresh runtime Level for a 1-based level number. */
  build(level: number): Level {
    return new Level(this.dataFor(level));
  }

  /** Is this the final level of the whole game? (triggers the ending) */
  isLast(level: number): boolean {
    return level >= TOTAL_LEVELS;
  }

  /** The checkpoint level you fall back to when you run out of hearts.
   *  Checkpoints sit at 1, 10, 20, 30, … — the largest one at or below
   *  the current level. */
  checkpointFor(level: number): number {
    if (level < 10) return 1;
    return Math.floor(level / 10) * 10;
  }
}
