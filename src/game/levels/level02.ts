// ─────────────────────────────────────────────────────────────
// LEVEL 02 — "Upside Down" (World 1, gravity-flip introduction)
// A clean, provably-beatable flip corridor. You run along the FLOOR, and a
// gravity pad flips you up onto the CEILING to clear a bed of floor-spikes;
// another pad drops you back to the floor to clear ceiling-spikes. Four flips,
// alternating, to the portal.
//
// Why this shape: the mechanic is a single vector flip (gravity.y *= -1), so
// the only thing that can go wrong is (a) a hazard on the surface you're forced
// onto, (b) an obstructed flip channel, or (c) a missing surface. This layout
// removes all three by construction:
//   • every flip pad sits on the surface you're on, BEFORE its hazard zone
//   • the corridor between floor and ceiling is always open (clear flip channel)
//   • floor + ceiling are continuous, so you always land on solid footing
// Spikes kill on any overlap, so ceiling spikes genuinely threaten an upside-
// down player. Traced surface-by-surface from spawn to portal.
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../../core/types';

const COLS = 80;
const ROWS = 20;

const grid: string[][] = Array.from({ length: ROWS }, () => Array<string>(COLS).fill('.'));
const set = (x: number, y: number, ch: string) => {
  if (y >= 0 && y < ROWS && x >= 0 && x < COLS) grid[y][x] = ch;
};
const solidRect = (x0: number, x1: number, y0: number, y1: number) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, '#');
};
const spikeRow = (x0: number, x1: number, y: number) => {
  for (let x = x0; x <= x1; x++) set(x, y, '^');
};

// ── Boundaries + the two surfaces ──
solidRect(0, 0, 0, ROWS - 1);       // left wall
solidRect(COLS - 1, COLS - 1, 0, ROWS - 1); // right wall
solidRect(1, COLS - 2, 2, 3);       // CEILING (walk its underside when flipped), stand-row 4
solidRect(1, COLS - 2, 15, 16);     // FLOOR, stand-row 14

// ── Spawn (on the floor) ──
set(3, 14, 'P');

// ── The flip route (gravity starts DOWN → floor) ──
// Pad 1 (floor): flip UP before the first floor-spikes.
set(11, 14, 'G');
spikeRow(15, 24, 14);   // FLOOR spikes — you must be on the ceiling here

// Pad 2 (ceiling): flip DOWN before the first ceiling-spikes.
set(28, 4, 'G');
spikeRow(30, 39, 4);    // CEILING spikes — you must be on the floor here

// Pad 3 (floor): flip UP before the second floor-spikes.
set(43, 14, 'G');
spikeRow(45, 54, 14);   // FLOOR spikes — ceiling again

// Pad 4 (ceiling): flip DOWN before the second ceiling-spikes.
set(58, 4, 'G');
spikeRow(60, 68, 4);    // CEILING spikes — floor again

// ── The portal (on the floor, past the last hazard) ──
set(74, 14, 'E');

export const LEVEL_02: LevelData = {
  id: 2,
  name: 'Upside Down',
  world: 1,
  grid: grid.map((row) => row.join('')),
  // One fair checkpoint on the floor at the midpoint, so a late death doesn't
  // replay the whole run. (Respawning now also resets gravity to normal.)
  checkpoints: [{ x: 42, y: 14 }],
};
