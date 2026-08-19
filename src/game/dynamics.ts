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

// mover: solid, slides · fake: looks solid, isn't · vanish: blinks solid
// breakable: crumbles when stood on · door: channel-toggled · ghost: solid
// but INVISIBLE · oneway: solid only from above · falling: drops away shortly
// after you stand on it, then respawns
export type DynType = 'mover' | 'fake' | 'vanish' | 'breakable' | 'door' | 'ghost' | 'oneway' | 'falling';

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
  /** 'ridden': the mover stays perfectly still until the player LANDS on it,
   *  then it starts carrying them (deception — it looks stationary).
   *  'jump' / 'proximity': it waits until the player jumps near it / approaches,
   *  then commits to moving (the trigger is applied by TrapTellsSystem). */
  startWhen?: 'ridden' | 'jump' | 'proximity';
  // vanish (seconds)
  onTime?: number;
  offTime?: number;
  phase?: number;
  // breakable (seconds)
  breakDelay?: number;
  respawn?: number;
  // door
  /** A switch channel this door listens to. */
  channel?: string;
  /** true (default): open when the channel is ON; false: open when OFF. */
  openWhen?: boolean;
}

/** A switch the player steps on; toggles a channel (spec §6). */
export interface SwitchSpec {
  x: number;
  y: number;
  channel: string;
  /** 'toggle' (default) flips on each step; 'hold' is on only while stood on. */
  mode?: 'toggle' | 'hold';
}

/** A teleporter pad that whisks the player to (toX, toY) in tiles (§6). */
export interface TeleporterSpec {
  x: number;
  y: number;
  w?: number;
  h?: number;
  toX: number;
  toY: number;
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
  private readonly startRidden: boolean; // stays still until first ridden
  private readonly startGated: boolean;  // ridden | jump | proximity — waits until triggered
  private started = false;
  private mt = 0; // mover clock — only advances once moving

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

  // falling platform
  private fell = false;
  private fallOffset = 0;

  // door
  private readonly channel?: string;
  private readonly openWhen: boolean;
  private channels?: Record<string, boolean>;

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
    this.startRidden = spec.startWhen === 'ridden';
    this.startGated = spec.startWhen === 'ridden' || spec.startWhen === 'jump' || spec.startWhen === 'proximity';
    this.range = (spec.range ?? 3) * TILE;
    this.speed = spec.speed ?? 90;

    this.onTime = spec.onTime ?? 1.6;
    this.offTime = spec.offTime ?? 1.1;
    this.phase = spec.phase ?? 0;

    this.breakDelay = spec.breakDelay ?? 0.35;
    this.respawn = spec.respawn ?? 2.5;

    this.channel = spec.channel;
    this.openWhen = spec.openWhen ?? true;
  }

  /** Doors read their open/closed state from the level's shared channels. */
  bindChannels(channels: Record<string, boolean>): void {
    this.channels = channels;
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
      case 'door': return !this.doorOpen();
      case 'ghost': return true; // solid but invisible
      case 'oneway': return true; // physics resolves it one-directionally
      case 'falling': return !this.fell;
      default: return true; // mover
    }
  }

  /** Solid only when landed on from above (jump up through it). */
  get oneWay(): boolean {
    return this.type === 'oneway';
  }

  private doorOpen(): boolean {
    if (!this.channel) return false; // no channel → permanently shut
    const active = this.channels?.[this.channel] === true;
    return active === this.openWhen;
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
      // A "ridden" mover stays perfectly still until the player first stands on
      // it — then it commits to moving (a platform that looks stationary, isn't).
      if (this.startRidden && !this.started) {
        if (this.stoodThisStep) this.started = true;
      }
      // 'jump'/'proximity' movers are gated too, but their trigger is set
      // externally (TrapTellsSystem flips `started`); a ridden mover sets it
      // above. Until a gated mover is started, its clock is frozen.
      if (!this.startGated || this.started) this.mt += dt;
      // Smooth ping-pong along one axis, driven by the mover's own clock.
      // abs(range) so a negative range simply flips the direction of travel.
      const period = (Math.abs(this.range) * 2) / this.speed; // seconds for a full round trip
      const phase = period > 0 ? (this.mt % period) / period : 0; // 0..1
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

    if (this.type === 'falling') {
      if (this.fell) {
        this.fallOffset += 340 * dt; // drop away
        this.y = this.baseY + this.fallOffset;
        this.respawnTimer -= dt;
        if (this.respawnTimer <= 0) {
          this.fell = false; this.fallOffset = 0; this.y = this.baseY; this.breakTimer = 0;
        }
      } else if (this.stoodThisStep) {
        this.breakTimer += dt;
        if (this.breakTimer >= this.breakDelay) { this.fell = true; this.respawnTimer = this.respawn; }
      } else if (this.breakTimer > 0) {
        this.breakTimer = Math.max(0, this.breakTimer - dt * 0.5);
      }
    }

    this.stoodThisStep = false;
  }

  private drawDoor(g: Phaser.GameObjects.Graphics): void {
    const open = this.doorOpen();
    if (open) {
      // Faint frame so you can see where the gate was.
      g.lineStyle(2, 0xffb020, 0.25);
      g.strokeRect(this.x, this.y, this.w, this.h);
      return;
    }
    // A solid amber gate with vertical bars.
    g.fillStyle(0x2a2410, 1);
    g.fillRect(this.x, this.y, this.w, this.h);
    g.fillStyle(0xffb020, 0.9);
    const bars = Math.max(2, Math.round(this.w / 12));
    for (let i = 0; i < bars; i++) {
      const bx = this.x + 3 + (i * (this.w - 6)) / (bars - 1 || 1);
      g.fillRect(bx - 1.5, this.y + 2, 3, this.h - 4);
    }
    g.lineStyle(2, 0xffb020, 1);
    g.strokeRect(this.x, this.y, this.w, this.h);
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
    if (this.type === 'ghost') return; // invisible by design
    // Nothing to draw when a vanish/breakable is currently gone.
    if (this.type === 'vanish' && !this.vanishVisible()) return;
    if (this.type === 'breakable' && this.broken) return;

    if (this.type === 'door') {
      this.drawDoor(g);
      return;
    }

    if (this.type === 'falling') {
      if (this.fallOffset > TILE * 3) return; // gone
      const a = this.fell ? 0.6 : 1;
      g.fillStyle(this._fill, a);
      g.fillRoundedRect(this.x, this.y, this.w, this.h, 4);
      g.fillStyle(0xffa800, 0.9 * a); // warning top = "this won't hold"
      g.fillRoundedRect(this.x, this.y, this.w, Math.min(5, this.h), 3);
      return;
    }

    if (this.type === 'oneway') {
      // A thin platform with a bright top surface (you land here) and a
      // hollow, dashed underside (you can pass up through).
      g.fillStyle(this._fill, 0.5);
      g.fillRect(this.x, this.y + 2, this.w, this.h - 2);
      g.fillStyle(0x00d1ff, 0.95);
      g.fillRect(this.x, this.y, this.w, 3);
      g.fillStyle(0x00d1ff, 0.4);
      for (let dx = 2; dx < this.w - 2; dx += 6) g.fillRect(this.x + dx, this.y + this.h - 1, 3, 1);
      return;
    }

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
