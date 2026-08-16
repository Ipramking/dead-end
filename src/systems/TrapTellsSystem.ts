import Phaser from 'phaser';
import { getGame } from '../core/GameManager';
import { bus } from '../core/bus';
import { COLOR, getPaletteColor } from '../core/theme';
import { TILE } from '../core/constants';

class TrapTellsSystem {
  constructor() {
    bus.on('level:start', () => {
      this.initTells();
    });
  }

  private initTells() {
    const game = getGame();
    const scene = game.activeScene;
    if (!scene) return;

    const level = (scene as any).level;
    if (!level) return;

    // Apply Camera shaft tweaks
    const cam = scene.cameras.main;
    const isVerticalShaft = level.rows > level.cols * 1.5;
    if (isVerticalShaft) {
      // Shorter vertical deadzone and faster vertical tracking for shaft responsiveness
      cam.setDeadzone(160, 48);
      const playerView = (scene as any).player?.view;
      if (playerView) {
        cam.startFollow(playerView, true, 0.12, 0.28);
      }
    } else {
      cam.setDeadzone(160, 120);
      const playerView = (scene as any).player?.view;
      if (playerView) {
        cam.startFollow(playerView, true, 0.12, 0.12);
      }
    }

    // Bind gravity flip camera rotation spin (unless reducedMotion is on).
    // Removed on SHUTDOWN below so it doesn't leak / fire on a dead scene's
    // camera the next time gravity flips.
    const onGravityFlip = () => {
      const settings = getGame().save.get().settings;
      if (!settings.reducedMotion) {
        cam.setRotation(0);
        scene.tweens.add({
          targets: cam,
          rotation: Math.PI * 2,
          duration: 400,
          ease: 'Cubic.easeOut',
          onComplete: () => cam.setRotation(0)
        });
      }
    };
    const unsubGravity = bus.on('gravity:flip', onGravityFlip);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, unsubGravity);

    // ── Patch Hazards ──
    for (const h of level.hazards ?? []) {
      h.offsetY = (h.spec.trigger || h.spec.hiddenUntilNear || h.spec.retractNear) ? h.h : 0;
      h.justSprangTracked = false;
      h.emerged = false;
      h.retractedPrev = false;
      h.warningPlayed = false;
      h.originalAngle = h.angle;

      // Apply clipping mask so spikes sliding out of walls/floor don't show bleed
      if (h.gfx && (h.spec.trigger || h.spec.hiddenUntilNear || h.spec.retractNear)) {
        const maskShape = scene.make.graphics({});
        maskShape.fillStyle(0xffffff);
        maskShape.fillRect(h.x, h.y, h.w, h.h);
        const mask = maskShape.createGeometryMask();
        h.gfx.setMask(mask);
      }

      // Override isVisible for retracting spikes to remain drawn during transition
      h.isVisible = function() {
        if (this.spec.retractNear && this.retracted && (this.offsetY ?? 0) >= this.h) {
          return false;
        }
        if (this.spec.hiddenUntilNear && !this.armed) return false;
        if (this.spec.trigger && !this.armed) return false;
        return true;
      };

      // Custom draw wrapper containing offset height
      h.syncView = function() {
        const g = this.gfx;
        if (!g) return;
        g.clear();
        if (!this.isVisible()) return;

        const alpha = this.spec.harmless ? 0.72 : 1;
        const offY = this.offsetY ?? 0;

        if (this.kind === 'crusher') {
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
          const cx = this.x + this.w / 2;
          const cy = this.y + this.h / 2;
          g.fillStyle(0x2b2f3e, 1);
          g.fillCircle(cx, cy, 6);
          g.fillStyle(this.color, 0.9);
          const dx = this.spec.dirX ?? -1;
          const dy = this.spec.dirY ?? 0;
          g.fillRect(cx + dx * 4 - 2, cy + dy * 4 - 2, 4, 4);

          // Draw charging ring nozzle warning
          const interval = this.spec.interval ?? 1.6;
          if (interval - this.fireTimer <= 0.35) {
            const warningPulse = 0.5 + 0.5 * Math.sin(scene.time.now * 0.1);
            g.lineStyle(1.5, this.color, 0.4 + warningPulse * 0.4);
            g.strokeCircle(cx, cy, 10 + warningPulse * 3);
          }
          return;
        }

        if (this.kind === 'laser') {
          const cyc = this.onTime + this.offTime;
          const p = (((this.t + this.lphase) % cyc) + cyc) % cyc;
          const on = p < this.onTime;

          g.fillStyle(0x2b2f3e, 1);
          g.fillRect(this.x - 1, this.y - 3, this.w + 2, 3);
          g.fillRect(this.x - 1, this.bottom, this.w + 2, 3);
          g.fillStyle(this.color, on ? 0.85 : 0.16);
          g.fillRect(this.x, this.y, this.w, this.h);

          // Draw charging beam hum
          if (!on && (cyc - p <= 0.35)) {
            const flicker = Math.random() > 0.45 ? 0.65 : 0.15;
            g.fillStyle(0xffffff, flicker);
            const vertical = this.h >= this.w;
            if (vertical) g.fillRect(this.x + this.w / 2 - 1, this.y, 2, this.h);
            else g.fillRect(this.x, this.y + this.h / 2 - 1, this.w, 2);
          }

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
            g.fillTriangle(bx, this.bottom + offY, bx + tw / 2, this.top + offY, bx + tw, this.bottom + offY);
          }
        } else if (this.kind === 'blade') {
          const cx = this.x + this.w / 2;
          const cy = this.y + this.h / 2;
          const r = Math.min(this.w, this.h) / 2;
          g.fillStyle(this.color, alpha);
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
      };
    }

