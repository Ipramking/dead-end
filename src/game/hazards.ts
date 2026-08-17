// ─────────────────────────────────────────────────────────────
// HAZARDS  (design sheet §3, §5, §6, §7)
// The same visual — spikes, a blade, or nothing at all — behaving
// differently every time is the core of "the terrain is the antagonist".
// A hazard has a VISUAL and a KILL box that need not match, plus rules
// for when it is lethal and when it is even visible.
//
// Variants (design §5), all expressed with a few flags:
//   normal      — visible, lethal
//   fake        — visible, harmless            (harmless)
//   hidden      — appears + arms only once you're near/past (hiddenUntilNear)
//   delayed     — visible, lethal only AFTER you pass it     (armAfterPass)
//   retractable — vanishes + goes safe when you're close     (retractNear)
//   safe-to-land— top is safe, sides/below kill              (landable)
//   reverse     — a 'zone' (invisible) kill box beside a harmless spike
//   required    — a landable spike over a pit (design; uses landable)
//   conditional — lethal only while a channel matches         (channel)
// Blades add movement (axis/range/speed) or spin (rotate).
// ─────────────────────────────────────────────────────────────

import Phaser from 'phaser';
import { TILE } from '../core/constants';
import type { PhysicsBody } from '../physics/PhysicsBody';
import type { DeathCause } from '../core/types';

export type HazardKind = 'spike' | 'blade' | 'zone' | 'laser' | 'crusher' | 'shooter';

export interface HazardSpec {
  kind: HazardKind;
  /** Top-left in TILE units. */
  x: number;
  y: number;
  /** Size in TILE units (kind defaults: spike 1×0.6, blade 1.2×1.2, zone 1×1). */
  w?: number;
  h?: number;

  // deception flags
  harmless?: boolean;         // looks dangerous, never hurts (fake / safe blade)
  hiddenUntilNear?: boolean;  // invisible + inert until the player is close/past
  armAfterPass?: boolean;     // inert until the player has passed it (backtrack trap)
  retractNear?: boolean;      // becomes invisible + inert while the player is close

  // behaviour triggers — the trap springs from what the PLAYER does, not
  // where they are (design §5, §7, §8). One unified vocabulary:
  //   jump   ON_JUMP          — the frame they leave the ground rising
  //   land   ON_LAND          — the frame they touch down
  //   speed  ON_MOVE-fast     — moving faster than triggerSpeed (anti-rush)
  //   move   ON_MOVE          — moving at all within range
  //   idle   ON_STAND/ON_STOP — standing still ≥ triggerIdle (anti-camp)
  //   backtrack ON_BACKTRACK  — turning back after passing it
  //   timer  ON_TIMER         — arms triggerDelay seconds after level start
  // 'stand' / 'stop' are aliases of 'idle'. With `cooldown` set the trap
  // re-disarms after firing, so it can pulse and fire again.
  trigger?: 'jump' | 'land' | 'speed' | 'move' | 'idle' | 'stand' | 'stop' | 'backtrack' | 'timer';
  triggerRange?: number;      // tiles the trigger watches (default 4)
  triggerSpeed?: number;      // px/s that counts as "too fast" (default 210)
  triggerIdle?: number;       // seconds of standing still that trips it (default 1.2)
  triggerDelay?: number;      // ON_TIMER: seconds from level start before it arms (default 2)
  cooldown?: number;          // if set, the trap re-disarms this many seconds after springing
  landable?: boolean;         // safe to land on top; sides/below still kill
  /** Shrink the kill box vs the visual (px) — grazing the edge is safe. */
  killInset?: number;
  /** Conditional: lethal only while channel === lethalWhen (default true). */
  channel?: string;
  lethalWhen?: boolean;

  // blade movement
  axis?: 'x' | 'y';
  range?: number; // tiles
  speed?: number; // px/s
  rotate?: boolean;

  // laser blink cycle (seconds)
  onTime?: number;
  offTime?: number;
  phase?: number;

  // shooter (projectile emitter)
  interval?: number; // seconds between shots
  dirX?: number;     // fire direction (unit-ish)
  dirY?: number;
}

