// ─────────────────────────────────────────────────────────────
// LEVEL 12 — "Not Where You Left It" (World 1, moving terrain)
// Handcrafted to teach the moving terrain & deception vocabulary:
//   • SECTION 1: Spawn chamber with a comfortable starting jump
//   • SECTION 2: Mover 1 slides horizontally when jumping; Mover 2 slides vertically on approach
//   • SECTION 3: Waiting trap platform that slides away if stood on too long, over a spike pit
//   • SECTION 4: Harmless decoy spikes followed by hidden spikes that emerge when walked over
//   • SECTION 5: Moving floor segment carrying player horizontally back and forth
//   • SECTION 6: Jump betrayal platform sliding away over a lower recovery path
//   • SECTION 7: Multidirectional vertical maze of sliding platforms
//   • SECTION 8: Fixed and moving rolling spikes ping-ponging in a tight horizontal corridor
//   • SECTION 9: Chasing and growing rolling spike following player's exact trail 1s behind
//   • SECTION 10: Portal network teleporters relocating player between upper/lower layers
//   • SECTION 11: Timed horizontal laser beams aligned with moving platforms
//   • SECTION 12: Moving exit portal that flees twice when approached before settling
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

// ── 3. SECTION 2 & 3 — Moving Landings & Waiting Trap (x = 24 to 53) ──
solidRect(24, 32, 17, 18); // recovery floor under movers (stands on y=16)
solidRect(37, 49, 17, 18); // spike pit below waiting trap (stands on y=16)
solidRect(48, 51, 14, 15); // landing platform after waiting trap (stands on y=13)

// ── 4. SECTION 4 & 5 — Spikes & Moving Ground (x = 54 to 89) ──
solidRect(54, 57, 14, 15); // Plat 4 with harmless spikes (stands on y=13)
solidRect(62, 65, 14, 15); // Plat 5 with hidden spikes (stands on y=13)

// ── 5. SECTION 6 & 7 — Jump Betrayal & Switchback Climb (x = 90 to 125) ──
solidRect(85, 99, 17, 18); // recovery floor under jump betrayal (stands on y=16)
solidRect(121, 125, 5, 15); // vertical climb landing structure (stands on y=4)
// Solid switchback up to the rolling-spike corridor (up 3 each). This replaces
// the original vertical mover-maze, whose only route to the exit was impossible
// (riding elevators up from a floor 7+ tiles below). The corridor's blades and
// lasers remain the real challenge; this just gives a fair, climbable spine.
solidRect(101, 104, 14, 14); // climb step 1 (stands on y=13)
solidRect(106, 109, 11, 11); // climb step 2 (stands on y=10)
solidRect(111, 114, 8, 8);   // climb step 3 (stands on y=7)

// ── 6. SECTION 8, 9 & 10 — Rolling Spike Corridor & Network (x = 30 to 125 upper) ──
solidRect(30, 125, 5, 6); // upper corridor floor (stands on y=4)
// Gap above climb step 3 so you can rise onto the corridor (else its solid
// underside blocks the jump); you land on the left segment beside it.
set(111, 5, '.'); set(112, 5, '.'); set(113, 5, '.'); set(114, 5, '.'); set(115, 5, '.');
set(111, 6, '.'); set(112, 6, '.'); set(113, 6, '.'); set(114, 6, '.'); set(115, 6, '.');
solidRect(51, 53, 2, 3); // fake escape platform (stands on y=1)

// ── 7. SECTION 11 & 12 — Lasers & Exit Portal (x = 2 to 29 top) ──
solidRect(2, 29, 5, 6); // laser room floor (stands on y=4)

set(4, 4, 'E'); // Exit Portal (real portal, will flee) — on the laser-room floor

export const LEVEL_12: LevelData = {
  id: 12,
  name: "Not Where You Left It",
  world: 1,
  grid: grid.map((row) => row.join('')),
  dynamics: [
    // Section 2: Jump-triggered horizontal sliding platform
    { type: 'mover', x: 26, y: 13.5, w: 3, h: 0.5, axis: 'x', range: 5, speed: 120, startWhen: 'jump' as any },

    // Section 2: Approach-triggered vertical sliding platform
    { type: 'mover', x: 32, y: 13.5, w: 3, h: 0.5, axis: 'y', range: -4, speed: 90, startWhen: 'proximity' as any },

    // Section 3: Waiting trap platform (starts after 0.8s on contact)
    { type: 'mover', x: 38, y: 13.5, w: 5, h: 0.5, axis: 'x', range: 6, speed: 100, startWhen: 'ridden' },

    // Section 5: Moving ground segment carrying player horizontally
    { type: 'mover', x: 69, y: 13.5, w: 14, h: 0.5, axis: 'x', range: 6, speed: 80 },

    // Section 6: Jump-triggered horizontal sliding platform over gap
    { type: 'mover', x: 92, y: 13.5, w: 3, h: 0.5, axis: 'x', range: -5, speed: 100, startWhen: 'jump' as any },

    // (The original Section-7 vertical mover-maze was removed — its only route to
    //  the exit was impossible. A solid switchback climb replaces it; the corridor
    //  blades/lasers remain the challenge.)

    // Section 9: Fake escape mover (pushes down when ridden)
    { type: 'mover', x: 51, y: 1.5, w: 3, h: 0.5, axis: 'y', range: 3, speed: 120, startWhen: 'ridden' },

    // Section 11: Moving platform under laser
    { type: 'mover', x: 10, y: 4.5, w: 3, h: 0.5, axis: 'x', range: 6, speed: 80 }
  ],
  switches: [],
  teleporters: [
    // Portal Network teleporters (silent)
    { x: 34, y: 3, w: 1, h: 1, toX: 84, toY: 12, silent: true } as any,
    { x: 88, y: 12, w: 1, h: 1, toX: 24, toY: 3, silent: true } as any
  ],
  fakePortals: [
    { x: 34, y: 3 },
    { x: 88, y: 12 }
  ],
  portalMoves: [
    { x: 12, y: 4 },
    { x: 2, y: 4 }
  ],
  checkpoints: [
    { x: 84, y: 12 }
  ],
  hazards: [
    // Section 3 spikes
    { kind: 'spike', x: 39, y: 16.4, w: 8, h: 0.6, killInset: 4 },

    // Section 4 harmless decoy spikes
    { kind: 'spike', x: 55, y: 13.4, w: 1, h: 0.6, harmless: true },

    // Section 4 hidden emerge spikes
    { kind: 'spike', x: 63, y: 13.4, w: 2, h: 0.6, hiddenUntilNear: true },

    // Section 8 fixed rolling spikes
    { kind: 'blade', x: 110, y: 3.8, w: 1.2, h: 1.2, rotate: true, axis: 'x', range: 6, speed: 120 },

    // Section 8 moving rolling spikes
    { kind: 'blade', x: 90, y: 3.8, w: 1.2, h: 1.2, rotate: true, axis: 'y', range: 3, speed: 100 },

    // Section 9 chasing & growing rolling spikes following player trail
    { kind: 'blade', x: 79, y: 3.8, w: 1.2, h: 1.2, rotate: true, chasing: true, growing: true, chaseDelay: 60, speed: 120 } as any,

    // Section 11 horizontal lasers timed grid
    { kind: 'laser', x: 10, y: 4, w: 8, h: 0.5, onTime: 1.5, offTime: 1.5 }
  ]
};
