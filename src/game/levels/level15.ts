// ─────────────────────────────────────────────────────────────
// LEVEL 15 — "Don't Trust The Ground" (World 1, False Physics & Deception)
// Handcrafted to teach false physics, deceptive terrain, and player assumptions:
//   • SECTION 1: Spawn chamber with fake portal teleporter
//   • SECTION 2: Fake wall corridor leading to secret passage
//   • SECTION 3: Large gap with ghost platform vs empty gap drop
//   • SECTION 4: Fake giant spike vs small real spike
//   • SECTION 5: Deceptive falling floor
//   • SECTION 6: Player reacting shifting floor
//   • SECTION 7: Jump-triggered moving platform
//   • SECTION 8 & 9: Pass-through wall vertical climb & fake ceiling
//   • SECTION 10: Player following platform
//   • SECTION 11: Hidden proximity spike under moving platform
//   • SECTION 12: Fake Safe Room lockdown & trap escalation
//   • SECTION 13-15: Moving lanes, growing, and chasing blades, fake laser warning
//   • SECTION 16-17: Deceptive portals and moving platform loop
//   • SECTION 18: Major vertical drop with ghost platforms & blades
//   • SECTION 19-20: Impossible jump with invisible platform vs reverse impossible jump
//   • SECTION 21: THE FAKE WORLD escalating room
//   • SECTION 22: Waiting vs jumping platforms
//   • SECTION 23: Deterministic chase sequence
//   • SECTION 24: 10-second Calm Room
//   • SECTION 25 & 26: Final approach & Final detour deception
//   • SECTION 27: Genuine Exit Portal E
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../../core/types';

const COLS = 340;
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

// ── 2. Spawn Room & Section 1 (x = 0 to 18) ──
solidRect(0, 18, 14, 15); // spawn floor (stands on y=13)
solidRect(8, 10, 10, 10); // normal platform (stands on y=9)
set(4, 13, 'P'); // Player spawn

// Fake wall (F) at x=24 (looks solid, is passable)
for (let y = 10; y <= 13; y++) {
  set(24, y, 'F');
}
solidRect(18, 28, 14, 15); // corridor floor (stands on y=13)
solidRect(24, 28, 9, 9); // hidden corridor roof

// ── 3. Section 2 & 3: Ghost platform vs empty gap (x = 28 to 52) ──
solidRect(28, 28, 10, 13); // Section 1 end wall
solidRect(34, 37, 14, 15); // Section 2 platform (stands on y=13)
solidRect(28, 48, 22, 23); // Section 2 & 3 lower landing (stands on y=21)

solidRect(48, 52, 14, 15); // Section 3 end platform (stands on y=13)
// climb back from the lower landing (stand21) up to Section 3 (stand13):
solidRect(46, 48, 19, 19); // step A (stands on y=18)
solidRect(44, 46, 16, 16); // step B (stands on y=15) — clear of Section 3's solid

// ── 4. Section 5, 6 & 7: Deceptive fall, moving floor, jump-triggered platform (x = 52 to 78) ──
solidRect(52, 53, 14, 15); // pre-falling floor
solidRect(58, 62, 14, 15); // post-falling floor
solidRect(52, 70, 22, 23); // lower route landing (stands on y=21)
solidRect(68, 70, 14, 15); // converge platform
// climb back from the lower route (stand21) up to the converge platform (stand13):
solidRect(64, 66, 19, 19); // step A (stands on y=18)
solidRect(66, 67, 16, 16); // step B (stands on y=15)

// ── 5. Section 8 & 9: Pass-Through Wall Shaft & Fake Ceiling (x = 70 to 86) ──
solidRect(70, 78, 14, 15); // approach floor
solidRect(78, 79, 4, 14); // dead end wall blocks passage
// Fake wall F at y=11..13 on x=78
set(78, 11, 'F');
set(78, 12, 'F');
set(78, 13, 'F');
solidRect(78, 86, 18, 19); // shaft lower boundary
solidRect(84, 85, 2, 14); // right wall of shaft
solidRect(78, 79, 2, 7); // left wall of shaft
// fake ceiling: x=80..83 at y=3 is solid ceiling, but left wall has fake wall at x=79, y=4..6
set(79, 4, 'F');
set(79, 5, 'F');
set(79, 6, 'F');

// ── 6. Section 10 & 11: Player following & hidden spike (x = 80 to 110) ──
solidRect(72, 79, 8, 8); // top platform left of shaft
solidRect(86, 94, 14, 15); // Section 10 & 11 floor
solidRect(102, 110, 14, 15); // Section 11 floor end

