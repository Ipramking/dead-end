// ─────────────────────────────────────────────────────────────
// LEVEL 10 — "Up Isn't Always Up" (World 1, spatial navigation)
// Handcrafted to teach spatial progression and routing:
//   • SECTION 1: Spawn chamber with switch-gated starting door
//   • SECTION 2: Substantial vertical climb that ends at a dead-end
//   • SECTION 3: Forced descent dropping into a vertical falling shaft
//   • SECTION 4: False bottom collapsing floor dropping to Underground
//   • SECTION 5: Route A vs Route B branching wrong-direction route
//   • SECTION 6: Long leftward traversal corridor
//   • SECTION 7: Traversal back right and climb into Reversal Room
//   • SECTION 8: Pure platforming jumps over staggered platforms
//   • SECTION 9: Switchback climb/descent alternating jump directions
//   • SECTION 10: Central set piece chamber with moving gap platform
//   • SECTION 11: Final route climbs and ceiling corridor to drop onto portal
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

// ── 2. SECTION 1 — Starting Chamber (x = 0 to 12) ──
solidRect(0, 11, 14, 15); // start spawn floor (stands on y=13)
solidRect(0, 11, 9, 9); // spawn ceiling (stands on y=9)
solidRect(11, 11, 2, 11); // spawn right wall separator

set(4, 13, 'P'); // Player spawn point
set(8, 13, 'T'); // Switch to open spawn gate

// ── 3. SECTION 2 — First Climb (x = 13 to 35) ──
solidRect(14, 16, 12, 12); // Platform C1 (stands on y=11)
solidRect(19, 21, 9, 9); // Platform C2 (stands on y=8)
solidRect(14, 16, 6, 6); // Platform C3 (stands on y=5)
solidRect(19, 21, 3, 3); // Platform C4 (stands on y=2)
solidRect(14, 16, 1, 1); // Unreachable top wall block

// ── 4. SECTION 3 — First Reversal & Shaft (x = 22 to 40) ──
solidRect(23, 27, 8, 8); // Reversal landing floor (stands on y=7)
solidRect(29, 31, 11, 11); // shaft entry platform (stands on y=10)
solidRect(38, 40, 13, 13); // Shaft Plat D1 (stands on y=12)
solidRect(33, 35, 16, 16); // Shaft Plat D2 (stands on y=15)
solidRect(38, 40, 19, 19); // Shaft Plat D3 (stands on y=18)
solidRect(33, 35, 22, 22); // Shaft Plat D4 (stands on y=21)

// ── 5. SECTION 4 — False Bottom & Underground (x = 32 to 65 lower) ──
solidRect(32, 45, 24, 25); // false bottom floor (stands on y=23)
solidRect(38, 50, 28, 29); // recovery underground floor (stands on y=27)

// ── 6. SECTION 5 — Wrong-Direction Route (x = 51 to 65 lower) ──
solidRect(52, 57, 25, 25); // Route A floor (stands on y=24)
solidRect(51, 62, 28, 29); // Route B trap floor (stands on y=27)

// ── 7. SECTION 6 — Long Leftward Traversal (x = 20 to 50 lower) ──
solidRect(46, 50, 22, 22); // Plat A1 (stands on y=21)
solidRect(36, 42, 19, 19); // Plat A2 (stands on y=18)
solidRect(26, 32, 16, 16); // Plat A3 (stands on y=15)
solidRect(15, 24, 13, 15); // corridor floor going left (stands on y=12)

// ── 8. SECTION 7 — Backtrack & Reversal Room (x = 12 to 32 upper) ──
solidRect(12, 14, 16, 25); // backtracking platform (stands on y=15)
solidRect(17, 19, 13, 13); // Plat B1 (stands on y=12)
solidRect(22, 24, 10, 10); // Plat B2 (stands on y=9)
solidRect(24, 26, 8, 8); // Reversal Room step (stands on y=7)
solidRect(18, 22, 6, 6); // Reversal Room exit ledge (stands on y=5)
solidRect(28, 35, 2, 10); // Reversal Room right wall separator

