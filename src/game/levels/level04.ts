// ─────────────────────────────────────────────────────────────
// LEVEL 04 — "Locked" (World 1, switches / doors / teleporters)
// A large, vertical, and interconnected mechanical puzzle level.
// Features switch routing, teleporters, environmental changes,
// controlled backtracking, and a dropping platform final deception.
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../../core/types';

const COLS = 70;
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
solidRect(0, 1, 0, ROWS - 1); // left boundary wall
solidRect(COLS - 2, COLS - 1, 0, ROWS - 1); // right boundary wall
solidRect(0, COLS - 1, 0, 1); // top boundary ceiling
solidRect(0, COLS - 1, ROWS - 2, ROWS - 1); // bottom boundary floor

// ── 2. Spawn Chamber & Exit Portal ──
solidRect(4, 9, 11, 11); // spawn floor (stands on y=10)
set(4, 10, 'P'); // Player spawn point

solidRect(0, 9, 5, 5); // starting room ceiling
// Ceiling gap at x=10 to view Switch 3
solidRect(11, 11, 5, 9); // divider wall (blocks jumping across starting chamber)
solidRect(12, 12, 5, 8); // solid wall above locked door
solidRect(13, 22, 5, 5); // ceiling above exit path

// ── 3. Lower Section — Switch 1 (x = 2 to 30, y = 20 to 25) ──
solidRect(2, 32, 25, 29); // lower section floor (stands on y=24)

// Traversal challenge gaps with spikes
for (let x = 12; x <= 14; x++) {
  set(x, 25, '.');
  set(x, 26, '.');
  set(x, 27, '^'); // Spikes in first gap
}
for (let x = 20; x <= 22; x++) {
  set(x, 25, '.');
  set(x, 26, '.');
  set(x, 27, '^'); // Spikes in second gap
}

// Ledge platforms bridging the gaps
solidRect(12, 14, 22, 22); // Platform 1 (stands on y=21)
solidRect(19, 21, 19, 19); // Platform 2 (stands on y=18)
solidRect(23, 24, 22, 22); // Platform 3 (stands on y=21)

set(28, 24, 'T'); // Switch 1 (channel: teleporter_active)

// ── 4. Upper Vertical Section & Switch 2 (x = 33 to 55, y = 2 to 24) ──
solidRect(33, 50, 21, 21); // bottom floor of vertical shaft (stands on y=20)
solidRect(33, 34, 5, 20); // solid wall separating lower room from shaft
solidRect(51, 68, 5, 29); // solid wall boundary of vertical shaft

// Staggered climb platforms
solidRect(38, 41, 18, 18); // Platform V1 (stands on y=17)
solidRect(43, 46, 15, 15); // Platform V2 (stands on y=14)
solidRect(38, 41, 12, 12); // Platform V3 (stands on y=11)
solidRect(43, 46, 9, 9); // Platform V4 (stands on y=8)

// Top climb ledge lowered one tile (stand 5 instead of 4) so the last hop from
// V4 (stand 8) is a normal up-3 — matching every other step of this staircase —
// instead of the old impossible up-4. Only this ledge + its switch moved down 1;
// the switch/door puzzle is unchanged.
solidRect(33, 44, 6, 6); // top climb ledge (stands on y=5)
set(35, 5, 'T'); // Switch 2 (channel: upper_state)

// ── 5. Hidden Route & Switch 3 ──
solidRect(2, 2, 11, 11); // left vertical shaft base floor
solidRect(2, 2, 8, 8); // Platform L1 (stands on y=7)
solidRect(2, 11, 4, 4); // upper corridor floor (stands on y=3)
set(10, 3, 'T'); // Switch 3 (channel: exit_door)

// ── 6. Final Approach Ledges ──
solidRect(13, 20, 16, 17); // landing floor after dropping mover (stands on y=15)
solidRect(16, 16, 13, 13); // stepping platform to climb back up (stands on y=12)
solidRect(17, 20, 11, 11); // exit portal room ledge (stands on y=10)

set(18, 10, 'E'); // Final Exit Portal

export const LEVEL_04: LevelData = {
  id: 4,
  name: 'Locked',
  world: 1,
  grid: grid.map((row) => row.join('')),
  dynamics: [
    // Switch 1 toggles this door open to expose Teleporter 1
    { type: 'door', x: 6, y: 21, w: 1, h: 4, channel: 'teleporter_active', openWhen: true },

    // Switch 2 toggles this door to close, blocking the path back down the vertical shaft
    { type: 'door', x: 39, y: 6, w: 1, h: 5, channel: 'upper_state', openWhen: false },

    // Switch 2 toggles this door open to let the player reach Teleporter 2
    { type: 'door', x: 45, y: 4, w: 1, h: 2, channel: 'upper_state', openWhen: true },

    // Switch 2 toggles this door open to let the player enter the Hidden Route from Spawn chamber
    { type: 'door', x: 3, y: 9, w: 1, h: 2, channel: 'upper_state', openWhen: true },

    // Switch 3 toggles the main locked door open
    { type: 'door', x: 12, y: 9, w: 1, h: 2, channel: 'exit_door', openWhen: true },

    // Final Approach Deception: vertical mover starts when player lands on it and drops down
    { type: 'mover', x: 13, y: 11, w: 3, h: 0.5, axis: 'y', range: 5, speed: 60, startWhen: 'ridden' }
  ],
  switches: [
    { x: 28, y: 24, channel: 'teleporter_active', mode: 'toggle' },
    { x: 35, y: 4, channel: 'upper_state', mode: 'toggle' },
    { x: 10, y: 3, channel: 'exit_door', mode: 'toggle' }
  ],
  teleporters: [
    // Teleporter 1 takes player to vertical shaft bottom
    { x: 4, y: 24, w: 1, h: 1, toX: 35, toY: 20 },
    // Teleporter 2 takes player back to spawn room upper ledge
    { x: 48, y: 4, w: 1, h: 1, toX: 4, toY: 4 }
  ],
  checkpoints: [
    { x: 35, y: 20 } // Checkpoint at the bottom of the vertical shaft
  ],
  hazards: []
};
