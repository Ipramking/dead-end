// ─────────────────────────────────────────────────────────────
// LEVEL 06 — "Don't Look Away" (World 1) — the hidden-spike lesson.
// The platforms are honest; the SPIKES lie. You learn a vocabulary of them:
//   • HIDDEN — invisible until you're close (hop it)
//   • SAFE   — a harmless bed right next to a real one (trust it)
//   • CEILING— points down; only bites if you JUMP into it (walk under)
//   • LANDING— arms when you touch down on it (don't land there)
//   • BEHIND — arms after you pass (keep moving; don't backtrack)
// The route itself is fair, solid platforming. Start is top-left, the real
// exit is bottom-right — nowhere near spawn. Multidirectional: RIGHT across
// the top, DOWN, LEFT across the middle, DOWN, RIGHT across the bottom.
// Verified beatable end-to-end with a headless physics sim.
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../../core/types';
import type { HazardSpec } from '../hazards';

const COLS = 88;
const ROWS = 30;

const grid: string[][] = Array.from({ length: ROWS }, () => Array<string>(COLS).fill('.'));
const set = (x: number, y: number, ch: string) => {
  if (y >= 0 && y < ROWS && x >= 0 && x < COLS) grid[y][x] = ch;
};
const solidRect = (x0: number, x1: number, y0: number, y1: number) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, '#');
};

const hazards: HazardSpec[] = [];
const spike = (x: number, y: number, extra: Partial<HazardSpec> = {}) =>
  hazards.push({ kind: 'spike', x, y, w: 1, h: 0.6, killInset: 4, ...extra });

// ── Boundaries ──
solidRect(0, 0, 0, ROWS - 1);
solidRect(COLS - 1, COLS - 1, 0, ROWS - 1);
solidRect(0, COLS - 1, 0, 0);

// ── S1 TOP (stand 5): move RIGHT. Hidden spikes to hop, a safe bed to trust ──
solidRect(1, 42, 6, 7);
set(3, 5, 'P');
spike(10, 5, { hiddenUntilNear: true });  // HIDDEN — hop it
spike(14, 5, { harmless: true });          // SAFE — walk it
spike(20, 5, { hiddenUntilNear: true });   // HIDDEN
spike(28, 5, { hiddenUntilNear: true });   // HIDDEN
spike(33, 5, { harmless: true });          // SAFE
spike(38, 5, { hiddenUntilNear: true });   // HIDDEN

// ── S2 DROP → MID (stand 13): move LEFT, hopping hidden spikes ──
solidRect(6, 44, 14, 15);        // MID floor (catches the drop off TOP at x42)
spike(36, 13, { hiddenUntilNear: true });  // HIDDEN — hop (heading left)
spike(30, 13, { harmless: true });         // SAFE
spike(24, 13, { hiddenUntilNear: true });  // HIDDEN
spike(14, 13, { hiddenUntilNear: true });  // HIDDEN

// ── S3 DROP → LOW (stand 21): move RIGHT to the real exit. Landing + behind spikes ──
solidRect(1, 52, 22, 23);        // LOW floor (catches the drop off MID at x6)
spike(11, 21, { armAfterPass: true });     // BEHIND — arms once you pass; don't come back
spike(18, 21, { hiddenUntilNear: true });  // HIDDEN — hop
spike(26, 21, { trigger: 'land', triggerRange: 2 }); // LANDING — harmless to walk; bites if you JUMP onto it
spike(34, 21, { hiddenUntilNear: true });  // HIDDEN
spike(42, 21, { harmless: true });         // SAFE — one last bit of doubt

// ── THE REAL PORTAL — bottom-right, far from spawn, on plain footing ──
set(48, 21, 'E');

export const LEVEL_06: LevelData = {
  id: 6,
  name: "Don't Look Away",
  world: 1,
  grid: grid.map((row) => row.join('')),
  hazards,
  checkpoints: [{ x: 40, y: 13 }], // on the MID band, mid-run
};
