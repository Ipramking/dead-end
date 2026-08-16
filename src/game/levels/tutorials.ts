// ─────────────────────────────────────────────────────────────
// TUTORIAL LEVELS 6–20  (the game teaches you before the composer)
// Each introduces ONE idea cleanly and fairly, in the game's visual
// language, before the psychological deception begins at level 30.
// Built with the same GridBuilder the composer uses, so the pieces are
// consistent. Levels 1–5 are their own files; 21+ are composed.
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../../core/types';
import { GridBuilder } from '../modules';

type Build = (b: GridBuilder) => void;
const L = (id: number, name: string, cols: number, fn: Build): LevelData => {
  const b = new GridBuilder(cols, 17);
  fn(b);
  return b.toLevelData(id, name);
};

const floor = (b: GridBuilder, x0: number, x1: number) => b.solidRect(x0, x1, 15, 16);

export const TUTORIALS: LevelData[] = [
  // 6 — Falling: step off a ledge, land safely, reach the exit.
  L(6, 'Falling', 22, (b) => {
    b.platform(1, 8, 4);
    b.spawn(2, 7);
    floor(b, 0, 21);
    b.portal(19, 14);
  }),

  // 7 — The First Spike: one spike to hop.
  L(7, 'The First Spike', 22, (b) => {
    floor(b, 0, 21);
    b.spawn(2, 14);
    b.spike(11, 14);
    b.portal(19, 14);
  }),

  // 8 — Two Spikes: a little rhythm.
  L(8, 'Two Spikes', 24, (b) => {
    floor(b, 0, 23);
    b.spawn(2, 14);
    b.spike(9, 14);
    b.spike(15, 14);
    b.portal(21, 14);
  }),

  // 9 — Narrow: small platforms with jumpable gaps.
  L(9, 'Narrow', 26, (b) => {
    b.spawn(2, 14);
    floor(b, 0, 4);
    b.platform(7, 15, 2);
    b.platform(11, 15, 2);
    b.platform(15, 15, 2);
    floor(b, 19, 25);
    b.portal(23, 14);
  }),

  // 10 — Up: climb a staircase to a high ledge.
  L(10, 'Up', 22, (b) => {
    floor(b, 0, 21);
    b.spawn(2, 14);
    b.stairs(6, 14, 6, 1, 16); // tops out at (11, 9)
    b.platform(12, 9, 4);      // ledge continues the top step
    b.portal(14, 8);
  }),

  // 11 — Down: drop down steps to the exit.
  L(11, 'Down', 22, (b) => {
    b.spawn(2, 3);
    b.platform(1, 4, 3);
    b.platform(6, 7, 3);
    b.platform(11, 10, 3);
    floor(b, 15, 21);
    b.portal(19, 14);
  }),

  // 12 — Back: the exit is behind you — go left.
  L(12, 'Back', 24, (b) => {
    floor(b, 0, 23);
    b.spawn(14, 14);
    b.column(20, 8, 14); // wall to the right blocks forward
    b.portal(3, 14);
  }),

  // 13 — The Moving Floor: ride a platform across the gap.
  L(13, 'The Moving Floor', 26, (b) => {
    floor(b, 0, 8);
    b.spawn(2, 14);
    b.dynamic({ type: 'mover', x: 9, y: 15, w: 3, h: 0.5, axis: 'x', range: 6, speed: 70 });
    floor(b, 18, 25);
    b.portal(23, 14);
  }),

  // 14 — Falling Floor: cross before it drops.
  L(14, 'Falling Floor', 26, (b) => {
    floor(b, 0, 8);
    b.spawn(2, 14);
    b.dynamic({ type: 'falling', x: 9, y: 15, w: 2, h: 0.5, breakDelay: 0.5, respawn: 2 });
    b.dynamic({ type: 'falling', x: 13, y: 15, w: 2, h: 0.5, breakDelay: 0.5, respawn: 2 });
    floor(b, 17, 25);
    b.portal(23, 14);
  }),

  // 15 — One-Way: jump UP through a platform, land on the ledge above.
  L(15, 'One-Way', 22, (b) => {
    floor(b, 0, 21);
    b.spawn(2, 14);
    b.platform(6, 12, 2); // a step up to reach the one-way
    b.dynamic({ type: 'oneway', x: 8, y: 9, w: 4, h: 0.5 }); // pass up through it
    b.platform(13, 9, 4); // the exit ledge
    b.portal(15, 8);
  }),

  // 16 — Blade: time a hop over a spinning blade.
  L(16, 'Blade', 24, (b) => {
    floor(b, 0, 23);
    b.spawn(2, 14);
    b.hazard({ kind: 'blade', x: 11, y: 13, w: 1.4, h: 1.4, rotate: true, speed: 200 });
    b.portal(21, 14);
  }),

  // 17 — The Gap: a proper jump.
  L(17, 'The Gap', 24, (b) => {
    floor(b, 0, 9);
    b.spawn(2, 14);
    floor(b, 13, 23);
    b.portal(21, 14);
  }),

  // 18 — Hidden Route: the top path dead-ends; drop through the gap to
  // the real floor below, where the exit waits.
  L(18, 'Hidden Route', 22, (b) => {
    b.spawn(2, 10);
    b.platform(0, 11, 8);   // upper start ledge
    b.platform(12, 11, 9);  // upper far ledge — a dead end (no exit up here)
    // gap between x=8 and x=12 up top: fall through it…
    floor(b, 0, 21);        // …to the real ground floor
    b.portal(19, 14);       // exit is down here
  }),

  // 19 — Return: forward is blocked; a lower path leads back to the exit.
  L(19, 'Return', 26, (b) => {
    b.spawn(2, 8);
    b.platform(0, 9, 8); // upper start ledge
    b.column(9, 3, 9); // wall — can't go right up here
    floor(b, 0, 25); // lower floor
    b.portal(3, 14); // exit is back on the lower-left
  }),

  // 20 — Almost: a short combination of what you've learned.
  L(20, 'Almost', 30, (b) => {
    floor(b, 0, 6);
    b.spawn(2, 14);
    b.spike(4, 14);
    b.dynamic({ type: 'mover', x: 7, y: 15, w: 3, h: 0.5, axis: 'x', range: 5, speed: 70 });
    floor(b, 15, 24);
    b.spike(17, 14);
    b.stairs(20, 14, 5, 1, 16); // tops out at (24, 10)
    b.platform(25, 10, 3);       // ledge continues from the top step
    b.portal(26, 9);
  }),

  // ── The deception primer (21–29): the tricks introduced gently and
  //    FAIRLY, one at a time, before they turn lethal from level 30. ──

  // 21 — Fake Floor: a platform that looks solid but isn't. Land on it and
  //   you drop straight through — but the ground catches you. Learn to test.
  L(21, 'Fake Floor', 24, (b) => {
    floor(b, 0, 23);
    b.spawn(2, 14);
    b.dynamic({ type: 'fake', x: 10, y: 12, w: 3, h: 0.5 }); // the bait
    b.platform(14, 12, 3); // the real footing
    b.platform(18, 12, 4);
    b.portal(20, 11);
  }),

  // 22 — Decoy Exit: two exits. One is a lie (it just mutters at you). The
  //   real one is further on. Not every open door is a way out.
  L(22, 'Decoy Exit', 24, (b) => {
    floor(b, 0, 23);
    b.spawn(2, 14);
    b.fakePortal(11, 14);
    b.portal(20, 14);
  }),

  // 23 — Blink: platforms that flicker in and out. Cross while they're here.
  L(23, 'Blink', 26, (b) => {
    floor(b, 0, 7);
    b.spawn(2, 14);
    b.dynamic({ type: 'vanish', x: 9, y: 13, w: 3, h: 0.5, onTime: 1.5, offTime: 1.0 });
    b.dynamic({ type: 'vanish', x: 13, y: 13, w: 3, h: 0.5, onTime: 1.5, offTime: 1.0, phase: 0.9 });
    floor(b, 17, 25);
    b.portal(23, 14);
  }),

  // 24 — Crumble: platforms that fall away a beat after you stand on them.
  //   Keep moving; don't linger.
  L(24, 'Crumble', 26, (b) => {
    floor(b, 0, 7);
    b.spawn(2, 14);
    b.dynamic({ type: 'breakable', x: 9, y: 14, w: 3, h: 0.5, breakDelay: 0.5, respawn: 2 });
    b.dynamic({ type: 'breakable', x: 13, y: 14, w: 3, h: 0.5, breakDelay: 0.5, respawn: 2 });
    floor(b, 17, 25);
    b.portal(23, 14);
  }),

  // 25 — The Long Bridge: a wide gap with only a sliding platform to carry
  //   you. Wait for it, ride it, step off.
  L(25, 'The Long Bridge', 30, (b) => {
    floor(b, 0, 7);
    b.spawn(2, 14);
    b.dynamic({ type: 'mover', x: 9, y: 14, w: 3, h: 0.5, axis: 'x', range: 8, speed: 80 });
    floor(b, 22, 29);
    b.portal(27, 14);
  }),

  // 26 — False Save: one checkpoint is real (it heals + moves your respawn);
  //   the other is a decoy that only pretends. The game will lie to comfort you.
  L(26, 'False Save', 26, (b) => {
    floor(b, 0, 25);
    b.spawn(2, 14);
    b.fakeCheckpoint(9, 14);
    b.checkpoint(16, 14);
    b.portal(23, 14);
  }),

  // 27 — The Squeeze: a crusher on a timer. Read its rhythm, slip under.
  L(27, 'The Squeeze', 26, (b) => {
    floor(b, 0, 25);
    b.spawn(2, 14);
    b.hazard({ kind: 'crusher', x: 12, y: 5, w: 2, h: 6 });
    b.portal(22, 14);
  }),

  // 28 — Threadneedle: everything at once — a spike, a mover, a blinker.
  L(28, 'Threadneedle', 30, (b) => {
    floor(b, 0, 6);
    b.spawn(2, 14);
    b.spike(4, 14);
    b.dynamic({ type: 'mover', x: 7, y: 14, w: 3, h: 0.5, axis: 'x', range: 5, speed: 80 });
    floor(b, 15, 17);
    b.dynamic({ type: 'vanish', x: 19, y: 14, w: 3, h: 0.5, onTime: 1.4, offTime: 1.0 });
    floor(b, 23, 29);
    b.portal(27, 14);
  }),

  // 29 — Breathe: a calm, almost-empty walk. The quiet before it wakes up.
  L(29, 'Breathe', 20, (b) => {
    floor(b, 0, 19);
    b.spawn(2, 14);
    b.portal(16, 14);
  }),
];
