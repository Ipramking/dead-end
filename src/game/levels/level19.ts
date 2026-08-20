// ─────────────────────────────────────────────────────────────
// LEVEL 19 — "The Way Back" (World 1, Loop Deception)
// Handcrafted to teach the player that the way back is not the same:
//   • ACT I: The Obvious Path & Decoy Exit Portal
//   • ACT II: The Changed Room & Lower Passages (firstExit triggers floor retract / wall open)
//   • ACT III: First Loop & Alternate Lower Shortcut Route
//   • ACT IV: Safe Platform Trap & Delayed/Step-Delay Platforms
//   • ACT V: Moving Terrain Gauntlet & Platform Ejector
//   • ACT VI: Portal Network (retro, gravity transition, progression) & Fake Walls
//   • ACT VII: Vertical Shaft Zig-zag & Chasing/Reversing Rolling Hazards
//   • ACT VIII: Laser Gauntlet & Memory Trap Room
//   • ACT IX: Massive Collapse Chase & Combined Gauntlet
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

// ── 2. ACT I & II — Obvious Path & Changed Room (x = 0 to 80) ──
solidRect(0, 19, 14, 15); // stable starting floor (stands on y=13)
// Gap at 20..25 is filled by door platform in dynamics
solidRect(26, 31, 14, 15); // middle floor
// Wall door is placed at x=32
solidRect(33, 80, 14, 15); // obvious pathway floor
// Lower detour path for second visit
solidRect(18, 40, 21, 22); // lower floor (stands on y=20)
// Climb back up steps
solidRect(42, 44, 19, 19);
solidRect(46, 48, 16, 16);

set(4, 13, 'P'); // Spawn point

// ── 3. ACT III — First Loop & Alternate Shortcut (x = 80 to 160) ──
solidRect(80, 95, 14, 15); // entry room
// Shortcut hole at 96..99
solidRect(100, 160, 14, 15); // main upper route
// Lower shortcut passage
solidRect(95, 145, 25, 26); // stands on y=24
// Climb back up from shortcut
solidRect(147, 149, 21, 21);
solidRect(151, 153, 17, 17);

// ── 4. ACT IV — Delayed/Step-Delay Platforms (x = 160 to 220) ──
solidRect(160, 170, 14, 15); // landing
// Gap 171..179 has step-delay platforms
solidRect(180, 190, 14, 15); // landing 2
// Gap 191..199 has turn-around react platform
solidRect(200, 220, 14, 15); // landing 3

// ── 5. ACT V — Moving Terrain & Ejector (x = 220 to 280) ──
solidRect(220, 230, 14, 15); // entry
// Ejector platform gap at 245..255
solidRect(256, 280, 14, 15);

// ── 6. ACT VI — Portal Network (x = 280 to 350) ──
solidRect(280, 315, 14, 15); // portal room
// Ceiling traversal for gravity transition portal
solidRect(302, 350, 4, 5); // ceiling solid (player walks on y=5 upside down)
solidRect(316, 350, 14, 15);

// ── 7. ACT VII — Vertical Loop & Rolling Hazards (x = 350 to 430) ──
solidRect(350, 353, 14, 15); // entry
solidRect(354, 355, 4, 25); // left vertical shaft wall
solidRect(375, 376, 4, 15); // right vertical shaft wall (upper)
solidRect(375, 376, 22, 25); // right vertical shaft wall (lower, leaves y=16..21 open)
// Shaft climbing platforms
solidRect(356, 360, 17, 17);
solidRect(368, 372, 14, 14);
solidRect(356, 360, 11, 11);
solidRect(362, 374, 8, 9); // top landing (stands on y=7)
// Vertical drop passage leading to lower detour
solidRect(377, 400, 20, 21); // lower ledge (stands on y=19)
// Climb back up
solidRect(402, 405, 18, 18);
solidRect(407, 410, 16, 16);
solidRect(412, 430, 14, 15);

// ── 8. ACT VIII — Laser Gauntlet & Memory Trap (x = 430 to 520) ──
solidRect(430, 450, 14, 15); // entry
// Memory platform gap at 451..464
solidRect(465, 520, 14, 15);

// ── 9. ACT IX — Collapse Chase & Final Gauntlet (x = 520 to 680) ──
solidRect(520, 540, 14, 15); // entry
// Final gauntlet climbing stages
solidRect(541, 570, 22, 23);
solidRect(571, 573, 19, 19);
solidRect(575, 577, 16, 16);
solidRect(572, 574, 13, 13);
solidRect(576, 578, 10, 10);
solidRect(580, 600, 8, 9);
solidRect(601, 640, 14, 15); // gauntlet merger
solidRect(640, 680, 14, 15); // Safe Calm floor (stands on y=13)

set(672, 13, 'E'); // Exit Portal E

