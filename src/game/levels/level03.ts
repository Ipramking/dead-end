// ─────────────────────────────────────────────────────────────
// LEVEL 03 — "Moving Parts" (World 1, dynamic-terrain showcase)
// Introduces the deceptive-platform vocabulary, each in a fair way:
//   • a MOVER ferries you across the first gap
//   • a FAKE platform floats over safe ground (harmless lesson)
//   • two VANISHing platforms must be crossed on their rhythm
//   • three BREAKABLE platforms crumble a beat after you land — keep moving
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../../core/types';

const COLS = 48;
const ROWS = 17;

const grid: string[][] = Array.from({ length: ROWS }, () => Array<string>(COLS).fill('.'));
const set = (x: number, y: number, ch: string) => {
  if (y >= 0 && y < ROWS && x >= 0 && x < COLS) grid[y][x] = ch;
};
const solidRect = (x0: number, x1: number, y0: number, y1: number) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, '#');
};

// Safe floor segments (rows 15–16); the gaps between them are void pits.
solidRect(0, 7, 15, 16);   // start                (pit 8–15  → MOVER)
solidRect(16, 22, 15, 16); // landing + FAKE lesson (pit 23–29 → VANISH)
solidRect(30, 36, 15, 16); // landing               (pit 37–42 → BREAKABLE)
solidRect(43, 47, 15, 16); // finish

set(2, 14, 'P');
set(45, 14, 'E');

export const LEVEL_03: LevelData = {
  id: 3,
  name: 'Moving Parts',
  world: 1,
  grid: grid.map((row) => row.join('')),
  dynamics: [
    // Ferry across the first pit.
    { type: 'mover', x: 8, y: 13, w: 3, h: 0.5, axis: 'x', range: 5, speed: 80 },

    // A tempting extra ledge over safe ground — step on it and you drop
    // straight through onto the floor. Now you know fakes exist.
    { type: 'fake', x: 18, y: 12, w: 3, h: 0.5 },

    // Two blinking platforms over the second pit; cross on their rhythm.
    { type: 'vanish', x: 24, y: 13, w: 2, h: 0.5, onTime: 1.6, offTime: 1.0, phase: 0 },
    { type: 'vanish', x: 27, y: 13, w: 2, h: 0.5, onTime: 1.6, offTime: 1.0, phase: 1.2 },

    // Three crumbling platforms over the third pit — don't linger.
    { type: 'breakable', x: 37, y: 13, w: 2, h: 0.5, breakDelay: 0.4, respawn: 2.5 },
    { type: 'breakable', x: 39.5, y: 13, w: 2, h: 0.5, breakDelay: 0.4, respawn: 2.5 },
    { type: 'breakable', x: 42, y: 13, w: 2, h: 0.5, breakDelay: 0.4, respawn: 2.5 },
  ],
};
