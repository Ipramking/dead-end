import { describe, expect, it } from 'vitest';
import { buildLevel, TOTAL_LEVELS } from './composer';
import { portalReachable } from './reach';

describe('level composer — 250 levels, always beatable (design §14, §15)', () => {
  it('is deterministic (same level number → identical layout)', () => {
    expect(buildLevel(50)).toEqual(buildLevel(50));
    expect(buildLevel(137).grid).toEqual(buildLevel(137).grid);
  });

  it('every composed level has exactly one spawn and one portal', () => {
    for (let n = 6; n <= TOTAL_LEVELS; n += 9) {
      const flat = buildLevel(n).grid.join('');
      expect((flat.match(/P/g) || []).length).toBe(1);
      expect((flat.match(/E/g) || []).length).toBe(1);
    }
  });

  it('the portal is reachable from spawn across the whole campaign', () => {
    for (let n = 6; n <= TOTAL_LEVELS; n += 7) {
      expect(portalReachable(buildLevel(n))).toBe(true);
    }
  });

  it('scales up: later levels are physically larger', () => {
    expect(buildLevel(200).grid[0].length).toBeGreaterThan(buildLevel(10).grid[0].length);
    expect(buildLevel(200).grid.length).toBeGreaterThan(buildLevel(10).grid.length);
  });

  it('unlocks deception on the ramp (no fakes before the teaching phase)', () => {
    const veryEarly = buildLevel(3);
    expect((veryEarly.hazards ?? []).some((h) => h.harmless)).toBe(false);
    // Mid/late levels carry plenty of hazards.
    expect((buildLevel(120).hazards ?? []).length).toBeGreaterThan(5);
  });

  it('decoy exits appear only from level 22 onward', () => {
    for (let n = 6; n < 22; n++) expect((buildLevel(n).fakePortals ?? []).length).toBe(0);
    let any = false;
    for (let n = 22; n <= 130 && !any; n++) if ((buildLevel(n).fakePortals ?? []).length > 0) any = true;
    expect(any).toBe(true);
  });

  it('places floor trapdoors (1-wide falling tiles) that stay beatable', () => {
    let any = false;
    for (let n = 30; n <= 90 && !any; n++) {
      const d = buildLevel(n);
      if ((d.dynamics ?? []).some((x) => x.type === 'falling' && (x.w ?? 3) === 1)) {
        any = true;
        expect(portalReachable(d)).toBe(true); // the hole never walls off the exit
      }
    }
    expect(any).toBe(true);
  });

  it('builds flip-gravity chambers that are beatable via the ceiling route', () => {
    let found = false;
    for (let n = 78; n <= 200 && !found; n++) {
      const d = buildLevel(n);
      const pads = d.grid.join('').match(/G/g)?.length ?? 0;
      if (pads >= 2) { // an entry + exit pad = a chamber
        found = true;
        // The floor is walled off inside — only the gravity-aware BFS (which
        // walks the ceiling after a flip) proves the exit is reachable.
        expect(portalReachable(d)).toBe(true);
      }
    }
    expect(found).toBe(true);
  });

  it('terrain turns against you: crushing walls + treacherous floor, still beatable', () => {
    let wall = false, floor = false;
    for (let n = 96; n <= 200; n++) {
      const d = buildLevel(n);
      for (const h of d.hazards ?? []) {
        if (h.kind === 'crusher' && h.axis === 'x') wall = true;       // a sideways crushing wall
        if (h.kind === 'zone' && h.trigger === 'idle') floor = true;   // safe floor that bites if you loiter
      }
      // Whatever the terrain throws, the exit stays reachable.
      expect(portalReachable(d)).toBe(true);
      if (wall && floor) break;
    }
    expect(wall).toBe(true);
    expect(floor).toBe(true);
  });

  it('late levels form trap COMBINATIONS (coordinated clusters), still beatable', () => {
    let clustered = false;
    for (let n = 85; n <= 200 && !clustered; n++) {
      const d = buildLevel(n);
      const hz = d.hazards ?? [];
      // A combo = two hazards of different kinds within ~3 tiles of each other.
      for (let i = 0; i < hz.length && !clustered; i++) {
        for (let j = i + 1; j < hz.length; j++) {
          if (hz[i].kind !== hz[j].kind &&
              Math.abs(hz[i].x - hz[j].x) <= 3 && Math.abs(hz[i].y - hz[j].y) <= 4) {
            clustered = true;
            expect(portalReachable(d)).toBe(true); // combos never wall off the exit
            break;
          }
        }
      }
    }
    expect(clustered).toBe(true);
  });

  it('skittish exits flee only to reachable, floored path tiles', () => {
    let found = false;
    for (let n = 70; n <= 160 && !found; n++) {
      const d = buildLevel(n);
      if (!d.portalMoves || d.portalMoves.length === 0) continue;
      found = true;
      // The level is still solvable, and every flee target lands on solid floor
      // (so you can stand on it to catch the door once it settles).
      expect(portalReachable(d)).toBe(true);
      for (const t of d.portalMoves) {
        expect(d.grid[t.y + 1]?.[t.x], `flee target ${t.x},${t.y} floored`).toBe('#');
      }
    }
    expect(found).toBe(true);
  });

  it('the director gives every composed level a deterministic signature beat', () => {
    for (let n = 30; n <= 249; n++) {
      expect(buildLevel(n).signature, `level ${n} signature`).toBeTruthy();
    }
    // Wall milestones are the curated gauntlet.
    for (const w of [30, 50, 100, 200, 240]) {
      expect(buildLevel(w).signature).toBe('the-gauntlet');
    }
    // Deterministic: same number → same beat.
    expect(buildLevel(137).signature).toBe(buildLevel(137).signature);
    expect(buildLevel(250).signature).toBeUndefined(); // the peaceful finale
  });

  it('level 250 is the peaceful finale — no traps', () => {
    const finale = buildLevel(250);
    expect((finale.hazards ?? []).length).toBe(0);
    expect(portalReachable(finale)).toBe(true);
  });
});