export const LEVEL_19: LevelData = {
  id: 19,
  name: "The Way Back",
  world: 1,
  grid: grid.map((row) => row.join('')),
  fakePortals: [],
  teleporters: [
    // Act I decoy exit portal at x=76: sends player back to x=12, y=13 and sets progression channel
    { x: 76, y: 13, toX: 12, toY: 13, setChannelOnTeleport: 'firstExit' } as any,
    // Act VI Gravity Flip Teleporter
    { x: 300, y: 13, toX: 305, toY: 6, gravityFlip: true } as any,
    // Act VI Progression Portal
    { x: 320, y: 13, toX: 340, toY: 13 } as any
  ],
  checkpoints: [
    { x: 210, y: 13 },
    { x: 428, y: 13 }
  ],
  dynamics: [
    // ── ACT II — Changed Room ──
    // Floor that disappears on second visit (when firstExit is true)
    { type: 'door', x: 20, y: 14, w: 6, h: 0.5, channel: 'firstExit', openWhen: true }, // openWhen=true means it retracts/opens when channel is true
    // Wall that opens on second visit
    { type: 'door', x: 32, y: 10, w: 1, h: 4, channel: 'firstExit', openWhen: false }, // openWhen=false means it opens (opens/retracts) when channel is true

    // ── ACT IV — Delayed/Step-Delay Platforms ──
    // Collapses on 2nd step / after a short delay
    { type: 'falling', x: 171, y: 14, w: 3, h: 0.5, breakDelay: 0.8 },
    { type: 'falling', x: 176, y: 14, w: 3, h: 0.5, breakDelay: 0.8 },
    // Collapses when player turns around (custom retreatReact)
    { type: 'falling', x: 193, y: 14, w: 4, h: 0.5, breakDelay: 0.3, retreatReact: true } as any,

    // ── ACT V — Moving Terrain & Ejector ──
    // Jump-evading platform B
    { type: 'mover', x: 235, y: 14, w: 4, h: 0.5, axis: 'x', range: -5, speed: 70, jumpSlide: true } as any,
    // Intermediate mover
    { type: 'mover', x: 243, y: 14, w: 3, h: 0.5, axis: 'x', range: 4, speed: 60 },
    // Platform ejector
    { type: 'mover', x: 250, y: 14, w: 4, h: 0.5, axis: 'x', range: 0, ejectPlayer: true } as any,

    // ── ACT VIII — Memory Platform ──
    // Memory platform: stationary until checkpoint is activated, then it starts moving
    { type: 'mover', x: 453, y: 14, w: 4, h: 0.5, axis: 'x', range: 8, speed: 65, memoryPlatform: true } as any,

    // ── ACT IX — Collapse Corridor Platforms ──
    { type: 'falling', x: 605, y: 14, w: 4, h: 0.5, breakDelay: 0.4 },
    { type: 'falling', x: 615, y: 14, w: 4, h: 0.5, breakDelay: 0.4 },
    { type: 'falling', x: 625, y: 14, w: 4, h: 0.5, breakDelay: 0.4 }
  ],
  hazards: [
    // Act I: Subtle opening hazards
    { kind: 'spike', x: 48, y: 13.4, w: 3, h: 0.6 },

    // Act II: Spikes below for the lower detour route
    { kind: 'spike', x: 22, y: 20.4, w: 10, h: 0.6 },
    // Spikes emerging behind player on backtrack (activated when firstExit is true)
    { kind: 'spike', x: 14, y: 13.4, w: 4, h: 0.6, channel: 'firstExit', activeWhen: true } as any,

    // Act III: Lower Shortcut hazards
    { kind: 'spike', x: 102, y: 24.4, w: 20, h: 0.6 },
    { kind: 'laser', x: 115, y: 16, w: 0.5, h: 8, onTime: 1.2, offTime: 1.2 },
    { kind: 'laser', x: 130, y: 16, w: 0.5, h: 8, onTime: 1.5, offTime: 1.0 },

    // Act V: Ejector ceiling spikes (so ejector player has to steer away)
    { kind: 'spike', x: 248, y: 2.4, w: 6, h: 0.6 } as any,

    // Act VII: Chasing & Reversing rolling spikes
    { kind: 'blade', x: 382, y: 17.8, w: 1.5, h: 1.5, rotate: true, chaseTriggered: true, speed: 110 } as any,
    { kind: 'blade', x: 395, y: 17.8, w: 1.5, h: 1.5, rotate: true, axis: 'x', range: 8, speed: 100 },

    // Act VIII: Laser Gauntlet
    { kind: 'laser', x: 475, y: 4, w: 0.5, h: 10, onTime: 1.0, offTime: 1.0 },
    { kind: 'laser', x: 490, y: 4, w: 0.5, h: 10, onTime: 1.2, offTime: 1.2 },
    { kind: 'laser', x: 505, y: 4, w: 0.5, h: 10, onTime: 0.8, offTime: 0.8 },

    // Act IX: Final Gauntlet
    { kind: 'spike', x: 545, y: 21.4, w: 20, h: 0.6 },
    { kind: 'laser', x: 555, y: 14, w: 0.5, h: 8, onTime: 1.0, offTime: 1.0 },
    { kind: 'blade', x: 580, y: 6.8, w: 1.5, h: 1.5, rotate: true, axis: 'x', range: 6, speed: 90 },
    { kind: 'spike', x: 610, y: 13.4, w: 25, h: 0.6 }
  ]
};
