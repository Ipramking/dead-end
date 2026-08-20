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
      // Footing paves the whole travel corridor — range may be negative (moves left).
      const range = Math.round(d.range ?? 0);
      const x0 = Math.round(d.x) + Math.min(0, range);
      const x1 = Math.round(d.x) + Math.max(0, range) + (w - 1);
      for (let i = x0; i <= x1; i++) stamp(i, y);
    } else if (d.type === 'mover') {
      // Vertical elevator: footing exists along its whole travel column
      // (range may be negative — travels upward from its base).
      const range = Math.round(d.range ?? 0);
      const y0 = y + Math.min(0, range);
      const y1 = y + Math.max(0, range);
      for (let j = y0; j <= y1; j++) for (let i = 0; i < w; i++) stamp(Math.round(d.x) + i, j);
    } else {
      // oneway / falling / breakable / vanish / ghost / door: solid footing.
      for (let i = 0; i < w; i++) stamp(Math.round(d.x) + i, y);
    }
  }
  return rows.map((r) => r.join(''));
}


/** Is the exit reachable from spawn? Gravity-aware: a state is (x, y, g) where
 *  g is the gravity direction (0 down, 1 up). Stepping a gravity pad ('G')
 *  flips g in place; the player then "falls" in the new direction to the next
 *  surface. With no pads the BFS never leaves g=0, so ordinary levels behave
 *  exactly as before. Jump reaches ≤3 against gravity, a fall ≤9 with it. */
export function portalReachable(data: LevelData, strict = false): boolean {
  const grid = stampDynamics(data);
  const rows = grid.length;
  const cols = grid[0].length;
  // In STRICT mode, out-of-bounds reads as VOID ('.') — the BFS may not "walk"
  // the bottom of a bottomless pit as if it were ground. Lenient mode (default,
  // the production gate) treats OOB as solid, matching how the composer builds.
  const oob = strict ? '.' : '#';
  const at = (x: number, y: number): string => grid[y]?.[x] ?? oob;
  const standable = (x: number, y: number, g: 0 | 1): boolean =>
    at(x, y) !== '#' && (g === 0 ? at(x, y + 1) : at(x, y - 1)) === '#';

  let sx = -1, sy = -1, ex = -1, ey = -1;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const c = grid[y][x];
      if (c === 'P') { sx = x; sy = y; }
      if (c === 'E') { ex = x; ey = y; }
    }
  }
  if (sx < 0 || ex < 0) return false;

  // Teleporters route the player from a source tile to a destination — the
  // oracle can't "walk" them, so model them explicitly: reaching within an
  // envelope of a source lets you drop onto the destination's landing surface.
  const teles = (data.teleporters ?? []).map((t) => ({
    sx: Math.round(t.x), sy: Math.round(t.y),
    dx: Math.round(t.toX), dy: Math.round(t.toY),
  }));

  const keyOf = (x: number, y: number, g: 0 | 1) => `${x},${y},${g}`;
  const seen = new Set<string>([keyOf(sx, sy, 0)]);
  const q: Array<[number, number, 0 | 1]> = [[sx, sy, 0]];
  while (q.length) {
    const [x, y, g] = q.shift()!;
    if (x === ex && y === ey) return true;

    // A gravity pad flips you where you stand; you then fall in the new
    // gravity — modelled as an in-air node the expansion below falls from.
    if (at(x, y) === 'G') {
      const ng: 0 | 1 = g === 0 ? 1 : 0;
      const k = keyOf(x, y, ng);
      if (!seen.has(k)) { seen.add(k); q.push([x, y, ng]); }
    }

    // Teleporters: if a source is within reach (you can move/fall into it), you
    // arrive at the destination and settle onto footing there. Enqueue any
    // standable tile in a window around the destination — a mover the dest lands
    // in will carry you to its usable surface (its stamped column's top).
    for (const t of teles) {
      if (t.sy < y - 5 || t.sy > y + 9 || Math.abs(t.sx - x) > 5) continue;
      for (let ly = Math.max(0, t.dy - 6); ly <= Math.min(rows - 1, t.dy + 10); ly++) {
        if (standable(t.dx, ly, 0)) {
          const k = keyOf(t.dx, ly, 0);
          if (!seen.has(k)) { seen.add(k); q.push([t.dx, ly, 0]); }
        }
      }
    }

    // Jump ≤3 against gravity, fall ≤9 with it (mirrored when flipped).
    const [loDy, hiDy] = g === 0 ? [-3, 9] : [-9, 3];
    for (let ny = Math.max(0, y + loDy); ny <= Math.min(rows - 1, y + hiDy); ny++) {
      for (let nx = Math.max(0, x - 5); nx <= Math.min(cols - 1, x + 5); nx++) {
        const k = keyOf(nx, ny, g);
        if (seen.has(k)) continue;
        if (!standable(nx, ny, g)) continue;
        seen.add(k);
        q.push([nx, ny, g]);
      }
    }
  }
  return false;
}
