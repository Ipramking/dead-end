import { beforeEach, describe, expect, it } from 'vitest';
import { SaveSystem } from './SaveSystem';

// A tiny in-memory localStorage so we can test the wipe/meta boundary.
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

describe('the final twist — wipe resets progress but remembers the win (§22, §45)', () => {
  it('wipe() clears progression', () => {
    const save = new SaveSystem();
    save.update({ currentLevel: 40, deaths: 99 });
    expect(save.get().currentLevel).toBe(40);
    save.wipe();
    expect(save.get().currentLevel).toBe(1);
    expect(save.get().deaths).toBe(0);
  });

  it('completion count survives the wipe (hidden NG+ memory)', () => {
    const save = new SaveSystem();
    expect(save.getCompletions()).toBe(0);
    save.recordCompletion();
    save.wipe(); // the twist
    expect(save.getCompletions()).toBe(1);

    // A fresh SaveSystem (next launch) still sees the completion.
    const next = new SaveSystem();
    expect(next.getCompletions()).toBe(1);
    expect(next.get().currentLevel).toBe(1);
  });
});
