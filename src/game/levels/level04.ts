// ─────────────────────────────────────────────────────────────
// LEVEL 04 — "Locked" (World 1, switches / doors / teleporters)
// A tall gate blocks the way; step the switch to open it. Past the
// gate, a chasm — but a teleporter pad whisks you across it.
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

// Floor with one chasm (cols 28–33) crossed by the teleporter.
solidRect(0, 27, 15, 16);
solidRect(34, 47, 15, 16);

set(2, 14, 'P');
set(45, 14, 'E');

export const LEVEL_04: LevelData = {
  id: 4,
  name: 'Locked',
  world: 1,
  grid: grid.map((row) => row.join('')),
  dynamics: [
    // A tall gate, too high to jump — opens when the 'gate' channel is on.
    { type: 'door', x: 20, y: 10, w: 1, h: 6, channel: 'gate', openWhen: true },
  ],
  switches: [
    // Step here to open the gate.
    { x: 10, y: 14, channel: 'gate', mode: 'toggle' },
  ],
  teleporters: [
    // Warp across the chasm.
    { x: 26, y: 14, w: 1, h: 1, toX: 35, toY: 14 },
  ],
};
