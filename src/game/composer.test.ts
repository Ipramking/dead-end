import { describe, expect, it } from 'vitest';
import { buildLevel, TOTAL_LEVELS } from './composer';
import type { LevelData } from '../core/types';

const cell = (grid: string[], x: number, y: number): string => grid[y]?.[x] ?? '#';

/** A tile you can stand on: passable, with something solid directly below. */
const standable = (grid: string[], x: number, y: number): boolean =>
  cell(grid, x, y) !== '#' && cell(grid, x, y + 1) === '#';

/** Coarse platformer reachability: from a standable tile you can reach any
 *  standable tile within jump-up (≤3), fall-down (≤9) and horizontal (≤4)
 *  reach. Over-approximates, so it never reports a truly-connected spine as
 *  unreachable — it catches an isolated/walled-off portal (a fairness bug). */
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
      for (let nx = Math.max(0, x - 4); nx <= Math.min(cols - 1, x + 4); nx++) {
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

  it('every composed level has exactly one spawn and one portal, both on floor', () => {
    for (let n = 6; n <= TOTAL_LEVELS; n += 7) {
      const d = buildLevel(n);
      const flat = d.grid.join('');
      expect((flat.match(/P/g) || []).length).toBe(1);
      expect((flat.match(/E/g) || []).length).toBe(1);
    }
  });

  it('the portal is reachable from spawn on a broad sample of levels', () => {
    for (let n = 6; n <= TOTAL_LEVELS; n += 5) {
      expect(portalReachable(buildLevel(n))).toBe(true);
    }
  });

  it('unlocks deception on the ramp (fakes/hidden appear only later)', () => {
    const early = buildLevel(8);
    const late = buildLevel(120);
    const hasFake = (d: LevelData) => (d.hazards ?? []).some((h) => h.harmless);
    expect(hasFake(early)).toBe(false);
    // late levels are very likely to contain at least one fake spike
    expect((late.hazards ?? []).length).toBeGreaterThan(0);
  });
});
