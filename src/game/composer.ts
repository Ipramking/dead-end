// ─────────────────────────────────────────────────────────────
// LEVEL COMPOSER  (design §15, §16 — 250 levels from few pieces)
// buildLevel(n) reads planFor(n) and deterministically assembles a
// NON-LINEAR level from the module vocabulary. Fairness (§14) is
// guaranteed by construction: a continuous floored PATH the player can
// always walk (jumpable gaps + 1-tile steps), snaking right/up/left/down,
// then decorated with AVOIDABLE deception scaled by the plan.
//
// Deterministic (seed = level number) → a level is identical every
// attempt, so it is learnable however brutal.
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../core/types';
import { GridBuilder } from './modules';
import { planFor, type LevelPlan } from './levelPlan';

export const TOTAL_LEVELS = 250;

/** Small deterministic PRNG (LCG) → floats in [0, 1). */
function makeRng(seed: number): () => number {
  let s = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Build a level for a 1-based level number. */
export function buildLevel(n: number): LevelData {
  const rng = makeRng(Math.imul(n, 2654435761) >>> 0);
  const plan = planFor(n);
  const b = new GridBuilder(plan.cols, plan.rows);

  const peaceful = plan.special === 'peaceful';
  // The director picks this level's guaranteed signature beat up front (seeded
  // separately so it never shifts the rest of the layout's RNG). Wall levels
  // get the curated gauntlet; the finale has none.
  let beat: string | undefined = peaceful ? undefined
    : plan.special === 'wall' ? 'the-gauntlet' : pickBeat(n);
  const nl = peaceful ? 0.04 : plan.nonlinearity;
  const pUp = 0.12 + nl * 0.12;
  const pDown = 0.1 + nl * 0.1;
  const pTurn = nl * 0.13; // backtracking / loops grow with progression
  const pGap = peaceful ? 0.06 : 0.14 + nl * 0.18;
  const hazardChance = plan.pathLength > 0 ? Math.min(0.55, plan.trapTarget / plan.pathLength) : 0;

  // Mark walk tiles first; floors are laid in a post-pass so a weaving path
  // can never erase the floor supporting an earlier pass.
  const path = new Set<string>();
  const pathList: Array<[number, number]> = [];
  const walk = (x: number, y: number) => {
    b.set(x, y, '.');
    path.add(`${x},${y}`);
    pathList.push([x, y]);
  };

  let x = 3;
  let y = plan.rows - 5;
  let dir: 1 | -1 = 1;
  const spawnX = x;
  const spawnY = y;
  walk(x, y);
  let lastGapLanding = -10;

  // Vertical-shaft state: when active, the path commits to a sustained climb
  // (or descent) as a SWITCHBACK staircase inside a narrow x-band — the player
  // must genuinely go up/down, not just drift right (design: multi-directional).
  let shaft = 0;                 // steps remaining; >0 = climbing, <0 = descending
  let bandLo = 0, bandHi = 0;    // the switchback's horizontal band

  // Flip-gravity chamber state: lay a flat floored run now, stamp the ceiling +
  // blocking wall + pads after floors are known. GZ_HEAD = floor→ceiling gap.
  const GZ_W = 11, GZ_HEAD = 6;
  let flat = 0, flatStartX = 0;
  const chambers: Array<{ x0: number; x1: number; y: number }> = [];

  for (let i = 0; i < plan.pathLength; i++) {
    if (x <= 2) dir = 1;
    if (x >= plan.cols - 3) dir = -1;

    // Maybe START a shaft: needs vertical room and a quiet stretch ahead.
    if (
      shaft === 0 && flat === 0 && !peaceful && plan.mechanics.shafts &&
      i < plan.pathLength - 6 && y > 8 && y < plan.rows - 8 && rng() < 0.04
    ) {
      const climb = rng() < 0.55; // climbs a touch more often than it drops
      shaft = (climb ? 1 : -1) * (4 + Math.floor(rng() * 5)); // 4..8 steps tall
      bandLo = Math.max(2, x - 1);
      bandHi = Math.min(plan.cols - 3, x + 3);
    }

    // Maybe START a gravity chamber: a flat rightward run with headroom.
    if (
      shaft === 0 && flat === 0 && !peaceful && plan.mechanics.gravityZones &&
      dir === 1 && i < plan.pathLength - GZ_W - 2 && y >= GZ_HEAD + 2 &&
      y < plan.rows - 4 && x + GZ_W + 2 < plan.cols - 3 && rng() < 0.03
    ) {
      flat = GZ_W;
      flatStartX = x;
    }

    const r = rng();
    if (flat > 0) {
      // Lay one flat floored tile (constant elevation) for the chamber.
      x = Math.min(plan.cols - 3, x + 1);
      walk(x, y);
      flat -= 1;
      if (flat === 0) chambers.push({ x0: flatStartX, x1: x, y });
    } else if (shaft !== 0) {
      // One switchback step: move sideways within the band (bounce off edges),
      // change elevation by one — a diagonal step always has footing below.
      const climbing = shaft > 0;
      if (x <= bandLo) dir = 1; else if (x >= bandHi) dir = -1;
      x += dir;
      y += climbing ? -1 : 1;
      x = Math.max(bandLo, Math.min(bandHi, x));
      y = Math.max(4, Math.min(plan.rows - 5, y));
      walk(x, y);
      shaft += climbing ? -1 : 1;
    } else if (r < pUp && y > 4) {
      x += dir; y -= 1; walk(x, y);
    } else if (r < pUp + pDown && y < plan.rows - 5) {
      x += dir; walk(x, y);
      y += 1 + (rng() < 0.4 ? 1 : 0);
      walk(x, y);
    } else if (r < pUp + pDown + pTurn) {
      dir = (dir === 1 ? -1 : 1);
      x += dir; walk(x, y);
    } else if (rng() < pGap) {
      const gap = 1 + Math.floor(rng() * plan.gapMax);
      const startX = x;
      x = Math.max(2, Math.min(plan.cols - 3, x + dir * (gap + 1)));
      walk(x, y);
      lastGapLanding = x;
      bridgeGap(b, plan, Math.min(startX, x) + 1, y, gap, rng);
    } else {
      x += dir; walk(x, y);
    }
    x = Math.max(2, Math.min(plan.cols - 3, x));

    if (!peaceful && i < plan.pathLength - 1 && rng() < hazardChance && x !== lastGapLanding && x > 4) {
      decorate(b, plan, x, y, rng);
    }

    // Optional ledge above the path. Usually a real one-way bonus route — but
    // sometimes an identical-looking FAKE that drops you back onto the path
    // (harmless, since the spine is right below; it just teaches "not every
    // ledge is real"). Deception in the generated terrain, not just set-pieces.
    if (!peaceful && plan.mechanics.oneway && y > 5 && rng() < 0.06) {
      const lie = plan.mechanics.fakes && rng() < 0.4;
      b.dynamic({ type: lie ? 'fake' : 'oneway', x: x - 1, y: y - 3, w: 3, h: 0.5 });
    }
  }

  // The portal is the path tile FARTHEST from spawn (never adjacent to it).
  let portalX = x;
  let portalY = y;
  let best = -1;
  for (const [px, py] of pathList) {
    const d = (px - spawnX) ** 2 + (py - spawnY) ** 2;
    if (d > best) { best = d; portalX = px; portalY = py; }
  }

  // Post-pass: every path tile gets a solid floor directly below, UNLESS the
  // tile below is itself path (a drop point). Floors are only added here, so
  // nothing overwrites them. Some floor tiles become TRAPDOORS: they look
  // exactly like solid floor but are a `falling` platform that drops out once
  // you stand on it, leaving a 1-tile hole to a void. Only placed with solid
  // floor on BOTH sides (so it's crossable by not dawdling / a small hop) and
  // never under spawn or the portal — fair by construction, deadly by surprise.
  const flooredNeighbour = (nx: number, ny: number) =>
    path.has(`${nx},${ny}`) && !path.has(`${nx},${ny + 1}`);
  // Chamber floor tiles must stay solid (no trapdoors inside a gravity chamber).
  const chamberTile = new Set<string>();
  for (const c of chambers) for (let px = c.x0; px <= c.x1; px++) chamberTile.add(`${px},${c.y}`);
  const traps = new Set<string>();
  for (const key of path) {
    const [px, py] = key.split(',').map(Number);
    if (path.has(`${px},${py + 1}`)) continue; // a drop point — no floor here
    const isEndTile = (px === spawnX && py === spawnY) || (px === portalX && py === portalY);
    const canTrapdoor =
      !peaceful && plan.mechanics.trapdoor && !isEndTile &&
      Math.abs(px - spawnX) > 3 &&
      flooredNeighbour(px - 1, py) && flooredNeighbour(px + 1, py) &&
      !traps.has(`${px - 1},${py}`) && !traps.has(`${px + 1},${py}`) && // no adjacent trapdoors
      !chamberTile.has(`${px},${py}`) && // keep gravity-chamber floors solid
      rng() < 0.06;
    if (canTrapdoor) {
      b.dynamic({ type: 'falling', x: px, y: py + 1, w: 1, h: 0.5, breakDelay: 0.4, respawn: 2.5 });
      traps.add(`${px},${py}`);
    } else {
      b.set(px, py + 1, '#');
    }
  }

  // Force floor under spawn + portal, then write the P/E chars LAST so the
  // floor writes can never clobber them.
  b.set(spawnX, spawnY + 1, '#');
  b.set(portalX, portalY + 1, '#');
  for (let k = b.hazards.length - 1; k >= 0; k--) {
    if (b.hazards[k].x === portalX && b.hazards[k].y === portalY) b.hazards.splice(k, 1);
  }
  b.spawn(spawnX, spawnY);
  b.portal(portalX, portalY);

  // Stamp any recorded flip-gravity chambers now that floors + P/E are set. A
  // chamber roofs its flat run, drops a wall too tall to jump across the floor,
  // and adds a pad to flip UP onto the ceiling + a pad to flip back DOWN past
  // the wall. Skip if the overhead got used, or spawn/portal sits inside — the
  // run then just stays ordinary floor (still valid). The gravity-aware oracle
  // proves the ceiling route, so it remains beatable.
  for (const c of chambers) {
    const ceil = c.y - GZ_HEAD;
    const walk = ceil + 1;
    const wallX = Math.floor((c.x0 + c.x1) / 2);
    if (ceil < 1) continue;
    let clear = true;
    for (let px = c.x0; px <= c.x1 && clear; px++) {
      for (let py = ceil; py < c.y && clear; py++) if (b.get(px, py) !== '.') clear = false;
      if (b.get(px, c.y + 1) !== '#') clear = false; // the run must be floored
      if ((spawnY === c.y || portalY === c.y) &&
          (spawnX >= c.x0 && spawnX <= c.x1 || portalX >= c.x0 && portalX <= c.x1)) clear = false;
    }
    if (!clear) continue;
    for (let px = c.x0; px <= c.x1; px++) b.set(px, ceil, '#');       // ceiling slab
    for (let py = walk + 1; py <= c.y; py++) b.set(wallX, py, '#');   // wall (leaves `walk` clear)
    b.set(c.x0 + 1, c.y, 'G');     // flip UP to the ceiling
    b.set(c.x1 - 1, walk, 'G');    // flip back DOWN past the wall
  }

  const isEnd = (px: number, py: number) =>
    (px === portalX && py === portalY) || (px === spawnX && py === spawnY);

  // A decoy exit somewhere along the path (never the spawn or the real exit).
  // The 'the-exit-lies' signature forces one (rng() still called → no RNG shift).
  if (!peaceful && plan.mechanics.fakePortal && pathList.length > 8 && (rng() < 0.5 || beat === 'the-exit-lies')) {
    for (let tries = 0; tries < 8; tries++) {
      const [fx, fy] = pathList[Math.floor(rng() * pathList.length)];
      if ((fx - spawnX) ** 2 + (fy - spawnY) ** 2 > 64 && !isEnd(fx, fy)) { b.fakePortal(fx, fy); break; }
    }
  }

  // Mid-level checkpoints spaced along long paths, plus the odd decoy.
  if (!peaceful && plan.mechanics.checkpoints) {
    for (let idx = 50; idx < pathList.length - 10; idx += 50) {
      const [cx, cy] = pathList[idx];
      if (!isEnd(cx, cy)) b.checkpoint(cx, cy);
    }
  }
  if (!peaceful && plan.mechanics.fakeCheckpoint && pathList.length > 20 && (rng() < 0.4 || beat === 'fake-save')) {
    const [fx, fy] = pathList[Math.floor(rng() * pathList.length)];
    if (!isEnd(fx, fy)) b.fakeCheckpoint(fx, fy);
  }

  // ── DIRECTOR: guarantee this level's signature beat exists (design §11, §38).
  // Hazard/dynamic beats land on a mid-path floored tile; portal/checkpoint
  // beats are forced in their blocks above. Wall levels get a curated gauntlet
  // (a trap combination) with a mercy checkpoint just before it.
  let fakeDeathTile: [number, number] | null = null;
  if (!peaceful) {
    const tile = signatureTile(b, pathList, spawnX, spawnY, portalX, portalY);
    const hazardBeats = ['floor-vanishes', 'hidden-ambush', 'behind-you', 'punish-waiting', 'punish-rushing', 'floor-bites'];
    if (beat === 'fake-death' && tile) {
      fakeDeathTile = tile; // recorded onto data below — pure theatre, no geometry
    } else if (beat === 'the-gauntlet' && tile) {
      const [gx, gy] = tile;
      placeCombo(b, plan, gx, gy, rng);
      // Mercy: a checkpoint a few tiles before the gauntlet so the wall is fair.
      for (let k = 0; k < pathList.length; k++) {
        const [cx, cy] = pathList[k];
        if (cx === gx - 5 && !isEnd(cx, cy) && b.get(cx, cy + 1) === '#') { b.checkpoint(cx, cy); break; }
      }
    } else if (hazardBeats.includes(beat!) && tile) {
      const [sx, sy] = tile;
      switch (beat) {
        case 'floor-vanishes':
          b.set(sx, sy + 1, '.'); // open the floor…
          b.dynamic({ type: 'falling', x: sx, y: sy + 1, w: 1, h: 0.5, breakDelay: 0.4, respawn: 2.5 }); // …behind a trapdoor lid
          break;
        case 'hidden-ambush': b.spike(sx, sy, { hiddenUntilNear: true }); break;
        case 'behind-you': b.spike(sx, sy, { armAfterPass: true }); break;
        case 'punish-waiting': b.spike(sx, sy, { trigger: 'idle' }); break;
        case 'punish-rushing': b.spike(sx, sy, { trigger: 'speed' }); break;
        case 'floor-bites': b.hazard({ kind: 'zone', x: sx, y: sy, w: 1, h: 1, trigger: 'idle', triggerIdle: 1.1 }); break;
      }
    } else if ((hazardBeats.includes(beat!) || beat === 'the-gauntlet' || beat === 'fake-death') && !tile && plan.mechanics.fakePortal) {
      // No usable tile — fall back to a decoy exit (needs no floored tile).
      for (const [fx, fy] of pathList) {
        if ((fx - spawnX) ** 2 + (fy - spawnY) ** 2 > 64 && !isEnd(fx, fy)) { b.fakePortal(fx, fy); beat = 'the-exit-lies'; break; }
      }
    }
  }

  const data = b.toLevelData(n, `Level ${n}`);

  // A SKITTISH exit: the portal flees to 1–2 other reachable, FLOORED path
  // tiles as you close in, then settles. Targets are on the guaranteed spine
  // (so always reachable) and land on solid floor (so you can stand to catch
  // it). Fair chase, deceptive surprise (design §7).
  if (!peaceful && plan.mechanics.movingDoor && pathList.length > 12 && (rng() < 0.45 || beat === 'the-exit-runs')) {
    const willBeFloored = (px: number, py: number) => !path.has(`${px},${py + 1}`);
    const targets: Array<{ x: number; y: number }> = [];
    for (let tries = 0; tries < 40 && targets.length < 2; tries++) {
      const [fx, fy] = pathList[Math.floor(rng() * pathList.length)];
      const far = (fx - portalX) ** 2 + (fy - portalY) ** 2 > 36; // >6 tiles from the real exit
      if (far && !isEnd(fx, fy) && willBeFloored(fx, fy) && !targets.some((t) => t.x === fx && t.y === fy)) {
        targets.push({ x: fx, y: fy });
      }
    }
    if (targets.length) data.portalMoves = targets;
  }

  if (fakeDeathTile) data.fakeDeath = { x: fakeDeathTile[0], y: fakeDeathTile[1] };
  data.signature = beat;
  return data;
}

// ── The director's beat vocabulary (design §38). Each is a guaranteed
// "memorable moment"; the set available grows with the mechanic unlocks. ──
function beatsFor(level: number): string[] {
  const list: string[] = [];
  if (level >= 14) list.push('floor-vanishes');   // the safe platform disappears
  if (level >= 22) list.push('the-exit-lies');     // a decoy portal
  if (level >= 35) list.push('hidden-ambush');     // spikes appear on approach
  if (level >= 41) list.push('behind-you');        // deadly only when you return
  if (level >= 48) list.push('punish-waiting', 'punish-rushing');
  if (level >= 57) list.push('fake-save');         // the checkpoint lies
  if (level >= 60) list.push('floor-bites');       // the floor kills if you loiter
  if (level >= 66) list.push('fake-death');        // the game pretends to kill you
  if (level >= 70) list.push('the-exit-runs');     // the portal flees
  if (list.length === 0) list.push('the-exit-lies'); // earliest composed levels
  return list;
}

/** Deterministic signature pick — seeded separately from the layout RNG so it
 *  never perturbs the rest of the level. */
function pickBeat(n: number): string {
  const pick = makeRng(Math.imul(n, 40503) >>> 0);
  const list = beatsFor(planFor(n).level);
  return list[Math.floor(pick() * list.length)];
}

/** A mid-path, floored, walkable tile (not spawn/portal/pad/wall) to stamp a
 *  signature hazard onto. Scans outward from the middle. Null if none fits. */
function signatureTile(
  b: GridBuilder, pathList: Array<[number, number]>,
  spawnX: number, spawnY: number, portalX: number, portalY: number,
): [number, number] | null {
  const mid = Math.floor(pathList.length / 2);
  for (let off = 0; off < pathList.length; off++) {
    for (const idx of [mid + off, mid - off]) {
      if (idx < 1 || idx >= pathList.length) continue;
      const [px, py] = pathList[idx];
      if ((px === spawnX && py === spawnY) || (px === portalX && py === portalY)) continue;
      if (Math.abs(px - spawnX) < 5) continue;
      if (b.get(px, py) !== '.') continue;      // walkable, not a pad/wall/exit
      if (b.get(px, py + 1) !== '#') continue;   // floored (standable)
      return [px, py];
    }
  }
  return null;
}

/** Optionally ferry / bridge a gap (moving platform or invisible bridge) — or
 *  span it with a LIE. Every gap here is jumpable on its own, so a fake bridge
 *  is pure bait: step on it expecting footing and you drop through (§4). The
 *  reachability oracle never stamps a fake, so the real jump route always
 *  validates. */
function bridgeGap(b: GridBuilder, plan: LevelPlan, mx: number, y: number, gap: number, rng: () => number): void {
  if (gap < 2) return;
  const r = rng();
  if (plan.mechanics.movers && r < 0.30) {
    // Sometimes it looks stationary — a solid ledge across the gap — until you
    // land, then it slides. (Only from level 40, once the player trusts movers.)
    const ridden = plan.level >= 40 && rng() < 0.35;
    b.dynamic({ type: 'mover', x: mx, y: y + 1, w: 2, h: 0.5, axis: 'x', range: gap, speed: 70, ...(ridden ? { startWhen: 'ridden' as const } : {}) });
  } else if (plan.mechanics.falling && r < 0.52) {
    // A crumbling bridge — cross before it drops (the gap is jumpable anyway).
    b.dynamic({ type: 'falling', x: mx - 1, y: y + 1, w: gap + 1, h: 0.5, breakDelay: 0.5, respawn: 2 });
  } else if (plan.mechanics.invisible && r < 0.68) {
    // An invisible bridge — the gap is crossable if you dare walk it (§4).
    b.dynamic({ type: 'ghost', x: mx - 1, y: y + 1, w: gap + 1, h: 0.5 });
  } else if (plan.mechanics.fakes && r < 0.86) {
    // A FAKE bridge — looks like solid footing across the gap, isn't. Jump it.
    b.dynamic({ type: 'fake', x: mx - 1, y: y + 1, w: gap + 1, h: 0.5 });
  }
}

/** Place one avoidable hazard on a walk tile (jump it, or learn it lies). */
function decorate(b: GridBuilder, plan: LevelPlan, x: number, y: number, rng: () => number): void {
  const m = plan.mechanics;
  // Late levels earn deliberate COMBINATIONS: two coordinated hazards whose
  // danger comes from timing them together, not from raw spike count (design).
  if (m.combos && rng() < 0.22) {
    placeCombo(b, plan, x, y, rng);
    return;
  }
  const roll = rng();
  // ── HONEST timing hazards — now the MINORITY (~20%). They read as
  //    dangerous and ARE; they're the fair, telegraphed timing challenges. ──
  if (m.crushers && roll < 0.04) {
    // A block that slams down onto the path — pass under on the up-beat.
    b.hazard({ kind: 'crusher', x: x - 1, y: y - 4, w: 2, h: 2, axis: 'y', range: 3, speed: 170 });
  } else if (m.walls && roll < 0.07) {
    // A crushing WALL that sweeps sideways across the path — time the open beat.
    b.hazard({ kind: 'crusher', x: x - 2, y: y - 2, w: 1.2, h: 3, axis: 'x', range: 4, speed: 150 });
  } else if (m.projectiles && roll < 0.10) {
    // A turret raining timed shots down the column — cross between them.
    b.hazard({ kind: 'shooter', x, y: y - 4, w: 1, h: 1, dirX: 0, dirY: 1, interval: 1.4, speed: 150 });
  } else if (m.lasers && roll < 0.14) {
    // A vertical beam over the path — cross it on the off-beat (timing).
    b.hazard({ kind: 'laser', x, y: y - 3, w: 1, h: 4, onTime: 1.0, offTime: 1.1, phase: rng() });
  } else if (m.blades && roll < 0.20) {
    b.hazard({ kind: 'blade', x, y: y - 1, w: 1.4, h: 1.4, rotate: true, speed: 200 });

  // ── DECEPTIVE hazards now DOMINATE (~76%). A visible spike can no longer be
  //    trusted: most are lies, ambushes, or armed by what you DO. The player
  //    must READ each one, not react to its silhouette (design §4). ──
  } else if (m.triggered && roll < 0.32) {
    // Sits inert, springs from behaviour: dawdling (idle) or sprinting (speed).
    const trigger = rng() < 0.5 ? 'idle' : 'speed';
    b.spike(x, y, { trigger });
  } else if (m.treacherousFloor && roll < 0.40) {
    // Safe-LOOKING floor with an invisible kill zone — only bites if you loiter.
    b.hazard({ kind: 'zone', x, y, w: 1, h: 1, trigger: 'idle', triggerIdle: 1.1 });
  } else if (m.fakes && roll < 0.62) {
    b.spike(x, y, { harmless: true }); // looks lethal, is HARMLESS — walk through it
  } else if (m.hidden && roll < 0.76) {
    b.spike(x, y, { hiddenUntilNear: true }); // nothing there… until you're close
  } else if (m.delayed && roll < 0.88) {
    b.spike(x, y, { armAfterPass: true }); // safe going, deadly on the way back
  } else if (m.safeLand && roll < 0.96) {
    b.spike(x, y, { landable: true }); // deadly-looking, but the TOP is the safe route
  } else {
    b.spike(x, y); // a genuinely lethal, honest spike — now rare (~4%)
  }
}

/** A COMBINATION: two coordinated hazards forming a timing set-piece. Hazards
 *  never alter the terrain spine (the reachability oracle ignores them), so
 *  every combo is beatable by observation + timing — the difficulty is the
 *  interplay, not the count (design: "combinations and timing, not hundreds of
 *  spikes"). The secondary element sits a couple tiles ahead, clamped in-bounds. */
function placeCombo(b: GridBuilder, plan: LevelPlan, x: number, y: number, rng: () => number): void {
  const m = plan.mechanics;
  const ahead = Math.min(plan.cols - 2, x + 2);
  const pick = rng();

  if (pick < 0.25 && m.blades && m.hidden) {
    // Duck the spinning blade — then ground spikes reveal just past it.
    b.hazard({ kind: 'blade', x, y: y - 1, w: 1.4, h: 1.4, rotate: true, speed: 210 });
    b.spike(ahead, y, { hiddenUntilNear: true });
  } else if (pick < 0.5 && m.projectiles && m.lasers) {
    // Cross-fire: a turret raining down while a beam toggles just past it.
    b.hazard({ kind: 'shooter', x, y: y - 4, w: 1, h: 1, dirX: 0, dirY: 1, interval: 1.3, speed: 160 });
    b.hazard({ kind: 'laser', x: ahead, y: y - 3, w: 1, h: 4, onTime: 1.0, offTime: 1.1, phase: rng() });
  } else if (pick < 0.72 && m.fakes) {
    // The obvious spike lies; the very next one is real (and hides until near).
    b.spike(x, y, { harmless: true });
    b.spike(Math.min(plan.cols - 2, x + 1), y, { hiddenUntilNear: true });
  } else if (m.crushers && m.lasers) {
    // A slam paired with a beam — thread the gap between both timings.
    b.hazard({ kind: 'crusher', x: x - 1, y: y - 4, w: 2, h: 2, axis: 'y', range: 3, speed: 175 });
    b.hazard({ kind: 'laser', x: ahead, y: y - 3, w: 1, h: 4, onTime: 0.9, offTime: 1.2, phase: rng() });
  } else {
    // Always-available fallback pair: a blade over a turret's line of fire.
    b.hazard({ kind: 'blade', x, y: y - 1, w: 1.4, h: 1.4, rotate: true, speed: 200 });
    b.hazard({ kind: 'shooter', x: ahead, y: y - 4, w: 1, h: 1, dirX: 0, dirY: 1, interval: 1.5, speed: 150 });
  }
}
