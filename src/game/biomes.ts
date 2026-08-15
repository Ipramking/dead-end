// ─────────────────────────────────────────────────────────────
// BIOMES  (spec §18, §19)
// The environment layer recolours per world while the UI keeps the
// dark master palette. World 1 (Quiet Garden) is deliberately soft,
// calm and beautiful — the trap is that it *looks* safe.
// ─────────────────────────────────────────────────────────────

export interface Biome {
  name: string;
  skyTop: number;
  skyBottom: number;
  platformFill: number;
  platformTop: number; // top "grass"/edge accent
  platformShadow: number;
  spike: number;
  portal: number;
  particle: number;
}

export const BIOMES: Record<number, Biome> = {
  1: {
    name: 'The Quiet Garden',
    skyTop: 0x162a30,
    skyBottom: 0x2a4a48,
    platformFill: 0x33503f,
    platformTop: 0x6cc07b,
    platformShadow: 0x213729,
    spike: 0xff3b4a,
    portal: 0x7c6cff,
    particle: 0xbfe8c9,
  },
};

export function biomeFor(world: number): Biome {
  return BIOMES[world] ?? BIOMES[1];
}
