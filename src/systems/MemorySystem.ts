// ─────────────────────────────────────────────────────────────
// MEMORY SYSTEM  (spec §5, §37)
// The player's persistent key/value memory — the substrate the Baby
// brain reads (`recall`) and writes (`remember`). Backed by the save
// file so it survives app restarts: "the game remembers."
//
// Keys are free-form strings. Conventions used by scripts:
//   deaths                — total deaths this run
//   deaths@<levelId>      — deaths on a specific level
//   attempts              — total attempts
//   answered:<questionId> — a stored choice
// ─────────────────────────────────────────────────────────────

import type { MemoryValue } from '../core/types';
import type { SaveSystem } from './SaveSystem';

export class MemorySystem {
  constructor(private save: SaveSystem) {}

  get(key: string, fallback: MemoryValue = 0): MemoryValue {
    const v = this.save.getMemory(key);
    return v === undefined ? fallback : v;
  }

  set(key: string, value: MemoryValue): void {
    this.save.setMemory(key, value);
  }

  /** Add to a numeric memory value (creating it at 0 first). Returns new total. */
  increment(key: string, by = 1): number {
    const current = Number(this.get(key, 0));
    const next = current + by;
    this.set(key, next);
    return next;
  }

  has(key: string): boolean {
    return this.save.getMemory(key) !== undefined;
  }
}
