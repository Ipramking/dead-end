// ─────────────────────────────────────────────────────────────
// LEVEL COMPOSER  (design sheet §15, §16 — 250 levels from few pieces)
// buildLevel(n) deterministically assembles a NON-LINEAR level from the
// module vocabulary. Fairness (§14) is guaranteed by construction:
// we lay a continuous floored PATH the player can always walk (with only
// jumpable gaps and 1-tile steps), snaking right/up/left/down, then
// decorate it with AVOIDABLE deception that never blocks the spine.
//
// Deterministic (seed = level number) so a level is identical every
// attempt — brutal, but learnable. Mechanics unlock on a difficulty ramp.
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../core/types';
import { GridBuilder } from './modules';

export const TOTAL_LEVELS = 250;

/** Small deterministic PRNG (LCG) → floats in [0, 1). */
function makeRng(seed: number): () => number {
  let s = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface Tier {
  cols: number;
  rows: number;
  length: number;      // path segments
  gapMax: number;      // widest jumpable gap (tiles)
  pUp: number; pDown: number; pTurn: number; pGap: number;
  hazardChance: number;
  fakes: boolean;      // fake spikes unlocked
  hidden: boolean;     // hidden/delayed spikes
  movers: boolean;     // moving platforms over gaps
}

function tierFor(n: number): Tier {
  const t = Math.min(1, n / 200); // 0..1 ramp
  return {
    cols: Math.min(72, 40 + Math.floor(n / 6)),
    rows: Math.min(34, 20 + Math.floor(n / 12)),
    length: 22 + Math.floor(n / 3),
    gapMax: n < 10 ? 1 : n < 40 ? 2 : 3,
    pUp: 0.16 + t * 0.06,
    pDown: 0.12 + t * 0.06,
    pTurn: n < 15 ? 0.04 : 0.09 + t * 0.06, // backtracking/loops later
    pGap: 0.14 + t * 0.18,
    hazardChance: 0.1 + t * 0.4,
    fakes: n >= 30,     // the game wakes at 30 — deception begins
    hidden: n >= 50,
    movers: n >= 20,
  };
}

/** Build a level for a 1-based level number. */
export function buildLevel(n: number): LevelData {
  const rng = makeRng(Math.imul(n, 2654435761) >>> 0);
  const tier = tierFor(n);
  const b = new GridBuilder(tier.cols, tier.rows);

  // Lay a 2-thick platform under a walk tile.
  const floor = (x: number, y: number) => { b.set(x, y + 1, '#'); b.set(x, y + 2, '#'); };
  const walk = (x: number, y: number) => { b.set(x, y, '.'); floor(x, y); };

  let x = 3;
  let y = tier.rows - 5;
  let dir: 1 | -1 = 1;
  const spawnX = x;
  const spawnY = y;
  walk(x, y);
  let lastGapLanding = -10;

  for (let i = 0; i < tier.length; i++) {
    // Turn near the edges to stay in bounds (creates backtracking).
    if (x <= 2) { dir = 1; }
    if (x >= tier.cols - 3) { dir = -1; }

    const r = rng();
    if (r < tier.pUp && y > 4) {
      // Step up one tile (a small, always-clearable hop).
      x += dir; y -= 1; walk(x, y);
    } else if (r < tier.pUp + tier.pDown && y < tier.rows - 5) {
      // Drop down 1–2 tiles onto fresh floor.
      x += dir; walk(x, y);
      y += 1 + (rng() < 0.4 ? 1 : 0);
      walk(x, y);
    } else if (r < tier.pUp + tier.pDown + tier.pTurn) {
      // Turn around — the route doubles back (§10 backtracking).
      dir = (dir === 1 ? -1 : 1);
      x += dir; walk(x, y);
    } else if (rng() < tier.pGap) {
      // A jumpable gap (optionally ferried by a moving platform).
      const gap = 1 + Math.floor(rng() * tier.gapMax);
      const startX = x;
      x += dir * (gap + 1);
      x = Math.max(2, Math.min(tier.cols - 3, x));
      walk(x, y);
      lastGapLanding = x;
      if (tier.movers && gap >= 2 && rng() < 0.5) {
        const mx = Math.min(startX, x) + 1;
        b.dynamic({ type: 'mover', x: mx, y: y + 1, w: 2, h: 0.5, axis: 'x', range: gap, speed: 70 });
      }
    } else {
      // A normal run.
      x += dir; walk(x, y);
    }
    x = Math.max(2, Math.min(tier.cols - 3, x));

    // Decorate with AVOIDABLE deception (never on the spawn tile, right after
    // a gap landing, or on the final tile which becomes the portal).
    if (i < tier.length - 1 && rng() < tier.hazardChance && x !== lastGapLanding && x > 4) {
      decorate(b, x, y, tier, rng);
    }
  }

  // Place spawn + portal last so nothing overwrites them; keep them distinct.
  b.spawn(spawnX, spawnY);
  if (x === spawnX && y === spawnY) { x = Math.min(tier.cols - 3, spawnX + 3); walk(x, y); }
  // Never leave a hazard sitting on the exit tile.
  for (let k = b.hazards.length - 1; k >= 0; k--) {
    if (b.hazards[k].x === x && b.hazards[k].y === y) b.hazards.splice(k, 1);
  }
  b.portal(x, y);
  return b.toLevelData(n, `Level ${n}`);
}

/** Place one avoidable hazard on/near a walk tile (a spike you jump over,
 *  a fake you can walk through, a hidden one that appears late). */
function decorate(b: GridBuilder, x: number, y: number, tier: Tier, rng: () => number): void {
  const roll = rng();
  if (tier.fakes && roll < 0.3) {
    b.spike(x, y, { harmless: true }); // looks deadly, isn't
  } else if (tier.hidden && roll < 0.45) {
    b.spike(x, y, { hiddenUntilNear: true });
  } else if (tier.hidden && roll < 0.55) {
    b.spike(x, y, { armAfterPass: true }); // safe going, deadly coming back
  } else {
    b.spike(x, y); // a normal spike — hop it
  }
}
