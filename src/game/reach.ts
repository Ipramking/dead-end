// ─────────────────────────────────────────────────────────────
// REACHABILITY — the shared fairness oracle (design §14).
// A coarse platformer BFS proving the portal is reachable from spawn:
// from a standable tile you can reach any standable tile within jump-up
// (≤3), fall (≤9) and horizontal run+jump (≤5). Below the grid is a
// bottomless VOID (death), never walkable ground.
//
// Dynamic platforms are stamped into a grid copy so the check sees the
// INTENDED routes: solid movers/one-ways/falling/breakable/vanish/ghost
// give footing (a horizontal mover paves its whole travel corridor); a
// 'fake' platform is a lie you fall through, so it is NOT stamped. This is
// what lets the oracle validate trapdoors: a trapdoor is a 'falling'
// platform, so it reads as solid footing here (it only opens once stepped
// on, in play). Both the composer and the tutorials share this one oracle.
//
// Out-of-bounds reads as solid ('#') — the original composer heuristic; the
// composer's real fairness comes from construction (jumpable gaps + 1-tile
// steps), this BFS is the sanity net that catches a walled-off portal.
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../core/types';

const cell = (grid: string[], x: number, y: number): string => grid[y]?.[x] ?? '#';

const standable = (grid: string[], x: number, y: number): boolean =>
  cell(grid, x, y) !== '#' && cell(grid, x, y + 1) === '#';

/** A grid copy with dynamic platforms stamped in as solid footing. */
export function stampDynamics(data: LevelData): string[] {
  const rows = data.grid.map((r) => r.split(''));
  const H = rows.length;
  const W = rows[0]?.length ?? 0;
  // Only pave EMPTY space — never clobber solid, spawn ('P') or portal ('E').
  const stamp = (x: number, y: number) => {
    if (y >= 0 && y < H && x >= 0 && x < W && rows[y][x] === '.') rows[y][x] = '#';
  };
  for (const d of data.dynamics ?? []) {
    if (d.type === 'fake') continue; // a lie you fall through — no footing
    const y = Math.round(d.y);
    const w = Math.max(1, Math.round(d.w ?? 3));
    if (d.type === 'mover' && (d.axis ?? 'x') === 'x') {
      const span = w + Math.round(d.range ?? 0);
      for (let i = 0; i <= span; i++) stamp(Math.round(d.x) + i, y);
    } else if (d.type === 'mover') {
      // Vertical elevator: footing exists along its whole travel column.
      const range = Math.round(d.range ?? 0);
      for (let j = 0; j <= range; j++) for (let i = 0; i < w; i++) stamp(Math.round(d.x) + i, y + j);
    } else {
      // oneway / falling / breakable / vanish / ghost / door: solid footing.
      for (let i = 0; i < w; i++) stamp(Math.round(d.x) + i, y);
    }
  }
  return rows.map((r) => r.join(''));
}

/** Is the exit reachable from spawn, accounting for dynamic footing? */
export function portalReachable(data: LevelData): boolean {
  const grid = stampDynamics(data);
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
