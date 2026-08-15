// ─────────────────────────────────────────────────────────────
// BEHAVIOUR SYSTEM  (spec §6, §40)
// The quiet other half of "the game learns you". It watches HOW you
// play — how much you move vs wait, how often you jump, how long levels
// take — and distils that into a small play-style profile the Baby
// brain can read to adapt questions and difficulty.
//
// Counters accumulate in memory during play and are flushed to the save
// on discrete events (level complete / death), so the profile persists
// across sessions without hammering localStorage every frame.
// ─────────────────────────────────────────────────────────────

import { bus } from '../core/bus';
import type { SaveSystem } from './SaveSystem';
import type { BehaviourData } from '../core/types';

// Enough sampled activity before we trust a verdict (avoid snap judgements).
const MIN_ACTIVITY_MS = 15000;

export class BehaviourSystem {
  private d: BehaviourData;
  private levelStartAt = 0;

  constructor(private save: SaveSystem) {
    this.d = { ...save.get().behaviour };

    bus.on('jump', () => { this.d.jumps += 1; });
    bus.on('level:start', () => { this.levelStartAt = performance.now(); });
    bus.on('level:complete', () => {
      this.d.levelsCompleted += 1;
      if (this.levelStartAt) this.d.totalLevelMs += performance.now() - this.levelStartAt;
      this.persist();
    });
    bus.on('death', () => this.persist());
  }

  /** Called each fixed step with whether the player is actively moving. */
  sample(dtSeconds: number, moving: boolean): void {
    if (moving) this.d.moveMs += dtSeconds * 1000;
    else this.d.idleMs += dtSeconds * 1000;
  }

  private persist(): void {
    this.save.update({ behaviour: { ...this.d } });
  }

  // ── derived metrics ───────────────────────────────────────
  private get activity(): number { return this.d.idleMs + this.d.moveMs; }
  private get hasEnough(): boolean { return this.activity >= MIN_ACTIVITY_MS; }

  /** 0..1 share of time spent standing still. */
  get idleRatio(): number {
    return this.activity > 0 ? this.d.idleMs / this.activity : 0;
  }

  get jumpsPerLevel(): number {
    return this.d.jumps / Math.max(1, this.d.levelsCompleted);
  }

  get avgLevelSeconds(): number {
    return this.d.levelsCompleted > 0 ? this.d.totalLevelMs / this.d.levelsCompleted / 1000 : 0;
  }

  // ── play-style verdicts the brain queries ─────────────────
  get isWaiter(): boolean { return this.hasEnough && this.idleRatio > 0.5; }
  get isCautious(): boolean { return this.hasEnough && this.idleRatio > 0.35; }
  get isRusher(): boolean { return this.hasEnough && this.idleRatio < 0.15; }
  get isJumpy(): boolean { return this.d.levelsCompleted >= 2 && this.jumpsPerLevel > 25; }
}
