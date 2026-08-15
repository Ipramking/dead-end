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
  // The ONE identity (design sheet §8–9): dark industrial geometry, high
  // contrast, neon accents. Danger is red, the exit is green.
  1: {
    name: 'The Quiet Garden',
    skyTop: 0x0b0d11,
    skyBottom: 0x151822,
    platformFill: 0x1f2430,
    platformTop: 0x39415a,
    platformShadow: 0x0e1015,
    spike: 0xff3b3b,
    portal: 0x00e676,
    particle: 0x2b3550,
  },
  2: {
    name: 'The Machinery',
    skyTop: 0x1f1008,
    skyBottom: 0x3c2012,
    platformFill: 0x443026,
    platformTop: 0xe36b2c,
    platformShadow: 0x2d1b13,
    spike: 0xff3b4a,
    portal: 0xe3ab2c,
    particle: 0xffd5b8,
  },
  3: {
    name: 'The Inverted City',
    skyTop: 0x0a0614,
    skyBottom: 0x1c1232,
    platformFill: 0x201530,
    platformTop: 0xa8329b,
    platformShadow: 0x120a1c,
    spike: 0x00f0ff,
    portal: 0xff00d4,
    particle: 0xf9cbf5,
  },
  4: {
    name: 'The Forgotten Place',
    skyTop: 0x0f120f,
    skyBottom: 0x202920,
    platformFill: 0x2b2e2b,
    platformTop: 0x526052,
    platformShadow: 0x191c19,
    spike: 0xa83e32,
    portal: 0x8cad8c,
    particle: 0xc1d1c1,
  },
  5: {
    name: 'The Impossible',
    skyTop: 0x020104,
    skyBottom: 0x100617,
    platformFill: 0x170b1a,
    platformTop: 0xff0066,
    platformShadow: 0x0b040d,
    spike: 0xffffff,
    portal: 0x00ffff,
    particle: 0xffb8d2,
  },
};

export function biomeFor(world: number): Biome {
  return BIOMES[world] ?? BIOMES[1];
}
