// ─────────────────────────────────────────────────────────────
// SAVE SYSTEM  (spec §3, §23)
// A single versioned document in localStorage. Autosaves on demand.
// `migrate()` upgrades older saves so updates don't corrupt them.
//
// CRITICAL (spec §45): the final-twist "reset" wipes ONLY this key —
// never OS or user files. `wipe()` is the only destructive op and it
// touches nothing but our own storage key.
// ─────────────────────────────────────────────────────────────

import { SAVE_KEY, SAVE_VERSION } from '../core/constants';

/** A separate key that outlives the save-wipe — the hidden NG+ memory. */
const META_KEY = 'dead-end/meta';
import { maxHealthForLevel } from '../data/health';
import type { GameSettings, MemoryValue, SaveData } from '../core/types';

function defaultSettings(): GameSettings {
  return {
    masterVolume: 1,
    musicVolume: 0.8,
    sfxVolume: 1,
    dialogueVolume: 1,
    screenShake: true,
    reducedMotion: false,
    haptics: true,
    colorblind: 'none',
    textScale: 1,
  };
}

export function freshSave(): SaveData {
  return {
    version: SAVE_VERSION,
    firstRunDone: false,
    currentLevel: 1,
    health: maxHealthForLevel(1),
    maxHealth: maxHealthForLevel(1),
    refillOnEnter: true,
    deaths: 0,
    attempts: 0,
    memory: {},
    behaviour: { jumps: 0, idleMs: 0, moveMs: 0, levelsCompleted: 0, totalLevelMs: 0 },
    stats: { totalPlayMs: 0, sessions: 0, lastPlayedAt: 0, fastestMs: {}, yes: 0, no: 0 },
    settings: defaultSettings(),
  };
}

/** Upgrade an unknown/older save shape into the current schema. */
function migrate(raw: unknown): SaveData {
  const base = freshSave();
  if (!raw || typeof raw !== 'object') return base;
  const old = raw as Partial<SaveData> & { version?: number };

  // Field-by-field merge keeps forward compatibility; unknown versions
  // fall back to defaults for any missing/renamed field.
  const merged: SaveData = {
    ...base,
    ...old,
    settings: { ...base.settings, ...(old.settings ?? {}) },
    memory: { ...(old.memory ?? {}) },
    behaviour: { ...base.behaviour, ...(old.behaviour ?? {}) },
    stats: { ...base.stats, ...(old.stats ?? {}), fastestMs: { ...(old.stats?.fastestMs ?? {}) } },
    version: SAVE_VERSION,
  };
  return merged;
}

export class SaveSystem {
  private data: SaveData;

  constructor() {
    this.data = this.load();
  }

  private load(): SaveData {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return freshSave();
      return migrate(JSON.parse(raw));
    } catch {
      return freshSave();
    }
  }

  /** Read-only view of the current save. */
  get(): Readonly<SaveData> {
    return this.data;
  }

  /** Mutate + persist. Pass a patch or a mutator. */
  update(patch: Partial<SaveData>): void {
    this.data = { ...this.data, ...patch };
    this.flush();
  }

  mutate(fn: (d: SaveData) => void): void {
    fn(this.data);
    this.flush();
  }

  // ── memory helpers (feed the Baby brain) ──────────────────
  getMemory(key: string): MemoryValue | undefined {
    return this.data.memory[key];
  }

  setMemory(key: string, value: MemoryValue): void {
    this.data.memory[key] = value;
    this.flush();
  }

  /** Persist immediately. */
  flush(): void {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Storage full / disabled — game continues in-memory this session.
    }
  }

  /** The final twist (spec §45). Wipes ONLY our progression key. The meta
   *  key (below) deliberately SURVIVES so New Game+ can remember (§22). */
  wipe(): void {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      /* ignore */
    }
    this.data = freshSave();
    this.flush();
  }

  // ── meta (survives the wipe — the hidden NG+ memory, spec §22) ──
  /** How many times the whole game has been completed. */
  getCompletions(): number {
    try {
      const raw = localStorage.getItem(META_KEY);
      if (!raw) return 0;
      return Number((JSON.parse(raw) as { completions?: number }).completions) || 0;
    } catch {
      return 0;
    }
  }

  /** Record a full completion. This key is never wiped. */
  recordCompletion(): void {
    const n = this.getCompletions() + 1;
    try {
      localStorage.setItem(META_KEY, JSON.stringify({ completions: n }));
    } catch {
      /* ignore */
    }
  }
}
