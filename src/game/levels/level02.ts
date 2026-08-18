// ─────────────────────────────────────────────────────────────
// LEVEL 02 — "Upside Down" (World 1, gravity-flip introduction)
// Redesigned for rich exploration, gravity timing, vertical shafts,
// recovery gravity traps, backtracking, and deceptive elements.
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../../core/types';

const COLS = 145;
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

// ── 1. Boundary & Base Floor structures ──
solidRect(0, 1, 0, ROWS - 1); // left boundary wall
solidRect(COLS - 2, COLS - 1, 0, ROWS - 1); // right boundary wall
solidRect(0, COLS - 1, 0, 1); // top boundary ceiling

// ── 2. Chamber 1: Start Room (x = 0 to 24) ──
solidRect(0, 24, 25, 29); // start room floor
solidRect(0, 15, 16, 17); // ceiling over spawn — blocks the straight-up path to the portal
// NOTE: a full-height wall used to sit here (x12–14, y10–24). It sealed the
// start room — the only gravity pad is at x20, behind it, so the player had no
// way out (the reachability oracle can't see this because it doesn't raycast).
// It was redundant anyway: the portal is guarded by the ceiling above, not this
// wall. Removed so the intended route (walk right → flip at the x20 pad) works.

set(4, 24, 'P'); // Player spawn point
set(4, 15, 'E'); // Final Exit Portal
set(8, 24, 'T'); // Question trigger pressure plate

// ── 3. Pit 1: The First Spikes & Ceiling Introduction (x = 24 to 45) ──
for (let x = 25; x <= 37; x++) {
  set(x, 24, '^'); // spikes on the floor
}
solidRect(25, 37, 25, 29); // solid underneath spikes

// Ceiling segments for walking upside down
solidRect(16, 26, 8, 9);
solidRect(30, 35, 8, 9);
solidRect(39, 45, 8, 9);

set(20, 24, 'G'); // First gravity flip pad (on floor)
set(34, 10, 'G'); // Gravity return pad (on ceiling, drops to middle floor)

// Middle floor (landing zone after dropping back)
solidRect(32, 45, 22, 24);

// Deceptive Dead End: path along the ceiling extends further right but blocks
solidRect(49, 51, 8, 15);

// ── 4. Chamber 2: Vertical Shaft (x = 46 to 62) ──
solidRect(42, 64, 28, 29); // shaft bottom floor
solidRect(63, 64, 8, 27); // shaft right partition wall

// Climbing & flipping platforms inside the vertical shaft
solidRect(47, 49, 25, 25); // low platform
set(48, 27, 'G'); // gravity pad on platform -> flips up to ceiling platform

solidRect(47, 49, 15, 15); // ceiling platform
solidRect(52, 54, 13, 13); // upper ceiling platform
set(53, 14, 'G'); // gravity pad on ceiling -> drops back down to floor platform

solidRect(52, 54, 22, 22); // floor landing platform in shaft
solidRect(57, 59, 17, 17); // climbing platform 1
solidRect(53, 55, 12, 12); // climbing platform 2
solidRect(59, 61, 8, 8); // climbing platform 3

// ── 5. Chamber 3: Second Gravity Puzzle & Recovery Trap (x = 65 to 90) ──
solidRect(62, 70, 11, 12); // main floor
solidRect(70, 71, 2, 11); // divider wall blocking forward movement
solidRect(62, 80, 2, 3); // upper ceiling

set(66, 10, 'G'); // Puzzle gravity flip pad (flips up to walk over wall)
set(74, 4, 'G'); // Safe puzzle return pad (drops to safety)
set(81, 4, 'G'); // Deceptive gravity trap pad (drops into lower corridor)

solidRect(73, 76, 12, 12); // Safe landing platform
solidRect(78, 80, 12, 12); // Next step platform

// Recovery Corridor (for players falling into the gravity trap)
solidRect(73, 74, 13, 27); // recovery left wall
solidRect(75, 95, 26, 27); // recovery floor
for (let x = 78; x <= 80; x++) {
  // Harmless spikes: looks scary, safe to fall on to teach deception
  // Placed in hazards spec as harmless
}
set(76, 25, 'G'); // Recovery gravity flip pad to return up

// ── 6. Chamber 4: Downward Corridor & Backtrack Wall (x = 81 to 100) ──
solidRect(82, 100, 20, 21); // corridor floor
solidRect(82, 100, 11, 12); // corridor ceiling
solidRect(98, 99, 15, 20); // blocked backtrack wall

set(86, 19, 'G'); // Backtrack flip pad (flips to ceiling to walk over the wall)

// ── 7. Section 5: Timing Mover & final flip (x = 100 to 125) ──
solidRect(100, 120, 20, 21); // bottom spikes floor
for (let x = 101; x <= 115; x++) {
  set(x, 19, '^'); // spikes below mover
}
solidRect(115, 125, 6, 7); // upper ceiling

set(103, 13, 'G'); // drop pad on ceiling to drop onto mover
solidRect(116, 120, 16, 17); // landing floor after mover

set(119, 15, 'G'); // final flip pad to reach backtrack route

// ── 8. Section 6: Backtracking Upper Corridor to Portal (x = 125 back to 8) ──
solidRect(8, 125, 8, 9); // upper corridor floor
set(122, 9, 'G'); // backtrack return pad (returns to normal gravity)

// Portal Room drops
solidRect(0, 7, 16, 17); // portal room floor

export const LEVEL_02: LevelData = {
  id: 2,
  name: 'Upside Down',
  world: 1,
  grid: grid.map((row) => row.join('')),
  dynamics: [
    // Fake platform in the ceiling introduction (trap lesson)
    { type: 'fake', x: 21, y: 14, w: 3, h: 0.5 },

    // Vanishing platform in the vertical shaft climb
    { type: 'vanish', x: 57, y: 10, w: 3, h: 0.5, onTime: 1.5, offTime: 1.2, phase: 0 },

    // Breakable platform in the backtrack corridor
    { type: 'breakable', x: 92, y: 18, w: 3, h: 0.5, breakDelay: 0.5, respawn: 2.0 },

    // Mover timing platform
    { type: 'mover', x: 102, y: 16, w: 3, h: 0.5, axis: 'x', range: 12, speed: 70 }
  ],
  checkpoints: [
    { x: 42, y: 21 }, // Middle floor checkpoint
    { x: 90, y: 7 }   // Final backtrack corridor checkpoint
  ],
  hazards: [
    // Harmless spikes in the gravity trap recovery floor
    { kind: 'spike', x: 78, y: 25, w: 3, h: 0.6, harmless: true },

    // Spikes underneath the vertical shaft ceiling ledge
    { kind: 'spike', x: 53, y: 16, w: 2, h: 0.6, harmless: true },

    // Blade obstacle in the puzzle room
    { kind: 'blade', x: 67, y: 4, w: 1.2, h: 1.2, rotate: true },

    // Crusher obstacle in the backtrack corridor
    { kind: 'crusher', x: 88, y: 13, w: 2, h: 2, range: 2.5, speed: 120 },

    // Laser obstacle in the backtrack corridor
    { kind: 'laser', x: 94, y: 13, w: 1, h: 7, onTime: 1.2, offTime: 1.8 }
  ]
};
