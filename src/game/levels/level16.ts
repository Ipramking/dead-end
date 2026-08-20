// ─────────────────────────────────────────────────────────────
// LEVEL 16 — "Keep Moving" (World 1, Momentum & Pacing)
// Handcrafted to teach momentum conservation and controlled movement:
//   • SECTION 1: Spawn chamber with normal opening platforms
//   • SECTION 2: Retracting floor (collapses if player stands still)
//   • SECTION 3: Vertical-falling platform test when ridden
//   • SECTION 4: Speed Trap (floor opens if player runs too fast)
//   • SECTION 5: Momentum Corridor with lasers and spikes
//   • SECTION 6: Player reacting shifting platform
//   • SECTION 7: Moving platforms that don't wait (looping)
//   • SECTION 8: Closing Door Sequence (mover block slides down)
//   • SECTION 9: Terrain closing behind player
//   • SECTION 10: First rolling spike chase
//   • SECTION 11: Vertical momentum shaft with rising spikes at bottom
//   • SECTION 12: Falling momentum section
//   • SECTION 13: Second Speed Trap
//   • SECTION 14: Rolling spike network (ping-pong, moves-lanes, chasing, growing)
//   • SECTION 15: Fake Rest Area (descends slowly after standing on it)
//   • SECTION 16: Moving wall corridor (horizontal doors)
//   • SECTION 17: Laser Sprint
//   • SECTION 18: Portal Momentum preservation
//   • SECTION 19: Reversal Chamber
//   • SECTION 20: Major collapse chase set piece
//   • SECTION 21: Sudden Calm rest room
//   • SECTION 22: Portal that runs away (bait portal)
//   • SECTION 23: Turnaround detour path
//   • SECTION 24: Final Gauntlet
//   • SECTION 25: Genuine Exit Portal E
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../../core/types';

const COLS = 485;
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

// ── 2. SECTION 1 — Starting Room (x = 0 to 18) ──
solidRect(0, 18, 14, 15); // spawn floor (stands on y=13)
solidRect(8, 10, 10, 10);
solidRect(14, 16, 10, 10);
set(4, 13, 'P'); // Player spawn point

// ── 3. SECTION 2 — Retracting Floor (x = 18 to 35) ──
// Floor at y=14..15 is replaced by falling platforms in dynamics spec

// ── 4. SECTION 3 — Second Moving-Floor Test (x = 35 to 45) ──
solidRect(35, 35, 14, 15);
solidRect(42, 45, 14, 15);

// ── 5. SECTION 4 — Speed Trap (x = 45 to 65) ──
solidRect(45, 47, 14, 15);
// x=48..60 is speed trap door platforms
solidRect(61, 65, 14, 15);

// ── 6. SECTION 5 — Momentum Corridor (x = 65 to 90) ──
solidRect(65, 90, 14, 15);
solidRect(72, 74, 9, 9);
solidRect(80, 82, 9, 9);

// ── 7. SECTION 6 — Following Platform (x = 90 to 110) ──
solidRect(90, 91, 14, 15);
solidRect(106, 110, 14, 15);

// ── 8. SECTION 7 & 8 — Looping Platforms & Closing Door (x = 110 to 165) ──
solidRect(110, 112, 14, 15);
solidRect(128, 135, 14, 15);
// Closing door room
solidRect(135, 165, 14, 15);
solidRect(135, 165, 4, 5); // ceiling

// ── 9. SECTION 9 & 10 — Collapsing Terrain & Blade Chase (x = 165 to 205) ──
// We break the solid floor so the falling platforms fill the gaps correctly!
solidRect(165, 165, 14, 15);
// Gap 166..169 (falling platform 1)
solidRect(170, 173, 14, 15);
// Gap 174..177 (falling platform 2)
solidRect(178, 205, 14, 15);
solidRect(180, 182, 10, 10);
solidRect(190, 192, 10, 10);

// ── 10. SECTION 11 — Vertical Momentum Shaft (x = 205 to 220) ──
solidRect(205, 206, 14, 28); // left wall of shaft
solidRect(218, 220, 4, 28); // right wall of shaft
// Redesigned climbing platforms (exactly 3-tile height difference)
solidRect(207, 209, 24, 24); // Plat 1 (stands on y=23)
solidRect(212, 214, 21, 21); // Plat 2 (stands on y=20)
solidRect(207, 209, 18, 18); // Plat 3 (stands on y=17)
solidRect(212, 214, 15, 15); // Plat 4 (stands on y=14)
solidRect(207, 209, 12, 12); // Plat 5 (stands on y=11)
solidRect(212, 214, 9, 9);   // Plat 6 (stands on y=8)
solidRect(207, 209, 6, 6);   // Plat 7 (stands on y=5)
solidRect(212, 217, 5, 5);   // Shaft exit (stands on y=4)

