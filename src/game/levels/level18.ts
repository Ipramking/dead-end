// ─────────────────────────────────────────────────────────────
// LEVEL 18 — "No Floor" (World 1, Floor Deception)
// Handcrafted to teach the player that the ground cannot be trusted:
//   • ACT I: False Security (stable floor, suspicious clicks)
//   • ACT II: First Betrayal (sliding platforms, jump-reacting, stationary-reactive, retreat-reacting)
//   • ACT III: Falling Infrastructure (zig-zag shaft, sequential collapse, false bottom)
//   • ACT IV: Moving Floor Maze (modular interactive maze, ghost bridge, expanding danger)
//   • ACT V: Floor Choice (3 routes: dangerous/short, safe/long, hidden/fast; walk vs jump floors)
//   • ACT VI: Upside-Down Floor (gravity flip ceiling traversal)
//   • ACT VII: The Floor Chase (multi-directional collapse, growing blade chase)
//   • ACT VIII: The Collapsing Labyrinth (multi-layer, return-to-change, push-follow platform)
//   • ACT IX: Final Gauntlet & Calm (combined hazards, stable platform, portal exit)
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../../core/types';

const COLS = 680;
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

// ── 2. ACT I — False Security (x = 0 to 45) ──
solidRect(0, 45, 14, 15); // stable starting floor (stands on y=13)
solidRect(12, 14, 10, 10);
solidRect(20, 22, 10, 10);
solidRect(28, 30, 10, 10);
set(4, 13, 'P'); // Spawn point

// ── 3. ACT II — First Betrayal (x = 45 to 90) ──
// Gap from 45 to 55 (has Betrayal 1 sliding platform)
solidRect(56, 58, 14, 15); // Platform A
// Gap from 59 to 69 (has B and recovery floor below)
solidRect(59, 69, 22, 23); // recovery floor (stands on y=21)
solidRect(70, 75, 14, 15); // stable floor for Betrayal 3
// Retreat-reacting floor from 76 to 90 is falling platforms in dynamics

// ── 4. ACT III — Falling Infrastructure (x = 90 to 145) ──
solidRect(90, 93, 14, 15); // landing
solidRect(94, 95, 14, 28); // left wall of vertical zig-zag
solidRect(107, 108, 4, 21); // right wall of vertical zig-zag
// Zig-zag climbing steps inside shaft
solidRect(96, 98, 18, 18);
solidRect(102, 104, 21, 21);
solidRect(96, 98, 24, 24);
solidRect(102, 106, 26, 27); // bottom exit of zig-zag
// Sequential collapse floor from 107 to 139 is falling platforms
solidRect(139, 145, 26, 27); // landing before false bottom (stands on y=25)
// False bottom is door platform at 140..144, y=26
solidRect(140, 145, 28, 29); // safe lower landing floor (stands on y=27)

// ── 5. ACT IV — Moving Floor Maze (x = 145 to 220) ──
solidRect(145, 155, 28, 29); // entrance landing
// Maze walls and floors
solidRect(155, 156, 20, 29);
solidRect(165, 166, 12, 24);
solidRect(175, 176, 20, 29);
solidRect(185, 195, 14, 15);
solidRect(196, 220, 14, 15); // midpoint floor
// Climb steps for maze
solidRect(158, 160, 24, 24);
solidRect(162, 164, 20, 20);
solidRect(168, 170, 16, 16);
solidRect(178, 180, 12, 12);

// ── 6. ACT V — Floor Choice (x = 220 to 285) ──
// Split paths:
solidRect(220, 222, 14, 15); // choice platform
// Path Left (dangerous, high)
solidRect(223, 265, 8, 9);
// Path Center (safe, mid)
solidRect(223, 265, 14, 15);
// Path Right (hidden passage, low)
solidRect(223, 265, 20, 21);
// Exit choice merger
solidRect(266, 285, 14, 15);

// ── 7. ACT VI — Upside-Down Floor (x = 285 to 350) ──
solidRect(285, 290, 14, 15); // gravity gate room
// Ceiling traversal floor (gravity flip)
solidRect(291, 350, 4, 5); // ceiling is solid (player walks on y=5 upside down)

// ── 8. ACT VII — The Floor Chase (x = 350 to 425) ──
solidRect(350, 360, 14, 15); // entry room
// Chase corridor
solidRect(360, 425, 14, 15);
solidRect(360, 425, 4, 5); // ceiling

