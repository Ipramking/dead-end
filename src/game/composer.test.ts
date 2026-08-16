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

  it('level 250 is the peaceful finale — no traps', () => {
    const finale = buildLevel(250);
    expect((finale.hazards ?? []).length).toBe(0);
    expect(portalReachable(finale)).toBe(true);
  });
});