// ── 7. Section 12: The Fake Safe Room (x = 110 to 140) ──
solidRect(110, 140, 14, 15); // safe room floor (stands on y=13)
solidRect(110, 140, 4, 5); // safe room ceiling

// ── 8. Section 13-15: Blades & lasers (x = 140 to 175) ──
solidRect(140, 175, 14, 15);

// ── 9. Section 16-17: Portals & mover loop (x = 175 to 200) ──
solidRect(175, 200, 14, 15);

// ── 10. Section 18: Vertical drop (x = 200 to 215) ──
solidRect(200, 205, 14, 15); // (extended to x205 so the drop-gap to x209 is jumpable)
solidRect(200, 203, 28, 29);
solidRect(208, 215, 28, 29);
solidRect(209, 215, 14, 15);

// ── 11. Section 19-20: Impossible jumps (x = 215 to 240) ──
solidRect(215, 218, 14, 15);
solidRect(222, 228, 14, 15); // (extended to x222 so the jump from x218 is possible)
solidRect(236, 240, 14, 15);
// lower detour for reverse impossible jump
solidRect(224, 236, 22, 23);
// climb back from the detour (stand21) up to Section 20b/21 (stand13):
solidRect(232, 234, 19, 19); // step A (stands on y=18)
solidRect(233, 235, 16, 16); // step B (stands on y=15) — clear of the x236 platform
set(228, 14, 'F');
set(228, 15, 'F');

// ── 12. Section 21: THE FAKE WORLD (x = 240 to 270) ──
solidRect(240, 270, 14, 15);

// ── 13. Section 22 & 23: Waiting/Jumping & Chase (x = 270 to 295) ──
solidRect(270, 295, 14, 15);

// ── 14. Section 24: Calm Room (x = 295 to 310) ──
solidRect(295, 310, 14, 15);

// ── 15. Section 25 & 26: Final approach & detour (x = 310 to 340) ──
solidRect(310, 315, 14, 15); // start of gap
solidRect(330, 339, 14, 15); // final exit floor
// detour path:
solidRect(308, 330, 22, 23); // bottom floor
// climb back UP from the detour floor to the exit shelf (the detour previously
// dead-ended at the bottom with no route back up to the exit):
solidRect(324, 326, 19, 19); // detour climb step 1 (stands on y=18)
solidRect(328, 331, 16, 16); // detour climb step 2 (stands on y=15)
// fake wall at x=310, y=14..15 is NOT solid because we place F there
set(310, 14, 'F');
set(310, 15, 'F');
set(330, 14, 'F');
set(330, 15, 'F');

set(334, 13, 'E'); // Real exit portal

