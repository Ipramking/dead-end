// ─────────────────────────────────────────────────────────────
// LEVEL 08 — "The Spikes Are Lying" (World 1, deceptive-spike showcase)
// Handcrafted to teach the deceptive-spike vocabulary:
//   • TYPE 1 — NORMAL: lethal baseline hazards
//   • TYPE 2 — FAKE / HARMLESS: visually identical, completely safe
//   • TYPE 3 — SAFE-TO-LAND: spikes designed to be landed on to progress
//   • TYPE 4 — DELAYED: arms once you pass it (backtrack pressure)
//   • TYPE 5 — PROXIMITY: arms when you step into a trigger zone
//   • TYPE 6 — STATE-CHANGING: switch changes spike lethality state
//   • TYPE 7 — DECOY SPIKE FIELD: combination of safe and real spikes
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

// ── 2. SECTION 1 — Calm Opening (x = 0 to 20) ──
solidRect(0, 19, 14, 15); // start floor (stands on y=13)
set(4, 13, 'P'); // Player spawn point

// ── 3. SECTION 2 & 3 — First Fake Spike & First Betrayal (x = 21 to 33) ──
solidRect(21, 25, 14, 15); // Platform B1 (stands on y=13)
solidRect(28, 32, 14, 15); // Platform B2 (stands on y=13)

// ── 4. SECTION 4 — First Vertical Section (x = 34 to 48) ──
solidRect(35, 37, 11, 11); // Platform V1 (stands on y=10)
solidRect(41, 43, 8, 8); // Platform V2 (stands on y=7)
solidRect(35, 37, 5, 5); // Platform V3 (stands on y=4)
solidRect(39, 48, 2, 2); // Ledge V4 (stands on y=1)

// ── 5. SECTION 5 — First Spike Puzzle (x = 49 to 65) ──
solidRect(48, 65, 2, 2); // Ledge ceiling floor (stands on y=1)
solidRect(51, 53, 5, 5); // Plat P1 (stands on y=4)
solidRect(56, 58, 5, 5); // Plat P2 (stands on y=4)
solidRect(61, 63, 5, 5); // Plat P3 (stands on y=4)

// ── 6. SECTION 6 — Delayed Spikes (x = 66 to 78) ──
solidRect(66, 78, 2, 2); // delay floor (stands on y=1)

// ── 7. SECTION 7 — Floor + Spike Combination (x = 79 to 88) ──
solidRect(79, 88, 2, 2); // top floor (stands on y=1)
solidRect(82, 85, 6, 6); // recovery ledge (stands on y=5)

// ── 8. SECTION 8 — Spike Corridor (x = 89 to 105) ──
solidRect(89, 93, 11, 11); // corridor Plat S1 (stands on y=10)
solidRect(95, 99, 8, 8); // corridor Plat S2 (stands on y=7)
solidRect(101, 105, 5, 5); // corridor Plat S3 (stands on y=4)
solidRect(89, 105, 2, 2); // corridor ceiling (stands on y=1)

// ── 9. SECTION 9 — False Safe Route (x = 106 to 120) ──
solidRect(108, 114, 2, 2); // Upper Route A (stands on y=1)
solidRect(108, 114, 11, 11); // Lower Route B (stands on y=10)
solidRect(115, 122, 14, 14); // safety landing platform (stands on y=13)

// ── 10. SECTION 10 & 11 — Spike Wall Climb & Spike Room (x = 115 to 125) ──
solidRect(123, 125, 11, 11); // Plat W2 (stands on y=10)
solidRect(117, 119, 8, 8); // Plat W3 (stands on y=7)
solidRect(123, 125, 5, 5); // Plat W4 (stands on y=4)

// ── 11. SECTION 12 & 13 — Proximity Corridor & Backtracking Switch (x = 95 to 125 lower) ──
solidRect(95, 125, 20, 20); // lower corridor (stands on y=19)
set(96, 19, 'T'); // Switch to toggle backtrack route

// ── 12. SECTION 14 & 15 — False Spike Safe Zone & Pressure Corridor (x = 55 to 94 lower) ──
solidRect(55, 94, 25, 29); // pressure corridor (stands on y=24)

// ── 13. SECTION 16 — Large Multi-Directional Gauntlet (x = 15 to 54 lower) ──
solidRect(48, 50, 21, 21); // Plat G1 (stands on y=20)
solidRect(42, 44, 18, 18); // Plat G2 (stands on y=17)
solidRect(36, 38, 15, 15); // Plat G3 (stands on y=14)
solidRect(30, 32, 17, 17); // Plat G4 (stands on y=16)
solidRect(24, 26, 20, 20); // Plat G5 (stands on y=19)
solidRect(18, 20, 23, 23); // Plat G6 (stands on y=22)

// ── 14. SECTION 17 — Final Misdirection & Portal (x = 0 to 14 lower) ──
solidRect(0, 14, 26, 29); // portal chamber floor (stands on y=25)
solidRect(9, 10, 22, 25); // final climb obstacle wall (stands on y=21)

set(4, 25, 'E'); // Final Exit Portal (real portal)

