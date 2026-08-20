// ─────────────────────────────────────────────────────────────
// LEVEL 14 — "You Chose Wrong" (World 1, Choice & Deception)
// Handcrafted to teach the vocabulary of choices, consequence, and world rearrangement:
//   • SECTION 1: Spawn chamber with an upper dangerous route vs lower safe-looking route
//   • SECTION 2: Lower route betrayal (collapsing floor drops player to Underground maze)
//   • SECTION 3: Upper route betrayal (jump-sensitive mover) & Three-Way Chamber
//   • SECTION 4: Fake portal at (62,7) warps player back to spawn room which rearranged itself
//   • SECTION 5: Second portal below start floor warps player to the Vertical Maze
//   • SECTION 6: Narrow corridor with hidden pop-up spikes & falling vertical rolling spike
//   • SECTION 7: Trail-chasing growing blade chasing the player down to the Choice Chamber
//   • SECTION 8: Horizontal backtrack corridor with chasing spike & Calm Room at x=50
//   • SECTION 9: Three Portals Room (Portal A shortcut, Portals B & C detours)
//   • SECTION 10: Final Gauntlet (lasers, movers) & Choice (Left hard/short vs Right easy/long)
//   • SECTION 11: Final trustworthy Exit Portal E at (4,2)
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

// ── 2. SECTION 1 — Starting Room & First Choice (x = 0 to 28) ──
solidRect(0, 15, 14, 15); // start spawn floor (stands on y=13)
solidRect(18, 21, 11, 11); // upper dangerous route (stands on y=10)
solidRect(18, 28, 14, 15); // lower safe-looking route (stands on y=13)

set(4, 13, 'P'); // Player spawn point

// ── 3. SECTION 2 — Underground Section (x = 10 to 40 lower) ──
solidRect(18, 24, 23, 24); // underground landing (stands on y=22)
solidRect(11, 14, 25, 25); // underground Plat L1 (stands on y=24)
solidRect(19, 22, 26, 26); // underground Plat L2 (stands on y=25)

// ── 4. SECTION 3 — Three-Way Chamber (x = 38 to 65) ──
solidRect(38, 44, 9, 15); // chamber start floor (stands on y=8)
solidRect(38, 42, 5, 5); // Left route stable start (stands on y=4)
solidRect(60, 65, 9, 15); // chamber convergence floor (stands on y=8)
// Steps up-left from the chamber to reach Portal A (30,3) — the one real exit
// route (it teleports to the laser room). Previously the portals were up-4 from
// the chamber floor and Portal A sat in an isolated gap: no route to the exit.
solidRect(35, 37, 7, 7); // step (stands on y=6)
solidRect(31, 34, 5, 5); // step (stands on y=4) — walk into Portal A from here

// ── 5. SECTION 5 — Vertical Maze (x = 74 to 90) ──
solidRect(74, 77, 16, 16); // Ledge 1 (stands on y=15)
solidRect(84, 87, 12, 12); // Ledge 2 (stands on y=11)
solidRect(85, 87, 9, 9);   // Ledge 3 — step up to the narrow corridor (stands on y=8)

// ── 6. SECTION 6 — Hidden Spikes & Sloped Blade (x = 88 to 125) ──
solidRect(88, 115, 6, 7); // narrow corridor floor (stands on y=5)
solidRect(108, 110, 11, 11); // Three-options Left platform (stands on y=10)
solidRect(114, 116, 11, 11); // Three-options Center platform (stands on y=10)

// ── 7. SECTION 7 — Choice Chamber (x = 120 to 138) ──
solidRect(132, 136, 18, 18); // Choice Chamber Right platform (stands on y=17)

// ── 8. SECTION 8 — Backtrack Corridor & Calm Room (x = 50 to 80 upper) ──
solidRect(50, 80, 5, 6); // corridor floor (stands on y=4)

// ── 9. SECTION 10 & 11 — Final Gauntlet & Exit Portal (x = 2 to 29 top) ──
solidRect(2, 29, 5, 6); // laser room floor (stands on y=4)

set(4, 4, 'E'); // Exit Portal (real portal, will flee) — on the laser-room floor