    // ── Patch Dynamics ──
    for (const d of level.dynamics ?? []) {
      d.offsetX = 0;
      d.offsetY = 0;
      d.wasBroken = false;
      d.wasFell = false;

      // Custom draw wrapper supporting offsets
      d.syncView = function() {
        const g = this.gfx;
        if (!g) return;
        g.clear();
        if (this.type === 'ghost') {
          // Collision neon ripple warning for solid ghosts
          const player = (scene as any).player;
          if (player && player.body) {
            const isTouching = player.body.right > this.x - 2 && player.body.left < this.x + this.w + 2 &&
                               player.body.bottom > this.y - 2 && player.body.top < this.y + this.h + 2;
            if (isTouching) {
              const alpha = 0.4 + 0.3 * Math.sin(scene.time.now * 0.025);
              g.lineStyle(1.5, getPaletteColor(COLOR.interactive), alpha);
              g.strokeRect(this.x - 1, this.y - 1, this.w + 2, this.h + 2);
            }
          }
          return;
        }

        const vanishOn = this.type === 'vanish' ? this.vanishVisible() : true;
        if (this.type === 'vanish' && !vanishOn) return;
        if (this.type === 'breakable' && this.broken) return;

        const offX = this.offsetX ?? 0;
        const offY = this.offsetY ?? 0;
        const drawX = this.x + offX;
        const drawY = this.y + offY;

        if (this.type === 'door') {
          this.drawDoor(g);
          return;
        }

        if (this.type === 'falling') {
          if (this.fallOffset > TILE * 3) return;
          const a = this.fell ? 0.6 : 1;
          g.fillStyle(this._fill, a);
          g.fillRoundedRect(drawX, drawY, this.w, this.h, 4);

          // Flash amber warning top on break progress
          const progress = this.breakDelay > 0 ? this.breakTimer / this.breakDelay : 0;
          const flashVal = Math.sin(scene.time.now * 0.045) > 0 ? 0xffa800 : 0xffffff;
          const topColor = progress > 0 ? flashVal : 0xffa800;
          g.fillStyle(topColor, 0.9 * a);
          g.fillRoundedRect(drawX, drawY, this.w, Math.min(5, this.h), 3);
          return;
        }

        if (this.type === 'oneway') {
          g.fillStyle(this._fill, 0.5);
          g.fillRect(drawX, drawY + 2, this.w, this.h - 2);
          g.fillStyle(0x00d1ff, 0.95);
          g.fillRect(drawX, drawY, this.w, 3);
          g.fillStyle(0x00d1ff, 0.4);
          for (let dx = 2; dx < this.w - 2; dx += 6) {
            g.fillRect(drawX + dx, drawY + this.h - 1, 3, 1);
          }
          return;
        }

        // Standard dynamic blocks (movers, vanish, breakable, fake bait)
        const fill = this.platformFill();
        const top = this.platformTop();

        // Vanish blink static flicker
        let opacity = this.type === 'vanish' ? 0.9 : 1;
        if (this.type === 'vanish') {
          const cycle = this.onTime + this.offTime;
          const p = ((this.t + this.phase) % cycle + cycle) % cycle;
          if (this.onTime - p < 0.35) {
            opacity = Math.random() > 0.4 ? 0.95 : 0.2;
          }
        }

        // Golden/Rainbow holographic bait shimmer for fake platforms
        let tintFill = fill;
        let tintTop = top;
        if (this.type === 'fake') {
          const player = (scene as any).player;
          const isNear = player && player.body && Math.abs(player.body.centerX - (this.x + this.w / 2)) < TILE * 3;
          if (isNear) {
            // Subtle blue digital hologram hum scanline
            opacity = 0.88 + 0.12 * Math.sin(scene.time.now * 0.035);
            g.fillStyle(tintFill, opacity);
            g.fillRoundedRect(drawX, drawY, this.w, this.h, 5);
            g.fillStyle(tintTop, opacity * 0.9);
            g.fillRoundedRect(drawX, drawY, this.w, Math.min(6, this.h), 4);

            const scanY = drawY + ((scene.time.now * 0.03) % this.h);
            g.fillStyle(0x00d1ff, 0.18);
            g.fillRect(drawX, scanY, this.w, 2);
            return;
          }
        }

        g.fillStyle(tintFill, opacity);
        g.fillRoundedRect(drawX, drawY, this.w, this.h, 5);
        g.fillStyle(tintTop, opacity * 0.9);
        g.fillRoundedRect(drawX, drawY, this.w, Math.min(6, this.h), 4);

        // Draw mechanical gears on moving platforms
        if (this.type === 'mover') {
          const gearR = Math.min(this.w, this.h) * 0.7;
          const gearY = drawY + this.h / 2;
          const rot = (this.x + this.y) / 10;
          
          const drawGear = (cx: number) => {
            g.fillStyle(0x454d66, 0.75);
            g.fillCircle(cx, gearY, gearR);
            g.lineStyle(1.5, 0x111318, 0.8);
            g.strokeCircle(cx, gearY, gearR);
            g.lineStyle(2, 0x454d66, 0.9);
            for (let j = 0; j < 6; j++) {
              const angle = rot + (j * Math.PI) / 3;
              g.lineBetween(cx, gearY, cx + Math.cos(angle) * (gearR + 3), gearY + Math.sin(angle) * (gearR + 3));
            }
          };
          drawGear(drawX + 16);
          if (this.w > 40) drawGear(drawX + this.w - 16);
        }

        // Cracks for breakable blocks
        if (this.type === 'breakable' && this.breakProgress > 0.05) {
          g.lineStyle(1.5, 0x000000, 0.35 + this.breakProgress * 0.4);
          const segments = 3;
          for (let i = 1; i <= segments; i++) {
            const cx = drawX + (this.w * i) / (segments + 1);
            g.lineBetween(cx, drawY + 2, cx + (i % 2 ? 4 : -4), drawY + this.h - 2);
          }
        }
      };
    }

