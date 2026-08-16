import { describe, expect, it } from 'vitest';
import { PhysicsWorld, type SolidGrid } from './PhysicsWorld';
import { PhysicsBody } from './PhysicsBody';
import { PHYSICS, TILE } from '../core/constants';
import { DynamicObject } from '../game/dynamics';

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

describe('dynamic terrain', () => {
  const empty: SolidGrid = { isSolid: () => false };

  function stepBoth(world: PhysicsWorld, body: PhysicsBody, d: DynamicObject, n: number): void {
    for (let i = 0; i < n; i++) {
      d.update(PHYSICS.fixedDt);
      world.step(body, PHYSICS.fixedDt);
    }
  }

  it('carries the player along a horizontal mover', () => {
    const world = new PhysicsWorld(empty);
    const mover = new DynamicObject({ type: 'mover', x: 5, y: 10, w: 3, h: 0.5, axis: 'x', range: 4, speed: 60 });
    world.dynamics = [mover];
    // Start standing just above the platform top.
    const body = new PhysicsBody(5 * TILE + 12, 10 * TILE - 30, 22, 30);

    stepBoth(world, body, mover, 12); // settle onto it
    expect(body.onGround).toBe(true);

    const bodyX0 = body.pos.x;
    const platX0 = mover.left;
    stepBoth(world, body, mover, 40);
    // The player tracked the platform's horizontal movement (carried).
    const platMoved = mover.left - platX0;
    const bodyMoved = body.pos.x - bodyX0;
    expect(Math.abs(bodyMoved - platMoved)).toBeLessThan(4);
    expect(Math.abs(platMoved)).toBeGreaterThan(8); // it actually moved
  });

  it('lets the player fall straight through a fake platform', () => {
    const world = new PhysicsWorld(empty);
    const fake = new DynamicObject({ type: 'fake', x: 5, y: 12, w: 3, h: 0.5 });
    world.dynamics = [fake];
    const body = new PhysicsBody(5 * TILE + 12, 8 * TILE, 22, 30);
    stepBoth(world, body, fake, 60);
    expect(body.top).toBeGreaterThan(12 * TILE); // passed the fake, still falling
    expect(body.onGround).toBe(false);
  });

  it('one-way platform: land from above, but pass up through from below', () => {
    const world = new PhysicsWorld(empty);
    const ow = new DynamicObject({ type: 'oneway', x: 5, y: 10, w: 3, h: 0.5 });
    world.dynamics = [ow];

    // Falling from above → catches you on top.
    const above = new PhysicsBody(5 * TILE + 12, 8 * TILE, 22, 30);
    stepBoth(world, above, ow, 40);
    expect(above.onGround).toBe(true);
    expect(above.bottom).toBeCloseTo(10 * TILE, 0);

    // Rising from below → passes straight through (no catch).
    const below = new PhysicsBody(5 * TILE + 12, 12 * TILE, 22, 30);
    below.vel.y = -700; // launched upward
    let passed = false;
    for (let i = 0; i < 24; i++) {
      ow.update(PHYSICS.fixedDt);
      world.step(below, PHYSICS.fixedDt);
      if (below.top < 10 * TILE - 2) passed = true; // rose above the platform
    }
    expect(passed).toBe(true);
  });

  it('a falling platform drops away after you linger, then returns', () => {
    const world = new PhysicsWorld(empty);
    const f = new DynamicObject({ type: 'falling', x: 5, y: 10, w: 3, h: 0.5, breakDelay: 0.3, respawn: 0.5 });
    world.dynamics = [f];
    const body = new PhysicsBody(5 * TILE + 12, 10 * TILE - 30, 22, 30);
    stepBoth(world, body, f, 8);
    expect(body.onGround).toBe(true);
    stepBoth(world, body, f, 60); // linger → it drops and we fall
    expect(f.isSolidNow()).toBe(false);
    for (let i = 0; i < 90; i++) f.update(PHYSICS.fixedDt);
    expect(f.isSolidNow()).toBe(true); // respawned
  });

  it('crumbles a breakable platform after you linger, then it returns', () => {
    const world = new PhysicsWorld(empty);
    const b = new DynamicObject({ type: 'breakable', x: 5, y: 10, w: 3, h: 0.5, breakDelay: 0.3, respawn: 0.5 });
    world.dynamics = [b];
    const body = new PhysicsBody(5 * TILE + 12, 10 * TILE - 30, 22, 30);

    stepBoth(world, body, b, 8); // land + stand
    expect(body.onGround).toBe(true);
    stepBoth(world, body, b, 60); // linger → it breaks and we drop
    expect(b.isSolidNow()).toBe(false);
    // After the respawn window it becomes solid again.
    for (let i = 0; i < 90; i++) b.update(PHYSICS.fixedDt);
    expect(b.isSolidNow()).toBe(true);
  });
});