// ── 9. ACT VIII — The Collapsing Labyrinth (x = 425 to 550) ──
solidRect(425, 450, 14, 15); // Upper level
solidRect(425, 470, 22, 23); // Middle level
solidRect(470, 520, 26, 27); // Lower level
// Revisit path open/closed
solidRect(455, 457, 10, 14); // block that opens later

// Detour climbing steps back up
solidRect(511, 513, 23, 23);
solidRect(515, 517, 20, 20);
solidRect(511, 513, 17, 17);
solidRect(515, 517, 14, 14);

// Bridge platforms to Act IX Gauntlet
solidRect(522, 525, 14, 15);
solidRect(530, 533, 14, 15);
solidRect(538, 541, 14, 15);
solidRect(546, 549, 14, 15);

// ── 10. ACT IX — Final Gauntlet & Calm (x = 550 to 680) ──
solidRect(550, 640, 14, 15); // Gauntlet corridor
solidRect(640, 680, 14, 15); // Safe Calm floor (stands on y=13)

set(672, 13, 'E'); // Exit Portal E

export const LEVEL_18: LevelData = {
  id: 18,
  name: "No Floor",
  world: 1,
  grid: grid.map((row) => row.join('')),
  fakePortals: [],
  teleporters: [
    // Act VI: Gravity Flip Gate (flips player to ceiling orientation)
    // We place a teleporter at (288, 13) that sends the player to (292, 6) and activates gravity flip
    { x: 288, y: 13, toX: 292, toY: 6, gravityFlip: true } as any
  ],
  checkpoints: [
    { x: 215, y: 13 },
    { x: 428, y: 13 }
  ],
  dynamics: [
    // ── ACT II ──
    // Betrayal 1: Smooth sliding platform
    { type: 'mover', x: 47, y: 14, w: 4, h: 0.5, axis: 'x', range: 5, speed: 50, slideSmooth: true } as any,
    // Betrayal 2: Jump target platform B
    { type: 'mover', x: 64, y: 14, w: 3, h: 0.5, axis: 'x', range: -4, speed: 80, jumpSlide: true } as any,
    // Betrayal 3: Stationary-reactive floor
    { type: 'mover', x: 71, y: 14, w: 4, h: 0.5, axis: 'x', range: 8, speed: 30, stationarySlide: true } as any,
    // Betrayal 4: Retreat-reacting floor
    { type: 'falling', x: 77, y: 14, w: 2, h: 0.5, breakDelay: 0.4, retreatReact: true } as any,
    { type: 'falling', x: 79, y: 14, w: 2, h: 0.5, breakDelay: 0.4, retreatReact: true } as any,
    { type: 'falling', x: 81, y: 14, w: 2, h: 0.5, breakDelay: 0.4, retreatReact: true } as any,
    { type: 'falling', x: 83, y: 14, w: 2, h: 0.5, breakDelay: 0.4, retreatReact: true } as any,
    { type: 'falling', x: 85, y: 14, w: 2, h: 0.5, breakDelay: 0.4, retreatReact: true } as any,
    { type: 'falling', x: 87, y: 14, w: 2, h: 0.5, breakDelay: 0.4, retreatReact: true } as any,

    // ── ACT III ──
    // Sequential Collapse
    { type: 'falling', x: 108, y: 26, w: 4, h: 0.5, breakDelay: 0.3 },
    { type: 'falling', x: 113, y: 26, w: 4, h: 0.5, breakDelay: 0.3 },
    { type: 'falling', x: 118, y: 26, w: 4, h: 0.5, breakDelay: 0.3 },
    { type: 'falling', x: 123, y: 26, w: 4, h: 0.5, breakDelay: 0.3 },
    { type: 'falling', x: 128, y: 26, w: 4, h: 0.5, breakDelay: 0.3 },
    { type: 'falling', x: 133, y: 26, w: 5, h: 0.5, breakDelay: 0.3 },
    // False bottom door platform
    { type: 'door', x: 140, y: 26, w: 5, h: 0.5, channel: 'falseBottom', openWhen: true },

    // ── ACT IV ──
    // Moving Floor Maze platforms
    { type: 'mover', x: 148, y: 24, w: 3, h: 0.5, axis: 'y', range: -4, speed: 60 },
    { type: 'mover', x: 158, y: 16, w: 3, h: 0.5, axis: 'x', range: 5, speed: 70 },
    { type: 'mover', x: 168, y: 22, w: 3, h: 0.5, axis: 'y', range: -5, speed: 50 },
    { type: 'mover', x: 178, y: 18, w: 4, h: 0.5, axis: 'x', range: -6, speed: 80 },
    // Jump-reactive platform
    { type: 'mover', x: 188, y: 20, w: 3, h: 0.5, axis: 'y', range: 4, speed: 70, jumpSlide: true } as any,
    // Walk-reactive platform
    { type: 'mover', x: 194, y: 20, w: 3, h: 0.5, axis: 'y', range: -4, speed: 60, startWhen: 'ridden' as any },
    // Ghost bridge / Hidden floor
    { type: 'falling', x: 202, y: 14, w: 4, h: 0.5, breakDelay: 0.5 },
    { type: 'falling', x: 208, y: 14, w: 4, h: 0.5, breakDelay: 0.5 },

    // ── ACT V ──
    // Floor that hates jumping
    { type: 'mover', x: 268, y: 14, w: 4, h: 0.5, axis: 'x', range: 6, speed: 80, jumpSlide: true } as any,
    // Floor that hates walking
    { type: 'falling', x: 276, y: 14, w: 4, h: 0.5, breakDelay: 0.3 },

    // ── ACT VIII ──
    // Horizontal cycle return loop platform
    { type: 'mover', x: 480, y: 26, w: 3, h: 0.5, axis: 'x', range: 10, speed: 70 },
    // Following floor that pushes player
    { type: 'mover', x: 495, y: 26, w: 4, h: 0.5, axis: 'x', range: 8, speed: 45, followPush: true } as any
  ],
  hazards: [
    // Act II: Betrayal 2 Spikes below
    { kind: 'spike', x: 59, y: 21.4, w: 5, h: 0.6 },
    // Act II: Betrayal 3 Spikes right
    { kind: 'spike', x: 74, y: 13.4, w: 2, h: 0.6 },

    // Act IV: Maze Spikes and Lasers
    { kind: 'spike', x: 157, y: 27.4, w: 8, h: 0.6 },
    { kind: 'laser', x: 164, y: 14, w: 0.5, h: 8, onTime: 1.2, offTime: 1.2 },
    { kind: 'laser', x: 172, y: 14, w: 0.5, h: 8, onTime: 1.5, offTime: 1 },

    // Act V: Choice Route Spikes and Lasers (Left route)
    { kind: 'spike', x: 225, y: 7.4, w: 30, h: 0.6 },
    { kind: 'laser', x: 232, y: 2, w: 0.5, h: 6, onTime: 1, offTime: 1 },
    { kind: 'laser', x: 248, y: 2, w: 0.5, h: 6, onTime: 1.2, offTime: 1.2 },

    // Act VI: Ceiling Traversal spikes (on top of ceiling solid block y=5, so they point DOWN at y=6)
    { kind: 'spike', x: 295, y: 5.4, w: 45, h: 0.6 } as any, // ceiling spikes pointing down

    // Act VII: Chase growing blade
    { kind: 'blade', x: 355, y: 12.8, w: 1.2, h: 1.2, rotate: true, chaseTriggered: true, speed: 120, growingChaseBlade: true } as any,

    // Act VIII: Labyrinth Spikes
    { kind: 'spike', x: 430, y: 21.4, w: 20, h: 0.6 },
    { kind: 'spike', x: 475, y: 25.4, w: 35, h: 0.6 },

    // Act IX: Final Gauntlet Lasers and Blades
    { kind: 'laser', x: 560, y: 6, w: 0.5, h: 8, onTime: 1, offTime: 1 },
    { kind: 'laser', x: 575, y: 6, w: 0.5, h: 8, onTime: 1.2, offTime: 1.2 },
    { kind: 'laser', x: 590, y: 6, w: 0.5, h: 8, onTime: 0.8, offTime: 0.8 },
    { kind: 'blade', x: 605, y: 12.8, w: 1.5, h: 1.5, rotate: true, axis: 'x', range: 8, speed: 100 },
    { kind: 'blade', x: 620, y: 12.8, w: 1.5, h: 1.5, rotate: true, axis: 'y', range: 4, speed: 90 }
  ]
};
