// ─────────────────────────────────────────────────────────────
// LEVEL 05 — "Liars" (World 1, deceptive-hazard showcase)
// Teaches that spikes don't mean one thing (design §5, §7):
//   • a bed of FAKE spikes you must walk through (jumping isn't needed)
//   • a REAL spike right after (so you can't just relax)
//   • a SAFE-TO-LAND spike you MUST land on to cross a pit
//   • a HIDDEN spike that only appears as you approach
// Every death here teaches the next attempt.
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

// Floor with one pit (cols 25–28) crossed by a single safe-to-land spike.
solidRect(0, 24, 15, 16);
solidRect(29, 47, 15, 16);

set(2, 14, 'P');
set(45, 14, 'E');

const spike = (x: number, extra: Record<string, unknown> = {}) =>
  ({ kind: 'spike' as const, x, y: 14, w: 1, h: 1, killInset: 5, ...extra });

export const LEVEL_05: LevelData = {
  id: 5,
  name: 'Liars',
  world: 1,
  grid: grid.map((row) => row.join('')),
  hazards: [
    // A bed of fakes — walk right through them.
    spike(10, { harmless: true }),
    spike(11, { harmless: true }),
    spike(12, { harmless: true }),
    spike(13, { harmless: true }),
    // ...but this one is real. Don't get comfortable.
    spike(20),
    // The only way over the pit: land ON this one.
    spike(26, { landable: true }),
    // Appears as you get close — react.
    spike(35, { hiddenUntilNear: true }),
  ],
};
