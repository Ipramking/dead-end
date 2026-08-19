// ─────────────────────────────────────────────────────────────
// LEVEL 07 — "The Floor Isn't There" (World 1) — the floor lies.
// Ordinary-looking platforms that FALL, VANISH, or were never solid at all.
// Every trick drops you onto a catch below (falling ≠ dying), so you learn to
// read the floor instead of trusting it. Start is top-left, the exit is
// bottom-right. Multidirectional: RIGHT across the top → a fake bridge drops
// you to the middle → LEFT across the middle (a collapsing floor, a vanishing
// bridge) → DOWN to the bottom → RIGHT to the real portal.
// Verified beatable end-to-end with a headless physics sim.
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../../core/types';
import type { DynamicSpec } from '../dynamics';

const COLS = 76;
const ROWS = 28;

const grid: string[][] = Array.from({ length: ROWS }, () => Array<string>(COLS).fill('.'));
const set = (x: number, y: number, ch: string) => {
  if (y >= 0 && y < ROWS && x >= 0 && x < COLS) grid[y][x] = ch;
};
const solidRect = (x0: number, x1: number, y0: number, y1: number) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, '#');
};
const dynamics: DynamicSpec[] = [];

// ── Boundaries ──
solidRect(0, 0, 0, ROWS - 1);
solidRect(COLS - 1, COLS - 1, 0, ROWS - 1);
solidRect(0, COLS - 1, 0, 0);

// ── S1 TOP (stand 5): honest run RIGHT… into a bridge that isn't there ──
solidRect(1, 40, 6, 7);
set(3, 5, 'P');
dynamics.push({ type: 'fake', x: 41, y: 6, w: 3, h: 0.5 }); // FAKE — looks like the path continues; drops you to MID

// ── S2 MID (stand 13): move LEFT across a collapsing floor and a vanishing bridge ──
solidRect(24, 44, 14, 15);       // MID (right part) — catches the fake drop (~x42)
dynamics.push({ type: 'falling', x: 20, y: 14, w: 4, h: 1, breakDelay: 0.5, respawn: 3 }); // COLLAPSING floor
solidRect(16, 19, 14, 15);       // solid between the tricks
dynamics.push({ type: 'vanish', x: 12, y: 14, w: 4, h: 1, onTime: 2.2, offTime: 1.2, phase: 0 }); // VANISHING bridge
solidRect(6, 11, 14, 15);        // MID (left part) — drop off x6 to LOW

// ── S3 LOW (stand 21): move RIGHT to the real exit (catches every fall above) ──
solidRect(1, 52, 22, 23);
set(48, 21, 'E');                // THE REAL PORTAL — bottom-right, far from spawn

export const LEVEL_07: LevelData = {
  id: 7,
  name: "The Floor Isn't There",
  world: 1,
  grid: grid.map((row) => row.join('')),
  dynamics,
  checkpoints: [{ x: 34, y: 13 }], // on the MID band
};
