// ─────────────────────────────────────────────────────────────
// LEVEL REGISTRY — the single, Phaser-free source of truth for what
// data backs each of the 250 levels. Levels 1–29 are hand-authored;
// 30+ are assembled deterministically by the composer. Kept free of
// any Phaser import so the build-time validator (tools/validate.ts)
// can pull real level data under plain Node.
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../core/types';
import { LEVEL_01 } from './levels/level01';
import { LEVEL_02 } from './levels/level02';
import { LEVEL_03 } from './levels/level03';
import { LEVEL_04 } from './levels/level04';
import { LEVEL_05 } from './levels/level05';
import { LEVEL_06 } from './levels/level06';
import { LEVEL_07 } from './levels/level07';
import { LEVEL_08 } from './levels/level08';
import { LEVEL_09 } from './levels/level09';
import { LEVEL_10 } from './levels/level10';
import { LEVEL_11 } from './levels/level11';
import { LEVEL_12 } from './levels/level12';
import { LEVEL_13 } from './levels/level13';
import { LEVEL_14 } from './levels/level14';
import { LEVEL_15 } from './levels/level15';
import { LEVEL_16 } from './levels/level16';
import { LEVEL_18 } from './levels/level18';
import { LEVEL_19 } from './levels/level19';
import { TUTORIALS } from './levels/tutorials';
import { SET_PIECES } from './levels/setpieces';
import { buildLevel, TOTAL_LEVELS } from './composer';

export { TOTAL_LEVELS };

/** Hand-authored levels 1–29 (1–8 as files, 9–29 in tutorials.ts). Beyond
 *  these the composer takes over at 30+. Files override the first tutorials. */
export const REGISTRY: LevelData[] = [
  LEVEL_01, LEVEL_02, LEVEL_03, LEVEL_04, LEVEL_05, LEVEL_06, LEVEL_07, LEVEL_08, LEVEL_09, LEVEL_10,
  LEVEL_11, LEVEL_12, LEVEL_13, LEVEL_14, LEVEL_15, LEVEL_16,
  TUTORIALS[11], // Level 17 (tutorial)
  LEVEL_18,      // Level 18 (custom)
  LEVEL_19,      // Level 19 (custom)
  ...TUTORIALS.slice(14),
];

/** Data for a 1-based level number: a tutorial from the registry, else the
 *  deterministic composer. Clamped to [1, TOTAL_LEVELS]. */
export function dataFor(level: number): LevelData {
  const n = Math.min(Math.max(1, level), TOTAL_LEVELS);
  if (n <= REGISTRY.length) return REGISTRY[n - 1];
  const setPiece = SET_PIECES[n];      // curated environmental-psychology overrides
  if (setPiece) return setPiece();
  return buildLevel(n);
}
