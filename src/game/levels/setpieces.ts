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

  // 55 — "Trust Nobody": three identical-looking platforms bridge a pit. The
  // middle one is a LIE (you fall through). The two ends are solid and just
  // within a jump of each other — the intended route skips the bait entirely.
  // (Antigravity renders all three identically; behaviour is the only tell.)
  55: () => piece(55, 'Trust Nobody', 30, 17, 'identical-platforms', (b) => {
    b.solidRect(0, 7, 15, 16);   // left ledge
    b.spawn(2, 14);
    b.dynamic({ type: 'mover', x: 10, y: 13, w: 2, h: 0.5, axis: 'x', range: 0, speed: 1 }); // solid
    b.dynamic({ type: 'fake', x: 13, y: 13, w: 2, h: 0.5 });                                 // the lie
    b.dynamic({ type: 'mover', x: 16, y: 13, w: 2, h: 0.5, axis: 'x', range: 0, speed: 1 }); // solid
    b.solidRect(22, 29, 15, 16); // right ledge
    b.portal(26, 14);
  }),

  // 110 — "Don't Look Back": a plain-looking floor. It's a run of tiles that
  // drop a beat after you stand on them — so it collapses BEHIND you. Keep
  // moving forward; there is no going back.
  110: () => piece(110, "Don't Look Back", 34, 17, 'collapse-behind', (b) => {
    b.solidRect(0, 4, 15, 16);
    b.spawn(2, 14);
    for (let x = 5; x <= 28; x++) {
      b.dynamic({ type: 'falling', x, y: 15, w: 1, h: 0.5, breakDelay: 0.5, respawn: 3 });
    }
    b.solidRect(29, 33, 15, 16);
    b.portal(31, 14);
  }),

  // 63 — "Comfortable": a long, ordinary floor. You walk. Nothing happens. You
  // relax… then a stretch of floor that looks identical to the rest isn't there
  // at all, and you drop. Learn where it opens and jump it.
  63: () => piece(63, 'Comfortable', 30, 17, 'the-floor-opens', (b) => {
    b.solidRect(0, 15, 15, 16);   // real floor — walk it comfortably
    b.dynamic({ type: 'fake', x: 16, y: 15, w: 3, h: 0.5 }); // looks identical… isn't there
    b.solidRect(19, 29, 15, 16);  // real floor resumes
    b.spawn(2, 14);
    b.portal(26, 14);
  }),

  // 72 — "Backwards": you spawn facing a long, open, inviting path to the
  // right that ends in a portal. That portal is a lie. The real exit is behind
  // you, to the LEFT — the direction every instinct says is "done already".
  72: () => piece(72, 'Backwards', 34, 17, 'the-exit-is-behind-you', (b) => {
    b.solidRect(0, 33, 15, 16);
    b.spawn(18, 14);
    b.portal(3, 14);          // the real exit — behind you
    b.fakePortal(30, 14);     // the obvious, inviting lie ahead
  }),

  // 82 — "Patience": a platform sits perfectly still over the pit, looking like
  // safe, stationary footing. The instant you land, it commits and slides you
  // toward the wall — ride it, then bail onto the ledge before it pins you.
  82: () => piece(82, 'Patience', 30, 17, 'it-was-never-still', (b) => {
    b.solidRect(0, 6, 15, 16);
    b.spawn(2, 14);
    // Looks stationary… moves only once ridden, carrying you right.
    b.dynamic({ type: 'mover', x: 8, y: 13, w: 3, h: 0.5, axis: 'x', range: 8, speed: 60, startWhen: 'ridden' });
    b.solidRect(20, 29, 15, 16);
    b.portal(26, 14);
  }),

  // 95 — "The Escort": a moving platform ferries you across a pit — but it's
  // carrying you straight into a blade at the far end. It looks helpful. Jump
  // off onto the ledge BEFORE it reaches the blade.
  95: () => piece(95, 'The Escort', 34, 17, 'the-escort-betrays', (b) => {
    b.solidRect(0, 5, 15, 16);
    b.spawn(2, 14);
    b.dynamic({ type: 'mover', x: 6, y: 14, w: 3, h: 0.5, axis: 'x', range: 13, speed: 55 }); // "helpful" ferry
    b.hazard({ kind: 'blade', x: 19, y: 13, w: 1.4, h: 1.4, rotate: true, speed: 200 });        // …the destination
    b.solidRect(20, 33, 15, 16); // the safe ledge you must bail onto first
    b.portal(28, 14);
  }),

  // 145 — "Wrong Instinct": a bed of vicious-looking spikes on the floor — all
  // harmless. Walk through them. Your instinct is to jump… which arms a hidden
  // ceiling blade right where you'd be. The scary route is the safe one.
  145: () => piece(145, 'Wrong Instinct', 30, 17, 'jumping-is-wrong', (b) => {
    b.solidRect(0, 29, 15, 16);
    b.spawn(2, 14);
    for (let x = 10; x <= 18; x++) b.spike(x, 14, { harmless: true }); // looks lethal, isn't
    // Jump anywhere over the bed and a hidden blade springs where you'd rise.
    b.hazard({ kind: 'blade', x: 14, y: 11, w: 1.6, h: 1.6, rotate: true, speed: 220, trigger: 'jump', triggerRange: 6 });
    b.portal(26, 14);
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
