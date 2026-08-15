// ─────────────────────────────────────────────────────────────
// CONSTANTS — tuning knobs kept in one place so game-feel is
// re-tunable without hunting through systems.
// ─────────────────────────────────────────────────────────────

/** Logical design resolution. Phaser Scale.FIT letterboxes to any device. */
export const VIEW = { width: 960, height: 540 } as const;

/** One tile in world pixels. Levels are authored on this grid. */
export const TILE = 32;

/** localStorage key + schema version for the save file (spec §3). */
export const SAVE_KEY = 'dead-end/save';
export const SAVE_VERSION = 1;

// ── Physics / game-feel ──────────────────────────────────────
// Gravity is a *vector* (see PhysicsWorld) so flips/zones are trivial later.
export const PHYSICS = {
  /** Fixed simulation step. We accumulate real time and step at this rate. */
  fixedDt: 1 / 120,
  /** Max steps per frame — stops a spiral of death after a long stall. */
  maxStepsPerFrame: 8,

  gravity: 2200, // px/s^2, downward magnitude
  maxFallSpeed: 1200,

  moveAccel: 5200, // ground acceleration toward target speed
  airAccel: 3600,
  maxRunSpeed: 300,
  groundFriction: 4200, // deceleration when no input on ground
  airDrag: 600,

  jumpSpeed: 720, // initial upward velocity
  /** Cut upward velocity to this fraction when jump is released early. */
  jumpCutMultiplier: 0.45,
  /** Grace window after leaving a ledge where a jump still works. */
  coyoteTime: 0.09,
  /** Window before landing where a jump press is remembered. */
  jumpBuffer: 0.1,
} as const;
