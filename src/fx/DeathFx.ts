import Phaser from 'phaser';
import { bus } from '../core/bus';
import { getGame } from '../core/GameManager';
import { LevelManager } from '../game/LevelManager';
import { biomeFor } from '../game/biomes';

class DeathFx {
  private levelManager = new LevelManager();
  
  // Pool emitters per-scene
  private emitters = new Map<Phaser.Scene, Phaser.GameObjects.Particles.ParticleEmitter>();

  constructor() {
    this.setupListeners();
  }

  private initTexture(scene: Phaser.Scene) {
    if (scene.textures.exists('pixel-spark')) return;
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffffff, 1);
    g.fillRect(0, 0, 4, 4);
    g.generateTexture('pixel-spark', 4, 4);
    g.destroy();
  }

  private getEmitter(scene: Phaser.Scene): Phaser.GameObjects.Particles.ParticleEmitter {
    let emitter = this.emitters.get(scene);
    if (!emitter) {
      this.initTexture(scene);
      emitter = scene.add.particles(0, 0, 'pixel-spark', {
        emitting: false
      });
      emitter.setDepth(5);
      this.emitters.set(scene, emitter);
      
      // Destroy on scene shutdown to prevent memory leaks
      scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        emitter?.destroy();
        this.emitters.delete(scene);
      });
    }
    return emitter;
  }

  private setupListeners() {
    bus.on('death', (payload) => {
      const scene = getGame().activeScene;
      if (!scene) return;

      const cause = (payload.cause as string) || 'unknown';
      const x = (payload.x as number) || 0;
      const y = (payload.y as number) || 0;

      this.triggerHitStop(scene);
      this.playDeathExplosion(scene, cause, x, y);
    });

    bus.on('death:fake' as any, () => {
      const scene = getGame().activeScene;
      if (scene) {
        this.handleFakeDeath(scene);
      }
    });

    bus.on('jump', () => {
      const scene = getGame().activeScene;
      if (!scene) return;

      const playerView = (scene.cameras.main as any)._follow as Phaser.GameObjects.Container | null;
      if (playerView) {
        // Jump dust at player's feet
        this.playJumpDust(scene, playerView.x, playerView.y + 15);
      }
    });

    bus.on('land', () => {
      const scene = getGame().activeScene;
      if (!scene) return;

      const playerView = (scene.cameras.main as any)._follow as Phaser.GameObjects.Container | null;
      if (playerView) {
        // Land dust at player's feet
        this.playLandDust(scene, playerView.x, playerView.y + 15);
      }
    });

    bus.on('portal', () => {
      const scene = getGame().activeScene;
      if (!scene) return;

      // Find portal position in grid
      const levelNum = getGame().save.get().currentLevel;
      const levelData = this.levelManager.dataFor(levelNum);
      let portalX = 0;
      let portalY = 0;
      const TILE = 32;

      for (let r = 0; r < levelData.grid.length; r++) {
        const idx = levelData.grid[r].indexOf('E');
        if (idx >= 0) {
          portalX = idx * TILE + TILE / 2;
          portalY = r * TILE + TILE / 2;
          break;
        }
      }

      if (portalX > 0 && portalY > 0) {
        this.playPortalJuice(scene, portalX, portalY);
      }
    });

    bus.on('gravity:flip', () => {
      const scene = getGame().activeScene;
      if (!scene) return;

      const playerView = (scene.cameras.main as any)._follow as Phaser.GameObjects.Container | null;
      if (playerView) {
        this.playGravityFlipJuice(scene, playerView.x, playerView.y);
      }
    });
  }

  private triggerHitStop(scene: Phaser.Scene) {
    const settings = getGame().save.get().settings;
    if (settings.reducedMotion) return;

    try {
      scene.scene.pause();
      // Resume via a BROWSER timer (setTimeout keeps running while the scene
      // is paused). Critically, a paused scene reports isActive() === false,
      // so we must NOT gate the resume on isActive() or the game freezes
      // forever on death. Just resume if the scene is still paused.
      setTimeout(() => {
        try {
          if (scene && scene.scene && scene.scene.isPaused()) scene.scene.resume();
        } catch {
          /* scene gone — nothing to resume */
        }
      }, 70); // 70ms frame freeze on death for impact juice
    } catch (e) {
      console.warn('[DeathFx] Failed to trigger hit stop:', e);
    }
  }

  private handleFakeDeath(scene: Phaser.Scene) {
    if (!scene || !scene.physics || !scene.physics.world) return;

    scene.physics.world.pause();

    const cam = scene.cameras.main;
    const settings = getGame().save.get().settings;

    if (!settings.reducedMotion) {
      // Screen dimming effect
      cam.fade(150, 0, 0, 0, true);
    }

    setTimeout(() => {
      try {
        if (scene && scene.sys && scene.sys.isActive()) {
          cam.resetFX();
          scene.physics.world.resume();
        }
      } catch (e) {
        // Scene might have been destroyed/changed
      }
    }, 400); // Hold ~0.4s
  }

  private getBiomeColors() {
    const levelNum = getGame().save.get().currentLevel;
    const levelData = this.levelManager.dataFor(levelNum);
    return biomeFor(levelData.world);
  }

  private getParticleModifier() {
    const settings = getGame().save.get().settings;
    return settings.reducedMotion
      ? { qtyScale: 0.15, speedScale: 0.25, lifespanScale: 0.5 }
      : { qtyScale: 1.0, speedScale: 1.0, lifespanScale: 1.0 };
  }

  private playDeathExplosion(scene: Phaser.Scene, cause: string, x: number, y: number) {
    const biome = this.getBiomeColors();
    const mod = this.getParticleModifier();
    const emitter = this.getEmitter(scene);

    if (cause === 'spike' || cause === 'blade') {
      const tint = biome.spike;
      const qty = Math.max(1, Math.round(35 * mod.qtyScale));
      emitter.setConfig({
        speed: { min: 140 * mod.speedScale, max: 320 * mod.speedScale },
        angle: { min: 220, max: 320 },
        scale: { start: 1.5, end: 0.1 },
        lifespan: { min: 500 * mod.lifespanScale, max: 900 * mod.lifespanScale },
        gravityY: mod.speedScale > 0.5 ? 500 : 100,
        tint: tint,
        blendMode: Phaser.BlendModes.NORMAL
      });
      emitter.explode(qty, x, y);
    } else if (cause === 'void' || cause === 'trapdoor') {
      const tint = biome.platformShadow;
      const qty = Math.max(1, Math.round(25 * mod.qtyScale));
      emitter.setConfig({
        speedY: { min: 40 * mod.speedScale, max: 140 * mod.speedScale },
        speedX: { min: -30 * mod.speedScale, max: 30 * mod.speedScale },
        scale: { start: 1.2, end: 0.1 },
        lifespan: { min: 1000 * mod.lifespanScale, max: 1600 * mod.lifespanScale },
        gravityY: 0,
        tint: tint,
        blendMode: Phaser.BlendModes.NORMAL
      });
      emitter.explode(qty, x, y);
    } else if (cause === 'crush') {
      const tint = biome.platformShadow;
      const qty = Math.max(1, Math.round(40 * mod.qtyScale));
      emitter.setConfig({
        speedX: { min: -280 * mod.speedScale, max: 280 * mod.speedScale },
        speedY: { min: -60 * mod.speedScale, max: 60 * mod.speedScale },
        scale: { start: 1.8, end: 0.2 },
        lifespan: { min: 400 * mod.lifespanScale, max: 800 * mod.lifespanScale },
        gravityY: -50 * mod.speedScale, // rising dust effect
        tint: tint,
        blendMode: Phaser.BlendModes.NORMAL
      });
      emitter.explode(qty, x, y);
    } else if (cause === 'laser') {
      const qty = Math.max(1, Math.round(45 * mod.qtyScale));
      emitter.setConfig({
        speed: { min: 200 * mod.speedScale, max: 400 * mod.speedScale },
        scale: { start: 1.2, end: 0 },
        lifespan: { min: 300 * mod.lifespanScale, max: 600 * mod.lifespanScale },
        gravityY: 0,
        tint: 0x00ffff,
        blendMode: Phaser.BlendModes.ADD
      });
      emitter.explode(qty, x, y);
    } else if (cause === 'projectile') {
      const qty = Math.max(1, Math.round(25 * mod.qtyScale));
      emitter.setConfig({
        speed: { min: 150 * mod.speedScale, max: 300 * mod.speedScale },
        scale: { start: 1.5, end: 0.1 },
        lifespan: { min: 400 * mod.lifespanScale, max: 600 * mod.lifespanScale },
        gravityY: 200 * mod.speedScale,
        tint: 0xffaa00,
        blendMode: Phaser.BlendModes.NORMAL
      });
      emitter.explode(qty, x, y);
    } else if (cause === 'gravity') {
      const qty = Math.max(1, Math.round(30 * mod.qtyScale));
      emitter.setConfig({
        speedX: { min: -30 * mod.speedScale, max: 30 * mod.speedScale },
        speedY: { min: -250 * mod.speedScale, max: -100 * mod.speedScale },
        scale: { start: 1.4, end: 0.1 },
        lifespan: { min: 600 * mod.lifespanScale, max: 1000 * mod.lifespanScale },
        gravityY: -400 * mod.speedScale, // floating upward
        tint: 0xff00ff,
        blendMode: Phaser.BlendModes.ADD
      });
      emitter.explode(qty, x, y);
    } else if (cause === 'teleport') {
      const qty = Math.max(1, Math.round(35 * mod.qtyScale));
      emitter.setConfig({
        speed: { min: 50 * mod.speedScale, max: 120 * mod.speedScale },
        scale: { start: 2.0, end: 0.1 },
        lifespan: { min: 500 * mod.lifespanScale, max: 900 * mod.lifespanScale },
        gravityY: 0,
        tint: 0x00ffcc,
        blendMode: Phaser.BlendModes.ADD
      });
      emitter.explode(qty, x, y);
    } else if (cause === 'zone') {
      const qty = Math.max(1, Math.round(35 * mod.qtyScale));
      emitter.setConfig({
        speed: { min: 180 * mod.speedScale, max: 320 * mod.speedScale },
        scale: { start: 1.2, end: 0.1 },
        lifespan: { min: 400 * mod.lifespanScale, max: 700 * mod.lifespanScale },
        gravityY: 0,
        tint: 0x99ccff,
        blendMode: Phaser.BlendModes.ADD
      });
      emitter.explode(qty, x, y);
    } else {
      const qty = Math.max(1, Math.round(20 * mod.qtyScale));
      emitter.setConfig({
        speed: { min: 80 * mod.speedScale, max: 200 * mod.speedScale },
        scale: { start: 1.3, end: 0 },
        lifespan: 600 * mod.lifespanScale,
        gravityY: 100 * mod.speedScale,
        tint: 0xffffff,
        blendMode: Phaser.BlendModes.NORMAL
      });
      emitter.explode(qty, x, y);
    }
  }

  private playJumpDust(scene: Phaser.Scene, x: number, y: number) {
    const biome = this.getBiomeColors();
    const mod = this.getParticleModifier();
    const qty = Math.max(1, Math.round(6 * mod.qtyScale));
    const emitter = this.getEmitter(scene);
    
    emitter.setConfig({
      speedY: { min: -10 * mod.speedScale, max: -35 * mod.speedScale },
      speedX: { min: -40 * mod.speedScale, max: 40 * mod.speedScale },
      scale: { start: 0.9, end: 0.1 },
      lifespan: { min: 250 * mod.lifespanScale, max: 400 * mod.lifespanScale },
      gravityY: 0,
      tint: biome.platformTop,
      blendMode: Phaser.BlendModes.NORMAL
    });
    emitter.explode(qty, x, y);
  }

  private playLandDust(scene: Phaser.Scene, x: number, y: number) {
    const biome = this.getBiomeColors();
    const mod = this.getParticleModifier();
    const qty = Math.max(1, Math.round(10 * mod.qtyScale));
    const emitter = this.getEmitter(scene);
    
    emitter.setConfig({
      speedX: { min: -120 * mod.speedScale, max: 120 * mod.speedScale },
      speedY: { min: -10 * mod.speedScale, max: -25 * mod.speedScale },
      scale: { start: 1.0, end: 0.1 },
      lifespan: { min: 300 * mod.lifespanScale, max: 500 * mod.lifespanScale },
      gravityY: 0,
      tint: biome.platformTop,
      blendMode: Phaser.BlendModes.NORMAL
    });
    emitter.explode(qty, x, y);
  }

  private playPortalJuice(scene: Phaser.Scene, x: number, y: number) {
    const biome = this.getBiomeColors();
    const mod = this.getParticleModifier();
    const qty = Math.max(1, Math.round(16 * mod.qtyScale));
    const emitter = this.getEmitter(scene);
    
    emitter.setConfig({
      speed: { min: -80 * mod.speedScale, max: -160 * mod.speedScale },
      scale: { start: 0.2, end: 1.2 },
      lifespan: 700 * mod.lifespanScale,
      gravityY: 0,
      tint: biome.portal,
      blendMode: Phaser.BlendModes.NORMAL
    });
    emitter.explode(qty, x, y);
  }

  private playGravityFlipJuice(scene: Phaser.Scene, x: number, y: number) {
    const biome = this.getBiomeColors();
    const mod = this.getParticleModifier();
    const qty = Math.max(1, Math.round(18 * mod.qtyScale));
    const emitter = this.getEmitter(scene);
    
    emitter.setConfig({
      speed: { min: 150 * mod.speedScale, max: 250 * mod.speedScale },
      scale: { start: 1.2, end: 0.1 },
      lifespan: 300 * mod.lifespanScale,
      gravityY: 0,
      tint: biome.portal,
      blendMode: Phaser.BlendModes.NORMAL
    });
    emitter.explode(qty, x, y);
  }
}

new DeathFx();