    // ── Hook the scene's POST-UPDATE so we read hazard/dynamic state AFTER
    //    GameScene's fixed physics step advanced it (never before/again). ──
    const updateTells = (time: number, _delta: number) => {
      const settings = getGame().save.get().settings;
      const shake = settings.screenShake;
      const reduced = settings.reducedMotion;

      // 1. Read Hazards (GameScene's fixed step already advanced them — we
      //    only READ here, never call h.update, or the sim runs twice).
      for (const h of level.hazards ?? []) {
        // Snap pop-out tell when a triggered spike latches. Use the persistent
        // `armed` latch (not the momentary justSprang) so a spring is never
        // missed on a frame that ran multiple fixed sub-steps.
        if (h.spec.trigger && h.armed && !h.justSprangTracked) {
          h.justSprangTracked = true;
          h.offsetY = h.h;

          // Sound sting
          bus.emit('trap:sting', { type: 'pop-out' });

          // Screen kick shake
          if (shake && !reduced) {
            scene.cameras.main.shake(100, 0.0035);
          }

          // Dust cloud burst
          const dust = scene.add.particles(h.x + h.w / 2, h.y + h.h, 'spark-mote', {
            speed: { min: 25, max: 70 },
            scale: { start: 0.25, end: 0.05 },
            lifespan: { min: 350, max: 700 },
            gravityY: 120,
            quantity: 14,
            emitting: false
          });
          dust.setDepth(5);
          dust.explode(14);

          // Emerge tween
          scene.tweens.add({
            targets: h,
            offsetY: 0,
            duration: 85,
            ease: 'Back.out',
            easeParams: [1.6]
          });
        }

        // hiddenUntilNear emerge trigger
        if (h.spec.hiddenUntilNear && h.armed && !h.emerged) {
          h.emerged = true;
          h.offsetY = h.h;
          scene.tweens.add({
            targets: h,
            offsetY: 0,
            duration: 160,
            ease: 'Sine.easeOut'
          });
        }

        // retractNear retract/emerge trigger
        if (h.spec.retractNear) {
          if (h.retracted && !h.retractedPrev) {
            h.retractedPrev = true;
            scene.tweens.add({
              targets: h,
              offsetY: h.h,
              duration: 180,
              ease: 'Sine.easeIn'
            });
          } else if (!h.retracted && h.retractedPrev) {
            h.retractedPrev = false;
            scene.tweens.add({
              targets: h,
              offsetY: 0,
              duration: 180,
              ease: 'Sine.easeOut'
            });
          }
        }

        // Laser warning charge trigger
        if (h.kind === 'laser') {
          const cyc = h.onTime + h.offTime;
          const p = (((h.t + h.lphase) % cyc) + cyc) % cyc;
          const on = p < h.onTime;
          if (!on && (cyc - p <= 0.35)) {
            if (!h.warningPlayed) {
              h.warningPlayed = true;
              bus.emit('trap:sting', { type: 'laser-charge' });
            }
          } else {
            h.warningPlayed = false;
          }
        }

        // Shooter projectile fire sting
        if (h.kind === 'shooter') {
          // Shooter fired when timer resets back to 0
          if (h.fireTimer === 0 && !h.warningPlayed) {
            h.warningPlayed = true;
            bus.emit('trap:sting', { type: 'projectile' });
          } else if (h.fireTimer > 0.1) {
            h.warningPlayed = false;
          }
        }

        // Crusher direction warning flip
        if (h.kind === 'crusher') {
          const movingDown = h.y - h.baseY > 0.01 && (h.y - h.baseY < (h.spec.range ?? 2) * TILE - 5);
          if (movingDown && !h.warningPlayed) {
            h.warningPlayed = true;
            bus.emit('trap:sting', { type: 'crush-windup' });
          } else if (!movingDown) {
            h.warningPlayed = false;
          }
        }
      }

      // 2. Read Dynamics (already advanced by GameScene's fixed step).
      for (const d of level.dynamics ?? []) {
        // Breakable shudder & crumb particles
        if (d.type === 'breakable') {
          if (d.breakProgress > 0 && d.breakProgress < 1) {
            d.offsetX = Math.sin(time * 0.08) * d.breakProgress * 2.8;
            if (Math.random() < d.breakProgress * 0.38) {
              // Spawn single crumble particle falling down
              const px = d.x + Math.random() * d.w;
              const py = d.y + d.h;
              const crumb = scene.add.particles(px, py, 'spark-mote', {
                speedY: { min: 20, max: 50 },
                scale: { start: 0.18, end: 0.05 },
                lifespan: { min: 200, max: 400 },
                quantity: 1,
                emitting: false
              });
              crumb.setDepth(5);
              crumb.explode(1);
            }
          } else {
            d.offsetX = 0;
          }

          // Crumble break sound trigger
          if (d.broken && !d.wasBroken) {
            d.wasBroken = true;
            bus.emit('trap:sting', { type: 'pop-out' });
            
            // Shrapnel burst
            const burst = scene.add.particles(d.x + d.w / 2, d.y + d.h / 2, 'spark-mote', {
              speed: { min: 40, max: 120 },
              scale: { start: 0.32, end: 0.06 },
              lifespan: { min: 400, max: 800 },
              gravityY: 150,
              quantity: 18,
              emitting: false
            });
            burst.setDepth(5);
            burst.explode(18);
          } else if (!d.broken) {
            d.wasBroken = false;
          }
        }

        // Falling platform shudder warning
        if (d.type === 'falling') {
          if (d.breakTimer > 0 && !d.fell) {
            const ratio = d.breakTimer / d.breakDelay;
            d.offsetX = Math.sin(time * 0.08) * ratio * 2.2;
          } else {
            d.offsetX = 0;
          }
        }
      }
    };

    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, updateTells);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.POST_UPDATE, updateTells);
    });
  }
}

new TrapTellsSystem();
export { TrapTellsSystem };
