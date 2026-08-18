// ─────────────────────────────────────────────────────────────
// LEVEL 07 — "The Floor Isn't There" (World 1, falling / collapsing floor)
// Handcrafted to teach the falling vocabulary:
//   • SECTION 1: Safe normal start to establish comfort
//   • FIRST MAJOR TRICK: Floor collapse (falling platform to safety below)
//   • SECTION 2: Upper route dead-end forces intentional fall
//   • SECTION 3: Fake hole (invisible ghost platform over pit)
//   • SECTION 4: Vertical climb up staggered platforms
//   • SECTION 5: Collapsing floor chain (consecutive falling platforms)
//   • SECTION 6: Disappearing floor runway behind player
//   • SECTION 7: Large intentional drop into lower area
//   • SECTION 8 & 9: Vertical falling shaft with mid-air choices
//   • SECTION 10 & 11: Safe floor betrayal & decoy solid platforms
//   • SECTION 12 & 13: Backtracking switch & major death-looking drop
//   • SECTION 14: Final descent to portal with a final terrain trick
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

// ── 2. SECTION 1 — Deceptively Normal Start (x = 0 to 23) ──
solidRect(0, 10, 14, 15); // start spawn floor (stands on y=13)
solidRect(11, 12, 13, 15); // step 1 (stands on y=12)
solidRect(13, 14, 12, 15); // step 2 (stands on y=11)
solidRect(15, 17, 11, 15); // step 3 (stands on y=10)
solidRect(19, 23, 8, 8); // platform (stands on y=7)

set(4, 13, 'P'); // Player spawn point

// ── 3. FIRST MAJOR TRICK — Floor Collapse (x = 24 to 33) ──
solidRect(23, 33, 13, 15); // safety floor below (stands on y=12)

// ── 4. SECTION 2 — Upper dead-end & lower route (x = 34 to 45) ──
solidRect(34, 42, 8, 8); // upper ledge (stands on y=7)
solidRect(44, 48, 8, 8); // upper dead-end platform (stands on y=7)
solidRect(49, 50, 4, 15); // dead-end blocking wall
solidRect(34, 45, 13, 15); // lower route floor (stands on y=12)

// ── 5. SECTION 3 — Fake Hole (x = 46 to 53) ──
solidRect(51, 53, 13, 15); // landing platform after fake hole (stands on y=12)

// ── 6. SECTION 4 — Vertical Climb (x = 54 to 65) ──
solidRect(54, 56, 11, 11); // Platform C1 (stands on y=10)
solidRect(58, 60, 8, 8); // Platform C2 (stands on y=7)
solidRect(54, 56, 5, 5); // Platform C3 (stands on y=4)
solidRect(58, 65, 2, 2); // Ledge C4 (stands on y=1)

// ── 7. SECTION 5 & 6 — Collapsing Floor Chain & Disappearing Runway (x = 66 to 100) ──
solidRect(83, 87, 2, 2); // landing platform (stands on y=1)
solidRect(87, 87, 2, 2); // start of runway platform (stands on y=1)
solidRect(100, 102, 2, 2); // end of runway platform (stands on y=1)

// ── 8. SECTION 7 — Intentional Ledge Drop (x = 101 to 108) ──
solidRect(101, 104, 10, 10); // Ledge 1 (stands on y=9)
solidRect(103, 108, 16, 17); // landing floor (stands on y=15)

// ── 9. SECTION 8 & 9 — Vertical Shaft & Mid-Air Decisions (x = 109 to 125) ──
solidRect(109, 110, 16, 29); // shaft left boundary wall
solidRect(123, 124, 16, 29); // shaft right boundary wall
solidRect(109, 112, 21, 21); // Platform A (Left) (stands on y=20)
solidRect(118, 121, 21, 21); // Platform B (Right) (stands on y=20)
solidRect(114, 116, 24, 24); // Platform C (Middle) (stands on y=23)

// ── 10. SECTION 10 & 11 — Paranoia Corridor (x = 90 to 108 lower) ──
solidRect(90, 108, 25, 29); // corridor floor (stands on y=24)
solidRect(96, 99, 27, 27); // recovery ledge below collapse (stands on y=26)

// ── 11. SECTION 12 & 13 — Switch & Backtracking Door (x = 60 to 89 lower) ──
solidRect(80, 89, 25, 29); // backtracking corridor floor (stands on y=24)
set(81, 24, 'T'); // Switch to open backtracking door

// ── 12. SECTION 14 — Final Descent & Portal (x = 109 to 135 lower) ──
solidRect(110, 112, 26, 26); // Platform D1 (stands on y=25)
solidRect(116, 118, 27, 27); // Platform D2 (stands on y=26)
solidRect(122, 125, 28, 28); // Platform D3 (stands on y=27)
solidRect(128, 135, 28, 29); // final portal chamber floor (stands on y=27)

set(132, 27, 'E'); // Final Exit Portal (real portal)

export const LEVEL_07: LevelData = {
  id: 7,
  name: "The Floor Isn't There",
  world: 1,
  grid: grid.map((row) => row.join('')),
  dynamics: [
    // First Major Trick: floor collapse platform
    { type: 'falling', x: 24, y: 8, w: 8, h: 0.5, breakDelay: 0.25, respawn: 3 },

    // Section 3: Fake hole (invisible solid ghost platform)
    { type: 'ghost', x: 46, y: 13, w: 5, h: 0.5 },

    // Section 5: Collapsing floor chain
    { type: 'falling', x: 67, y: 2, w: 3, h: 0.5, breakDelay: 0.25, respawn: 3 },
    { type: 'falling', x: 71, y: 3, w: 3, h: 0.5, breakDelay: 0.25, respawn: 3 },
    { type: 'falling', x: 75, y: 4, w: 3, h: 0.5, breakDelay: 0.25, respawn: 3 },
    { type: 'falling', x: 79, y: 3, w: 3, h: 0.5, breakDelay: 0.25, respawn: 3 },

    // Section 6: Disappearing floor runway behind player
    { type: 'falling', x: 88, y: 1, w: 2, h: 0.5, breakDelay: 0.4, respawn: 5 },
    { type: 'falling', x: 91, y: 1, w: 2, h: 0.5, breakDelay: 0.4, respawn: 5 },
    { type: 'falling', x: 94, y: 1, w: 2, h: 0.5, breakDelay: 0.4, respawn: 5 },
    { type: 'falling', x: 97, y: 1, w: 2, h: 0.5, breakDelay: 0.4, respawn: 5 },

    // Section 10: Safe floor betrayal (collapses to safety below)
    { type: 'falling', x: 97, y: 24, w: 3, h: 0.5, breakDelay: 0.25, respawn: 3 },

    // Section 11: Floor that looks like a trap but is safe (very high break delay)
    { type: 'falling', x: 92, y: 24, w: 3, h: 0.5, breakDelay: 9999 },

    // Section 12: Backtracking door opened by Switch at x=81
    { type: 'door', x: 105, y: 21, w: 1, h: 3, channel: 'backtrack_route', openWhen: true },

    // Final Area: terrain trick before portal
    { type: 'falling', x: 126, y: 27, w: 2, h: 0.5, breakDelay: 0.25, respawn: 3 }
  ],
  switches: [
    { x: 81, y: 24, channel: 'backtrack_route', mode: 'toggle' }
  ],
  teleporters: [],
  checkpoints: [
    { x: 58, y: 1 } // Checkpoint at Ledge C4
  ],
  hazards: [
    // Minor spikes in vertical shaft choice B (Right)
    { kind: 'spike', x: 119, y: 20, w: 2, h: 0.6, killInset: 4 }
  ]
};