// ── 9. SECTION 8 — Pure Platforming Section (x = 33 to 70 upper) ──
solidRect(35, 37, 5, 5); // Plat P1 (stands on y=4)
solidRect(41, 43, 6, 6); // Plat P2 (stands on y=5)
solidRect(47, 49, 5, 5); // Plat P3 (stands on y=4)
solidRect(53, 55, 6, 6); // Plat P4 (stands on y=5)
solidRect(59, 61, 5, 5); // Plat P5 (stands on y=4)
solidRect(65, 68, 6, 6); // Plat P6 (stands on y=5)

// ── 10. SECTION 9 — Switchback descent (x = 70 to 85) ──
solidRect(72, 74, 9, 9); // Plat S1 (stands on y=8)
solidRect(78, 80, 12, 12); // Plat S2 (stands on y=11)
solidRect(72, 74, 15, 15); // Plat S3 (stands on y=14)
solidRect(78, 80, 18, 18); // Plat S4 (stands on y=17)
solidRect(72, 74, 21, 21); // Plat S5 (stands on y=20)

// ── 11. SECTION 10 — Central Set Piece & Mover (x = 85 to 110) ──
solidRect(97, 102, 19, 29); // Mover landing floor (stands on y=18)
solidRect(105, 107, 16, 16); // Plat SP1 (stands on y=15)
solidRect(99, 101, 13, 13); // Plat SP2 (stands on y=12)
solidRect(105, 107, 10, 10); // Plat SP3 (stands on y=9)
solidRect(97, 102, 7, 7); // Plat SP4 (stands on y=6)

// ── 12. SECTION 11 — Final Route & Ceiling Corridor (x = 12 to 135) ──
solidRect(110, 113, 6, 6); // Platform F1 (stands on y=5)
solidRect(114, 117, 12, 12); // Platform F2 (stands on y=11)
solidRect(105, 108, 14, 14); // Platform F3 (stands on y=13)
solidRect(96, 100, 11, 11); // Platform F4 (stands on y=10)
solidRect(12, 95, 9, 10); // long ceiling corridor (stands on y=8)

set(4, 8, 'E'); // Final Exit Portal (real portal)

export const LEVEL_10: LevelData = {
  id: 10,
  name: "Up Isn't Always Up",
  world: 1,
  grid: grid.map((row) => row.join('')),
  dynamics: [
    // Starting Chamber door opened by switch at (8, 13)
    { type: 'door', x: 11, y: 12, w: 1, h: 2, channel: 'start_gate', openWhen: true },

    // Shaft bottom collapsing floor platform
    { type: 'falling', x: 41, y: 24, w: 4, h: 0.5, breakDelay: 0.25, respawn: 3 },

    // Central Set Piece Moving platform crossing the gap
    { type: 'mover', x: 86, y: 19, w: 3, h: 0.5, axis: 'x', range: 8, speed: 90 }
  ],
  switches: [
    { x: 8, y: 13, channel: 'start_gate', mode: 'toggle' }
  ],
  teleporters: [],
  checkpoints: [
    { x: 26, y: 19 } // Checkpoint at long leftward traversal corridor
  ],
  hazards: [
    // Route A harmless spikes
    { kind: 'spike', x: 54, y: 23, w: 2, h: 0.6, harmless: true },

    // Leftward traversal spikes
    { kind: 'spike', x: 30, y: 19, w: 1, h: 0.6, killInset: 4 },

    // Switchback climb spikes
    { kind: 'spike', x: 73, y: 20, w: 1, h: 0.6, killInset: 4 },

    // Final route spikes
    { kind: 'spike', x: 106, y: 13, w: 1, h: 0.6, killInset: 4 }
  ]
};
