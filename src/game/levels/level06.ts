// ─────────────────────────────────────────────────────────────
// LEVEL 06 — "Don't Look Away" (World 1, hidden-spike showcase)
// Handcrafted to teach the hidden-spike vocabulary:
//   • TYPE 1 — APPROACH: emerges when you get close
//   • TYPE 2 — LANDING: triggers when you touch down
//   • TYPE 3 — DELAYED: arms once you pass it (backtrack trap)
//   • TYPE 4 — WALL: extends horizontally from walls
//   • TYPE 5 — CEILING: extends vertically down from ceilings
//   • TYPE 6 — BEHIND-YOU: arms behind you for urgency
//   • TYPE 7 — SAFE: harmless bait to reverse expectations
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../../core/types';

const COLS = 120;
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

// ── 2. SECTION 1 — Falsely Safe Start (x = 0 to 20) ──
solidRect(0, 9, 14, 15); // start spawn platform (stands on y=13)
solidRect(13, 20, 14, 15); // landing platform after first gap

set(4, 13, 'P'); // Player spawn point
set(12, 13, 'E'); // Final Exit Portal (real portal)

// ── 3. SECTION 2 — First Hidden Spike (x = 21 to 32) ──
solidRect(21, 27, 14, 15); // platform
solidRect(28, 32, 14, 15); // landing platform

// ── 4. SECTION 3 — Testing Terrain (x = 33 to 50) ──
solidRect(35, 36, 14, 15); // Platform A (SAFE)
solidRect(39, 40, 14, 15); // Platform B (HIDDEN SPIKE)
solidRect(43, 44, 14, 15); // Platform C (SAFE)
solidRect(47, 48, 14, 15); // Platform D (HIDDEN SPIKE)

// ── 5. SECTION 4 — Hidden Wall Spikes & Climb (x = 50 to 60) ──
solidRect(50, 51, 14, 29); // left shaft wall base
solidRect(59, 60, 6, 29); // right shaft wall
solidRect(52, 54, 11, 11); // Platform V1
solidRect(56, 58, 8, 8); // Platform V2

// ── 6. SECTION 5 — The Spike That Waits (x = 61 to 76) ──
solidRect(62, 68, 5, 5); // top climb ledge (stands on y=4)
solidRect(71, 73, 5, 5); // delay platform (stands on y=4)

// ── 7. SECTION 6 — Safe Spike & Pit (x = 77 to 90) ──
solidRect(77, 85, 8, 8); // platform (stands on y=7)

// ── 8. SECTION 7 & 8 — Spike Floor & Safe Drop (x = 91 to 118) ──
solidRect(89, 103, 8, 8); // spike floor platform
solidRect(104, 105, 14, 14); // safety step platform inside drop shaft
solidRect(102, 108, 20, 20); // bottom landing floor (stands on y=19)

// ── 9. SECTION 9 — Lower Hidden-Spike Chamber (x = 90 to 110 lower) ──
solidRect(95, 101, 23, 23); // upper ledge in lower chamber (stands on y=22)
solidRect(90, 110, 26, 29); // floor of lower chamber (stands on y=25)

// ── 10. SECTION 10 & 11 — Ceiling Spike & Behind-Player Corridor (x = 80 to 93 lower) ──
solidRect(90, 92, 22, 22); // platform after climb (stands on y=21)
solidRect(80, 89, 22, 29); // corridor floor (stands on y=21)

// ── 11. SECTION 12 — Paranoia Room (x = 50 to 80 lower) ──
solidRect(75, 76, 23, 23); // Plat 1 (SAFE)
solidRect(71, 72, 21, 21); // Plat 2 (LANDING SPIKE)
solidRect(66, 67, 23, 23); // Plat 3 (SAFE SPIKE / HARMLESS)
solidRect(61, 62, 21, 21); // Plat 4 (APPROACH SPIKE)
solidRect(56, 57, 23, 23); // Plat 5 (SAFE)
solidRect(51, 52, 21, 21); // Plat 6 (CEILING SPIKE ABOVE)

// ── 12. SECTION 13 — False Security (x = 30 to 49 lower) ──
solidRect(30, 48, 25, 29); // corridor floor (stands on y=24)

// ── 13. SECTION 14 — Final Gauntlet (x = 10 to 29 lower) ──
solidRect(27, 28, 21, 21); // Plat G1 (stands on y=20)
solidRect(22, 23, 18, 18); // Plat G2 (stands on y=17)
solidRect(17, 18, 15, 15); // Plat G3 (stands on y=14)