// ── 11. SECTION 12 — Falling Momentum Section (x = 220 to 235) ──
solidRect(220, 235, 4, 5); // ceiling
solidRect(220, 222, 9, 28); // left wall starts at y=9 to leave y=6,7,8 doorway open
solidRect(233, 235, 9, 22); // right wall of shaft ends at y=22 to leave exit at y=21 open

// Intermediate platforms inside the falling shaft to allow steering/landing
solidRect(229, 232, 12, 12); // Platform 1 (stands on y=11)
solidRect(223, 226, 17, 17); // Platform 2 (stands on y=16)

// Solid floor at bottom of falling shaft
solidRect(223, 232, 22, 23); // stands on y=21

// ── 12. SECTION 13 & 14 — Speed Trap & Spike Network (x = 235 to 275) ──
solidRect(235, 237, 22, 23); // stands on y=21
// x=238..248 is speed trap doors
solidRect(249, 275, 22, 23); // stands on y=21

// ── 13. SECTION 15 & 16 — Fake Rest & Moving Walls (x = 275 to 305) ──
solidRect(275, 277, 22, 23); // stands on y=21
solidRect(283, 305, 22, 23); // stands on y=21

// ── 14. SECTION 17 & 18 — Laser Sprint & Portal Momentum (x = 305 to 350) ──
solidRect(305, 330, 22, 23); // stands on y=21
solidRect(330, 334, 22, 23); // stands on y=21
// portal exits:
solidRect(338, 350, 22, 23); // portal momentum landing at y=21

// ── 15. SECTION 19 & 20 — Reversal & Major Chase (x = 350 to 415) ──
solidRect(350, 380, 22, 23);
// maze blocks
solidRect(360, 362, 16, 22);
solidRect(370, 372, 10, 18);
solidRect(380, 415, 22, 23);

// Section 20 chase climb up steps (to transition from y=21 to y=13)
solidRect(409, 411, 18, 18); // Platform 1 (stands on y=17)
solidRect(412, 414, 15, 15); // Platform 2 (stands on y=14)

// ── 16. SECTION 21, 22 & 23 — Calm Room, Bait Portal & Detour (x = 415 to 450) ──
solidRect(415, 445, 14, 15); // Calm Room floor
// Detour corridor underneath
solidRect(408, 450, 24, 25);
// fake wall at x=425, y=14..15 is passable
set(425, 14, 'F');
set(425, 15, 'F');
set(445, 14, 'F');
set(445, 15, 'F');

// Detour climbing steps back to final corridor
solidRect(328, 329, 19, 19); // Platform 1 (stands on y=18)
solidRect(324, 326, 16, 16); // Platform 2 (stands on y=15)

// Section 23 bait portal detour climbing steps (to transition from y=23 to y=13)
solidRect(446, 447, 21, 21); // Platform 1 (stands on y=20)
solidRect(448, 449, 18, 18); // Platform 2 (stands on y=17)
solidRect(446, 447, 15, 15); // Platform 3 (stands on y=14)

// ── 17. SECTION 24 & 25 — Final Gauntlet & Portal (x = 450 to 485) ──
solidRect(450, 485, 14, 15);

set(478, 13, 'E'); // Real Exit Portal (placed at the end)

