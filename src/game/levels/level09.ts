// ─────────────────────────────────────────────────────────────
// LEVEL 09 — "The Ground Isn't Where You Think" (World 1, deceptive-terrain)
// Handcrafted to teach the deceptive-terrain vocabulary:
//   • SECTION 1: Calm normal start to establish comfort
//   • SECTION 2: First false floor (falling platform drops to safety)
//   • SECTION 3: First large horizontal gap (intimidating but jumpable)
//   • SECTION 4: Fake impossible gap (forces dropping down a hidden shaft)
//   • SECTION 5: Controlled vertical falling shaft with staggered ledges
//   • SECTION 6: Safe-looking platform (Option B collapses, Option A is safe)
//   • SECTION 7: Moving platform crossing a gap
//   • SECTION 8: False easy section (runway ending with a vanish platform)
//   • SECTION 9: Branching routes (dangerous Route A is safe, clean Route B loops)
//   • SECTION 10 & 11: Leftward climb and backtrack through switch-activated door
//   • SECTION 12 & 13: Level 8 combination and walk-off cliff drop
//   • SECTION 14: False expectation (solid platform resembling crumble tiles)
//   • SECTION 15 & 16: Central set piece climbing climbs and final gauntlet
//   • SECTION 17: Obstacle wall climb before the final real exit portal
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

// ── 2. SECTION 1 — Calm Opening (x = 0 to 19) ──
solidRect(0, 19, 14, 15); // start spawn floor (stands on y=13)
solidRect(13, 16, 11, 11); // normal climbing platform (stands on y=10)
set(4, 13, 'P'); // Player spawn point

// ── 3. SECTION 2 & 3 — False Floor & Large Gap (x = 20 to 44) ──
solidRect(20, 27, 18, 19); // safety floor below (stands on y=17)
solidRect(29, 34, 11, 11); // upper ledge (stands on y=10)
solidRect(39, 44, 11, 11); // landing platform after large gap (stands on y=10)

// ── 4. SECTION 4 & 5 — Fake Impossible Gap & Shaft (x = 40 to 60) ──
solidRect(40, 42, 7, 7); // bait secondary route platforms (stands on y=6)
solidRect(44, 48, 16, 17); // shaft landing floor (stands on y=15)
solidRect(49, 51, 19, 19); // Shaft Platform A (Left) (stands on y=18)
solidRect(57, 59, 21, 21); // Shaft Platform B (Right) (stands on y=20)
solidRect(49, 51, 23, 23); // Shaft Platform C (Left) (stands on y=22)
solidRect(57, 59, 25, 25); // Shaft Platform D (Right) (stands on y=24)
solidRect(51, 60, 27, 29); // shaft bottom floor (stands on y=26)

// ── 5. SECTION 6 & 7 — Safe-Looking Platform & Moving Gap (x = 61 to 89) ──
solidRect(62, 63, 25, 25); // Option A (Small/Dangerous, stands on y=24)
solidRect(64, 75, 28, 29); // recovery route floor below (stands on y=27)
solidRect(84, 89, 26, 29); // platform after moving gap (stands on y=25)

// ── 6. SECTION 8 & 9 — False Easy Section & Two Routes (x = 90 to 120) ──
solidRect(90, 102, 26, 29); // easy runway platform (stands on y=25)
solidRect(98, 101, 28, 29); // recovery floor under vanish platform (stands on y=27)
solidRect(105, 111, 22, 22); // Route A (stands on y=21)
solidRect(103, 114, 26, 29); // Route B (stands on y=25)

// ── 7. SECTION 10 & 11 — Leftward Traversal & Backtrack (x = 80 to 119 upper) ──
solidRect(114, 116, 18, 18); // climb platform 1 (stands on y=17)
solidRect(110, 112, 14, 14); // climb platform 2 (stands on y=13)
solidRect(100, 109, 14, 15); // left platform (stands on y=13)
solidRect(90, 98, 14, 15); // left platform (stands on y=13)
solidRect(80, 88, 14, 15); // left platform with door (stands on y=13)
solidRect(84, 88, 18, 18); // backtrack destination below door (stands on y=17)
set(96, 24, 'T'); // Switch to open backtrack door

