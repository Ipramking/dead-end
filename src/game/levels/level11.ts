// ─────────────────────────────────────────────────────────────
// LEVEL 11 — "Don't Get Comfortable" (World 1, self-destroying terrain)
// Handcrafted to teach environmental persistence and path destruction:
//   • SECTION 1: Spawn chamber with comfortable opening jump
//   • SECTION 2: First collapse platform that crumbles after use
//   • SECTION 3: Vertical climb where lower steps collapse one-by-one
//   • SECTION 4: Signature collapsing staircase set piece (S1, S2, S3, S4)
//   • SECTION 5 & 6: Route A (upper collapse) vs Route B (lower descent to false bottom)
//   • SECTION 7: Wrong route loop and climb back up
//   • SECTION 8: Delayed collapse puzzle platforms (P1, P2, P3)
//   • SECTION 9: Self-destroying route moving leftward (L1, L2)
//   • SECTION 10: Mid-level calm rest and portal reveal
//   • SECTION 11: Final vertical climb ending at exit portal
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../../core/types';

const COLS = 140;
const ROWS = 30;

const grid: string[][] = Array.from({ length: ROWS }, () => Array<string>(COLS).fill('.'));

const set = (x: number, y: number, ch: string) => {
  if (y >= 0 && y < ROWS && x >= 0 && x < COLS) grid[y][x] = ch;
};

const solidRect = (x0: number, x1: number, y0: number, y1: number) => {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      set(x, y, '#');
    }
  }
};

// ── 1. Boundaries ──
solidRect(0, 1, 0, ROWS - 1); // left boundary
solidRect(COLS - 2, COLS - 1, 0, ROWS - 1); // right boundary
solidRect(0, COLS - 1, 0, 1); // top boundary ceiling
solidRect(0, COLS - 1, ROWS - 2, ROWS - 1); // bottom boundary floor

// ── 2. SECTION 1 — Starting Room & Opening (x = 0 to 29) ──
solidRect(0, 11, 14, 15); // start spawn floor (stands on y=13)
solidRect(15, 23, 14, 15); // first stable platform (stands on y=13)
solidRect(25, 29, 14, 14); // second stable platform (stands on y=13)

set(4, 13, 'P'); // Player spawn point

// ── 3. SECTION 2 & 3 — First Collapse & Vertical Climb (x = 30 to 55) ──
solidRect(30, 39, 18, 19); // safety floor below (stands on y=17)
solidRect(36, 40, 12, 12); // platform after first collapse (stands on y=11)
solidRect(41, 46, 2, 2); // Platform C5 stable rest (stands on y=1)

// ── 4. SECTION 4 — Collapsing Staircase Set Piece (x = 47 to 85) ──
solidRect(49, 52, 2, 2); // intermediate stable platform (stands on y=1)
solidRect(55, 57, 3, 3); // intermediate stable platform (stands on y=2)
solidRect(80, 85, 12, 12); // Platform S5 stable rest (stands on y=11)

// ── 5. SECTION 5 — Branching Routes (x = 81 to 103) ──
solidRect(87, 90, 9, 9); // Route A Plat A1 (stands on y=8)
solidRect(98, 103, 9, 9); // Route A Plat A3 stable (stands on y=8)
solidRect(84, 87, 16, 16); // Route B Plat B1 stable (stands on y=15)
solidRect(80, 83, 20, 20); // Route B Plat B2 stable (stands on y=19)
solidRect(85, 95, 24, 25); // Route B Plat B3 stable (stands on y=23)

// ── 6. SECTION 6 — False Bottom & Underground (x = 83 to 99 lower) ──
solidRect(83, 99, 28, 29); // recovery underground floor (stands on y=27)

// ── 7. SECTION 7 — Wrong Route & Backtracking (x = 55 to 82 lower) ──
solidRect(68, 82, 28, 29); // underground tunnel corridor (stands on y=27)
solidRect(55, 67, 28, 29); // Route B1 wrong route dead-end (stands on y=27)
solidRect(62, 65, 25, 25); // Route B2 Plat C1 (stands on y=24)
solidRect(56, 59, 22, 22); // Route B2 Plat C2 (stands on y=21)
solidRect(62, 65, 19, 19); // Route B2 Plat C3 (stands on y=18)