export const LEVEL_16: LevelData = {
  id: 16,
  name: "Keep Moving",
  world: 1,
  grid: grid.map((row) => row.join('')),
  fakePortals: [
    { x: 436, y: 12 } // bait portal
  ],
  teleporters: [
    // Section 18: Portal preserves momentum to landing
    { x: 334, y: 20, toX: 340, toY: 21 },
    // bait portal at (436,12) sends player back to Section 21 spawn if they touch it, but it runs away!
    { x: 436, y: 12, toX: 418, toY: 13 }
  ],
  checkpoints: [
    { x: 106, y: 13 },
    { x: 250, y: 21 },
    { x: 418, y: 13 }
  ],
  dynamics: [
    // Section 2: Retracting floor falling platforms
    { type: 'falling', x: 18, y: 14, w: 4, h: 0.5, breakDelay: 0.5, respawn: 4 },
    { type: 'falling', x: 22, y: 14, w: 4, h: 0.5, breakDelay: 0.5, respawn: 4 },
    { type: 'falling', x: 26, y: 14, w: 4, h: 0.5, breakDelay: 0.5, respawn: 4 },
    { type: 'falling', x: 30, y: 14, w: 5, h: 0.5, breakDelay: 0.5, respawn: 4 },

    // Section 3: Ridden vertical falling platform
    { type: 'mover', x: 36, y: 14, w: 4, h: 0.5, axis: 'y', range: 6, speed: 50, startWhen: 'ridden' as any },

    // Section 4: Speed Trap doors
    { type: 'door', x: 48, y: 14, w: 4, h: 0.5, channel: 'speedTrap', openWhen: false },
    { type: 'door', x: 52, y: 14, w: 4, h: 0.5, channel: 'speedTrap', openWhen: false },
    { type: 'door', x: 56, y: 14, w: 4, h: 0.5, channel: 'speedTrap', openWhen: false },

    // Section 6: Reacting platform
    { type: 'mover', x: 92, y: 14, w: 4, h: 0.5, axis: 'x', range: 10, speed: 90, reactPlayer: true } as any,

    // Section 7: Moving platforms that don't wait
    { type: 'mover', x: 112, y: 14, w: 3, h: 0.5, axis: 'x', range: 4, speed: 90 },
    { type: 'mover', x: 118, y: 10, w: 3, h: 0.5, axis: 'y', range: 5, speed: 80 },
    { type: 'mover', x: 124, y: 14, w: 3, h: 0.5, axis: 'x', range: -4, speed: 90 },

    // Section 8: Closing Door
    { type: 'mover', x: 162, y: 10, w: 1, h: 4, axis: 'y', range: 4, speed: 30, channel: 'closingDoor', openWhen: true } as any,

    // Section 9: Collapsing floor behind player
    { type: 'falling', x: 166, y: 14, w: 4, h: 0.5, breakDelay: 0.4 },
    { type: 'falling', x: 174, y: 14, w: 4, h: 0.5, breakDelay: 0.4 },

    // Section 13: Speed Trap doors
    { type: 'door', x: 238, y: 22, w: 4, h: 0.5, channel: 'speedTrap2', openWhen: false },
    { type: 'door', x: 242, y: 22, w: 4, h: 0.5, channel: 'speedTrap2', openWhen: false },
    { type: 'door', x: 246, y: 22, w: 3, h: 0.5, channel: 'speedTrap2', openWhen: false },

    // Section 15: Fake Rest platform
    { type: 'mover', x: 278, y: 22, w: 3, h: 0.5, axis: 'y', range: 6, speed: 40, startWhen: 'ridden' as any },

    // Section 16: Moving walls (horizontal closing doors)
    { type: 'door', x: 288, y: 18, w: 1, h: 4, channel: 'wallDoor', openWhen: false },
    { type: 'door', x: 296, y: 18, w: 1, h: 4, channel: 'wallDoor', openWhen: true }
  ],
  hazards: [
    // Section 4: Speed Trap spikes below
    { kind: 'spike', x: 48, y: 22.4, w: 12, h: 0.6 },

    // Section 5: Momentum Corridor spikes & lasers
    { kind: 'spike', x: 70, y: 13.4, w: 2, h: 0.6 },
    { kind: 'laser', x: 76, y: 6, w: 0.5, h: 8, onTime: 1.2, offTime: 1.2 },

    // Section 10: First rolling spike chase
    { kind: 'blade', x: 185, y: 12.8, w: 1.2, h: 1.2, rotate: true, chaseTriggered: true, speed: 110 } as any,

    // Section 11: Vertical Momentum Shaft rising spikes (triggered dynamically)
    { kind: 'spike', x: 207, y: 27.4, w: 11, h: 0.6, shaftRising: true } as any,

    // Section 12: Falling momentum hazards
    { kind: 'blade', x: 224, y: 12, w: 1.5, h: 1.5, rotate: true, axis: 'x', range: 4, speed: 90 },

    // Section 13: Speed Trap 2 spikes below
    { kind: 'spike', x: 238, y: 27.4, w: 11, h: 0.6 },

    // Section 14: Rolling spike network
    { kind: 'blade', x: 252, y: 20.8, w: 1.2, h: 1.2, rotate: true, axis: 'x', range: 4, speed: 80 },
    { kind: 'blade', x: 260, y: 20.8, w: 1.2, h: 1.2, rotate: true, movesLanes: true } as any,
    { kind: 'blade', x: 268, y: 20.8, w: 1.2, h: 1.2, rotate: true, chasePlayer: true } as any,
    { kind: 'blade', x: 274, y: 20.8, w: 1.2, h: 1.2, rotate: true, growingBlade: true } as any,

    // Section 17: Laser Sprint
    { kind: 'laser', x: 308, y: 14, w: 0.5, h: 8, onTime: 1, offTime: 1 },
    { kind: 'laser', x: 316, y: 14, w: 0.5, h: 8, onTime: 1.5, offTime: 1 },
    { kind: 'laser', x: 324, y: 14, w: 0.5, h: 8, onTime: 0.8, offTime: 1.2 },

    // Section 20: Major Chase Set Piece
    { kind: 'blade', x: 380, y: 20.8, w: 1.5, h: 1.5, rotate: true, chaseTriggered: true, speed: 130 } as any,

    // Section 24: Final Gauntlet
    { kind: 'laser', x: 454, y: 6, w: 0.5, h: 8, onTime: 1.2, offTime: 1.2 },
    { kind: 'blade', x: 464, y: 12.8, w: 1.2, h: 1.2, rotate: true, axis: 'y', range: 4, speed: 100 }
  ]
};
