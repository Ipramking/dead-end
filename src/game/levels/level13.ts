// ─────────────────────────────────────────────────────────────
// LEVEL 13 — "Don't Stop Moving" (World 1, closing/collapsing terrain)
// Handcrafted to teach the closing environment and squish mechanics:
//   • SECTION 1: Spawn chamber with a comfortable opening jump
//   • SECTION 2: Retracting platforms C1, C2, C3 that permanently disappear behind you
//   • SECTION 3: Climbing collapsing staircase steps S1, S2, S3
//   • SECTION 4: Vertical shaft with a heavy vertical falling blade at x=71
//   • SECTION 5: Horizontally sliding floor segment at y=13.5 with hidden spikes
//   • SECTION 6: Jump denial platform at x=104, forcing controlled fall down to y=21
//   • SECTION 7: Pit landing on harmless fake spikes, followed by leftward climb (L1, L2, L3)
//   • SECTION 8: Switch at (79, 11) that triggers closing wall mover at x=64 to slide right
//   • SECTION 9: Portal network teleporters warping the player to checkpoints or shortcuts
//   • SECTION 10: Fake safe room that spawns a trail-chasing and growing rolling spike
//   • SECTION 11: Vertical climb V1, V2 to the exit portal
//   • SECTION 12: Skittish exit portal that flees twice when approached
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

// ── 2. SECTION 1 — Starting Room & Opening (x = 0 to 23) ──
solidRect(0, 15, 14, 15); // start spawn floor (stands on y=13)
solidRect(18, 23, 14, 15); // stable platform 1 (stands on y=13)

set(4, 13, 'P'); // Player spawn point

// ── 3. SECTION 2 & 3 — Retracting Platforms & Staircase (x = 24 to 45) ──
solidRect(32, 35, 12, 12); // Plat C2 stable base (stands on y=11)
solidRect(38, 41, 10, 10); // Plat C3 stable base (stands on y=9)
solidRect(60, 65, 4, 15); // stable rest platform S4 (stands on y=3)

// ── 4. SECTION 4 — Vertical Shaft (x = 66 to 75) ──
solidRect(68, 70, 6, 6); // side ledge platform (stands on y=5)
solidRect(74, 75, 4, 15); // shaft right boundary wall

// ── 5. SECTION 5 ── Moving Floor & Spikes (x = 76 to 99) ──
solidRect(76, 95, 14, 15); // moving floor base (stands on y=13)

// ── 6. SECTION 6 & 7 ── Jump Denial, Fall & Fake Spikes (x = 98 to 125) ──
solidRect(98, 102, 22, 23); // lower chamber landing (stands on y=21)
solidRect(85, 96, 21, 22); // fake spikes bed base (stands on y=20)
solidRect(78, 81, 19, 19); // climb ledge L1 (stands on y=18)
solidRect(72, 75, 16, 16); // climb ledge L2 (stands on y=15)
solidRect(78, 81, 13, 13); // climb ledge L3 with switch (stands on y=12)

set(79, 11, 'T'); // Switch to slide closing wall

// ── 7. SECTION 8 — Closing Wall Mover (x = 64) ──
solidRect(64, 65, 24, 25); // wall base floor support (stands on y=23)

// ── 8. SECTION 9 & 10 — Portal Network & Fake Safe Room (x = 20 to 59 upper) ──
solidRect(20, 59, 5, 6); // fake safe room upper floor (stands on y=4)
solidRect(51, 53, 2, 3); // fake escape ledge (stands on y=1)

// ── 9. SECTION 11 & 12 — Final Vertical Climb & Exit Portal ──
solidRect(3, 10, 4, 5); // stable climb platform V2 (stands on y=3, extended under the exit)

set(4, 3, 'E'); // Exit Portal (real, will flee) — on the V2 platform, clear of the ceiling

export const LEVEL_13: LevelData = {
  id: 13,
  name: "Don't Stop Moving",
  world: 1,
  grid: grid.map((row) => row.join('')),
  dynamics: [
    // Section 2: Retracting platforms C1, C2, C3 (permanent collapse)
    { type: 'falling', x: 26, y: 14, w: 3, h: 0.5, breakDelay: 0.5, respawn: 9999 },
    { type: 'falling', x: 32, y: 12, w: 4, h: 0.5, breakDelay: 0.5, respawn: 9999 },
    { type: 'falling', x: 38, y: 10, w: 4, h: 0.5, breakDelay: 0.5, respawn: 9999 },

    // Section 3: Collapsing staircase steps S1, S2, S3
    { type: 'falling', x: 46, y: 8, w: 3, h: 0.5, breakDelay: 0.4 },
    { type: 'falling', x: 51, y: 6, w: 3, h: 0.5, breakDelay: 0.4 },
    { type: 'falling', x: 56, y: 4, w: 3, h: 0.5, breakDelay: 0.4 },

    // Section 5: Horizontally sliding moving floor
    { type: 'mover', x: 76, y: 13.5, w: 19, h: 0.5, axis: 'x', range: 5, speed: 85 },

    // Section 6: Jump denial platform (slides away when player jumps)
    { type: 'mover', x: 104, y: 13.5, w: 3, h: 0.5, axis: 'x', range: -5, speed: 110, startWhen: 'jump' as any },

    // Section 6: Staggered falling platform inside controlled fall shaft
    { type: 'falling', x: 97, y: 17, w: 3, h: 0.5, breakDelay: 0.5 },

    // Section 8: Closing wall mover (solid block that slides right when Switch is active)
    { type: 'mover', x: 64, y: 10, w: 2, h: 14, axis: 'x', range: 10, speed: 45, channel: 'wall_slide', openWhen: true },

    // Section 9: Fake escape mover (pushes down when ridden)
    { type: 'mover', x: 51, y: 1.5, w: 3, h: 0.5, axis: 'y', range: 3, speed: 120, startWhen: 'ridden' },

    // Section 11: Final climb collapsing step V1
    { type: 'falling', x: 14, y: 7, w: 3, h: 0.5, breakDelay: 0.5 }
  ],
  switches: [
    { x: 79, y: 11, channel: 'wall_slide', mode: 'toggle' }
  ],
  teleporters: [
    // Portal Network teleporters (silent)
    { x: 24, y: 12, w: 1, h: 1, toX: 84, toY: 13, silent: true } as any,
    { x: 88, y: 12, w: 1, h: 1, toX: 24, toY: 6, silent: true } as any
  ],
  fakePortals: [
    { x: 24, y: 12 },
    { x: 88, y: 12 }
  ],
  portalMoves: [
    { x: 8, y: 3 },
    { x: 6, y: 3 }
  ],
  checkpoints: [
    { x: 84, y: 13 }
  ],
  hazards: [
    // Section 1 opening spikes
    { kind: 'spike', x: 16, y: 13.4, w: 1, h: 0.6, killInset: 4 },

    // Section 4 heavy vertical falling blade
    { kind: 'blade', x: 71, y: -2, w: 2, h: 2, rotate: true, axis: 'y', range: 12, speed: 130 },

    // Section 5 hidden spikes on moving floor
    { kind: 'spike', x: 84, y: 13.4, w: 2, h: 0.6, hiddenUntilNear: true },

    // Section 7 harmless fake spikes bed
    { kind: 'spike', x: 86, y: 20.4, w: 8, h: 0.6, harmless: true },

    // Section 10 chasing & growing rolling spikes following player trail
    { kind: 'blade', x: 45, y: 3.8, w: 1.2, h: 1.2, rotate: true, chasing: true, growing: true, chaseDelay: 60, speed: 120 } as any
  ]
};
