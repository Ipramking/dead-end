// ─────────────────────────────────────────────────────────────
// DATA · HEALTH SCALING  (spec §8)
// Max health grows with progression. Data-driven so balance can be
// retuned without touching HealthSystem. Each band is inclusive.
// ─────────────────────────────────────────────────────────────

export interface HealthBand {
  fromLevel: number; // inclusive
  toLevel: number; // inclusive (Infinity for the final open band)
  maxHealth: number;
}

// Milestone-based scaling across the 250-level campaign. More health gives
// room for damage / massive / instant-death traps to coexist — it does NOT
// make every hit survivable (instant-death zones still exist).
export const HEALTH_BANDS: HealthBand[] = [
  { fromLevel: 1, toLevel: 10, maxHealth: 3 },
  { fromLevel: 11, toLevel: 20, maxHealth: 4 },
  { fromLevel: 21, toLevel: 30, maxHealth: 5 },
  { fromLevel: 31, toLevel: 50, maxHealth: 6 },
  { fromLevel: 51, toLevel: 75, maxHealth: 7 },
  { fromLevel: 76, toLevel: 100, maxHealth: 8 },
  { fromLevel: 101, toLevel: 125, maxHealth: 10 },
  { fromLevel: 126, toLevel: 150, maxHealth: 12 },
  { fromLevel: 151, toLevel: 175, maxHealth: 14 },
  { fromLevel: 176, toLevel: 200, maxHealth: 16 },
  { fromLevel: 201, toLevel: 225, maxHealth: 18 },
  { fromLevel: 226, toLevel: 249, maxHealth: 20 },
  { fromLevel: 250, toLevel: Infinity, maxHealth: 25 },
];

/** Max health for a given 1-based level. */
export function maxHealthForLevel(level: number): number {
  const band = HEALTH_BANDS.find((b) => level >= b.fromLevel && level <= b.toLevel);
  return band ? band.maxHealth : HEALTH_BANDS[0].maxHealth;
}