/** A live projectile fired by a shooter hazard. */
export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export class Hazard {
  readonly kind: HazardKind;
  x: number;
  y: number;
  readonly w: number;
  readonly h: number;

  private readonly spec: HazardSpec;
  private readonly baseX: number;
  private readonly baseY: number;
  private t = 0;
  private armed: boolean;
  private passed = false;
  private retracted = false;
  private angle = 0;
  private channels?: Record<string, boolean>;
  gfx?: Phaser.GameObjects.Graphics;

  private readonly onTime: number;
  private readonly offTime: number;
  private readonly lphase: number;
  private fireTimer = 0;

  constructor(spec: HazardSpec) {
    this.spec = spec;
    this.kind = spec.kind;
    this.onTime = spec.onTime ?? 1.1;
    this.offTime = spec.offTime ?? 1.0;
    this.lphase = spec.phase ?? 0;
    const dw = spec.kind === 'blade' ? 1.2 : spec.kind === 'crusher' ? 2 : 1;
    const dh = spec.kind === 'spike' ? 0.6
      : spec.kind === 'blade' ? 1.2
      : spec.kind === 'laser' ? 4
      : spec.kind === 'crusher' ? 2
      : 1;
    this.w = (spec.w ?? dw) * TILE;
    this.h = (spec.h ?? dh) * TILE;
    this.x = spec.x * TILE;
    this.y = spec.y * TILE;
    this.baseX = this.x;
    this.baseY = this.y;
    // Delayed / hidden / behaviour-triggered hazards start inert.
    this.armed = !(spec.armAfterPass || spec.hiddenUntilNear || !!spec.trigger);
  }

  // behaviour-trigger bookkeeping
  private idleAccum = 0;
  private prevOnGround = true;
  private armedAt = -1;   // when a triggered trap last sprang (for cooldown re-arm)

  bindChannels(channels: Record<string, boolean>): void {
    this.channels = channels;
  }

  get left(): number { return this.x; }
  get right(): number { return this.x + this.w; }
  get top(): number { return this.y; }
  get bottom(): number { return this.y + this.h; }

  update(dt: number, body: PhysicsBody): void {
    this.t += dt;

    // Blade / crusher movement (ping-pong) + spin.
    if ((this.kind === 'blade' || this.kind === 'crusher') && this.spec.axis && this.spec.range) {
      const range = this.spec.range * TILE;
      const speed = this.spec.speed ?? 80;
      const period = (range * 2) / speed;
      const phase = period > 0 ? (this.t % period) / period : 0;
      const tri = phase < 0.5 ? phase * 2 : 2 - phase * 2;
      const off = tri * range;
      if (this.spec.axis === 'x') this.x = this.baseX + off;
      else this.y = this.baseY + off;
    }
    if (this.spec.rotate) this.angle += dt * (this.spec.speed ?? 240);

    const px = body.centerX;
    if (!this.passed && px > this.right) this.passed = true;

    if (this.spec.armAfterPass && this.passed) this.armed = true;
    if (this.spec.hiddenUntilNear && Math.abs(px - (this.x + this.w / 2)) < TILE * 3) this.armed = true;

    // Behaviour triggers: watch what the player DOES, then latch. Covers the
    // whole ON_* vocabulary; `cooldown` lets a trap re-disarm and fire again.
    this._sprangFrame = false;
    const trig = this.spec.trigger;
    if (trig) {
      // Re-arm: a cooled-down trap disarms so it can spring a second time.
      if (this.armed && this.spec.cooldown && this.armedAt >= 0 &&
          this.t - this.armedAt >= this.spec.cooldown) {
        this.armed = false;
        this.idleAccum = 0;
      }
      if (!this.armed) {
        const range = (this.spec.triggerRange ?? 4) * TILE;
        const near = Math.abs(px - (this.x + this.w / 2)) < range;
        let fire = false;
        if (trig === 'timer') {
          fire = this.t >= (this.spec.triggerDelay ?? 2);
        } else if (near) {
          switch (trig) {
            case 'jump': fire = this.prevOnGround && !body.onGround && body.vel.y < 0; break;
            case 'land': fire = !this.prevOnGround && body.onGround; break;
            case 'speed': fire = Math.abs(body.vel.x) > (this.spec.triggerSpeed ?? 210); break;
            case 'move': fire = Math.abs(body.vel.x) > 12; break;
            case 'backtrack': fire = this.passed && body.vel.x < -6 && px < this.right + TILE; break;
            case 'idle': case 'stand': case 'stop': {
              const still = Math.abs(body.vel.x) < 6 && body.onGround;
              this.idleAccum = still ? this.idleAccum + dt : 0;
              fire = this.idleAccum > (this.spec.triggerIdle ?? 1.2);
              break;
            }
          }
        } else {
          this.idleAccum = 0; // reset when they leave the watched zone
        }
        if (fire) { this.armed = true; this.armedAt = this.t; this._sprangFrame = true; }
      }
    }
    this.prevOnGround = body.onGround;

    if (this.spec.retractNear) {
      const near =
        body.right > this.x - TILE && body.left < this.right + TILE &&
        body.bottom > this.y - TILE && body.top < this.bottom + TILE;
      this.retracted = near;
    }
  }

  isVisible(): boolean {
    if (this.kind === 'zone') return false; // invisible kill box
    if (this.spec.hiddenUntilNear && !this.armed) return false;
    if (this.spec.trigger && !this.armed) return false; // hidden until it springs
    if (this.spec.retractNear && this.retracted) return false;
    return true;
  }

  /** True the instant a behaviour-triggered trap latches — the FX layer reads
   *  this to play a pop-out / snap tell (design §7; rendering is Antigravity's). */
  get justSprang(): boolean {
    return !!this.spec.trigger && this.armed && this._sprangFrame;
  }
  private _sprangFrame = false;

  private laserOn(): boolean {
    const cyc = this.onTime + this.offTime;
    const p = (((this.t + this.lphase) % cyc) + cyc) % cyc;
    return p < this.onTime;
  }

  /** A shooter is due to fire — returns the projectile, else null. */
  tickShooter(dt: number): Projectile | null {
    if (this.kind !== 'shooter') return null;
    this.fireTimer += dt;
    const interval = this.spec.interval ?? 1.6;
    if (this.fireTimer < interval) return null;
    this.fireTimer = 0;
    const speed = this.spec.speed ?? 130;
    const dx = this.spec.dirX ?? -1;
    const dy = this.spec.dirY ?? 0;
    return {
      x: this.x + this.w / 2,
      y: this.y + this.h / 2,
      vx: dx * speed,
      vy: dy * speed,
      life: 5,
    };
  }

  isLethalNow(): boolean {
    if (this.spec.harmless) return false;
    if (this.kind === 'shooter') return false; // the emitter itself is safe
    if (this.kind === 'laser' && !this.laserOn()) return false;
    if (!this.armed) return false;
    if (this.retracted) return false;
    if (this.spec.channel) {
      const on = this.channels?.[this.spec.channel] === true;
      if (on !== (this.spec.lethalWhen ?? true)) return false;
    }
    return true;
  }

  /** Does this hazard kill the body right now? */
  hits(body: PhysicsBody): boolean {
    if (!this.isLethalNow()) return false;
    const inset = this.spec.killInset ?? 0;
    const kx = this.x + inset;
    const ky = this.y + inset;
    const kw = this.w - inset * 2;
    const kh = this.h - inset * 2;
    const overlap =
      body.right > kx && body.left < kx + kw && body.bottom > ky && body.top < ky + kh;
    if (!overlap) return false;

    // Safe-to-land: coming down onto the top is fine; sides/below kill.
    if (this.spec.landable) {
      const landingOnTop = body.vel.y >= 0 && body.bottom - ky < 12;
      if (landingOnTop) return false;
    }
    return true;
  }

  cause(): DeathCause {
    switch (this.kind) {
      case 'blade': return 'blade';
      case 'crusher': return 'crush';
      case 'laser': return 'laser';
      case 'zone': return 'zone';
      case 'shooter': return 'projectile'; // (the emitter is safe; its shots kill)
      default: return 'spike';
    }
  }

  // ── rendering ─────────────────────────────────────────────
  draw(scene: Phaser.Scene, color: number): void {
    this.gfx = scene.add.graphics().setDepth(3);
    this.color = color;
    this.syncView();
  }

  private color = 0xff3b3b;

  syncView(): void {
    const g = this.gfx;
    if (!g) return;
    g.clear();
    if (!this.isVisible()) return;

    // Fake hazards read a touch dimmer — a *possible* subtle tell (design §14).
    const alpha = this.spec.harmless ? 0.72 : 1;

    if (this.kind === 'crusher') {
      // A heavy block with a toothed danger face.
      g.fillStyle(0x2b2f3e, 1);
      g.fillRect(this.x, this.y, this.w, this.h);
      g.lineStyle(2, this.color, 0.9);
      g.strokeRect(this.x, this.y, this.w, this.h);
      g.fillStyle(this.color, 0.9);
      const teeth = Math.max(2, Math.round(this.w / (TILE / 2)));
      const tw = this.w / teeth;
      for (let i = 0; i < teeth; i++) {
        const bx = this.x + i * tw;
        g.fillTriangle(bx, this.bottom, bx + tw / 2, this.bottom + 7, bx + tw, this.bottom);
      }
      return;
    }

    if (this.kind === 'shooter') {
      // A small turret nub (the emitter itself is harmless).
      const cx = this.x + this.w / 2;
      const cy = this.y + this.h / 2;
      g.fillStyle(0x2b2f3e, 1);
      g.fillCircle(cx, cy, 6);
      g.fillStyle(this.color, 0.9);
      const dx = this.spec.dirX ?? -1;
      const dy = this.spec.dirY ?? 0;
      g.fillRect(cx + dx * 4 - 2, cy + dy * 4 - 2, 4, 4);
      return;
    }

    if (this.kind === 'laser') {
      const on = this.laserOn();
      // Emitters at each end always visible; the beam pulses lethal.
      g.fillStyle(0x2b2f3e, 1);
      g.fillRect(this.x - 1, this.y - 3, this.w + 2, 3);
      g.fillRect(this.x - 1, this.bottom, this.w + 2, 3);
      g.fillStyle(this.color, on ? 0.85 : 0.16);
      g.fillRect(this.x, this.y, this.w, this.h);
      if (on) {
        g.fillStyle(0xffffff, 0.55);
        const vertical = this.h >= this.w;
        if (vertical) g.fillRect(this.x + this.w / 2 - 1, this.y, 2, this.h);
        else g.fillRect(this.x, this.y + this.h / 2 - 1, this.w, 2);
      }
      return;
    }

    if (this.kind === 'spike') {
      g.fillStyle(this.color, alpha);
      const teeth = Math.max(1, Math.round(this.w / (TILE / 3)));
      const tw = this.w / teeth;
      for (let i = 0; i < teeth; i++) {
        const bx = this.x + i * tw;
        g.fillTriangle(bx, this.bottom, bx + tw / 2, this.top, bx + tw, this.bottom);
      }
    } else if (this.kind === 'blade') {
      const cx = this.x + this.w / 2;
      const cy = this.y + this.h / 2;
      const r = Math.min(this.w, this.h) / 2;
      g.fillStyle(this.color, alpha);
      // A simple 4-point rotating blade.
      for (let k = 0; k < 4; k++) {
        const a = this.angle + (k * Math.PI) / 2;
        g.fillTriangle(
          cx + Math.cos(a) * r, cy + Math.sin(a) * r,
          cx + Math.cos(a + 0.4) * r * 0.35, cy + Math.sin(a + 0.4) * r * 0.35,
          cx + Math.cos(a - 0.4) * r * 0.35, cy + Math.sin(a - 0.4) * r * 0.35,
        );
      }
      g.fillStyle(0x151822, 1);
      g.fillCircle(cx, cy, r * 0.25);
    }
    // 'zone' draws nothing — it is the invisible trap around other things.
  }
}
