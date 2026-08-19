// ─────────────────────────────────────────────────────────────
// LEVEL 05 — "Liars" (World 1) — the first serious lesson in deception.
// It looks like ordinary platforming, then quietly betrays every assumption:
// a spike that's safe beside one that kills, a floor that collapses (into
// progress), a bridge that vanishes (onto a catch below), stairs that erase
// behind you, and an exit that yanks you somewhere else. Nothing is unfair —
// every lie leaves you alive with information for next time. No dialogue; the
// terrain is the personality.
//
// One interconnected structure across five vertical bands. You go RIGHT and
// DOWN through the lies, climb back UP the right side, loop across the top to
// a FAKE exit that teleports you to a final gauntlet on the left, then the
// REAL portal.
//   TOP stand5 · MID stand12 · LOWER stand19 · CHAMBER stand25 · BOTTOM stand30
// Verified beatable end-to-end with a headless physics sim.
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../../core/types';
import type { HazardSpec } from '../hazards';
import type { DynamicSpec, TeleporterSpec } from '../dynamics';

const COLS = 100;
const ROWS = 36;

const grid: string[][] = Array.from({ length: ROWS }, () => Array<string>(COLS).fill('.'));
const set = (x: number, y: number, ch: string) => {
  if (y >= 0 && y < ROWS && x >= 0 && x < COLS) grid[y][x] = ch;
};
const solidRect = (x0: number, x1: number, y0: number, y1: number) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, '#');
};

const hazards: HazardSpec[] = [];
const dynamics: DynamicSpec[] = [];
const teleporters: TeleporterSpec[] = [];
const fakePortals: Array<{ x: number; y: number }> = [];
const spike = (x: number, y: number, extra: Partial<HazardSpec> = {}) =>
  hazards.push({ kind: 'spike', x, y, w: 1, h: 1, killInset: 5, ...extra });

// ── Boundaries ──
solidRect(0, 0, 0, ROWS - 1);
solidRect(COLS - 1, COLS - 1, 0, ROWS - 1);
solidRect(0, COLS - 1, 0, 0);

// ── S1 START (TOP, stand 5): honest platforming — build trust ──
solidRect(1, 13, 6, 7);
set(3, 5, 'P');
solidRect(17, 32, 6, 7);        // jump the gap x14–16

// ── S2 LIAR #1: a harmless spike bed, then a real one (same picture) ──
spike(20, 5, { harmless: true });
spike(21, 5, { harmless: true });
spike(22, 5, { harmless: true });
spike(26, 5);                   // REAL — hop this one

// ── S3 DESCENT to MID: walk off the edge, land safe ──
solidRect(28, 44, 13, 14);      // MID floor catches the drop from floor 2

// ── S4 LIAR #2: a normal floor that COLLAPSES → drops you into the lower route ──
set(36, 13, '.'); set(37, 13, '.'); set(38, 13, '.');
dynamics.push({ type: 'falling', x: 36, y: 13, w: 3, h: 1, breakDelay: 0.5, respawn: 3 });
solidRect(39, 44, 13, 14);      // MID resumes (crossers drop to LOWER at x44 anyway)

// ── S5 LOWER ROUTE (stand 19): falling WAS the way forward — head right ──
// One wide floor so the drop from MID lands safe wherever momentum carries you.
solidRect(28, 58, 20, 21);      // catches the collapse (x36–38) and the x44 drop

// ── S6 HIDDEN ROUTE: obvious way dead-ends; drop THROUGH a subtle gap ──
solidRect(59, 59, 14, 21);      // dead-end wall (the obvious right route stops)
set(54, 20, '.'); set(55, 20, '.'); // the hidden opening in the LOWER floor
set(54, 21, '.'); set(55, 21, '.');

// ── S7 CHAMBER (stand 25) + LIAR #3: a bridge that VANISHES → catch below ──
solidRect(50, 64, 26, 27);      // wide chamber catches the hidden drop (x54–55)
// ── S8 LIAR #4 turns REAL: a spike here looks like the harmless bed — it bites ──
spike(60, 25);                  // REAL — hop it (you have a run-up across the chamber)
dynamics.push({ type: 'fake', x: 65, y: 26, w: 3, h: 0.5 }); // the lying "bridge" over the gap x65–69
solidRect(55, 80, 31, 32);      // BOTTOM floor catches the fall from the fake bridge

// ── S9 + S10 VERTICAL CLIMB + DISAPPEARING STAIRCASE (erases behind you) ──
solidRect(74, 77, 29, 29);      // C1 stand 28 (from BOTTOM stand30, up 2)
solidRect(70, 73, 27, 27);      // C2 stand 26
solidRect(74, 77, 25, 25);      // C3 stand 24
solidRect(70, 73, 23, 23);      // C4 stand 22
solidRect(74, 77, 21, 21);      // C5 stand 20
solidRect(70, 73, 19, 19);      // C6 stand 18
solidRect(74, 77, 17, 17);      // C7 stand 16
solidRect(70, 73, 15, 15);      // C8 stand 14
// Disappearing staircase — the LOWER two steps erase behind you (with generous
// time), but the TOP two are SOLID so the final approach to the exit is untimed
// and always climbable (you can no longer get dropped right below the portal):
dynamics.push({ type: 'falling', x: 74, y: 13, w: 4, h: 1, breakDelay: 1.6, respawn: 1.4 }); // stand 12 (disappears behind you)
dynamics.push({ type: 'falling', x: 70, y: 11, w: 4, h: 1, breakDelay: 1.6, respawn: 1.4 }); // stand 10 (disappears behind you)
solidRect(74, 77, 9, 9);  // stand 8  — SOLID
solidRect(70, 73, 7, 7);  // stand 6  — SOLID (last hop to the landing is safe)
// TOP landing to the RIGHT of the climb, reached up-right from fall-step 4
// (x70–73) — so you land on its edge, never trapped under it.
solidRect(74, 80, 5, 6);        // TOP landing (stand 4)

// ── S12 FAKE EXIT (a convincing portal that teleports you to the final chamber) ──
fakePortals.push({ x: 78, y: 4 });                           // looks exactly like the exit…
teleporters.push({ x: 78, y: 4, w: 1, h: 1, toX: 85, toY: 30 }); // …but yanks you to the isolated final chamber

// ── S13 FINAL GAUNTLET — an isolated bottom-right chamber (only the eject
// reaches it; a full-height wall keeps you from jumping across from BOTTOM). ──
solidRect(81, 81, 0, ROWS - 1); // isolating wall
solidRect(82, 98, 31, 32);      // final chamber floor (stand 30)
spike(88, 30, { harmless: true });  // harmless again — do you trust it now?
spike(91, 30);                      // real — hop it
set(95, 30, 'E');                   // THE REAL PORTAL — plain footing, no more lies

export const LEVEL_05: LevelData = {
  id: 5,
  name: 'Liars',
  world: 1,
  grid: grid.map((row) => row.join('')),
  hazards,
  dynamics,
  teleporters,
  fakePortals,
  checkpoints: [
    { x: 52, y: 25 }, // chamber
    { x: 74, y: 4 },  // top-right landing, before the fake exit
  ],
};
