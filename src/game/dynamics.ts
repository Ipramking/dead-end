// ─────────────────────────────────────────────────────────────
// DYNAMIC TERRAIN  (spec §6–7)
// Platforms that move, lie, or crumble — the heart of DEAD END's
// "the world itself can't be trusted" identity. Each DynamicObject is
// a moving/​toggling AABB the physics world collides against in addition
// to the static tile grid. Types:
//   mover     — solid, slides back and forth (elevators, conveyors)
//   fake      — looks solid, is NOT (you fall straight through)
//   vanish    — solid, blinks in and out on a cycle
//   breakable — solid, crumbles a beat after you stand on it, then resets
// All are pure data in the level (DynamicSpec), so new arrangements are
// just new specs.
// ─────────────────────────────────────────────────────────────

import Phaser from 'phaser';
import { TILE } from '../core/constants';
import type { Biome } from './biomes';

export type DynType = 'mover' | 'fake' | 'vanish' | 'breakable';

export interface DynamicSpec {
  type: DynType;
  /** Top-left in TILE units. Fractions allowed. */
  x: number;
  y: number;
  /** Size in TILE units (defaults: 3 wide × 0.5 tall). */
  w?: number;
  h?: number;
  // mover
  axis?: 'x' | 'y';
  /** Travel distance in tiles. */
  range?: number;
  /** Speed in px/s. */
  speed?: number;
  // vanish (seconds)
  onTime?: number;
  offTime?: number;
  phase?: number;
  // breakable (seconds)
  breakDelay?: number;
  respawn?: number;
}

export class DynamicObject {
  readonly type: DynType;
  x: number;
  y: number;
  readonly w: number;
  readonly h: number;

  prevX: number;
  prevY: number;

  private readonly baseX: number;
  private readonly baseY: number;
  private t: number;

  // mover
  private readonly axis: 'x' | 'y';
  private readonly range: number;
  private readonly speed: number;

  // vanish
  private readonly onTime: number;
  private readonly offTime: number;
  private readonly phase: number;

  // breakable
  private readonly breakDelay: number;
  private readonly respawn: number;
  private broken = false;
  private breakTimer = 0;
  private respawnTimer = 0;
  private stoodThisStep = false;

  gfx?: Phaser.GameObjects.Graphics;

  constructor(spec: DynamicSpec) {
    this.type = spec.type;
    this.w = (spec.w ?? 3) * TILE;
    this.h = (spec.h ?? 0.5) * TILE;
    this.x = spec.x * TILE;
    this.y = spec.y * TILE;
    this.baseX = this.x;
    this.baseY = this.y;
    this.prevX = this.x;
    this.prevY = this.y;
    this.t = spec.phase ?? 0;

    this.axis = spec.axis ?? 'x';
    this.range = (spec.range ?? 3) * TILE;
    this.speed = spec.speed ?? 90;

    this.onTime = spec.onTime ?? 1.6;
    this.offTime = spec.offTime ?? 1.1;
    this.phase = spec.phase ?? 0;

    this.breakDelay = spec.breakDelay ?? 0.35;
    this.respawn = spec.respawn ?? 2.5;
  }

  get left(): number { return this.x; }
  get right(): number { return this.x + this.w; }
  get top(): number { return this.y; }
  get bottom(): number { return this.y + this.h; }
  /** How far it moved last step — the rider is carried by this. */
  get dx(): number { return this.x - this.prevX; }
  get dy(): number { return this.y - this.prevY; }

  /** Whether it blocks movement right now. */
  isSolidNow(): boolean {
    switch (this.type) {
      case 'fake': return false;
      case 'vanish': return this.vanishVisible();
      case 'breakable': return !this.broken;
      default: return true; // mover
    }
  }

  /** Called by physics when the player is standing on this object. */
  notifyStanding(): void {
    this.stoodThisStep = true;
  }

  update(dt: number): void {
    this.prevX = this.x;
    this.prevY = this.y;
    this.t += dt;

    if (this.type === 'mover') {
      // Smooth ping-pong along one axis.
      const period = (this.range * 2) / this.speed; // seconds for a full round trip
      const phase = period > 0 ? (this.t % period) / period : 0; // 0..1
      const tri = phase < 0.5 ? phase * 2 : 2 - phase * 2; // 0→1→0
      const offset = tri * this.range;
      if (this.axis === 'x') this.x = this.baseX + offset;
      else this.y = this.baseY + offset;
    }

    if (this.type === 'breakable') {
      if (this.broken) {
        this.respawnTimer -= dt;
        if (this.respawnTimer <= 0) { this.broken = false; this.breakTimer = 0; }
      } else if (this.stoodThisStep) {
        this.breakTimer += dt;
        if (this.breakTimer >= this.breakDelay) {
          this.broken = true;
          this.respawnTimer = this.respawn;
        }
      } else if (this.breakTimer > 0) {
        // Recover a little if you step off before it goes.
        this.breakTimer = Math.max(0, this.breakTimer - dt * 0.5);
      }
    }

    this.stoodThisStep = false;
  }

  private vanishVisible(): boolean {
    const cycle = this.onTime + this.offTime;
    const p = ((this.t + this.phase) % cycle + cycle) % cycle;
    return p < this.onTime;
  }

  /** 0..1 "about to crumble" amount for visuals. */
  get breakProgress(): number {
    if (this.broken) return 1;
    return this.breakDelay > 0 ? Math.min(1, this.breakTimer / this.breakDelay) : 0;
  }

  // ── rendering ─────────────────────────────────────────────
  draw(scene: Phaser.Scene, biome: Biome): void {
    this.setColors(biome.platformFill, biome.platformTop);
    this.gfx = scene.add.graphics().setDepth(3);
    this.syncView();
  }

  syncView(): void {
    const g = this.gfx;
    if (!g) return;
    g.clear();
    // Nothing to draw when a vanish/breakable is currently gone.
    if (this.type === 'vanish' && !this.vanishVisible()) return;
    if (this.type === 'breakable' && this.broken) return;

    const fill = this.platformFill();
    const top = this.platformTop();
    g.fillStyle(fill, this.type === 'vanish' ? 0.9 : 1);
    g.fillRoundedRect(this.x, this.y, this.w, this.h, 5);
    g.fillStyle(top, 0.9);
    g.fillRoundedRect(this.x, this.y, this.w, Math.min(6, this.h), 4);

    // Breakable cracks as it's about to go.
    if (this.type === 'breakable' && this.breakProgress > 0.05) {
      g.lineStyle(1.5, 0x000000, 0.35 + this.breakProgress * 0.4);
      const segments = 3;
      for (let i = 1; i <= segments; i++) {
        const cx = this.x + (this.w * i) / (segments + 1);
        g.lineBetween(cx, this.y + 2, cx + (i % 2 ? 4 : -4), this.y + this.h - 2);
      }
    }
  }

  // Biome colours are injected at draw time; cache them via a static
  // set on the instance to keep syncView cheap.
  private _fill = 0x33503f;
  private _top = 0x6cc07b;
  setColors(fill: number, top: number): void { this._fill = fill; this._top = top; }
  private platformFill(): number { return this._fill; }
  private platformTop(): number { return this._top; }
}
