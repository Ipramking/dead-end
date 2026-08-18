// ─────────────────────────────────────────────────────────────
// LEVEL 01 — "First Steps" (World 1: The Quiet Garden)
// A connected environment of simple rectangles — a boxed-in start, a
// descent, a bottom traverse, a rising staircase-shaft, a "falsely safe"
// corridor and a recovery climb to a REAL portal. Not a hallway; you loop
// down, across, and up through the space.
//
// Route (it changes direction repeatedly):
//   box → DOWN (drop through the floor) → DOWN/LEFT (to the bottom) → RIGHT
//   (across the bottom) → UP-RIGHT (the rising shaft) → RIGHT (the falsely
//   safe corridor) → DOWN (the floor gives way — recoverable) → UP-RIGHT
//   (climb out of the pit). Start is top-left, the portal is far top-right;
//   you never see it from spawn.
//
// Restraint (Level 1): exactly TWO deceptions — a fake stepping stone by the
// shaft, and a corridor that drops you into a pit — and BOTH are recoverable
// (you land on a floor and climb; you never die). No lethal hazards at all:
// deception > difficulty.
//
// Geometry: y increases downward; a "stand row" is the empty tile above a
// floor. Every climb is ≤2 up and ≤3 across; drops are ≤9. Ledges step up-and-
// across so none caps the one below and there are no dead "wells". Zones sit
// in separate columns so the shaft/prank can't be skipped. Verified end-to-end
// with a headless physics simulation of the whole route.
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../../core/types';
import { GridBuilder } from '../modules';

const COLS = 60;
const ROWS = 32;

const b = new GridBuilder(COLS, ROWS);
b.column(0, 2, 21);        // left world wall
b.column(57, 9, 13);       // right wall past the portal ledge

// ── SECTION A — THE BOXED-IN START (enclosed; find the way out) ──
// A small sealed room. Walking right meets a block you hop; the only opening
// is a hole in the floor — you leave by going DOWN, not across.
b.solidRect(1, 9, 2, 2);   // ceiling
b.column(1, 2, 9);         // left wall
b.column(9, 2, 9);         // right wall
b.solidRect(1, 9, 8, 9);   // floor, stand row 7
b.spawn(3, 7);
b.set(6, 7, '#');          // a low block — hop it (teaches the jump)
b.set(7, 8, '.'); b.set(7, 9, '.'); // the EXIT: a hole in the floor…
b.set(8, 8, '.'); b.set(8, 9, '.'); // …drop through it to descend

// ── SECTION B — THE DESCENT ─────────────────────────────────────
// Through the hole you land on a ledge, then drop off its left edge to the
// bottom of the world — the lowest, left-most point.
b.solidRect(3, 9, 13, 14); // B1 landing ledge, stand row 12

// ── SECTION C — THE BOTTOM (move RIGHT) ─────────────────────────
// A long floor. From the far left you cross RIGHT, hopping one block, to the
// foot of the shaft.
b.solidRect(1, 38, 20, 21); // bottom floor, stand row 19
b.set(15, 19, '#');         // a block to hop on the way across

// ── SECTION D + E — THE RISING SHAFT (climb UP-RIGHT) + ONE DECEPTION ──
// A staircase of ledges, each +2 up and +3 across, with clear air above each.
// A lone "step" floating by the stair is a LIE you fall through (back to the
// bottom: recover and re-climb). The real steps march up to the right.
b.platform(22, 18, 3);     // Sh1  stand 17  (up 2 from the bottom)
b.platform(25, 16, 3);     // Sh2  stand 15
b.dynamic({ type: 'fake', x: 30, y: 16, w: 1 }); // THE DECEPTION — a fake step (recoverable)
b.platform(28, 14, 3);     // Sh3  stand 13
b.platform(31, 12, 3);     // Sh4  stand 11
b.platform(34, 10, 3);     // Sh5  stand 9   → step right onto the corridor

// ── SECTION F — THE FALSELY-SAFE CORRIDOR (move RIGHT) + THE PRANK ──
// A clean walkway. You relax and keep going… and the floor runs out from
// under you: the last stretch is a trapdoor that drops you into the pit.
b.solidRect(37, 41, 10, 11); // corridor, stand row 9
b.dynamic({ type: 'falling', x: 42, y: 10, w: 3, breakDelay: 0.4, respawn: 2.5 }); // THE PRANK — trapdoor
b.checkpoint(38, 9);         // a fair checkpoint on the corridor, before the prank

// ── SECTION G — THE PIT + THE FINAL CLIMB (UP-RIGHT to the portal) ──
// You land safely in a wide pit, then a short staircase climbs UP-RIGHT — all
// in open air — to the real exit in the top-right corner.
b.solidRect(38, 52, 17, 18); // pit floor, stand row 16
b.platform(47, 15, 3);       // RC1  stand 14  (up 2 from the pit)
b.platform(50, 13, 3);       // RC2  stand 12

// ── THE PORTAL — a real dimensional exit, top-right corner ───────
b.solidRect(53, 56, 12, 13); // portal ledge, stand row 11 (nothing above it)
b.portal(54, 11);

export const LEVEL_01: LevelData = { ...b.toLevelData(1, 'First Steps'), signature: 'first-steps' };
