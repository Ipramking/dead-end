// ─────────────────────────────────────────────────────────────
// SET-PIECE LEVELS (design §25, §38, §45) — hand-authored environmental-
// psychology moments that override the composer at a few memorable numbers.
// Each teaches the same brutal lesson: you cannot trust the visual language
// of this game. They stay provably fair (the build validator runs them too).
//   • a peaceful room that lies      • a wall of spikes that are all harmless
//   • an obvious exit that's fake     • an empty room where standing still kills
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../../core/types';
import { GridBuilder } from '../modules';

type Build = (b: GridBuilder) => void;
const piece = (id: number, name: string, cols: number, rows: number, signature: string, fn: Build): LevelData => {
  const b = new GridBuilder(cols, rows);
  fn(b);
  const d = b.toLevelData(id, name);
  d.signature = signature;
  return d;
};

export const SET_PIECES: Record<number, () => LevelData> = {
  // 42 — "The Garden": a calm, empty, obviously-safe room. One innocent floor
  // tile is a trapdoor to the void. The safe room lies.
  42: () => piece(42, 'The Garden', 40, 17, 'the-safe-room-lies', (b) => {
    b.solidRect(0, 39, 15, 16);
    b.spawn(2, 14);
    b.portal(36, 14);
    b.set(20, 15, '.'); b.set(20, 16, '.'); // open the column…
    b.dynamic({ type: 'falling', x: 20, y: 15, w: 1, h: 0.5, breakDelay: 0.4, respawn: 2.5 }); // …under a trapdoor lid
  }),

  // 88 — "Pins": a wall-to-wall bed of spikes that screams instant death. Every
  // one is harmless. Walk through. The spikes are fake.
  88: () => piece(88, 'Pins', 44, 17, 'the-spikes-are-fake', (b) => {
    b.solidRect(0, 43, 15, 16);
    b.spawn(2, 14);
    b.portal(40, 14);
    for (let x = 8; x <= 36; x++) b.spike(x, 14, { harmless: true });
  }),

  // 133 — "The Obvious Way": a wide walkway leads straight to a portal on the
  // right. That portal is a lie. The real exit is in the chamber BELOW — you
  // have to drop through the gap you'd instinctively jump over.
  133: () => piece(133, 'The Obvious Way', 46, 20, 'the-obvious-route-is-wrong', (b) => {
    b.solidRect(0, 45, 9, 9);        // upper walkway floor
    b.set(20, 9, '.'); b.set(21, 9, '.'); b.set(22, 9, '.'); // the gap (drop here)
    b.spawn(2, 8);
    b.fakePortal(42, 8);             // the obvious, lying exit
    b.solidRect(0, 45, 17, 18);      // lower chamber floor
    b.portal(26, 16);                // the real exit, below
  }),

  // 177 — "Still": an empty, quiet room. Nothing to see. The floor itself kills
  // if you stand on it too long — keep moving to the exit.
  177: () => piece(177, 'Still', 40, 17, 'standing-still-kills', (b) => {
    b.solidRect(0, 39, 15, 16);
    b.spawn(2, 14);
    b.portal(36, 14);
    for (const x of [10, 16, 22, 28]) {
      b.hazard({ kind: 'zone', x, y: 14, w: 2, h: 1, trigger: 'idle', triggerIdle: 1.0 });
    }
  }),
};
