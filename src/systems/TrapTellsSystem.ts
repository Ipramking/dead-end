import Phaser from 'phaser';
import { getGame } from '../core/GameManager';
import { bus } from '../core/bus';
import { COLOR, getPaletteColor } from '../core/theme';
import { TILE } from '../core/constants';
import { Level } from '../game/Level';
import { LevelManager } from '../game/LevelManager';
import { Hazard } from '../game/hazards';
import { LEVEL_06 } from '../game/levels/level06';
import { LEVEL_07 } from '../game/levels/level07';
import { LEVEL_08 } from '../game/levels/level08';
import { LEVEL_09 } from '../game/levels/level09';
import { LEVEL_10 } from '../game/levels/level10';
import { LEVEL_11 } from '../game/levels/level11';
import { LEVEL_12 } from '../game/levels/level12';
import { LEVEL_13 } from '../game/levels/level13';
import { LEVEL_14 } from '../game/levels/level14';
import { LEVEL_15 } from '../game/levels/level15';
import { DynamicObject } from '../game/dynamics';

class TrapTellsSystem {
  constructor() {
    bus.on('level:start', () => {
      const scene = getGame().activeScene as any;
      if (scene) {
        scene.reachedMidpoint = false;
        scene.worldChanged = false;
        scene.reactOffset = 0;
        scene.lastPlayerX = 0;
        scene.chaseTriggered = false;
        if (scene.level) {
          scene.level.setChannel('safeRoomTrigger', false);
          scene.level.setChannel('chaseTrigger', false);
        }
      }
      this.initTells();
    });

    bus.on('land', () => {
      const scene = getGame().activeScene;
      const player = (scene as any)?.player;
      if (player && scene) {
        // Pooled landing dust particles at player's feet
        const px = player.body.centerX;
        const py = player.body.bottom;
        const emitter = this.getPoolEmitter(scene);
        emitter.setConfig({
          speedX: { min: -40, max: 40 },
          speedY: { min: -10, max: -25 },
          scale: { start: 0.15, end: 0.02 },
          lifespan: { min: 200, max: 450 },
          gravityY: 50,
          tint: 0xffffff
        });
        emitter.explode(8, px, py);
        
        // Subtle camera shake on heavy landings
        const settings = getGame().save.get().settings;
        if (settings.screenShake && !settings.reducedMotion && Math.abs(player.body.vel.y) > 280) {
          scene.cameras.main.shake(80, 0.002);
        }
      }
    });

    // Override Level static solid tile rendering and projectile updating globally
    this.setupLevelPrototypeOverrides();
  }

