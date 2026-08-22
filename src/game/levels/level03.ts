// ─────────────────────────────────────────────────────────────
// LEVEL 03 — "Moving Parts" (World 1, dynamic-terrain showcase)
// Redesigned to teach environmental instability, triggered movers,
// timing rhythm, collapsing routes, backtracking, and chaos combinations.
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../../core/types';

const COLS = 150;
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

// ── 2. SECTION 1 — Normal Start (x = 0 to 20) ──
solidRect(0, 20, 25, 29); // start room floor
solidRect(0, 15, 16, 17); // separates start room from portal above
solidRect(12, 14, 10, 17); // blocks portal access but open at bottom for spawn path

set(4, 24, 'P'); // Player spawn point
set(4, 15, 'E'); // Final Exit Portal

// Small gap obstacle
for (let x = 12; x <= 14; x++) {
  set(x, 25, '.');
  set(x, 26, '.');
  set(x, 27, '^'); // spikes inside gap
}

// Elevated step
solidRect(9, 11, 23, 24);

// ── 3. SECTION 2 — First Moving Platform (x = 21 to 32) ──
// Open pit. Moving platform is triggered on contact with a 1.0s delay.
for (let x = 21; x <= 32; x++) {
  set(x, 29, '#');
}

// Landing zone after first mover
solidRect(33, 40, 25, 29);

// ── 4. SECTION 3 — Moving Platform Challenge (x = 32 to 50) ──
// A vertical/horizontal series of movers.
solidRect(33, 35, 22, 22); // intermediate step to reach mover
solidRect(33, 35, 19, 19); // intermediate floor ledge
solidRect(41, 43, 23, 23); // starting point before elevator mover C

// Stepping blocks to make elevator B climb reachable for BFS
solidRect(45, 45, 22, 22);
solidRect(45, 45, 19, 19);
solidRect(45, 45, 16, 16);

// ── 5. SECTION 4 — Disappearing Platforms (x = 50 to 62) ──
solidRect(63, 67, 15, 29); // landing floor after vanish platforms

// ── 6. SECTION 5 — Breakable Platforms (x = 65 to 78) ──
solidRect(66, 78, 29, 29); // floor base under breakable spikes
for (let x = 66; x <= 78; x++) {
  set(x, 28, '^'); // spikes below breakable blocks
}

solidRect(79, 83, 14, 29); // landing platform after breakable path

// ── 7. SECTION 6 — Combined Terrain (x = 80 to 95) ──
solidRect(97, 101, 14, 29); // landing floor after combined route

// ── 8. SECTION 7 — Gravity + Moving Terrain (x = 95 to 110) ──
set(100, 13, 'G'); // gravity flip pad on the floor
solidRect(98, 115, 4, 5); // ceiling route platform (solid at y=5, walk at y=6)
set(113, 6, 'G'); // gravity return pad on the ceiling

// ── 9. SECTION 8 — Deceptive Route & Route A/B (x = 110 to 128) ──
solidRect(112, 128, 14, 15); // landing middle floor (stands on y=13)

// Route B (Dangerous-looking but stable narrow steps)
solidRect(118, 119, 11, 11);
solidRect(123, 124, 13, 13); // Step 2 (stands on y=12)
solidRect(127, 128, 12, 12); // Step 3 (stands on y=11)

// ── 10. SECTION 9 — Backtracking & Switch Room (x = 129 to 138 lower) ──
solidRect(110, 138, 22, 29); // lower backtrack floor (stands on y=21)
set(98, 21, 'T'); // pressure switch to toggle the door open

// Stepping blocks to make elevator D climb reachable for BFS
solidRect(131, 131, 20, 20); // stands on y=19
solidRect(131, 131, 17, 17); // stands on y=16
solidRect(131, 131, 14, 14); // stands on y=13
solidRect(131, 131, 11, 11); // stands on y=10

// ── 11. SECTION 10 — Chaos Room (x = 129 to 148 upper) ──
solidRect(128, 130, 9, 9); // landing after door (stands on y=8)
solidRect(132, 134, 14, 15); // floor base under elevator C

// ── 12. SECTION 11 & 12 — Final Approach to Portal (x = 148 back to 8) ──
solidRect(8, 130, 8, 9); // long final backtrack corridor floor (left part)
solidRect(136, 148, 8, 9); // long final backtrack corridor floor (right part, leaving x=131..135 open for the climb!)

// ── Spike the open pits: falling into a bottomed-out gap should KILL (respawn)
// rather than strand you. Every route is on the elevated terrain, so the pit
// floor is never part of the intended path — this only punishes missed jumps. ──
const spikePit = (x0: number, x1: number) => { for (let x = x0; x <= x1; x++) set(x, 28, '^'); };
spikePit(21, 32);   // Section 2 pit (below the first mover)
spikePit(41, 62);   // Section 3–4 pit (below the movers / vanishing platforms)
spikePit(84, 96);   // Section 6 pit (between the tall pillars — the stuck zone)
spikePit(102, 109); // Section 7–8 gap
spikePit(139, 147); // Chaos-room floor

