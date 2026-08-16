import { describe, expect, it } from 'vitest';
import { TUTORIALS } from './tutorials';
import type { LevelData } from '../../core/types';

// Below the grid is a bottomless void (death), NOT solid ground — so unlike
// the composer's coarse check we must NOT let the player "walk" the pit floor.
const cell = (grid: string[], x: number, y: number): string => grid[y]?.[x] ?? '.';

const standable = (grid: string[], x: number, y: number): boolean =>
  cell(grid, x, y) !== '#' && cell(grid, x, y + 1) === '#';

/** Stamp the tutorials' dynamic platforms into a grid copy so reachability
 *  sees the intended routes: one-way / falling / breakable platforms are
 *  solid footing, and a horizontal mover paves its whole travel corridor. */
function withDynamics(data: LevelData): string[] {
  const rows = data.grid.map((r) => r.split(''));
  const stamp = (x: number, y: number) => {
    if (y >= 0 && y < rows.length && x >= 0 && x < rows[0].length && rows[y][x] !== '#') {
      rows[y][x] = '#';
    }
  };
  for (const d of data.dynamics ?? []) {
    const y = Math.round(d.y);
    const w = Math.max(1, Math.round(d.w ?? 1));
    if (d.type === 'mover' && d.axis === 'x') {
      const span = w + Math.round(d.range ?? 0);
      for (let i = 0; i <= span; i++) stamp(Math.round(d.x) + i, y);
    } else if (
      d.type === 'oneway' || d.type === 'falling' ||
      d.type === 'breakable' || d.type === 'vanish'
    ) {
      // Standable footing for at least part of the cycle — a fair route.
      for (let i = 0; i < w; i++) stamp(Math.round(d.x) + i, y);
    }
    // 'fake' is intentionally NOT stamped: it's a lie you fall through.
  }
  return rows.map((r) => r.join(''));
}

/** Reachability with jump-up ≤3, fall ≤9, horizontal ≤5 — proves every
 *  hand-authored tutorial is genuinely beatable (dynamics included). */
function portalReachable(data: LevelData): boolean {
  const grid = withDynamics(data);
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

describe('hand-authored tutorials 6–29', () => {
  it('cover levels 6..29 in order', () => {
    expect(TUTORIALS.map((t) => t.id)).toEqual(
      Array.from({ length: 24 }, (_, i) => 6 + i),
    );
  });

  it('each has exactly one spawn and one portal', () => {
    for (const t of TUTORIALS) {
      const flat = t.grid.join('');
      expect((flat.match(/P/g) || []).length, `level ${t.id} spawn`).toBe(1);
      expect((flat.match(/E/g) || []).length, `level ${t.id} portal`).toBe(1);
    }
  });

  it('are all beatable (portal reachable from spawn)', () => {
    for (const t of TUTORIALS) {
      expect(portalReachable(t), `level ${t.id} "${t.name}" reachable`).toBe(true);
    }
  });
});
