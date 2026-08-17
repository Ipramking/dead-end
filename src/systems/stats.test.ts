import { beforeEach, describe, expect, it } from 'vitest';
import { SaveSystem } from './SaveSystem';
import { buildHostFunctions } from '../scripting/hostFunctions';
import type { StatsData } from '../core/types';

beforeEach(() => {
  const store = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  } as Storage;
});

describe('player statistics (spec §17)', () => {
  it('a fresh save has zeroed stats; migrate fills them for old saves', () => {
    const save = new SaveSystem();
    expect(save.get().stats).toEqual({ totalPlayMs: 0, sessions: 0, lastPlayedAt: 0, fastestMs: {}, yes: 0, no: 0 });

    // Simulate an OLD save with no stats block at all.
    localStorage.setItem('dead-end/save', JSON.stringify({ version: 1, currentLevel: 12 }));
    const migrated = new SaveSystem();
    expect(migrated.get().currentLevel).toBe(12);
    expect(migrated.get().stats.yes).toBe(0);
    expect(migrated.get().stats.fastestMs).toEqual({});
  });

  it('the brain reads habits from stats via host functions', () => {
    const stats: StatsData = { totalPlayMs: 125_000, sessions: 3, lastPlayedAt: 0, fastestMs: { 5: 8200 }, yes: 6, no: 2 };
    const fns = buildHostFunctions({
      memory: { get: () => 0, set: () => {}, increment: () => {} } as any,
      health: { current: 3, max: 3, heal() {}, hurt() { return false; } } as any,
      behaviour: {} as any,
      say: () => {},
      currentLevel: () => 5,
      isFirstRun: () => false,
      returnedAfterBreak: () => true,
      stats: () => stats,
      enqueueQuestion: () => {},
      gameplay: () => null,
    });
    expect(fns.play_minutes()).toBe(2);          // 125s → 2 min
    expect(fns.fastest_here()).toBe(8);          // best on level 5 = 8.2s → 8
    expect(fns.returned_after_break()).toBe(true);
    expect(fns.mostly_yes()).toBe(true);         // 6 vs 2
    expect(fns.mostly_no()).toBe(false);
  });

  it('fastest_here is 0 for a level never completed', () => {
    const stats: StatsData = { totalPlayMs: 0, sessions: 1, lastPlayedAt: 0, fastestMs: {}, yes: 0, no: 0 };
    const fns = buildHostFunctions({
      memory: { get: () => 0 } as any, health: {} as any, behaviour: {} as any,
      say: () => {}, currentLevel: () => 99, isFirstRun: () => false,
      returnedAfterBreak: () => false, stats: () => stats,
      enqueueQuestion: () => {}, gameplay: () => null,
    });
    expect(fns.fastest_here()).toBe(0);
    expect(fns.mostly_yes()).toBe(false);
  });
});