export const LEVEL_08: LevelData = {
  id: 8,
  name: "The Spikes Are Lying",
  world: 1,
  grid: grid.map((row) => row.join('')),
  hazards: [
    // Section 1: Normal Spikes (deadly baseline)
    { kind: 'spike', x: 10, y: 13, w: 1, h: 0.6, killInset: 4 },
    { kind: 'spike', x: 15, y: 13, w: 1, h: 0.6, killInset: 4 },

    // Section 2: First harmless spike
    { kind: 'spike', x: 23, y: 13, w: 1, h: 0.6, harmless: true },

    // Section 3: First betrayal (deadly spike)
    { kind: 'spike', x: 30, y: 13, w: 1, h: 0.6, killInset: 4 },

    // Section 4: Vertical climb hazards
    { kind: 'spike', x: 34.4, y: 9, w: 0.6, h: 1, killInset: 4, dirX: 1 }, // Left wall
    { kind: 'spike', x: 42, y: 5, w: 2, h: 0.6, dirY: 1, harmless: true }, // Harmless ceiling
    { kind: 'spike', x: 36, y: 4, w: 1, h: 0.6, harmless: true }, // Harmless floor Plat V3
    { kind: 'spike', x: 42, y: 7, w: 1, h: 0.6, killInset: 4 }, // Deadly floor Plat V2

    // Section 5: First Spike Puzzle (harmless Plat P1, deadly Plat P2, harmless Plat P3)
    { kind: 'spike', x: 51, y: 4, w: 3, h: 0.6, harmless: true },
    { kind: 'spike', x: 56, y: 4, w: 3, h: 0.6, killInset: 4 },
    { kind: 'spike', x: 61, y: 4, w: 3, h: 0.6, harmless: true },

    // Section 6: Delayed Spikes (arm after pass)
    { kind: 'spike', x: 69, y: 1, w: 1, h: 0.6, killInset: 4, armAfterPass: true },
    { kind: 'spike', x: 72, y: 1, w: 1, h: 0.6, killInset: 4, armAfterPass: true },
    { kind: 'spike', x: 75, y: 1, w: 1, h: 0.6, killInset: 4, armAfterPass: true },

    // Section 7: Recovery platform harmless spike
    { kind: 'spike', x: 83, y: 5, w: 2, h: 0.6, harmless: true },

    // Section 8: Spike Corridor
    { kind: 'spike', x: 91, y: 3, w: 2, h: 0.6, killInset: 4, dirY: 1 }, // Ceiling spike
    { kind: 'spike', x: 96, y: 7, w: 2, h: 0.6, harmless: true }, // Harmless floor spike
    { kind: 'spike', x: 100.4, y: 6, w: 0.6, h: 1, killInset: 4, dirX: 1 }, // Wall spike

    // Section 9: False Safe Route (Upper Route A is harmless, Lower Route B is proximity hazard)
    { kind: 'spike', x: 110, y: 1, w: 2, h: 0.6, harmless: true },
    { kind: 'spike', x: 110, y: 10, w: 3, h: 0.6, killInset: 4, hiddenUntilNear: true },

    // Section 10 & 11: Spike Wall Climb
    { kind: 'spike', x: 120.4, y: 12, w: 0.6, h: 1, killInset: 4, dirX: 1 },
    { kind: 'spike', x: 124, y: 10, w: 1, h: 0.6, harmless: true },
    { kind: 'spike', x: 118, y: 5, w: 1, h: 0.6, killInset: 4, dirY: 1 },

    // Section 12 & 13: Backtracking State-changing Spikes
    // Initially safe, becomes lethal when switch toggled
    { kind: 'spike', x: 105, y: 19, w: 2, h: 0.6, killInset: 4, channel: 'spike_backtrack', lethalWhen: true },
    // Initially lethal, becomes safe when switch toggled
    { kind: 'spike', x: 115, y: 19, w: 2, h: 0.6, killInset: 4, channel: 'spike_backtrack', lethalWhen: false },

    // Section 14 & 15: Pressure Proximity Spike (triggers if standing still)
    { kind: 'spike', x: 75, y: 24, w: 1, h: 0.6, killInset: 4, trigger: 'idle', triggerIdle: 0.8 },

    // Section 16: Gauntlet Combined Spikes
    { kind: 'spike', x: 45, y: 19, w: 0.6, h: 1, killInset: 4, dirX: -1, hiddenUntilNear: true },
    { kind: 'spike', x: 37, y: 11, w: 2, h: 0.6, killInset: 4, dirY: 1 },
    { kind: 'spike', x: 31, y: 16, w: 1, h: 0.6, harmless: true },
    { kind: 'spike', x: 25, y: 19, w: 2, h: 0.6, killInset: 4, armAfterPass: true },

    // Section 17: Final Misdirection Spikes (top of wall is safe, floor behind is real)
    { kind: 'spike', x: 9, y: 21, w: 2, h: 0.6, harmless: true },
    { kind: 'spike', x: 11, y: 25, w: 1, h: 0.6, killInset: 4 }
  ],
  dynamics: [
    // Section 7: Collapsing platform over harmless recovery pit
    { type: 'falling', x: 83, y: 1, w: 2, h: 0.5, breakDelay: 0.25, respawn: 3 },
    // Section 12: Backtracking door opened by Switch at x=96
    { type: 'door', x: 126, y: 21, w: 1, h: 3, channel: 'spike_backtrack', openWhen: true }
  ],
  switches: [
    { x: 96, y: 19, channel: 'spike_backtrack', mode: 'toggle' }
  ],
  teleporters: [],
  checkpoints: [
    { x: 124, y: 13 } // Checkpoint at safety landing platform before lower descent
  ]
};