  private setupLevelPrototypeOverrides() {
    // Hijack LevelManager dataFor to load custom Level 6 at runtime
    const originalDataFor = LevelManager.prototype.dataFor;
    LevelManager.prototype.dataFor = function(level: number) {
      if (level === 6) {
        return LEVEL_06;
      }
      if (level === 7) {
        return LEVEL_07;
      }
      if (level === 8) {
        return LEVEL_08;
      }
      if (level === 9) {
        return LEVEL_09;
      }
      if (level === 10) {
        return LEVEL_10;
      }
      if (level === 11) {
        return LEVEL_11;
      }
      if (level === 12) {
        return LEVEL_12;
      }
      if (level === 13) {
        return LEVEL_13;
      }
      if (level === 14) {
        return LEVEL_14;
      }
      if (level === 15) {
        return LEVEL_15;
      }
      return originalDataFor.call(this, level);
    };

    // Override DynamicObject.prototype.update to support jump and proximity startWhen conditions,
    // plus squish detection, switch-gated mover platforms, and Level 14 rearranged start logic.
    const originalDynUpdate = DynamicObject.prototype.update;
    DynamicObject.prototype.update = function(dt: number) {
      const self = this as any;
      const game = getGame();
      const activeScene = game?.activeScene as any;
      const player = activeScene?.player;

      // Track Level 14 player position to toggle starting room rearrangement
      if (activeScene && activeScene.player && game?.save?.get()?.currentLevel === 14) {
        const p = activeScene.player;
        if (p.x > 50 * 32) {
          activeScene.reachedMidpoint = true;
        }
        if (p.x < 15 * 32 && activeScene.reachedMidpoint) {
          activeScene.worldChanged = true;
        }
      }

      // Track Level 15 player position to toggle triggers
      if (activeScene && activeScene.player && game?.save?.get()?.currentLevel === 15) {
        const p = activeScene.player;
        if (p.x > 120 * 32 && activeScene.level) {
          activeScene.level.setChannel('safeRoomTrigger', true);
        }
        if (p.x > 282 * 32 && activeScene.level) {
          activeScene.level.setChannel('chaseTrigger', true);
          activeScene.chaseTriggered = true;
        }
      }

      if (self.spec.reactPlayer && player && !player.dead) {
        self.prevX = self.x;
        self.prevY = self.y;
        if (self.stoodThisStep) {
          if (player.body.vel.x > 10) {
            self.reactOffset = Math.min(self.range, (self.reactOffset ?? 0) + dt * self.speed);
          } else if (player.body.vel.x < -10) {
            self.reactOffset = Math.max(-self.range, (self.reactOffset ?? 0) - dt * self.speed);
          }
        }
        self.x = self.baseX + (self.reactOffset ?? 0);
        self.stoodThisStep = false;
        return;
      }

      if (self.spec.followPlayer && player && !player.dead) {
        self.prevX = self.x;
        self.prevY = self.y;
        const isJumping = !player.onGround || player.body.vel.y < -50;
        if (isJumping) {
          self.jumpedFollow = true;
        }
        if (self.jumpedFollow) {
          const targetX = self.baseX - 4 * 32;
          const dx = targetX - self.x;
          const step = 200 * dt;
          if (Math.abs(dx) <= step) {
            self.x = targetX;
          } else {
            self.x += Math.sign(dx) * step;
          }
          if (player.onGround) {
            self.jumpedFollow = false;
          }
        } else {
          const targetX = player.x - self.w / 2;
          self.x = Phaser.Math.Clamp(targetX, self.baseX - self.range, self.baseX + self.range);
        }
        self.stoodThisStep = false;
        return;
      }

      if (self.spec.worldTriggered) {
        if (activeScene && activeScene.worldChanged) {
          self.started = true;
        } else {
          self.started = false;
          self.x = self.baseX;
          self.y = self.baseY;
          self.prevX = self.baseX;
          self.prevY = self.baseY;
          self.mt = 0;
          originalDynUpdate.call(this, dt);
          return;
        }
      }

      if (self.type === 'mover' && self.spec.channel) {
        const active = self.channels?.[self.spec.channel] === true;
        const shouldMove = active === (self.spec.openWhen ?? true);
        if (!shouldMove) {
          self.x = self.baseX;
          self.y = self.baseY;
          self.prevX = self.baseX;
          self.prevY = self.baseY;
          self.mt = 0;
          originalDynUpdate.call(this, dt);
          return;
        }
      }

      if (player && !player.dead) {
        if (self.spec.startWhen === 'jump') {
          const isJumping = player.state === 'jump';
          const dist = Phaser.Math.Distance.Between(player.x, player.y, self.x + self.w/2, self.y + self.h/2);
          if (isJumping && dist < 120 && !self.started) {
            self.started = true;
          }
        } else if (self.spec.startWhen === 'proximity') {
          const dist = Math.abs(player.x - (self.x + self.w/2));
          if (dist < 100 && !self.started) {
            self.started = true;
          }
        }

        // Squish check: if player overlaps the dynamic solid and is pressed against a boundary wall, they die.
        const isOverlapping = (player.body.right > self.left + 2 && player.body.left < self.right - 2 &&
                               player.body.bottom > self.top + 2 && player.body.top < self.bottom - 2);
        if (isOverlapping && self.isSolidNow() && !self.spec.harmless) {
          const againstSolid = player.body.againstLeft || player.body.againstRight || player.body.onGround || player.body.againstCeiling;
          if (againstSolid) {
            activeScene.die('crush');
          }
        }
      }
      originalDynUpdate.call(this, dt);
    };

    // Override Hazard.prototype.update to support trail-chasing and growing rolling spikes
    const originalHazUpdate = Hazard.prototype.update;
    Hazard.prototype.update = function(dt: number, body: any) {
      const self = this as any;
      const game = getGame();
      const activeScene = game?.activeScene as any;

      if (self.spec.worldTriggered) {
        if (activeScene && activeScene.worldChanged) {
          self.spec.harmless = false;
        } else {
          self.spec.harmless = true;
        }
      }

      if (activeScene && activeScene.recording && activeScene.recording.length > 0) {
        if (self.spec.chasing) {
          const delayFrames = self.spec.chaseDelay ?? 60;
          const targetIdx = activeScene.recording.length - 1 - delayFrames;
          if (targetIdx >= 0) {
            const target = activeScene.recording[targetIdx];
            self.x = target.x - self.w / 2;
            self.y = target.y - self.h / 2;
          }
        }
      }
      if (self.spec.growing) {
        const startSize = (self.spec.w ?? 1.2) * 32;
        const maxSize = startSize * 2.2;
        const growSpeed = 32 * 0.4;
        const currentSize = Math.min(maxSize, startSize + self.t * growSpeed);
        self.w = currentSize;
        self.h = currentSize;
      }

      // Level 15: movesLanes hazard
      if (self.spec.movesLanes) {
        self.t = (self.t ?? 0) + dt;
        const rx = 4 * 32;
        const ry = 3 * 32;
        const speed = 100;
        const px = (self.t * speed) % (rx * 2);
        const py = (self.t * speed * 1.5) % (ry * 2);
        self.x = self.baseX + (px < rx ? px : rx * 2 - px);
        self.y = self.baseY + (py < ry ? py : ry * 2 - py);
        self.angle = (self.angle ?? 0) + dt * 300;
      }

      // Level 15: chasePlayer hazard
      if (self.spec.chasePlayer && activeScene?.player) {
        const player = activeScene.player;
        const dx = player.body.centerX - (self.x + self.w/2);
        const dy = player.body.centerY - (self.y + self.h/2);
        const dist = Math.hypot(dx, dy);
        if (dist > 5) {
          const speed = self.spec.speed ?? 120;
          self.x += (dx / dist) * speed * dt;
          self.y += (dy / dist) * speed * dt;
        }
        self.angle = (self.angle ?? 0) + dt * 300;
      }

      // Level 15: growingBlade hazard
      if (self.spec.growingBlade) {
        self.t = (self.t ?? 0) + dt;
        const startSize = 1.2 * 32;
        const period = 5;
        const phase = (self.t % period) / period;
        const factor = 1 + (phase < 0.5 ? phase * 2 : 2 - phase * 2) * 1.5;
        self.w = startSize * factor;
        self.h = startSize * factor;
        const range = 6 * 32;
        const mPhase = (self.t % 4) / 4;
        const mTri = mPhase < 0.5 ? mPhase * 2 : 2 - mPhase * 2;
        self.x = self.baseX + mTri * range;
        self.angle = (self.angle ?? 0) + dt * 300;
      }

      // Level 15: chaseTriggered hazard
      if (self.spec.chaseTriggered && activeScene) {
        if (activeScene.level?.channels?.['chaseTrigger'] === true && activeScene.player) {
          const player = activeScene.player;
          const dx = player.body.centerX - (self.x + self.w/2);
          const dy = player.body.centerY - (self.y + self.h/2);
          const dist = Math.hypot(dx, dy);
          if (dist > 5) {
            const speed = self.spec.speed ?? 125;
            self.x += (dx / dist) * speed * dt;
            self.y += (dy / dist) * speed * dt;
          }
          self.angle = (self.angle ?? 0) + dt * 300;
        } else {
          self.x = self.baseX;
          self.y = self.baseY;
        }
      }

      originalHazUpdate.call(this, dt, body);
    };

    // Override Level.prototype.drawTeleporters to support silent teleporters
    const originalDrawTeleporters = (Level.prototype as any).drawTeleporters;
    (Level.prototype as any).drawTeleporters = function(scene: any) {
      const self = this as any;
      const filtered = self.teleporters.filter((t: any) => !t.spec?.silent && !t.silent);
      const orig = self.teleporters;
      self.teleporters = filtered;
      originalDrawTeleporters.call(this, scene);
      self.teleporters = orig;
    };

    // Override Level.prototype.drawSolids to draw fake wall characters 'F' identically to real solids
    const originalDrawSolids = (Level.prototype as any).drawSolids;
    (Level.prototype as any).drawSolids = function(scene: any) {
      originalDrawSolids.call(this, scene);
      const self = this as any;
      if (!self.data?.grid) return;
      const g = scene.add.graphics();
      g.setDepth(2);
      const TILE = 32;
      for (let y = 0; y < self.rows; y++) {
        const row = self.data.grid[y];
        for (let x = 0; x < self.cols; x++) {
          const ch = row?.[x];
          if (ch === 'F') {
            const px = x * TILE;
            const py = y * TILE;
            g.fillStyle(self.biome.platformFill, 1);
            g.fillRect(px, py, TILE, TILE);
            g.fillStyle(self.biome.platformShadow, 1);
            g.fillRect(px, py + TILE - 6, TILE, 6);
            const above = self.data.grid[y - 1]?.[x];
            if (above !== '#' && above !== 'F') {
              g.fillStyle(self.biome.platformTop, 1);
              g.fillRect(px, py, TILE, 6);
            }
          }
        }
      }
    };

    // Override DynamicObject.prototype.syncView to support vibrating deceptive platforms
    const originalDynSyncView = DynamicObject.prototype.syncView;
    DynamicObject.prototype.syncView = function() {
      const self = this as any;
      if (self.type === 'falling' && self.spec.deceptive) {
        const g = self.gfx;
        if (!g) return;
        g.clear();
        if (self.fallOffset > 32 * 3) return; // gone
        
        let drawX = self.x;
        let drawY = self.y;
        if (self.breakTimer > 0 && !self.fell) {
          drawX += Math.sin(self.t * 80) * 1.5;
        }
        
        const a = self.fell ? 0.6 : 1;
        const fill = self.platformFill();
        const top = self.platformTop();
        g.fillStyle(fill, a);
        g.fillRoundedRect(drawX, drawY, self.w, self.h, 5);
        g.fillStyle(top, 0.9 * a);
        g.fillRoundedRect(drawX, drawY, self.w, Math.min(6, self.h), 4);
        return;
      }
      originalDynSyncView.call(this);
    };

    // Override Hazard syncView to support wall and ceiling spikes
    (Hazard.prototype as any).syncView = function() {
      const self = this as any;
      const g = self.gfx;
      if (!g) return;
      g.clear();
      if (!self.isVisible()) return;

      const alpha = self.spec.harmless ? 0.72 : 1;

      if (self.kind === 'crusher') {
        g.fillStyle(0x2b2f3e, 1);
        g.fillRect(self.x, self.y, self.w, self.h);
        g.lineStyle(2, self.color, 0.9);
        g.strokeRect(self.x, self.y, self.w, self.h);
        g.fillStyle(self.color, 0.9);
        const teeth = Math.max(2, Math.round(self.w / (32 / 2)));
        const tw = self.w / teeth;
        for (let i = 0; i < teeth; i++) {
          const bx = self.x + i * tw;
          g.fillTriangle(bx, self.bottom, bx + tw / 2, self.bottom + 7, bx + tw, self.bottom);
        }
        return;
      }

      if (self.kind === 'shooter') {
        const cx = self.x + self.w / 2;
        const cy = self.y + self.h / 2;
        g.fillStyle(0x2b2f3e, 1);
        g.fillCircle(cx, cy, 6);
        g.fillStyle(self.color, 0.9);
        const dx = self.spec.dirX ?? -1;
        const dy = self.spec.dirY ?? 0;
        g.fillRect(cx + dx * 4 - 2, cy + dy * 4 - 2, 4, 4);
        return;
      }

      if (self.kind === 'laser') {
        const on = self.laserOn();
        g.fillStyle(0x2b2f3e, 1);
        g.fillRect(self.x - 1, self.y - 3, self.w + 2, 3);
        g.fillRect(self.x - 1, self.bottom, self.w + 2, 3);
        g.fillStyle(self.color, on ? 0.85 : 0.16);
        g.fillRect(self.x, self.y, self.w, self.h);
        if (on) {
          g.fillStyle(0xffffff, 0.55);
          const vertical = self.h >= self.w;
          if (vertical) g.fillRect(self.x + self.w / 2 - 1, self.y, 2, self.h);
          else g.fillRect(self.x, self.y + self.h / 2 - 1, self.w, 2);
        }
        return;
      }

      if (self.kind === 'spike') {
        g.fillStyle(self.color, alpha);
        const teeth = Math.max(1, Math.round(self.w / (32 / 3)));
        const tw = self.w / teeth;
        const th = self.h / teeth;
        for (let i = 0; i < teeth; i++) {
          if (self.spec.dirY === 1) {
            // Ceiling spikes point DOWN
            const bx = self.x + i * tw;
            g.fillTriangle(bx, self.top, bx + tw / 2, self.bottom, bx + tw, self.top);
          } else if (self.spec.dirX === 1) {
            // Wall spikes point RIGHT
            const by = self.y + i * th;
            g.fillTriangle(self.left, by, self.right, by + th / 2, self.left, by + th);
          } else if (self.spec.dirX === -1) {
            // Wall spikes point LEFT
            const by = self.y + i * th;
            g.fillTriangle(self.right, by, self.left, by + th / 2, self.right, by + th);
          } else {
            // Default floor spikes point UP
            const bx = self.x + i * tw;
            g.fillTriangle(bx, self.bottom, bx + tw / 2, self.top, bx + tw, self.bottom);
          }
        }
      } else if (self.kind === 'blade') {
        const cx = self.x + self.w / 2;
        const cy = self.y + self.h / 2;
        const r = Math.min(self.w, self.h) / 2;
        g.fillStyle(self.color, alpha);
        for (let k = 0; k < 4; k++) {
          const a = self.angle + (k * Math.PI) / 2;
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

    (Level.prototype as any).drawSolids = function(scene: Phaser.Scene) {
      const g = scene.add.graphics();
      g.setDepth(2);
      const TILE = 32;
      const self = this as any;
      for (let y = 0; y < self.rows; y++) {
        for (let x = 0; x < self.cols; x++) {
          if (!self.solid[y][x]) continue;
          const px = x * TILE;
          const py = y * TILE;
          drawFuturisticPlatform(g, px, py, TILE, TILE, self.biome);
        }
      }
    };

    (Level.prototype as any).update = function(tMs: number) {
      const self = this as any;
      for (const d of self.dynamics) d.syncView();
      for (const h of self.hazards) h.syncView();
      if (self.projGfx) {
        self.projGfx.clear();
        const pColor = getPaletteColor(COLOR.danger);
        for (const p of self.projectiles) {
          const speed = Math.hypot(p.vx, p.vy);
          const dx = speed > 0 ? p.vx / speed : -1;
          const dy = speed > 0 ? p.vy / speed : 0;
          
          self.projGfx.fillStyle(pColor, 0.22);
          self.projGfx.fillCircle(p.x - dx * 8, p.y - dy * 8, 3.8);
          self.projGfx.fillStyle(pColor, 0.45);
          self.projGfx.fillCircle(p.x - dx * 4, p.y - dy * 4, 4.4);
          
          self.projGfx.fillStyle(pColor, 0.95);
          self.projGfx.fillCircle(p.x, p.y, 5);
          self.projGfx.fillStyle(0xffffff, 0.95);
          self.projGfx.fillCircle(p.x, p.y, 2);
        }
      }
      self.redrawSwitches();
      if (!self.portalView) return;
      const p = 0.5 + 0.5 * Math.sin(tMs / 320);
      const glow = self.portalView.getData('glow') as Phaser.GameObjects.Ellipse;
      const core = self.portalView.getData('core') as Phaser.GameObjects.Arc;
      glow.setScale(0.9 + p * 0.25).setAlpha(0.1 + p * 0.12);
      core.setScale(0.85 + p * 0.2);
      self.portalView.setRotation(tMs / 2600);
    };
  }

  private getPoolEmitter(scene: Phaser.Scene): Phaser.GameObjects.Particles.ParticleEmitter {
    let emitter = (scene as any)._trapTellsEmitter;
    if (!emitter) {
      emitter = scene.add.particles(0, 0, 'spark-mote', {
        emitting: false
      });
      emitter.setDepth(5);
      (scene as any)._trapTellsEmitter = emitter;
      scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        emitter?.destroy();
        delete (scene as any)._trapTellsEmitter;
      });
    }
    return emitter;
  }

  private initTells() {
    const game = getGame();
    const scene = game.activeScene;
    if (!scene) return;

    const level = (scene as any).level;
    if (!level) return;

    // Camera follow/deadzone and rotation tweaks are now handled centrally in CameraSystem.ts
    // to consolidate camera logic in one place.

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

        const alpha = 1; // Harmless spikes look 100% identical to lethal ones (deception §B)
        const offY = this.offsetY ?? 0;

        if (this.kind === 'crusher') {
          // Dark beveled crusher body with neon warning trims
          g.fillStyle(0x131722, 1);
          g.fillRoundedRect(this.x, this.y, this.w, this.h, 3);
          g.lineStyle(2, this.color, 0.85);
          g.strokeRect(this.x, this.y, this.w, this.h);
          
          // Crusher steel teeth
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
          g.fillStyle(0x131722, 1);
          g.fillCircle(cx, cy, 7);
          g.lineStyle(1.5, this.color, 0.8);
          g.strokeCircle(cx, cy, 7);
          
          g.fillStyle(this.color, 0.9);
          const dx = this.spec.dirX ?? -1;
          const dy = this.spec.dirY ?? 0;
          g.fillRect(cx + dx * 5 - 2, cy + dy * 5 - 2, 4, 4);

          // Charging nozzle ring warning
          const interval = this.spec.interval ?? 1.6;
          if (interval - this.fireTimer <= 0.35) {
            const warningPulse = 0.5 + 0.5 * Math.sin(scene.time.now * 0.1);
            g.lineStyle(1.5, this.color, 0.4 + warningPulse * 0.4);
            g.strokeCircle(cx, cy, 11 + warningPulse * 3);
          }
          return;
        }

        if (this.kind === 'laser') {
          const cyc = this.onTime + this.offTime;
          const p = (((this.t + this.lphase) % cyc) + cyc) % cyc;
          const on = p < this.onTime;

          // Matte dark generator nozzles
          g.fillStyle(0x131722, 1);
          const isVert = this.h >= this.w;
          if (isVert) {
            g.fillRect(this.x, this.y, this.w, 4);
            g.fillRect(this.x, this.bottom - 4, this.w, 4);
          } else {
            g.fillRect(this.x, this.y, 4, this.h);
            g.fillRect(this.right - 4, this.y, 4, this.h);
          }

          // Laser beam
          const laserColor = getPaletteColor(COLOR.danger);
          if (on) {
            g.fillStyle(laserColor, 0.35);
            g.fillRect(this.x, this.y, this.w, this.h);
            
            g.fillStyle(0xffffff, 0.95);
            if (isVert) {
              g.fillRect(this.x + this.w / 2 - 2, this.y + 4, 4, this.h - 8);
            } else {
              g.fillRect(this.x + 4, this.y + this.h / 2 - 2, this.w - 8, 4);
            }
          } else if (cyc - p <= 0.45) {
            // Charging warning flicker
            const chargeRatio = (0.45 - (cyc - p)) / 0.45;
            const flicker = Math.random() > 0.3 ? 0.72 : 0.15;
            g.fillStyle(laserColor, flicker * chargeRatio * 0.4);
            if (isVert) {
              g.fillRect(this.x + this.w / 2 - 1, this.y + 4, 2, this.h - 8);
            } else {
              g.fillRect(this.x + 4, this.y + this.h / 2 - 1, this.w - 8, 2);
            }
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
          g.fillStyle(0x11131a, 1);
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
          // Sagging/shaking visual presentation
          const ratio = this.breakTimer / this.breakDelay;
          const extraY = Math.pow(ratio, 2) * 5; // sags down slightly before drop
          drawFuturisticPlatform(g, drawX, drawY + extraY, this.w, this.h, level.biome, 'falling');
          return;
        }

        if (this.type === 'oneway') {
          drawFuturisticPlatform(g, drawX, drawY, this.w, this.h, level.biome, 'oneway');
          return;
        }

        // Draw fake bait identically to a normal real platform (deception §B)
        if (this.type === 'fake') {
          const player = (scene as any).player;
          const overlapping = player && player.body &&
                              player.body.right > this.x && player.body.left < this.x + this.w &&
                              player.body.bottom > this.y && player.body.top < this.y + this.h;
          if (overlapping) {
            this.wasTouched = true;
          }
          
          let alphaOverride = 1;
          let extraOffsetX = 0;
          if (this.wasTouched) {
            this.glitchTimer = (this.glitchTimer ?? 250) - 16;
            if (this.glitchTimer > 0) {
              extraOffsetX = Math.sin(scene.time.now * 0.15) * 1.5;
              alphaOverride = 0.3 + 0.3 * Math.sin(scene.time.now * 0.05);
            } else {
              alphaOverride = 0;
            }
          }
          if (alphaOverride > 0) {
            drawFuturisticPlatform(g, drawX + extraOffsetX, drawY, this.w, this.h, level.biome, 'fake', {
              vanishAlpha: alphaOverride
            });
          }
          return;
        }

        // Standard dynamic platforms
        let vanishAlpha = 1;
        if (this.type === 'vanish') {
          const cycle = this.onTime + this.offTime;
          const p = ((this.t + this.phase) % cycle + cycle) % cycle;
          if (this.onTime - p < 0.35) {
            // Edge flicker/glitch warning before vanishing
            vanishAlpha = Math.random() > 0.4 ? 0.92 : 0.16;
          }
          if (!this.vanishVisible()) vanishAlpha = 0;
        }

        drawFuturisticPlatform(g, drawX, drawY, this.w, this.h, level.biome, this.type, {
          breakProgress: this.breakProgress,
          vanishAlpha: vanishAlpha
        });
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

        // Crusher direction warning flip & impact slam effects
        if (h.kind === 'crusher') {
          const movingDown = h.y - h.baseY > 0.01 && (h.y - h.baseY < (h.spec.range ?? 2) * TILE - 5);
          if (movingDown && !h.warningPlayed) {
            h.warningPlayed = true;
            bus.emit('trap:sting', { type: 'crush-windup' });
          } else if (!movingDown) {
            h.warningPlayed = false;
          }

          const bottomY = h.baseY + (h.spec.range ?? 2) * TILE;
          const reachedBottom = Math.abs(h.y - bottomY) < 2;
          if (reachedBottom && !h.impactPlayed) {
            h.impactPlayed = true;
            
            // Crusher slam sparks
            const emitter = this.getPoolEmitter(scene);
            emitter.setConfig({
              speedX: { min: -75, max: 75 },
              speedY: { min: -10, max: -30 },
              scale: { start: 0.28, end: 0.05 },
              lifespan: { min: 250, max: 550 },
              gravityY: 100,
              tint: getPaletteColor(COLOR.interactive)
            });
            emitter.explode(15, h.x + h.w / 2, h.bottom);
            
            if (shake && !reduced) {
              scene.cameras.main.shake(120, 0.006);
            }
            bus.emit('trap:sting', { type: 'crush-impact' });
          } else if (!reachedBottom) {
            h.impactPlayed = false;
          }
        }
      }

      // 2. Read Dynamics (already advanced by GameScene's fixed step).
      for (const d of level.dynamics ?? []) {
        // Breakable platform shudder and decay effects
        if (d.type === 'breakable') {
          if (d.breakProgress > 0 && d.breakProgress < 1) {
            d.offsetX = Math.sin(time * 0.1) * d.breakProgress * 3;
            if (Math.random() < d.breakProgress * 0.38) {
              const px = d.x + Math.random() * d.w;
              const py = d.y + d.h;
              const emitter = this.getPoolEmitter(scene);
              emitter.setConfig({
                speedY: { min: 20, max: 50 },
                speedX: 0,
                scale: { start: 0.18, end: 0.05 },
                lifespan: { min: 200, max: 400 },
                gravityY: 0
              });
              emitter.explode(1, px, py);
            }
          } else {
            d.offsetX = 0;
          }

          if (d.broken && !d.wasBroken) {
            d.wasBroken = true;
            bus.emit('trap:sting', { type: 'pop-out' });
            
            // Breakable block shrapnel
            const emitter = this.getPoolEmitter(scene);
            emitter.setConfig({
              speed: { min: 40, max: 120 },
              scale: { start: 0.32, end: 0.06 },
              lifespan: { min: 400, max: 800 },
              gravityY: 150
            });
            emitter.explode(18, d.x + d.w / 2, d.y + d.h / 2);
          } else if (!d.broken) {
            d.wasBroken = false;
          }
        }

        // Falling platform shake
        if (d.type === 'falling') {
          if (d.breakTimer > 0 && !d.fell) {
            const ratio = d.breakTimer / d.breakDelay;
            d.offsetX = Math.sin(time * 0.12) * ratio * 3.5;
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

// ── GLOBAL DYNAMIC & STATIC PLATFORM PRESENTATION DRAW HELPERS ──
function drawFuturisticPlatform(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  biome: any,
  type?: string,
  extra?: {
    breakProgress?: number,
    vanishAlpha?: number,
    shakeOffset?: number,
    isOneWay?: boolean
  }
) {
  const topColor = getPaletteColor(biome.platformTop ?? COLOR.interactive);
  const bodyColor = 0x11131a; // dark matte body
  const bottomColor = 0x050608; // darker bottom edge
  
  const vanishAlpha = extra?.vanishAlpha ?? 1;
  if (vanishAlpha <= 0) return;

  // 1. Soft drop shadow
  g.fillStyle(0x000000, 0.38 * vanishAlpha);
  g.fillRect(x, y + 4, w, h);

  // 2. Beveled body block
  g.fillStyle(bodyColor, vanishAlpha);
  g.fillRoundedRect(x, y, w, h, 3);

  // 3. Tech style dividing lines
  g.lineStyle(1, 0x222633, 0.28 * vanishAlpha);
  if (h > 12) {
    g.lineBetween(x + 2, y + h / 2, x + w - 2, y + h / 2);
  }
  if (w > 24) {
    g.lineBetween(x + w / 3, y + 2, x + w / 3, y + h - 2);
    g.lineBetween(x + (2 * w) / 3, y + 2, x + (2 * w) / 3, y + h - 2);
  }

  // 4. Darker bottom rim
  g.fillStyle(bottomColor, 0.85 * vanishAlpha);
  g.fillRect(x, y + h - 2, w, 2);

  // 5. Bright top edge
  const isOneWay = extra?.isOneWay ?? (type === 'oneway');
  if (isOneWay) {
    g.lineStyle(2, topColor, 0.95 * vanishAlpha);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w, y);
    g.strokePath();

    g.fillStyle(topColor, 0.25 * vanishAlpha);
    for (let dx = 3; dx < w - 3; dx += 8) {
      g.fillRect(x + dx, y + h - 3, 2, 2);
    }
  } else {
    g.fillStyle(topColor, 0.95 * vanishAlpha);
    g.fillRect(x, y, w, 2.5);
  }

  // 6. Draw dynamic indicators
  if (type === 'mover') {
    const time = g.scene.time.now;
    const pulse = 0.5 + 0.5 * Math.sin(time * 0.006);
    g.fillStyle(topColor, (0.35 + pulse * 0.3) * vanishAlpha);
    g.fillCircle(x + w / 2, y + h / 2, Math.min(w, h) * 0.25);
    g.lineStyle(1, topColor, 0.5 * vanishAlpha);
    g.strokeCircle(x + w / 2, y + h / 2, Math.min(w, h) * 0.35);
  } else if (type === 'breakable') {
    const progress = extra?.breakProgress ?? 0;
    if (progress > 0.02) {
      g.lineStyle(1.8, 0x000000, (0.45 + progress * 0.45) * vanishAlpha);
      const numCracks = Math.max(1, Math.round(w / 28));
      for (let c = 0; c < numCracks; c++) {
        const cx = x + (w * (c + 1)) / (numCracks + 1);
        const wiggle = Math.sin(c * 15) * 3;
        g.beginPath();
        g.moveTo(cx, y + 2.5);
        g.lineTo(cx + wiggle, y + h * 0.4);
        g.lineTo(cx - wiggle * 0.5, y + h - 2);
        g.strokePath();
      }
    }
  }
}

new TrapTellsSystem();
export { TrapTellsSystem };
