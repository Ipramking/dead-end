// ─────────────────────────────────────────────────────────────
// PLAYER  (spec §15, §21)
// Owns a physics body + an expressive little character view. Movement
// aims for tight, forgiving platformer feel: acceleration, ground
// friction, variable-height jump, coyote time and jump buffering.
// Squash/stretch and blinking keep it alive — never a static box.
// ─────────────────────────────────────────────────────────────

import Phaser from 'phaser';
import { PHYSICS } from '../core/constants';
import { COLOR } from '../core/theme';
import { bus } from '../core/bus';
import { PhysicsBody } from '../physics/PhysicsBody';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import type { InputManager } from '../input/InputManager';

const W = 22;
const H = 30;

// Dash: a short, flat horizontal burst — a new toy unlocked mid-game (§ fun).
const DASH_SPEED = PHYSICS.maxRunSpeed * 2.6;
const DASH_TIME = 0.13;      // seconds of burst
const DASH_COOLDOWN = 0.45;  // seconds before you can dash again

export type PlayerState = 'idle' | 'run' | 'jump' | 'fall' | 'dash';

export class Player {
  readonly body: PhysicsBody;
  readonly view: Phaser.GameObjects.Container;
  state: PlayerState = 'idle';
  dead = false;
  facing: 1 | -1 = 1;

  private eyes!: Phaser.GameObjects.Container;
  private coyote = 0;
  private buffer = 0;
  private jumpConsumed = false;
  private squashX = 1;
  private squashY = 1;
  private blinkTimer = 0;
  private blinking = false;

  // Dash state.
  private dashEnabled = false;
  private dashing = false;
  private dashTimer = 0;
  private dashCd = 0;
  private dashDir: 1 | -1 = 1;
  private airDashUsed = false;

  /** The dash is a gift the game hands you partway through (level ≥ 60). */
  setDashEnabled(on: boolean): void { this.dashEnabled = on; }
  get isDashing(): boolean { return this.dashing; }

  constructor(
    scene: Phaser.Scene,
    private world: PhysicsWorld,
    private input: InputManager,
    spawnX: number,
    spawnY: number,
  ) {
    this.body = new PhysicsBody(spawnX, spawnY, W, H);
    this.view = this.buildCharacter(scene);
    this.syncView(0);
  }

  get x(): number { return this.body.centerX; }
  get y(): number { return this.body.centerY; }

  respawn(x: number, y: number): void {
    this.body.pos.x = x - W / 2;
    this.body.pos.y = y - H / 2;
    this.body.vel.x = 0;
    this.body.vel.y = 0;
    this.dead = false;
    this.coyote = 0;
    this.buffer = 0;
    this.dashing = false;
    this.dashTimer = 0;
    this.dashCd = 0;
    this.airDashUsed = false;
    this.view.setVisible(true);
    this.view.setAlpha(1);
  }

  /** One fixed physics step (spec: framerate-independent feel). */
  fixedUpdate(dt: number): void {
    if (this.dead) return;
    const move = this.input.moveX();

    // ── Dash: timers, then maybe start a new burst ──
    this.dashCd = Math.max(0, this.dashCd - dt);
    if (this.body.onGround) this.airDashUsed = false;
    if (this.dashEnabled && this.dashCd <= 0 && !this.dashing &&
        (this.body.onGround || !this.airDashUsed) && this.input.consumeDashPress()) {
      this.dashDir = (move !== 0 ? Math.sign(move) : this.facing) as 1 | -1;
      this.facing = this.dashDir;
      this.dashing = true;
      this.dashTimer = DASH_TIME;
      this.dashCd = DASH_COOLDOWN;
      if (!this.body.onGround) this.airDashUsed = true;
      this.squashX = 1.45; this.squashY = 0.68;
      bus.emit('dash');
    }

    if (this.dashing) {
      // A flat, committed burst — overrides normal acceleration + gravity.
      this.dashTimer -= dt;
      this.body.vel.x = this.dashDir * DASH_SPEED;
      this.body.vel.y = 0;
      if (this.dashTimer <= 0) this.dashing = false;
    } else {
      // Horizontal: accelerate toward target speed, or brake with friction.
      const target = move * PHYSICS.maxRunSpeed;
      const accel = this.body.onGround ? PHYSICS.moveAccel : PHYSICS.airAccel;
      if (move !== 0) {
        this.facing = move > 0 ? 1 : -1;
        if (this.body.vel.x < target) this.body.vel.x = Math.min(target, this.body.vel.x + accel * dt);
        else if (this.body.vel.x > target) this.body.vel.x = Math.max(target, this.body.vel.x - accel * dt);
      } else {
        const brake = (this.body.onGround ? PHYSICS.groundFriction : PHYSICS.airDrag) * dt;
        if (this.body.vel.x > 0) this.body.vel.x = Math.max(0, this.body.vel.x - brake);
        else if (this.body.vel.x < 0) this.body.vel.x = Math.min(0, this.body.vel.x + brake);
      }
    }

    // Coyote + buffer timers.
    if (this.body.onGround) this.coyote = PHYSICS.coyoteTime;
    else this.coyote = Math.max(0, this.coyote - dt);

    if (this.input.consumeJumpPress()) this.buffer = PHYSICS.jumpBuffer;
    else this.buffer = Math.max(0, this.buffer - dt);

    // Jump direction is always OPPOSITE gravity, so it works upside-down too.
    const gravSign = Math.sign(this.world.gravity.y) || 1;

    // Jump: buffered press + (grounded or within coyote window).
    if (this.buffer > 0 && this.coyote > 0) {
      this.body.vel.y = -gravSign * PHYSICS.jumpSpeed;
      this.buffer = 0;
      this.coyote = 0;
      this.jumpConsumed = false;
      this.dashing = false; // a jump cancels a dash → dash-jump
      this.squashX = 0.7;
      this.squashY = 1.35; // stretch along the launch
      bus.emit('jump');
    }

    // Variable height: releasing early cuts velocity while still rising
    // (moving against gravity, i.e. opposite signs).
    const rising = this.body.vel.y * this.world.gravity.y < 0;
    if (!this.jumpConsumed && !this.input.jumpHeld() && rising) {
      this.body.vel.y *= PHYSICS.jumpCutMultiplier;
      this.jumpConsumed = true;
    }
    if (!rising) this.jumpConsumed = false;

    const wasAir = !this.body.onGround;
    this.world.step(this.body, dt);
    // Landing squash.
    if (wasAir && this.body.onGround) {
      this.squashX = 1.3;
      this.squashY = 0.72;
      bus.emit('land');
    }

    this.updateState();
  }

