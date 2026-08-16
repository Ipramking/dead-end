// ─────────────────────────────────────────────────────────────
// QUESTION SYSTEM  (spec §7, §10)
// Bridges the SYNCHRONOUS Baby brain to the ASYNCHRONOUS question UI.
// A pending question may be either SCRIPTED (Baby handles the answer via
// on_answer) or POOL-DRIVEN (carries per-choice effects/lines the engine
// applies directly). The GameScene decides based on whether effects exist.
// ─────────────────────────────────────────────────────────────

import type { EffectToken } from '../content/effects';

export interface PendingQuestion {
  id: string;
  text: string;
  options: string[];
  /** Per-choice engine effect (pool questions only). */
  effects?: EffectToken[];
  /** Per-choice line the game says (pool questions only). */
  says?: string[];
}

export class QuestionSystem {
  private pending: PendingQuestion | null = null;

  enqueue(id: string, text: string, options: string[], effects?: EffectToken[], says?: string[]): void {
    const opts = options.filter((o) => o && o.length).slice(0, 3);
    this.pending = {
      id,
      text,
      options: opts.length ? opts : ['OK'],
      effects: effects?.slice(0, opts.length),
      says: says?.slice(0, opts.length),
    };
  }

  hasPending(): boolean {
    return this.pending !== null;
  }

  consume(): PendingQuestion | null {
    const p = this.pending;
    this.pending = null;
    return p;
  }
}
