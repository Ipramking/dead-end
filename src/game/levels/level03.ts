// ─────────────────────────────────────────────────────────────
// LEVEL 03 — "Moving Parts" (World 1) — the terrain won't hold still.
// You cross on a moving platform, time a pair of blinking (vanishing)
// platforms, walk a floor that COLLAPSES, and ride one more mover to the
// exit. Every platform is actually reachable, and every fall is either onto a
// catch band below or into the void (a clean death → checkpoint) — no stuck
// pits, no ceiling-hugging platforms you can't land on.
//
// Start top-left, exit bottom-right. Multidirectional: RIGHT across the top →
// DOWN → LEFT across the middle → DOWN → RIGHT across the bottom.
// Verified beatable end-to-end with a headless physics sim.
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../../core/types';
import type { DynamicSpec } from '../dynamics';

const COLS = 84;
const ROWS = 28;

const grid: string[][] = Array.from({ length: ROWS }, () => Array<string>(COLS).fill('.'));
const set = (x: number, y: number, ch: string) => {
  if (y >= 0 && y < ROWS && x >= 0 && x < COLS) grid[y][x] = ch;
};
const solidRect = (x0: number, x1: number, y0: number, y1: number) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, '#');
};
const dynamics: DynamicSpec[] = [];

// ── Boundaries (no bottom — a fall off the world is a fair void death) ──
solidRect(0, 1, 0, ROWS - 1);
solidRect(COLS - 2, COLS - 1, 0, ROWS - 1);
solidRect(0, COLS - 1, 0, 1);

// ── S1 TOP (stand 5): honest run RIGHT ──
solidRect(2, 18, 6, 7);
set(4, 5, 'P');

// ── S2 A MOVING PLATFORM ferries you across the pit (ride it right) ──
dynamics.push({ type: 'mover', x: 19, y: 6, w: 3, h: 0.5, axis: 'x', range: 5, speed: 70 });
solidRect(27, 38, 6, 7);         // landing after the mover

// ── S3 BLINKING platforms — time the two vanishing steps ──
dynamics.push({ type: 'vanish', x: 40, y: 6, w: 3, h: 1, onTime: 2.0, offTime: 1.2, phase: 0 });
dynamics.push({ type: 'vanish', x: 44, y: 6, w: 3, h: 1, onTime: 2.0, offTime: 1.2, phase: 1.0 });
solidRect(48, 58, 6, 7);         // landing after the vanish steps

// ── S4 DROP → MID (stand 13): move LEFT across a COLLAPSING floor ──
solidRect(34, 58, 14, 15);       // MID (right part) — catches the drop off TOP at x58
dynamics.push({ type: 'falling', x: 30, y: 14, w: 4, h: 1, breakDelay: 0.5, respawn: 3 }); // COLLAPSING floor
solidRect(8, 29, 14, 15);        // MID (left part) — drop off x8 to LOW

// ── S5 DROP → LOW (stand 21): ride one more MOVER to the exit ──
solidRect(2, 40, 22, 23);        // LOW (left part) — catches the drop off MID at x8
dynamics.push({ type: 'mover', x: 42, y: 22, w: 3, h: 0.5, axis: 'x', range: 5, speed: 60 }); // ferry over the pit
solidRect(51, 66, 22, 23);       // LOW (right part) — the exit shelf
set(60, 21, 'E');                // THE REAL PORTAL — bottom-right, far from spawn

export const LEVEL_03: LevelData = {
  id: 3,
  name: 'Moving Parts',
  world: 1,
  grid: grid.map((row) => row.join('')),
  dynamics,
  checkpoints: [{ x: 34, y: 13 }], // on the MID band
};