export const LEVEL_03: LevelData = {
  id: 3,
  name: 'Moving Parts',
  world: 1,
  grid: grid.map((row) => row.join('')),
  dynamics: [
    // Section 2: Contact-triggered delayed moving platform
    { type: 'mover', x: 22, y: 24, w: 3, h: 0.5, axis: 'x', range: 8, speed: 60, triggerOnContact: true, moveDelay: 1.0 } as any,

    // Section 3: Horizontal continuous mover
    { type: 'mover', x: 33, y: 19, w: 3, h: 0.5, axis: 'x', range: 5, speed: 70 },

    // Section 3: Vertical continuous mover
    { type: 'mover', x: 41, y: 16, w: 3, h: 0.5, axis: 'y', range: 7, speed: 60 },

    // Section 3: Triggered elevator mover to vanish path (starts at y=23, travels up to y=17)
    { type: 'mover', x: 47, y: 17, w: 3, h: 0.5, axis: 'y', range: 6, speed: 80, triggerOnContact: true, moveDelay: 0.5 } as any,

    // Section 4: Blinking vanish platforms (moved closer to bridge the gap)
    { type: 'vanish', x: 49, y: 15, w: 2, h: 0.5, onTime: 1.6, offTime: 1.2, phase: 0 },
    { type: 'vanish', x: 54, y: 13, w: 2, h: 0.5, onTime: 1.6, offTime: 1.2, phase: 1.0 },
    { type: 'vanish', x: 59, y: 13, w: 2, h: 0.5, onTime: 1.6, offTime: 1.2, phase: 0.5 },

    // Section 5: Crumbling breakable blocks over spikes
    { type: 'breakable', x: 67, y: 18, w: 2, h: 0.5, breakDelay: 0.5, respawn: 2.5 },
    { type: 'breakable', x: 71, y: 16, w: 2, h: 0.5, breakDelay: 0.5, respawn: 2.5 },
    { type: 'breakable', x: 75, y: 14, w: 2, h: 0.5, breakDelay: 0.5, respawn: 2.5 },

    // Section 6: Combined vertical mover + breakable + vanish
    { type: 'mover', x: 84, y: 14, w: 3, h: 0.5, axis: 'y', range: 4, speed: 60 },
    { type: 'breakable', x: 89, y: 13, w: 2, h: 0.5, breakDelay: 0.4, respawn: 2.0 },
    { type: 'vanish', x: 93, y: 15, w: 2, h: 0.5, onTime: 1.2, offTime: 1.2 },

    // Section 7: Gravity ceiling breakable + horizontal mover
    { type: 'breakable', x: 103, y: 6, w: 2, h: 0.5, breakDelay: 0.4, respawn: 2.0 },
    { type: 'mover', x: 107, y: 6, w: 3, h: 0.5, axis: 'x', range: 5, speed: 75 },

    // Section 8: Deceptive Route A (collapsing trap platform)
    { type: 'falling', x: 120, y: 14, w: 4, h: 0.5, breakDelay: 0.1, respawn: 9999 },

    // Section 9: Backtracking door + vanish lower + vertical climb elevator
    { type: 'door', x: 129, y: 9, w: 1, h: 5, channel: 'exit_door', openWhen: true },
    { type: 'vanish', x: 105, y: 21, w: 2, h: 0.5, onTime: 1.0, offTime: 1.0 },
    { type: 'mover', x: 133, y: 9, w: 3, h: 0.5, axis: 'y', range: 12, speed: 70 },

    // Section 10: Chaos Room breakable + horizontal mover + vanish platform
    { type: 'breakable', x: 136, y: 7, w: 2, h: 0.5, breakDelay: 0.4, respawn: 2.0 },
    { type: 'mover', x: 140, y: 8, w: 3, h: 0.5, axis: 'x', range: 4, speed: 60 },
    { type: 'vanish', x: 145, y: 6, w: 2, h: 0.5, onTime: 1.0, offTime: 1.0 },

    // Section 11 & 12: Long final approach backtrack corridor mover
    { type: 'mover', x: 70, y: 8, w: 3, h: 0.5, axis: 'x', range: 15, speed: 60 }
  ],
  switches: [
    { x: 98, y: 21, channel: 'exit_door', mode: 'toggle' }
  ],
  checkpoints: [
    { x: 90, y: 7 } // Final backtrack route checkpoint
  ],
  hazards: [
    // Chaos Room crusher
    { kind: 'crusher', x: 139, y: 2, w: 2, h: 2, range: 4, speed: 130 }
  ]
};
