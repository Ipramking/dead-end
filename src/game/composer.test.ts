import { describe, expect, it } from 'vitest';
import { buildLevel, TOTAL_LEVELS } from './composer';
import type { LevelData } from '../core/types';

const cell = (grid: string[], x: number, y: number): string => grid[y]?.[x] ?? '#';

const standable = (grid: string[], x: number, y: number): boolean =>
  cell(grid, x, y) !== '#' && cell(grid, x, y + 1) === '#';

/** Coarse platformer reachability: from a standable tile you can reach any
 *  standable tile within jump-up (≤3), fall-down (≤9) and horizontal (≤5,
 *  matching the run+jump distance). Catches a walled-off / isolated portal. */
function portalReachable(data: LevelData): boolean {
  const grid = data.grid;
  const rows = grid.length;
  const cols = grid[0].length;
  let sx = -1, sy = -1, ex = -1, ey = -1;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const c = grid[y][x];
      if (c === 'P') { sx = x; sy = y; }
      if (c === 'E') { ex = x; ey = y; }
    }
  }
  if (sx < 0 || ex < 0) return false;

  const seen = new Set<string>([`${sx},${sy}`]);
  const q: Array<[number, number]> = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.shift()!;
    if (x === ex && y === ey) return true;
    for (let ny = Math.max(0, y - 3); ny <= Math.min(rows - 1, y + 9); ny++) {
      for (let nx = Math.max(0, x - 5); nx <= Math.min(cols - 1, x + 5); nx++) {
        const key = `${nx},${ny}`;
        if (seen.has(key)) continue;
        if (!standable(grid, nx, ny)) continue;
        seen.add(key);
        q.push([nx, ny]);
      }
    }
  }
  return false;
}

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

  it('level 250 is the peaceful finale — no traps', () => {
    const finale = buildLevel(250);
    expect((finale.hazards ?? []).length).toBe(0);
    expect(portalReachable(finale)).toBe(true);
  });
});