export const LEVEL_15: LevelData = {
  id: 15,
  name: "Don't Trust The Ground",
  world: 1,
  grid: grid.map((row) => row.join('')),
  fakePortals: [
    { x: 16, y: 12 }, // starting fake portal
    { x: 185, y: 12 } // Section 16 fake portal
  ],
  teleporters: [
    // Starting fake portal sends player to Section 1
    { x: 16, y: 12, toX: 20, toY: 13 },
    // Section 16 fake portal returns player to Section 13 (earlier area)
    { x: 185, y: 12, toX: 142, toY: 13 },
    // Section 17 portal combined with moving platform loop
    { x: 196, y: 6, toX: 202, toY: 13 }
  ],
  checkpoints: [
    { x: 104, y: 13 },
    { x: 211, y: 13 },
    { x: 298, y: 13 }
  ],
  dynamics: [
    // Section 2: Ghost platform in the gap
    { type: 'ghost', x: 30, y: 12, w: 3, h: 0.5 },

    // Section 5: Deceptive falling floor
    { type: 'falling', x: 54, y: 14, w: 4, h: 0.5, breakDelay: 0.35, respawn: 3 } as any,

    // Section 6: Shifting floor reacting to player's velocity
    { type: 'mover', x: 60, y: 22, w: 4, h: 0.5, axis: 'x', range: 4, speed: 100, reactPlayer: true } as any,

    // Section 7: Jump-triggered moving platform
    { type: 'mover', x: 74, y: 20, w: 3, h: 0.5, axis: 'x', range: 4, speed: 120, startWhen: 'jump' as any },

    // Section 8: Shaft vertical climb movers
    { type: 'mover', x: 80, y: 15, w: 2.5, h: 0.5, axis: 'y', range: -4, speed: 80 },

    // Section 10: Player following platform
    { type: 'mover', x: 88, y: 8, w: 4, h: 0.5, axis: 'x', range: 6, speed: 120, followPlayer: true } as any,

    // Section 11: Moving platform over hidden spikes
    { type: 'mover', x: 94, y: 12, w: 3, h: 0.5, axis: 'x', range: 6, speed: 80 },

    // Section 12: Safe room doors and collapsing floor
    { type: 'door', x: 111, y: 10, w: 1, h: 4, channel: 'safeRoomTrigger', openWhen: false },
    { type: 'door', x: 139, y: 10, w: 1, h: 4, channel: 'safeRoomTrigger', openWhen: false },
    { type: 'door', x: 118, y: 14, w: 4, h: 0.5, channel: 'safeRoomTrigger', openWhen: false },
    { type: 'door', x: 128, y: 14, w: 4, h: 0.5, channel: 'safeRoomTrigger', openWhen: false },

    // Section 17: Platform carrying player to Portal C
    { type: 'mover', x: 192, y: 10, w: 3, h: 0.5, axis: 'y', range: -4, speed: 80 },

    // Section 19: Impossible jump invisible platform
    { type: 'ghost', x: 218, y: 12, w: 3, h: 0.5, axis: 'x', range: 5, speed: 100, startWhen: 'jump' as any } as any,

    // Section 21: THE FAKE WORLD escalations
    { type: 'falling', x: 244, y: 14, w: 4, h: 0.5, breakDelay: 0.3, respawn: 2.5 },
    { type: 'ghost', x: 254, y: 12, w: 3, h: 0.5 },

    // Section 22: Waiting vs jumping platforms
    { type: 'mover', x: 271, y: 12, w: 3, h: 0.5, axis: 'y', range: -4, speed: 80, trigger: 'idle' } as any,
    { type: 'mover', x: 278, y: 12, w: 3, h: 0.5, axis: 'y', range: -4, speed: 80, startWhen: 'jump' as any }
  ],
  hazards: [
    // Section 4: Giant fake spike & small real spike
    { kind: 'spike', x: 44, y: 19.8, w: 2, h: 1.2, harmless: true },
    { kind: 'spike', x: 48, y: 20.4, w: 1, h: 0.6 },

    // Section 11: Hidden spike under platform
    { kind: 'spike', x: 97, y: 13.4, w: 1.5, h: 0.6, hiddenUntilNear: true },

    // Section 12: Safe room traps
    { kind: 'spike', x: 124, y: 13.4, w: 2, h: 0.6, channel: 'safeRoomTrigger', lethalWhen: true },
    { kind: 'laser', x: 122, y: 6, w: 0.5, h: 8, onTime: 1.2, offTime: 1.2, channel: 'safeRoomTrigger' },

    // Section 13: Rolling spikes A (fixed route)
    { kind: 'blade', x: 142, y: 12.8, w: 1.2, h: 1.2, rotate: true, axis: 'x', range: 4, speed: 80 },

    // Section 13: Rolling spike B (moves lanes - handled dynamically in TrapTellsSystem)
    { kind: 'blade', x: 150, y: 12.8, w: 1.2, h: 1.2, rotate: true, movesLanes: true } as any,

    // Section 13: Rolling spike C (chase player - handled dynamically in TrapTellsSystem)
    { kind: 'blade', x: 156, y: 12.8, w: 1.2, h: 1.2, rotate: true, chasePlayer: true } as any,

    // Section 13: Rolling spike D (growing blade - handled dynamically in TrapTellsSystem)
    { kind: 'blade', x: 164, y: 12.8, w: 1.2, h: 1.2, rotate: true, growingBlade: true } as any,

    // Section 14: Fake rolling spike
    { kind: 'blade', x: 160, y: 12.8, w: 1.2, h: 1.2, rotate: true, harmless: true },

    // Section 15: Laser warning deception
    { kind: 'laser', x: 168, y: 10, w: 0.5, h: 4, onTime: 1.5, offTime: 1.5, harmless: true },
    { kind: 'laser', x: 172, y: 10, w: 0.5, h: 4, onTime: 1.5, offTime: 1.5 },

    // Section 18: Vertical drop hazard
    { kind: 'blade', x: 204, y: 11, w: 1.5, h: 1.5, rotate: true, axis: 'x', range: 3, speed: 90 },

    // Section 21: THE FAKE WORLD hazards
    { kind: 'laser', x: 248, y: 10, w: 0.5, h: 4, onTime: 1, offTime: 1 },
    { kind: 'blade', x: 262, y: 12.8, w: 1.2, h: 1.2, rotate: true, axis: 'y', range: 4, speed: 100 },

    // Section 23: Deterministic chase hazard
    { kind: 'blade', x: 282, y: 12.8, w: 1.5, h: 1.5, rotate: true, chaseTriggered: true, speed: 140 } as any
  ]
};
