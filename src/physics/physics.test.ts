import { describe, expect, it } from 'vitest';
import { PhysicsWorld, type SolidGrid } from './PhysicsWorld';
import { PhysicsBody } from './PhysicsBody';
import { PHYSICS, TILE } from '../core/constants';

// A floor at tile-row 10, ceiling at tile-row 0. Everything else open.
const grid: SolidGrid = {
  isSolid: (tx, ty) => (ty === 10 || ty === 0) && tx >= 0 && tx <= 20,
};

/** Settle a body for a second of simulation so it rests on a surface. */
function settle(world: PhysicsWorld, body: PhysicsBody): void {
  for (let i = 0; i < 120; i++) world.step(body, PHYSICS.fixedDt);
}

describe('gravity-aware physics (gravity-flip support)', () => {
  it('lands on the FLOOR under normal gravity', () => {
    const world = new PhysicsWorld(grid);
    const body = new PhysicsBody(5 * TILE, 2 * TILE, 22, 30);
    settle(world, body);
    expect(body.onGround).toBe(true);
    // Resting on top of row 10 → bottom sits at y = 10*TILE.
    expect(body.bottom).toBeCloseTo(10 * TILE, 0);
  });

  it('lands on the CEILING once gravity is flipped', () => {
    const world = new PhysicsWorld(grid);
    world.gravity.y = -PHYSICS.gravity; // flip
    const body = new PhysicsBody(5 * TILE, 6 * TILE, 22, 30);
    settle(world, body);
    expect(body.onGround).toBe(true);
    // Resting under row 0 → top sits at the bottom of that tile (y = TILE).
    expect(body.top).toBeCloseTo(TILE, 0);
  });

  it('does not tunnel through the floor at terminal velocity', () => {
    const world = new PhysicsWorld(grid);
    const body = new PhysicsBody(5 * TILE, 2 * TILE, 22, 30);
    body.vel.y = PHYSICS.maxFallSpeed;
    settle(world, body);
    expect(body.bottom).toBeLessThanOrEqual(10 * TILE + 0.5);
  });
});