export const LEVEL_14: LevelData = {
  id: 14,
  name: "You Chose Wrong",
  world: 1,
  grid: grid.map((row) => row.join('')),
  dynamics: [
    // Section 1: Lower route floor drop falling platform
    { type: 'falling', x: 21, y: 14, w: 4, h: 0.5, breakDelay: 0.2, respawn: 9999 },

    // Section 1: Upper route horizontal mover platform
    { type: 'mover', x: 23, y: 10.5, w: 3, h: 0.5, axis: 'x', range: 5, speed: 100 },

    // Section 2: Underground vertical climbing elevator
    { type: 'mover', x: 32, y: 22, w: 3, h: 0.5, axis: 'y', range: -8, speed: 100 },

    // Section 3: Upper route jump betrayal platform
    { type: 'mover', x: 31, y: 9.5, w: 3, h: 0.5, axis: 'x', range: -4, speed: 120, startWhen: 'jump' as any },

    // Section 3: Left route speed mover
    { type: 'mover', x: 40, y: 4.5, w: 3, h: 0.5, axis: 'x', range: 4, speed: 120 },

    // Section 3: Center route patience platform (collapses on delay)
    { type: 'falling', x: 46, y: 9, w: 5, h: 0.5, breakDelay: 1.0, respawn: 9999 },

    // Section 3: Right route intimidation mover
    { type: 'mover', x: 52, y: 9.5, w: 3, h: 0.5, axis: 'y', range: -4, speed: 80 },

    // Section 4: Rearranged start room gate platform (moves only when worldChanged === true)
    { type: 'mover', x: 12, y: 14, w: 3, h: 0.5, axis: 'y', range: 4, speed: 120, worldTriggered: true } as any,

    // Section 5: Vertical Maze mover V1
    { type: 'mover', x: 80, y: 22.5, w: 3, h: 0.5, axis: 'y', range: -6, speed: 90 },

    // Section 5: Vertical Maze mover V2
    { type: 'mover', x: 74, y: 14.5, w: 3, h: 0.5, axis: 'x', range: 8, speed: 100 },

    // Section 6: Three-options Right moving platform
    { type: 'mover', x: 120, y: 10.5, w: 3, h: 0.5, axis: 'x', range: 4, speed: 80 },

    // Section 7: Choice Chamber Left platform (collapsing)
    { type: 'falling', x: 128, y: 18, w: 3, h: 0.5, breakDelay: 0.4 },

    // Section 10: Final gauntlet moving platform under laser
    { type: 'mover', x: 10, y: 4.5, w: 3, h: 0.5, axis: 'x', range: 6, speed: 80 }
  ],
  switches: [],
  teleporters: [
    // Portal Network teleporters (silent)
    { x: 62, y: 7, w: 1, h: 1, toX: 4, toY: 13, silent: true } as any, // Fake Portal 1 -> Start Spawn
    { x: 12, y: 22, w: 1, h: 1, toX: 80, toY: 22, silent: true } as any, // Portal 2 below start room -> Vertical Maze
    { x: 30, y: 3, w: 1, h: 1, toX: 10, toY: 4, silent: true } as any, // Portal A -> Final Gauntlet shortcut
    { x: 38, y: 3, w: 1, h: 1, toX: 32, toY: 22, silent: true } as any, // Portal B -> Detour
    { x: 46, y: 3, w: 1, h: 1, toX: 4, toY: 13, silent: true } as any // Portal C -> Spawn detour
  ],
  fakePortals: [
    { x: 62, y: 7 },
    { x: 12, y: 22 },
    { x: 30, y: 3 },
    { x: 38, y: 3 },
    { x: 46, y: 3 }
  ],
  portalMoves: [
    { x: 12, y: 4 },
    { x: 2, y: 4 }
  ],
  checkpoints: [
    { x: 80, y: 22 }
  ],
  hazards: [
    // Section 1: Upper route spikes
    { kind: 'spike', x: 19, y: 9.4, w: 1, h: 0.6, killInset: 4 },

    // Section 1: Upper route laser
    { kind: 'laser', x: 20, y: 7, w: 8, h: 0.5, onTime: 1.5, offTime: 1.5 },

    // Section 3: Left route speed laser
    { kind: 'laser', x: 40, y: 3, w: 4, h: 0.5, onTime: 1, offTime: 1 },

    // Section 3: Right route wall spikes
    { kind: 'spike', x: 54, y: 8.4, w: 1, h: 0.6, killInset: 4 },

    // Section 4: Start room rearranged spikes (only active when worldChanged === true)
    { kind: 'spike', x: 8, y: 13.4, w: 2, h: 0.6, killInset: 4, worldTriggered: true } as any,

    // Section 6: Corridor hidden emerging spikes
    { kind: 'spike', x: 92, y: 4.4, w: 1, h: 0.6, hiddenUntilNear: true },
    { kind: 'spike', x: 98, y: 4.4, w: 1, h: 0.6, hiddenUntilNear: true },
    { kind: 'spike', x: 104, y: 4.4, w: 1, h: 0.6, hiddenUntilNear: true },

    // Section 6: Sloped vertical rolling blade
    { kind: 'blade', x: 112, y: -2, w: 1.5, h: 1.5, rotate: true, axis: 'y', range: 10, speed: 120 },

    // Section 6: Center platform harmless decoy spikes
    { kind: 'spike', x: 115, y: 9.4, w: 1, h: 0.6, harmless: true },

    // Section 7: Giant chasing & growing rolling blade
    { kind: 'blade', x: 128, y: 3.8, w: 1.2, h: 1.2, rotate: true, chasing: true, growing: true, chaseDelay: 60, speed: 120 } as any,

    // Section 10: Final gauntlet laser
    { kind: 'laser', x: 10, y: 4, w: 8, h: 0.5, onTime: 1.5, offTime: 1.5 }
  ]
};
