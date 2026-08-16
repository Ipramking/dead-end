// ─────────────────────────────────────────────────────────────
// PHYSICS WORLD — custom, deterministic, fixed-timestep.
// We do NOT use Phaser's Arcade/Matter physics; a rage-platformer
// needs tight, predictable, re-tunable feel we fully control.
//
// Design notes:
//   • Gravity is a VECTOR. Phase 1 points it straight down, but gravity
//     flips / zones (spec §7, world 3) become a one-line change later.
//   • Collision is per-axis move-and-resolve against a solid-tile grid.
//     With fixedDt=1/120 the max per-step move (~10px) is far below the
//     32px tile size, so no tunnelling.
//   • A fixed-step accumulator keeps feel identical across framerates.
// ─────────────────────────────────────────────────────────────

import { PHYSICS, TILE } from '../core/constants';
import { vec, type Vec2 } from './vec';
import type { PhysicsBody } from './PhysicsBody';
import type { DynamicObject } from '../game/dynamics';

/** The collidable geometry a level exposes to the world. */
export interface SolidGrid {
  /** True if the tile at (tx, ty) is solid. Out-of-bounds → false (void). */
  isSolid(tx: number, ty: number): boolean;
}

export class PhysicsWorld {
  gravity: Vec2 = vec(0, PHYSICS.gravity);
  /** Moving/toggling solids resolved in addition to the tile grid. */
  dynamics: DynamicObject[] = [];
  private accumulator = 0;
  /** The dynamic platform the body currently rides (for carrying). */
  private riding: DynamicObject | null = null;

  constructor(public grid: SolidGrid) {}

  /** Drive the simulation from a variable real-frame delta (seconds).
   *  Calls `stepFn(fixedDt)` a whole number of times so game logic that
   *  runs per fixed step (input, timers) stays framerate-independent. */
  run(realDt: number, stepFn: (dt: number) => void): void {
    // Guard against huge deltas (tab was backgrounded) — clamp then cap steps.
    this.accumulator += Math.min(realDt, PHYSICS.maxStepsPerFrame * PHYSICS.fixedDt);
    let steps = 0;
    while (this.accumulator >= PHYSICS.fixedDt && steps < PHYSICS.maxStepsPerFrame) {
      stepFn(PHYSICS.fixedDt);
      this.accumulator -= PHYSICS.fixedDt;
      steps++;
    }
  }

  /** Integrate + collide a single body for one fixed step.
   *  The caller sets vel.x (movement) and vel.y jumps BEFORE calling.
   *  Dynamic platforms must already have been updated this step. */
  step(body: PhysicsBody, dt: number): void {
    // Carry the body along with the platform it was riding last step.
    if (this.riding && this.riding.isSolidNow()) {
      body.pos.x += this.riding.dx;
      body.pos.y += this.riding.dy;
    }
    this.riding = null;

    this.applyGravity(body, dt);
    this.moveXAndCollide(body, body.vel.x * dt);
    this.resolveDynamics(body, 'x', body.vel.x * dt);
    this.moveYAndCollide(body, body.vel.y * dt);
    this.resolveDynamics(body, 'y', body.vel.y * dt);
  }

  /** Resolve the body against solid dynamic platforms along one axis. */
  private resolveDynamics(body: PhysicsBody, axis: 'x' | 'y', delta: number): void {
    if (delta === 0 || this.dynamics.length === 0) return;
    const gravityPullsDown = this.gravity.y >= 0;

    for (const d of this.dynamics) {
      if (!d.isSolidNow()) continue;
      if (!(body.right > d.left && body.left < d.right && body.bottom > d.top && body.top < d.bottom)) {
        continue;
      }

      // One-way platforms: pass through sides and from below; only catch you
      // when your feet cross the top from above while falling (normal gravity).
      if (d.oneWay) {
        if (axis !== 'y' || delta <= 0 || !gravityPullsDown) continue;
        const prevBottom = body.bottom - delta;
        if (prevBottom > d.top + 5) continue; // was already inside/below → pass
        body.pos.y = d.top - body.height;
        body.vel.y = 0;
        body.onGround = true;
        this.riding = d;
        d.notifyStanding();
        continue;
      }

      if (axis === 'x') {
        if (delta > 0) { body.pos.x = d.left - body.width; body.vel.x = 0; body.againstRight = true; }
        else { body.pos.x = d.right; body.vel.x = 0; body.againstLeft = true; }
      } else if (delta > 0) {
        body.pos.y = d.top - body.height; body.vel.y = 0;
        if (gravityPullsDown) { body.onGround = true; this.riding = d; d.notifyStanding(); }
        else body.againstCeiling = true;
      } else {
        body.pos.y = d.bottom; body.vel.y = 0;
        if (gravityPullsDown) body.againstCeiling = true;
        else { body.onGround = true; this.riding = d; d.notifyStanding(); }
      }
    }
  }

  private applyGravity(body: PhysicsBody, dt: number): void {
    body.vel.x += this.gravity.x * dt;
    body.vel.y += this.gravity.y * dt;

    // Clamp speed along the gravity direction to terminal velocity.
    const gLen = Math.hypot(this.gravity.x, this.gravity.y);
    if (gLen > 0) {
      const nx = this.gravity.x / gLen;
      const ny = this.gravity.y / gLen;
      const along = body.vel.x * nx + body.vel.y * ny;
      if (along > PHYSICS.maxFallSpeed) {
        const excess = along - PHYSICS.maxFallSpeed;
        body.vel.x -= nx * excess;
        body.vel.y -= ny * excess;
      }
    }
  }

  private moveXAndCollide(body: PhysicsBody, dx: number): void {
    body.pos.x += dx;
    body.againstLeft = false;
    body.againstRight = false;
    if (dx === 0) return;

    for (const t of this.overlappingSolids(body)) {
      if (dx > 0) {
        body.pos.x = t.x * TILE - body.width;
        body.vel.x = 0;
        body.againstRight = true;
      } else {
        body.pos.x = (t.x + 1) * TILE;
        body.vel.x = 0;
        body.againstLeft = true;
      }
    }
  }

  private moveYAndCollide(body: PhysicsBody, dy: number): void {
    body.pos.y += dy;
    body.onGround = false;
    body.againstCeiling = false;
    if (dy === 0) return;

    // "Ground" is the surface gravity pulls you onto — the floor normally,
    // the ceiling once gravity is flipped. This keeps jumping/coyote correct
    // in gravity-flip levels (spec §7, world 3).
    const gravityPullsDown = this.gravity.y >= 0;
    for (const t of this.overlappingSolids(body)) {
      if (dy > 0) {
        body.pos.y = t.y * TILE - body.height;
        body.vel.y = 0;
        if (gravityPullsDown) body.onGround = true;
        else body.againstCeiling = true;
      } else {
        body.pos.y = (t.y + 1) * TILE;
        body.vel.y = 0;
        if (gravityPullsDown) body.againstCeiling = true;
        else body.onGround = true;
      }
    }
  }

  /** Tiles the body currently overlaps that are solid. */
  private overlappingSolids(body: PhysicsBody): Array<{ x: number; y: number }> {
    const eps = 0.001;
    const minTx = Math.floor(body.left / TILE);
    const maxTx = Math.floor((body.right - eps) / TILE);
    const minTy = Math.floor(body.top / TILE);
    const maxTy = Math.floor((body.bottom - eps) / TILE);

    const hits: Array<{ x: number; y: number }> = [];
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (this.grid.isSolid(tx, ty)) hits.push({ x: tx, y: ty });
      }
    }
    return hits;
  }
}
