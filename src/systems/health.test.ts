import { beforeEach, describe, expect, it } from 'vitest';
import { SaveSystem } from './SaveSystem';
import { HealthSystem } from './HealthSystem';
import { maxHealthForLevel } from '../data/health';

// In-memory localStorage so the save persists within a test.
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

describe('health refills on progress, not on reload (spec §8)', () => {
  it('a plain re-entry keeps the hearts you had (refresh cannot heal)', () => {
    const save = new SaveSystem();
    const health = new HealthSystem(save);

    // First entry into level 1 refills (fresh save flag = true).
    health.enterLevel(1);
    expect(health.current).toBe(maxHealthForLevel(1));

    // Take two hits, then simulate a reload: build fresh objects over the
    // same persisted storage and re-enter the SAME level.
    health.hurt(1);
    health.hurt(1);
    const remaining = health.current;

    const reloadedSave = new SaveSystem();
    const reloadedHealth = new HealthSystem(reloadedSave);
    reloadedHealth.enterLevel(reloadedSave.get().currentLevel);

    expect(reloadedHealth.current).toBe(remaining); // NOT refilled
  });

  it('forward progress refills to the new level max', () => {
    const save = new SaveSystem();
    const health = new HealthSystem(save);
    health.enterLevel(1);
    health.hurt(1);

    // completeLevel() sets refillOnEnter = true and advances the level.
    save.update({ currentLevel: 2, refillOnEnter: true });
    health.enterLevel(2);
    expect(health.current).toBe(maxHealthForLevel(2));
  });

  it('a checkpoint bounce refills even when it is the same level', () => {
    const save = new SaveSystem();
    const health = new HealthSystem(save);
    health.enterLevel(1);
    health.hurt(1);
    health.hurt(1); // ran out (level 1 has few hearts)

    // Out of hearts on level 1 → checkpoint 1 (same level) must still refill.
    save.update({ currentLevel: 1, refillOnEnter: true });
    health.enterLevel(1);
    expect(health.current).toBe(maxHealthForLevel(1));
  });
});
