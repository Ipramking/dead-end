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
// LEVEL_06 / LEVEL_07 exist as files but are NOT wired yet: the validator flags
// their portals as unreachable (L6's exit floats in a gap by spawn and is also
// trivially skippable; L7's exit can't be routed to). They need a real fix
// before going live, so levels 6–7 fall back to the tutorial data for now.
import { LEVEL_08 } from './levels/level08';
import { TUTORIALS } from './levels/tutorials';
import { SET_PIECES } from './levels/setpieces';
import { buildLevel, TOTAL_LEVELS } from './composer';

export { TOTAL_LEVELS };

/** Hand-authored levels 1–29 (1–8 as files, 9–29 in tutorials.ts). Beyond
 *  these the composer takes over at 30+. Files override the first tutorials. */
export const REGISTRY: LevelData[] = [
  LEVEL_01, LEVEL_02, LEVEL_03, LEVEL_04, LEVEL_05,
  ...TUTORIALS.slice(0, 2), // levels 6–7: tutorial fallback until Antigravity's files are fixed
  LEVEL_08,
  ...TUTORIALS.slice(3),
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
