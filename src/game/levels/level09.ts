// ─────────────────────────────────────────────────────────────
// LEVEL 09 — "The Ground Isn't Where You Think" (World 1) — deceptive terrain.
// The floor keeps betraying you: a stretch that COLLAPSES, a bridge that was
// never there (FAKE), a platform that BLINKS out (VANISH), and MOVING platforms
// that ferry you across pits. Every drop lands on a catch band below or is a
// clean void death — nothing strands you, and the exit is nowhere near spawn.
//
// Start top-left, exit bottom-right. Multidirectional: RIGHT across the top →
// DOWN → LEFT across the middle → DOWN → RIGHT across the bottom.
// Verified beatable end-to-end with a headless physics sim.
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../../core/types';
import type { HazardSpec } from '../hazards';
import type { DynamicSpec } from '../dynamics';

const COLS = 92;
const ROWS = 30;

const grid: string[][] = Array.from({ length: ROWS }, () => Array<string>(COLS).fill('.'));
const set = (x: number, y: number, ch: string) => {
  if (y >= 0 && y < ROWS && x >= 0 && x < COLS) grid[y][x] = ch;
};
const solidRect = (x0: number, x1: number, y0: number, y1: number) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, '#');
};
const dynamics: DynamicSpec[] = [];
const hazards: HazardSpec[] = [];
const spike = (x: number, y: number, extra: Partial<HazardSpec> = {}) =>
  hazards.push({ kind: 'spike', x, y, w: 1, h: 0.6, killInset: 4, ...extra });

// ── Boundaries (no bottom — a fall off the world is a fair void death) ──
solidRect(0, 1, 0, ROWS - 1);
solidRect(COLS - 2, COLS - 1, 0, ROWS - 1);
solidRect(0, COLS - 1, 0, 1);

// ── S1 TOP (stand 5): a calm start… then the floor COLLAPSES under you ──
solidRect(2, 11, 6, 7);
set(4, 5, 'P');
spike(20, 5, { harmless: true });   // safe bait
dynamics.push({ type: 'falling', x: 12, y: 6, w: 4, h: 1, breakDelay: 0.4, respawn: 3 }); // COLLAPSING floor
solidRect(16, 24, 6, 7);

// ── S2 A MOVING platform ferries you across the pit (ride it right) ──
dynamics.push({ type: 'mover', x: 25, y: 6, w: 3, h: 0.5, axis: 'x', range: 5, speed: 75 });
solidRect(33, 44, 6, 7);            // landing after the mover
spike(38, 5, { hiddenUntilNear: true }); // hidden — hop it

// ── S3 A bridge that ISN'T THERE (fake) — jump the gap or fall to the middle ──
dynamics.push({ type: 'fake', x: 46, y: 6, w: 3, h: 0.5 });
solidRect(51, 62, 6, 7);            // the far shelf (5-tile jump) — or drop through the fake

// ── S4 DROP → MID (stand 13): move LEFT over a COLLAPSE and a VANISHING bridge ──
solidRect(36, 62, 14, 15);          // MID (right part) — catches the drop off TOP + the fake fall
dynamics.push({ type: 'falling', x: 32, y: 14, w: 4, h: 1, breakDelay: 0.5, respawn: 3 }); // COLLAPSING floor
solidRect(22, 31, 14, 15);
spike(40, 13);                      // a real spike on the MID shelf — hop it (heading left)
dynamics.push({ type: 'vanish', x: 18, y: 14, w: 3, h: 1, onTime: 1.6, offTime: 1.2, phase: 0 }); // BLINKING bridge
solidRect(8, 17, 14, 15);           // MID (left part) — drop off x8 to LOW

// ── S5 DROP → LOW (stand 21): ride one more MOVER to the exit ──
solidRect(2, 41, 22, 23);           // LOW (left part) — catches the drop off MID + every fall above
dynamics.push({ type: 'mover', x: 43, y: 22, w: 3, h: 0.5, axis: 'x', range: 5, speed: 60 }); // ferry over the pit
solidRect(51, 76, 22, 23);          // LOW (right part) — the exit shelf
set(66, 21, 'E');                   // THE REAL PORTAL — bottom-right, far from spawn

export const LEVEL_09: LevelData = {
  id: 9,
  name: "The Ground Isn't Where You Think",
  world: 1,
  grid: grid.map((row) => row.join('')),
  dynamics,
  hazards,
  checkpoints: [{ x: 36, y: 13 }], // on the MID band
};
