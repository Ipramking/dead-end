// ─────────────────────────────────────────────────────────────
// LEVEL MANAGER
// Maps the save's 1-based currentLevel to level data. The first few are
// hand-authored tutorials that introduce mechanics cleanly; the rest of
// the 250 are assembled deterministically by the composer (design §15).
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../core/types';
import { Level } from './Level';
import { LEVEL_01 } from './levels/level01';
import { LEVEL_02 } from './levels/level02';
import { LEVEL_03 } from './levels/level03';
import { LEVEL_04 } from './levels/level04';
import { LEVEL_05 } from './levels/level05';
import { TUTORIALS } from './levels/tutorials';
import { buildLevel, TOTAL_LEVELS } from './composer';

// Hand-authored tutorials (1..N). Levels 1–5 are their own files; 6–20 are
// authored in tutorials.ts. Beyond these, the composer takes over at 21+.
const REGISTRY: LevelData[] = [LEVEL_01, LEVEL_02, LEVEL_03, LEVEL_04, LEVEL_05, ...TUTORIALS];

export class LevelManager {
  get count(): number {
    return TOTAL_LEVELS;
  }

  /** Data for a 1-based level number: tutorial from the registry, else the
   *  deterministic composer. Clamped to [1, TOTAL_LEVELS]. */
  dataFor(level: number): LevelData {
    const n = Math.min(Math.max(1, level), TOTAL_LEVELS);
    if (n <= REGISTRY.length) return REGISTRY[n - 1];
    return buildLevel(n);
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