  private updateState(): void {
    if (this.dashing) { this.state = 'dash'; return; }
    if (!this.body.onGround) {
      // Rising = moving against gravity.
      const rising = this.body.vel.y * this.world.gravity.y < 0;
      this.state = rising ? 'jump' : 'fall';
    } else {
      this.state = Math.abs(this.body.vel.x) > 12 ? 'run' : 'idle';
    }
  }

  /** Per-render-frame visual sync (dtMs = real ms since last frame). */
  syncView(dtMs: number): void {
    // Ease squash/stretch back toward neutral.
    const k = 1 - Math.pow(0.001, dtMs / 1000);
    this.squashX += (1 - this.squashX) * k;
    this.squashY += (1 - this.squashY) * k;

    // Flip the whole character vertically when gravity is inverted so it
    // stands correctly on the ceiling-as-floor.
    const gravSign = Math.sign(this.world.gravity.y) || 1;
    this.view.setPosition(this.body.centerX, this.body.centerY);
    this.view.setScale(this.squashX * this.facing, this.squashY * gravSign);

    // Eyes look the way we're heading; blink occasionally when idle.
    const look = this.facing * 2;
    this.eyes.setX(look);
    this.blinkTimer -= dtMs;
    if (this.blinkTimer <= 0) {
      this.blinking = !this.blinking;
      this.blinkTimer = this.blinking ? 90 : 2200 + Math.random() * 2600;
      this.eyes.setScale(1, this.blinking ? 0.1 : 1);
    }
  }

  private buildCharacter(scene: Phaser.Scene): Phaser.GameObjects.Container {
    const c = scene.add.container(this.body.centerX, this.body.centerY);

    // Soft drop shadow under the body for grounding.
    const shadow = scene.add.ellipse(0, H / 2 - 1, W * 0.9, 7, 0x000000, 0.28);

    // Body: a rounded, slightly tapered capsule — strong silhouette.
    const g = scene.add.graphics();
    g.fillStyle(COLOR.interactive, 1);
    g.fillRoundedRect(-W / 2, -H / 2, W, H, 9);
    // Subtle top highlight.
    g.fillStyle(0xffffff, 0.12);
    g.fillRoundedRect(-W / 2 + 2, -H / 2 + 2, W - 4, H * 0.4, 7);

    // Eyes: expressive, readable against any background.
    const eyes = scene.add.container(0, -H * 0.18);
    const mkEye = (dx: number) => {
      const white = scene.add.ellipse(dx, 0, 7, 9, 0xf4f4f5, 1);
      const pupil = scene.add.ellipse(dx + 1.2, 1, 3.2, 4, 0x11131a, 1);
      return [white, pupil];
    };
    eyes.add([...mkEye(-4.5), ...mkEye(4.5)]);
    this.eyes = eyes;

    c.add([shadow, g, eyes]);
    c.setDepth(10);
    return c;
  }

  destroy(): void {
    this.view.destroy();
  }
}