export const LEVEL_06: LevelData = {
  id: 6,
  name: "Don't Look Away",
  world: 1,
  grid: grid.map((row) => row.join('')),
  hazards: [
    // Section 2: First hidden floor spike
    { kind: 'spike', x: 24, y: 13, w: 1, h: 0.6, killInset: 4, hiddenUntilNear: true },

    // Section 3: Platform B hidden spike
    { kind: 'spike', x: 39, y: 13, w: 2, h: 0.6, killInset: 4, hiddenUntilNear: true },
    // Section 3: Platform D hidden spike
    { kind: 'spike', x: 47, y: 13, w: 2, h: 0.6, killInset: 4, hiddenUntilNear: true },

    // Section 4: Left wall spike
    { kind: 'spike', x: 51.4, y: 9, w: 0.6, h: 1, killInset: 4, dirX: 1, hiddenUntilNear: true },
    // Section 4: Right wall spike
    { kind: 'spike', x: 59, y: 6, w: 0.6, h: 1, killInset: 4, dirX: -1, hiddenUntilNear: true },

    // Section 5: The spike that waits (armed after pass)
    { kind: 'spike', x: 72, y: 4, w: 1, h: 0.6, killInset: 4, armAfterPass: true },

    // Section 6: Safe spike in middle (harmless) with dangerous hidden spikes on sides
    { kind: 'spike', x: 80, y: 7, w: 3, h: 0.6, harmless: true },
    { kind: 'spike', x: 78, y: 7, w: 1, h: 0.6, killInset: 4, hiddenUntilNear: true },
    { kind: 'spike', x: 84, y: 7, w: 1, h: 0.6, killInset: 4, hiddenUntilNear: true },

    // Section 7: Spike floor - progressive triggers
    { kind: 'spike', x: 91, y: 7, w: 1, h: 0.6, killInset: 4, hiddenUntilNear: true },
    { kind: 'spike', x: 94, y: 7, w: 1, h: 0.6, killInset: 4, hiddenUntilNear: true },
    { kind: 'spike', x: 98, y: 7, w: 1, h: 0.6, killInset: 4, hiddenUntilNear: true },
    { kind: 'spike', x: 101, y: 7, w: 1, h: 0.6, killInset: 4, hiddenUntilNear: true },

    // Section 9: Lower hidden-spike chamber wall and floor hazards
    { kind: 'spike', x: 102, y: 21, w: 0.6, h: 1, killInset: 4, dirX: -1, hiddenUntilNear: true },
    { kind: 'spike', x: 96, y: 25, w: 1, h: 0.6, killInset: 4, hiddenUntilNear: true },

    // Section 10: Ceiling spike surprise (triggered on jump)
    { kind: 'spike', x: 91, y: 19, w: 1, h: 0.6, killInset: 4, dirY: 1, trigger: 'jump', triggerRange: 3 },

    // Section 11: Spike behind the player (arms after pass)
    { kind: 'spike', x: 89, y: 21, w: 1, h: 0.6, killInset: 4, armAfterPass: true },

    // Section 12: Paranoia room
    // Plat 2: hidden landing spike
    { kind: 'spike', x: 71, y: 20, w: 2, h: 0.6, killInset: 4, trigger: 'land', triggerRange: 3 },
    // Plat 3: safe spike (harmless)
    { kind: 'spike', x: 66, y: 22, w: 2, h: 0.6, harmless: true },
    // Plat 4: hidden approach spike
    { kind: 'spike', x: 61, y: 20, w: 2, h: 0.6, killInset: 4, hiddenUntilNear: true },
    // Plat 6: hidden ceiling spike above
    { kind: 'spike', x: 51, y: 17, w: 2, h: 0.6, killInset: 4, dirY: 1, hiddenUntilNear: true },

    // Section 13: False security hidden corridor spike
    { kind: 'spike', x: 35, y: 24, w: 1, h: 0.6, killInset: 4, hiddenUntilNear: true },

    // Section 14: Final gauntlet
    { kind: 'spike', x: 29, y: 20, w: 0.6, h: 1, killInset: 4, dirX: -1, hiddenUntilNear: true },
    { kind: 'spike', x: 22, y: 15, w: 2, h: 0.6, killInset: 4, dirY: 1, hiddenUntilNear: true },
    { kind: 'spike', x: 17, y: 14, w: 2, h: 0.6, killInset: 4, armAfterPass: true }
  ],
  checkpoints: [
    { x: 62, y: 4 } // Checkpoint at the top climb ledge
  ]
};