// ── 8. SECTION 8 & 9 — Delayed Collapse & Self-Destroying (x = 24 to 63 middle) ──
solidRect(37, 40, 15, 15); // Platform P4 stable rest (stands on y=14)
solidRect(16, 20, 7, 7); // landing platform after L2 (stands on y=6)
solidRect(2, 12, 6, 6); // Section 10 rest area floor (stands on y=5)

// ── 9. SECTION 11 — Final Climb & Portal (x = 2 to 15 top) ──
// Ledge + portal lowered clear of the ceiling (y0–1): the old ledge sat
// directly under the ceiling, so it was unstandable except the exit column
// and the exit itself was carved into the ceiling — unreachable.
solidRect(2, 7, 4, 4); // Platform F2 stable top ledge (stands on y=3)

set(4, 3, 'E'); // Exit Portal (real portal)

export const LEVEL_11: LevelData = {
  id: 11,
  name: "Don't Get Comfortable",
  world: 1,
  grid: grid.map((row) => row.join('')),
  dynamics: [
    // Section 2: First collapse platform
    { type: 'falling', x: 30, y: 14, w: 5, h: 0.5, breakDelay: 0.6, respawn: 4 },

    // Section 3: Vertical climb collapsing steps C2, C3, C4
    { type: 'falling', x: 47, y: 10, w: 3, h: 0.5, breakDelay: 0.5 },
    { type: 'falling', x: 42, y: 7, w: 3, h: 0.5, breakDelay: 0.5 },
    { type: 'falling', x: 47, y: 4, w: 3, h: 0.5, breakDelay: 0.5 },

    // Section 4: Collapsing staircase set piece S1, S2, S3, S4
    { type: 'falling', x: 60, y: 4, w: 3, h: 0.5, breakDelay: 0.5 },
    { type: 'falling', x: 65, y: 6, w: 3, h: 0.5, breakDelay: 0.5 },
    { type: 'falling', x: 70, y: 8, w: 3, h: 0.5, breakDelay: 0.5 },
    { type: 'falling', x: 75, y: 10, w: 3, h: 0.5, breakDelay: 0.5 },

    // Section 5: Route A collapsing platform A2
    { type: 'falling', x: 93, y: 9, w: 3, h: 0.5, breakDelay: 0.5 },

    // Section 6: False bottom delayed collapsing platform
    { type: 'falling', x: 89, y: 24, w: 4, h: 0.5, breakDelay: 0.8, respawn: 4 },

    // Section 8: Delayed collapse puzzle platforms P1, P2, P3
    { type: 'falling', x: 55, y: 16, w: 3, h: 0.5, breakDelay: 0.3 },
    { type: 'falling', x: 49, y: 16, w: 3, h: 0.5, breakDelay: 0.6 },
    { type: 'falling', x: 43, y: 16, w: 3, h: 0.5, breakDelay: 1.0 },

    // Section 9: Self-destroying route platforms L1, L2
    { type: 'falling', x: 30, y: 12, w: 4, h: 0.5, breakDelay: 0.5 },
    { type: 'falling', x: 24, y: 9, w: 4, h: 0.5, breakDelay: 0.5 },

    // Section 11: Final climb collapsing step F1
    { type: 'falling', x: 10, y: 4, w: 3, h: 0.5, breakDelay: 0.4 }
  ],
  switches: [],
  teleporters: [],
  checkpoints: [
    { x: 38, y: 14 } // Checkpoint at Section 8 P4 rest area
  ],
  hazards: [
    // Section 1 opening spikes
    { kind: 'spike', x: 20, y: 13, w: 1, h: 0.6, killInset: 4 },

    // Route A spikes
    { kind: 'spike', x: 100, y: 8, w: 1, h: 0.6, killInset: 4 },

    // Underground tunnel spikes
    { kind: 'spike', x: 74, y: 27, w: 2, h: 0.6, killInset: 4 }
  ]
};
