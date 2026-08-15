// ─────────────────────────────────────────────────────────────
// EVENT MANAGER  (spec §25)
// Maps engine trigger points → Baby hook spells. The engine never
// hardcodes what an event *does*; it just announces that a thing
// happened and lets the scripts (the brain) decide. Adding a reaction
// = defining a spell of the matching name in a .baby file.
//
// Phase-1 hooks:
//   on_death(cause)     — after the player dies
//   on_level_start()    — when a level begins
//   on_level_complete() — when the portal is reached
// ─────────────────────────────────────────────────────────────

import type { BabyRuntime } from '../baby/runtime';
import type { Value } from '../baby/interpreter';

export class EventManager {
  constructor(private baby: BabyRuntime) {}

  /** Fire a named engine trigger. No-op if no script defines the hook. */
  fire(hook: string, ...args: Value[]): void {
    try {
      this.baby.callHook(hook, ...args);
    } catch (err) {
      // A broken script must never crash the game — log and carry on.
      console.error(`[event:${hook}]`, err);
    }
  }
}
