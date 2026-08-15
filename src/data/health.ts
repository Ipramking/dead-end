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

export const HEALTH_BANDS: HealthBand[] = [
  { fromLevel: 1, toLevel: 5, maxHealth: 3 },
  { fromLevel: 6, toLevel: 10, maxHealth: 4 },
  { fromLevel: 11, toLevel: 20, maxHealth: 5 },
  { fromLevel: 21, toLevel: 35, maxHealth: 6 },
  { fromLevel: 36, toLevel: 50, maxHealth: 7 },
  { fromLevel: 51, toLevel: 70, maxHealth: 8 },
  { fromLevel: 71, toLevel: 100, maxHealth: 10 },
  { fromLevel: 101, toLevel: Infinity, maxHealth: 12 },
];

/** Max health for a given 1-based level. */
export function maxHealthForLevel(level: number): number {
  const band = HEALTH_BANDS.find((b) => level >= b.fromLevel && level <= b.toLevel);
  return band ? band.maxHealth : HEALTH_BANDS[0].maxHealth;
}
