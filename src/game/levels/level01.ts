// ─────────────────────────────────────────────────────────────
// LEVEL 01 — "First Steps" (World 1: The Quiet Garden)
// A gentle, fully-fair introduction: run, a pit to jump, two spikes
// to clear, another pit, then a step up to the portal. Built with a
// tiny grid builder so the layout is exact and easy to tweak.
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../../core/types';

const COLS = 44;
const ROWS = 17;

const grid: string[][] = Array.from({ length: ROWS }, () => Array<string>(COLS).fill('.'));
const set = (x: number, y: number, ch: string) => {
  if (y >= 0 && y < ROWS && x >= 0 && x < COLS) grid[y][x] = ch;
};
const solidRect = (x0: number, x1: number, y0: number, y1: number) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, '#');
};

// Ground segments (top surface at row 15). Gaps between them are pits.
solidRect(0, 9, 15, 16); //  start
solidRect(13, 22, 15, 16); // mid platform (pit at cols 10–12)
solidRect(26, 33, 15, 16); // third platform (pit at cols 23–25)
solidRect(37, 43, 15, 16); // final platform (pit at cols 34–36)

// Two spikes to clear on the mid platform.
set(16, 14, '^');
set(17, 14, '^');

// A step-up block on the final platform, with the portal on top.
solidRect(40, 43, 13, 14);

// Spawn and exit.
set(2, 14, 'P');
set(41, 12, 'E');

export const LEVEL_01: LevelData = {
  id: 1,
  name: 'First Steps',
  world: 1,
  grid: grid.map((row) => row.join('')),
};