// ── 8. SECTION 12 & 13 — Level 8 Spike Combination & Walk Off (x = 60 to 79 upper) ──
solidRect(74, 78, 14, 15); // spike combo platform (stands on y=13)
solidRect(68, 73, 18, 19); // walk-off landing platform (stands on y=17)

// ── 9. SECTION 14, 15 & 16 — False Expectation & Central Set Piece (x = 10 to 59 upper) ──
solidRect(52, 56, 18, 18); // Platform solid decoy (stands on y=17)
solidRect(40, 42, 9, 9); // Ledge 1 (stands on y=8)
solidRect(32, 34, 6, 6); // Ledge 2 (stands on y=5)
solidRect(24, 26, 9, 9); // Ledge 3 (stands on y=8)
solidRect(16, 18, 6, 6); // Ledge 4 (stands on y=5)

// ── 10. SECTION 17 — Portal & Climb Obstacle (x = 0 to 14 upper) ──
solidRect(2, 14, 11, 12); // final portal room floor (stands on y=10)
solidRect(9, 10, 8, 10); // final climb obstacle wall (stands on y=7)

set(4, 10, 'E'); // Final Exit Portal (real portal)

export const LEVEL_09: LevelData = {
  id: 9,
  name: "The Ground Isn't Where You Think",
  world: 1,
  grid: grid.map((row) => row.join('')),
  dynamics: [
    // Section 2: First false floor collapsing platform
    { type: 'falling', x: 21, y: 14, w: 5, h: 0.5, breakDelay: 0.25, respawn: 3 },

    // Section 6: Option B Safe-looking collapsing platform
    { type: 'falling', x: 65, y: 25, w: 7, h: 0.5, breakDelay: 0.25, respawn: 3 },

    // Section 7: Moving platform crossing the gap
    { type: 'mover', x: 75, y: 26, w: 3, h: 0.5, axis: 'x', range: 6, speed: 80 },

    // Section 8: Runway ending vanish platform
    { type: 'vanish', x: 99, y: 26, w: 3, h: 0.5, onTime: 1.5, offTime: 1.5 },

    // Section 11: Backtrack door opened by switch at (96, 24)
    { type: 'door', x: 85, y: 12, w: 1, h: 2, channel: 'backtrack_door', openWhen: true },

    // Section 14: False expectation platform (looks collapsing but is solid)
    { type: 'falling', x: 52, y: 17, w: 5, h: 0.5, breakDelay: 9999 }
  ],
  switches: [
    { x: 96, y: 24, channel: 'backtrack_door', mode: 'toggle' }
  ],
  teleporters: [],
  checkpoints: [
    { x: 92, y: 24 } // Checkpoint at easy runway corridor
  ],
  hazards: [
    // Section 1: Standard baseline spikes
    { kind: 'spike', x: 9, y: 13, w: 1, h: 0.6, killInset: 4 },

    // Section 6: Option A dangerous surroundings
    { kind: 'spike', x: 61, y: 24, w: 1, h: 0.6, killInset: 4 },
    { kind: 'spike', x: 64, y: 24, w: 1, h: 0.6, killInset: 4 },

    // Section 9: Route A harmless spikes
    { kind: 'spike', x: 107, y: 21, w: 2, h: 0.6, harmless: true },

    // Section 9: Route B proximity hidden spikes
    { kind: 'spike', x: 110, y: 24, w: 3, h: 0.6, killInset: 4, hiddenUntilNear: true },

    // Section 12: Backtrack spike combinations
    { kind: 'spike', x: 82, y: 13, w: 2, h: 0.6, harmless: true },
    { kind: 'spike', x: 86, y: 13, w: 2, h: 0.6, killInset: 4 }
  ]
};
