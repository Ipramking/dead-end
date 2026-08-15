import { describe, expect, it } from 'vitest';
import { SaveSystem } from './SaveSystem';
import { BehaviourSystem } from './BehaviourSystem';

// SaveSystem tolerates a missing localStorage (node) — it just runs in-memory.

describe('behaviour profile — the game learns how you play', () => {
  it('classifies a waiter (mostly standing still)', () => {
    const bh = new BehaviourSystem(new SaveSystem());
    bh.sample(12, false); // 12s idle
    bh.sample(3, true); // 3s moving
    expect(bh.idleRatio).toBeCloseTo(0.8, 1);
    expect(bh.isWaiter).toBe(true);
    expect(bh.isRusher).toBe(false);
  });

  it('classifies a rusher (almost never stops)', () => {
    const bh = new BehaviourSystem(new SaveSystem());
    bh.sample(1, false);
    bh.sample(20, true);
    expect(bh.isRusher).toBe(true);
    expect(bh.isWaiter).toBe(false);
  });

  it('withholds a verdict until it has seen enough play', () => {
    const bh = new BehaviourSystem(new SaveSystem());
    bh.sample(2, false); // only 2s of data — not enough
    expect(bh.isWaiter).toBe(false);
    expect(bh.isRusher).toBe(false);
  });
});
