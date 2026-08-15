// ─────────────────────────────────────────────────────────────
// PHYSICS BODY — an axis-aligned box with velocity and contact flags.
// Position is the TOP-LEFT corner in world pixels. The world integrates
// and resolves these against the solid-tile grid.
// ─────────────────────────────────────────────────────────────

import { vec, type Vec2 } from './vec';

export class PhysicsBody {
  pos: Vec2;
  vel: Vec2 = vec(0, 0);
  readonly width: number;
  readonly height: number;

  // Contact flags, refreshed each step by the world.
  onGround = false;
  againstLeft = false;
  againstRight = false;
  againstCeiling = false;

  constructor(x: number, y: number, width: number, height: number) {
    this.pos = vec(x, y);
    this.width = width;
    this.height = height;
  }

  get left(): number { return this.pos.x; }
  get right(): number { return this.pos.x + this.width; }
  get top(): number { return this.pos.y; }
  get bottom(): number { return this.pos.y + this.height; }
  get centerX(): number { return this.pos.x + this.width / 2; }
  get centerY(): number { return this.pos.y + this.height / 2; }

  setCenter(cx: number, cy: number): void {
    this.pos.x = cx - this.width / 2;
    this.pos.y = cy - this.height / 2;
  }
}
