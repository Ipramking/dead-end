import Phaser from 'phaser';
import { getGame } from '../core/GameManager';
import { bus } from '../core/bus';
import { COLOR, getPaletteColor } from '../core/theme';
import { TILE } from '../core/constants';
import { Level } from '../game/Level';
import { Hazard } from '../game/hazards';
import { DynamicObject } from '../game/dynamics';

class TrapTellsSystem {
  constructor() {
    bus.on('level:start', () => {
      // Reset per-attempt reactive-level state (Levels 14/15/16 triggers).
      const scene = getGame().activeScene as any;
      if (scene) {
        scene.reachedMidpoint = false;
        scene.worldChanged = false;
        scene.chaseTriggered = false;
        scene.baitPortalShifted1 = false;
        scene.baitPortalShifted2 = false;
        if (scene.level) {
          scene.level.setChannel('safeRoomTrigger', false);
          scene.level.setChannel('chaseTrigger', false);
          scene.level.setChannel('speedTrap', false);
          scene.level.setChannel('speedTrap2', false);
          scene.level.setChannel('closingDoor', false);
          scene.level.setChannel('shaftTrigger', false);
          scene.level.setChannel('wallDoor', false);
          scene.level.setChannel('falseBottom', false);
          if (scene.level.data?.id === 16) {
            if (scene.level.fakePortals?.[0]) scene.level.fakePortals[0].x = 436;
            if (scene.level.teleporters?.[1]) scene.level.teleporters[1].x = 436;
          }
          if (scene.level.data?.id === 18) {
            scene.clickSoundPlayed1 = false;
            scene.clickSoundPlayed2 = false;
            scene.slidingPlatformTriggered = false;
            scene.slidingPlatformOffset = 0;
            scene.slidingPlatformTimer = 0;
            scene.lastRetreatX = undefined;
            scene.growingBladeTimer = 0;
            scene.followingFloorPushTimer = 0;
          }
          if (scene.level.data?.id === 19) {
            scene.level.setChannel('firstExit', false);
            scene.level.setChannel('memoryTrap', false);
            scene.level.setChannel('chaseTrigger', false);
            scene.lastRetreatX = undefined;
          }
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
    // Levels 6–12 are wired into the registry (registry.ts) so the build
    // validator checks them too — no runtime dataFor override needed here.

    // ── Mechanic overrides for Levels 12–15 ──
    // (a) DynamicObject.update: jump/proximity/channel/world-triggered gating,
    //     player-reactive & player-following platforms, and squish-crush death.
    const originalDynUpdate = DynamicObject.prototype.update;
    DynamicObject.prototype.update = function (dt: number) {
      const self = this as any;
      const game = getGame();
      const activeScene = game?.activeScene as any;
      const player = activeScene?.player;

      // Level 14: crossing the midpoint then returning rearranges the start room.
      if (activeScene && player && game?.save?.get()?.currentLevel === 14) {
        if (player.x > 50 * TILE) activeScene.reachedMidpoint = true;
        if (player.x < 15 * TILE && activeScene.reachedMidpoint) activeScene.worldChanged = true;
      }
      // Level 15: positional trigger channels.
      if (activeScene && player && game?.save?.get()?.currentLevel === 15 && activeScene.level) {
        if (player.x > 120 * TILE) activeScene.level.setChannel('safeRoomTrigger', true);
        if (player.x > 282 * TILE) { activeScene.level.setChannel('chaseTrigger', true); activeScene.chaseTriggered = true; }
      }

      // Level 16: positional trigger channels & speed traps
      if (activeScene && player && game?.save?.get()?.currentLevel === 16 && activeScene.level) {
        const px = player.x;
        const pvel = Math.abs(player.body.vel.x);
        
        // Speed Trap 1
        if (px > 47 * TILE && px < 61 * TILE) {
          if (pvel > 210) activeScene.level.setChannel('speedTrap', true);
          else if (pvel < 100) activeScene.level.setChannel('speedTrap', false);
        }

        // Speed Trap 2
        if (px > 237 * TILE && px < 249 * TILE) {
          if (pvel > 210) activeScene.level.setChannel('speedTrap2', true);
          else if (pvel < 100) activeScene.level.setChannel('speedTrap2', false);
        }

        // Closing door room trigger
        if (px > 138 * TILE) {
          activeScene.level.setChannel('closingDoor', true);
        }

        // Shaft rising spikes trigger
        if (px > 206 * TILE) {
          activeScene.level.setChannel('shaftTrigger', true);
        }

        // Major chase trigger
        if (px > 382 * TILE) {
          activeScene.level.setChannel('chaseTrigger', true);
          activeScene.chaseTriggered = true;
        }

        // Wall doors cycle
        const wallCycle = (activeScene.time.now / 1500) % 2;
        activeScene.level.setChannel('wallDoor', wallCycle < 1);

        // Bait portal run-away
        if (px > 433 * TILE && px < 437 * TILE && !activeScene.baitPortalShifted1) {
          activeScene.baitPortalShifted1 = true;
          if (activeScene.level.fakePortals?.[0]) activeScene.level.fakePortals[0].x = 442;
          if (activeScene.level.teleporters?.[1]) activeScene.level.teleporters[1].x = 442;
        }
        if (px > 439 * TILE && px < 443 * TILE && !activeScene.baitPortalShifted2) {
          activeScene.baitPortalShifted2 = true;
          if (activeScene.level.fakePortals?.[0]) activeScene.level.fakePortals[0].x = 446;
          if (activeScene.level.teleporters?.[1]) activeScene.level.teleporters[1].x = 446;
        }
      }

      // Level 18: positional trigger channels, click sounds, retreat trigger
      if (activeScene && player && game?.save?.get()?.currentLevel === 18 && activeScene.level) {
        const px = player.x;

        // Act I: click sounds
        if (px > 15 * TILE && !activeScene.clickSoundPlayed1) {
          activeScene.clickSoundPlayed1 = true;
          bus.emit('trap:sting', { type: 'click' });
        }
        if (px > 30 * TILE && !activeScene.clickSoundPlayed2) {
          activeScene.clickSoundPlayed2 = true;
          bus.emit('trap:sting', { type: 'click' });
        }

        // Act II: Retreat trigger (retract floor behind player if they walk backwards)
        if (px > 76 * TILE && px < 90 * TILE) {
          if (activeScene.lastRetreatX === undefined) {
            activeScene.lastRetreatX = px;
          } else {
            if (px < activeScene.lastRetreatX - 10) {
              activeScene.lastRetreatX = px;
              activeScene.level.dynamics.forEach((dyn: any) => {
                if (dyn.spec?.retreatReact && dyn.x > px && !dyn.broken) {
                  dyn.breakTimer = 0.01; // trigger collapse immediately!
                }
              });
            } else if (px > activeScene.lastRetreatX) {
              activeScene.lastRetreatX = px;
            }
          }
        }

        // Act III: False bottom floor trigger
        if (px > 140 * TILE && px < 145 * TILE && player.body.onGround) {
          activeScene.level.setChannel('falseBottom', true);
        }

        // Act VII: Chase trigger
        if (px > 360 * TILE) {
          activeScene.level.setChannel('chaseTrigger', true);
          activeScene.chaseTriggered = true;
        }

        // Wall doors cycle
        const wallCycle = (activeScene.time.now / 1500) % 2;
        activeScene.level.setChannel('wallDoor', wallCycle < 1);
      }

      // Level 19: positional trigger channels, click sounds, retreat trigger
      if (activeScene && player && game?.save?.get()?.currentLevel === 19 && activeScene.level) {
        const px = player.x;

        // Act IV: Retreat trigger (retreat platform collapses if walking backward)
        if (px > 191 * TILE && px < 199 * TILE) {
          if (activeScene.lastRetreatX === undefined) {
            activeScene.lastRetreatX = px;
          } else {
            if (px < activeScene.lastRetreatX - 10) {
              activeScene.lastRetreatX = px;
              activeScene.level.dynamics.forEach((dyn: any) => {
                if (dyn.spec?.retreatReact && !dyn.broken) {
                  dyn.breakTimer = 0.01;
                }
              });
            } else if (px > activeScene.lastRetreatX) {
              activeScene.lastRetreatX = px;
            }
          }
        }

        // Act VIII: Memory trap activation (when player crosses past checkpoint)
        if (px > 428 * TILE) {
          activeScene.level.setChannel('memoryTrap', true);
        }

        // Act IX: Collapse chase trigger
        if (px > 530 * TILE) {
          activeScene.level.setChannel('chaseTrigger', true);
          activeScene.chaseTriggered = true;
        }
      }

      // ── Level 18 Custom Platform Updates ──
      // Betrayal 1: Smooth sliding on step
      if (self.spec?.slideSmooth && player && !player.dead) {
        self.prevX = self.x; self.prevY = self.y;
        if (self.stoodThisStep) {
          activeScene.slidingPlatformTriggered = true;
        }
        if (activeScene.slidingPlatformTriggered) {
          activeScene.slidingPlatformTimer = (activeScene.slidingPlatformTimer ?? 0) + dt;
          const t = activeScene.slidingPlatformTimer;
          let vib = 0;
          if (t < 0.3) {
            vib = Math.sin(t * 100) * 1.5;
          }
          const slideProgress = Math.min(1, Math.max(0, (t - 0.3) / 1.5));
          const ease = Math.sin(slideProgress * Math.PI / 2);
          self.x = self.baseX + ease * (self.spec.range * TILE) + vib;
        }
        self.stoodThisStep = false;
        return;
      }

      // Betrayal 2: slides when player jumps
      if (self.spec?.jumpSlide && player && !player.dead) {
        self.prevX = self.x; self.prevY = self.y;
        if (!player.body.onGround || player.body.vel.y < -50) {
          self.jumpedFollow = true;
        }
        if (self.jumpedFollow) {
          const targetX = self.baseX + (self.spec.range * TILE);
          const step = 150 * dt;
          const dx = targetX - self.x;
          self.x = Math.abs(dx) <= step ? targetX : self.x + Math.sign(dx) * step;
        } else {
          self.x = self.baseX;
        }
        self.stoodThisStep = false;
        return;
      }

      // Betrayal 3: slides when player stands stationary
      if (self.spec?.stationarySlide && player && !player.dead) {
        self.prevX = self.x; self.prevY = self.y;
        if (self.stoodThisStep) {
          self.stoodTimer = (self.stoodTimer ?? 0) + dt;
          if (self.stoodTimer > 1.2) {
            self.triggered = true;
          }
        } else {
          self.stoodTimer = 0;
        }
        if (self.triggered) {
          const targetX = self.baseX + (self.spec.range * TILE);
          const step = 80 * dt;
          const dx = targetX - self.x;
          self.x = Math.abs(dx) <= step ? targetX : self.x + Math.sign(dx) * step;
        } else {
          self.x = self.baseX;
        }
        self.stoodThisStep = false;
        return;
      }

      // Act VIII: followPush platform
      if (self.spec?.followPush && player && !player.dead) {
        self.prevX = self.x; self.prevY = self.y;
        activeScene.followingFloorPushTimer = (activeScene.followingFloorPushTimer ?? 0) + dt;
        const pushOffset = activeScene.followingFloorPushTimer * 15;
        const targetX = player.x - self.w / 2 + pushOffset;
        self.x = Phaser.Math.Clamp(targetX, self.baseX - 4 * TILE, self.baseX + (self.spec.range * TILE));
        self.stoodThisStep = false;
        return;
      }

      // Level 19 Ejector Platform
      if (self.spec?.ejectPlayer && player && !player.dead) {
        self.prevX = self.x; self.prevY = self.y;
        if (self.stoodThisStep) {
          player.body.vel.y = -420;
          bus.emit('trap:sting', { type: 'crush-windup' });
        }
        self.stoodThisStep = false;
        return;
      }

      // Level 19 Memory Platform
      if (self.spec?.memoryPlatform && player && !player.dead) {
        self.prevX = self.x; self.prevY = self.y;
        if (activeScene.level?.channels?.['memoryTrap'] === true) {
          self.mt = (self.mt ?? 0) + dt * self.speed;
          const range = self.spec.range * TILE;
          self.x = self.baseX + Math.sin(self.mt / range) * range;
        } else {
          self.x = self.baseX;
        }
        self.stoodThisStep = false;
        return;
      }

      // Platform that slides the way you run while stood on it.
      if (self.spec?.reactPlayer && player && !player.dead) {
        self.prevX = self.x; self.prevY = self.y;
        if (self.stoodThisStep) {
          if (player.body.vel.x > 10) self.reactOffset = Math.min(self.range, (self.reactOffset ?? 0) + dt * self.speed);
          else if (player.body.vel.x < -10) self.reactOffset = Math.max(-self.range, (self.reactOffset ?? 0) - dt * self.speed);
        }
        self.x = self.baseX + (self.reactOffset ?? 0);
        self.stoodThisStep = false;
        return;
      }

      // Platform that follows the player (darting 4 tiles left when they jump).
      if (self.spec?.followPlayer && player && !player.dead) {
        self.prevX = self.x; self.prevY = self.y;
        if (!player.body.onGround || player.body.vel.y < -50) self.jumpedFollow = true;
        if (self.jumpedFollow) {
          const targetX = self.baseX - 4 * TILE;
          const step = 200 * dt;
          const dx = targetX - self.x;
          self.x = Math.abs(dx) <= step ? targetX : self.x + Math.sign(dx) * step;
          if (player.body.onGround) self.jumpedFollow = false;
        } else {
          self.x = Phaser.Math.Clamp(player.x - self.w / 2, self.baseX - self.range, self.baseX + self.range);
        }
        self.stoodThisStep = false;
        return;
      }

      // World-triggered mover: frozen until Level 14's world flips.
      if (self.spec?.worldTriggered) {
        if (activeScene?.worldChanged) { self.started = true; }
        else {
          self.started = false; self.x = self.baseX; self.y = self.baseY;
          self.prevX = self.baseX; self.prevY = self.baseY; self.mt = 0;
          originalDynUpdate.call(this, dt); return;
        }
      }

      // Switch-gated mover: only moves while its channel matches openWhen.
      if (self.type === 'mover' && self.spec?.channel) {
        const active = self.channels?.[self.spec.channel] === true;
        if (active !== (self.spec.openWhen ?? true)) {
          self.x = self.baseX; self.y = self.baseY;
          self.prevX = self.baseX; self.prevY = self.baseY; self.mt = 0;
          originalDynUpdate.call(this, dt); return;
        }
      }

      if (player && !player.dead) {
        if (!self.started) {
          const cx = self.x + self.w / 2;
          if (self.spec?.startWhen === 'jump') {
            const dist = Phaser.Math.Distance.Between(player.x, player.y, cx, self.y + self.h / 2);
            if (player.state === 'jump' && dist < 120) self.started = true;
          } else if (self.spec?.startWhen === 'proximity') {
            if (Math.abs(player.x - cx) < 100) self.started = true;
          }
        }
        // Squish: pinned between a solid dynamic and a wall/floor/ceiling = crush.
        const b = player.body;
        const overlapping = b.right > self.left + 2 && b.left < self.right - 2 &&
                            b.bottom > self.top + 2 && b.top < self.bottom - 2;
        if (overlapping && self.isSolidNow() && !self.spec?.harmless &&
            (b.againstLeft || b.againstRight || b.onGround || b.againstCeiling)) {
          activeScene.die('crush');
        }
      }
      originalDynUpdate.call(this, dt);
    };

    // (b) Hazard.update: trail-chasing/growing spikes, lane-weaving & player-
    //     chasing blades, pulsing growing blades, and world-triggered lethality.
    const originalHazUpdate = Hazard.prototype.update;
    (Hazard.prototype as any).update = function (dt: number, body: any) {
      const self = this as any;
      const activeScene = getGame()?.activeScene as any;

      if (self.spec?.worldTriggered) self.spec.harmless = !activeScene?.worldChanged;

      const rec = activeScene?.recording;
      if (self.spec?.chasing && rec && rec.length > 0) {
        const idx = rec.length - 1 - (self.spec.chaseDelay ?? 60);
        if (idx >= 0) { self.x = rec[idx].x - self.w / 2; self.y = rec[idx].y - self.h / 2; }
      }
      if (self.spec?.growing) {
        const start = (self.spec.w ?? 1.2) * TILE;
        const size = Math.min(start * 2.2, start + self.t * (TILE * 0.4));
        self.w = size; self.h = size;
      }
      if (self.spec?.movesLanes) {
        self.t = (self.t ?? 0) + dt;
        const rx = 4 * TILE, ry = 3 * TILE, speed = 100;
        const px = (self.t * speed) % (rx * 2), py = (self.t * speed * 1.5) % (ry * 2);
        self.x = self.baseX + (px < rx ? px : rx * 2 - px);
        self.y = self.baseY + (py < ry ? py : ry * 2 - py);
        self.angle = (self.angle ?? 0) + dt * 300;
      }
      if (self.spec?.chasePlayer && activeScene?.player) {
        const p = activeScene.player;
        const dx = p.body.centerX - (self.x + self.w / 2), dy = p.body.centerY - (self.y + self.h / 2);
        const d = Math.hypot(dx, dy);
        if (d > 5) { const s = self.spec.speed ?? 120; self.x += (dx / d) * s * dt; self.y += (dy / d) * s * dt; }
        self.angle = (self.angle ?? 0) + dt * 300;
      }
      if (self.spec?.growingBlade) {
        self.t = (self.t ?? 0) + dt;
        const start = 1.2 * TILE, period = 5;
        const phase = (self.t % period) / period;
        const factor = 1 + (phase < 0.5 ? phase * 2 : 2 - phase * 2) * 1.5;
        self.w = start * factor; self.h = start * factor;
        const mPhase = (self.t % 4) / 4;
        const mTri = mPhase < 0.5 ? mPhase * 2 : 2 - mPhase * 2;
        self.x = self.baseX + mTri * (6 * TILE);
        self.angle = (self.angle ?? 0) + dt * 300;
      }
      if (self.spec?.growingChaseBlade) {
        self.t = (self.t ?? 0) + dt;
        const start = 1.2 * TILE;
        const factor = 1 + Math.min(2.0, self.t * 0.15);
        self.w = start * factor; self.h = start * factor;
      }
      if (self.spec?.chaseTriggered && activeScene) {
        if (activeScene.level?.channels?.['chaseTrigger'] === true && activeScene.player) {
          const p = activeScene.player;
          const dx = p.body.centerX - (self.x + self.w / 2), dy = p.body.centerY - (self.y + self.h / 2);
          const d = Math.hypot(dx, dy);
          if (d > 5) { const s = self.spec.speed ?? 125; self.x += (dx / d) * s * dt; self.y += (dy / d) * s * dt; }
          self.angle = (self.angle ?? 0) + dt * 300;
        } else { self.x = self.baseX; self.y = self.baseY; }
      }
      if (self.spec?.shaftRising && activeScene) {
        if (activeScene.level?.channels?.['shaftTrigger'] === true) {
          self.y = Math.max(self.baseY - 15 * TILE, self.y - dt * 35);
        } else {
          self.y = self.baseY;
        }
      }
      originalHazUpdate.call(this, dt, body);
    };

    // (c) Silent teleporters (the portal network) must not draw their own portal
    //     visual — a co-located fakePortal supplies the decoy look instead.
    const originalDrawTeleporters = (Level.prototype as any).drawTeleporters;
    (Level.prototype as any).drawTeleporters = function (scene: any) {
      const self = this as any;
      const all = self.teleporters;
      self.teleporters = all.filter((t: any) => !t?.silent && !t?.spec?.silent);
      originalDrawTeleporters.call(this, scene);
      self.teleporters = all;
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
      const TILE = 32;
      const self = this as any;
      // Draw the detailed tile art ONCE into an offscreen Graphics, then bake it
      // into static RenderTexture strips. Drawing ~12 vector ops per solid tile
      // into a LIVE Graphics re-tessellates tens of thousands of ops every single
      // frame (this was the 3fps killer on wide levels); a RenderTexture is a
      // single textured quad. Strips stay ≤1920px to respect GPU texture limits.
      const g = scene.make.graphics({ x: 0, y: 0 });
      for (let y = 0; y < self.rows; y++) {
        for (let x = 0; x < self.cols; x++) {
          // Draw real solids ('#') AND fake walls ('F') identically — a fake wall
          // must look exactly like a real one (it's non-solid; you pass through).
          if (!self.solid[y][x] && self.data?.grid?.[y]?.[x] !== 'F') continue;
          drawFuturisticPlatform(g, x * TILE, y * TILE, TILE, TILE, self.biome);
        }
      }
      const stripCols = 60; // 60 × 32 = 1920px per strip
      const h = self.rows * TILE;
      for (let sx = 0; sx < self.cols; sx += stripCols) {
        const sw = Math.min(stripCols, self.cols - sx) * TILE;
        const worldX = sx * TILE;
        const rt = scene.add.renderTexture(worldX, 0, sw, h).setOrigin(0, 0).setDepth(2);
        rt.draw(g, -worldX, 0);
      }
      g.destroy();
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

    // Custom Level 3 mover trigger & delay hook
    for (const d of level.dynamics ?? []) {
      if (d.type === 'mover' && (d.spec as any).triggerOnContact) {
        (d as any).moveT = d.spec.phase ?? 0;
        (d as any).startedMoving = false;
        (d as any).contactTimer = 0;
        
        d.update = function(dt: number) {
          const self = this as any;
          self.prevX = self.x;
          self.prevY = self.y;
          
          if (self.stoodThisStep) {
            self.startedMoving = true;
          }
          
          if (self.startedMoving) {
            self.contactTimer += dt;
            const delay = (self.spec as any).moveDelay ?? 1.0;
            if (self.contactTimer >= delay) {
              self.moveT += dt;
            }
          }
          
          const period = (self.range * 2) / self.speed;
          const phase = period > 0 ? (self.moveT % period) / period : 0;
          const tri = phase < 0.5 ? phase * 2 : 2 - phase * 2;
          
          if (self.axis === 'x') {
            self.x = self.baseX + tri * self.range;
          } else {
            // Vertical triggered movers start at maximum range (bottom) and rise
            self.y = self.baseY + self.range - tri * self.range;
          }
          
          self.stoodThisStep = false;
        };
      }
    }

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
