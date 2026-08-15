// ─────────────────────────────────────────────────────────────
// LEVEL 02 — "Upside Down" (World 1, gravity-flip introduction)
// The floor ahead is a bed of spikes you cannot cross the normal way.
// Step the gravity pad → fall UP onto the ceiling → walk over the spikes
// → step the second pad → drop back to safe floor → portal. Fully fair:
// the pads are clearly marked and there is always a way through.
// A pressure plate near the start can trigger a question.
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

// Continuous floor (rows 15–16) and a ceiling slab (rows 0–1) over the middle.
solidRect(0, COLS - 1, 15, 16);
solidRect(6, 40, 0, 1);

// A long spike bed on the floor — impassable on foot.
for (let x = 15; x <= 29; x++) set(x, 14, '^');

// The first gravity pad, on the safe approach.
set(10, 14, 'G'); // step it → gravity flips → you fall up to the ceiling

// Second gravity pad hangs just under the ceiling, past the spikes.
set(34, 2, 'G'); // step it → gravity flips back → drop to safe floor

// Spawn and exit on the safe floor.
set(2, 14, 'P');
set(44, 14, 'E');

export const LEVEL_02: LevelData = {
  id: 2,
  name: 'Upside Down',
  world: 1,
  grid: grid.map((row) => row.join('')),
};
