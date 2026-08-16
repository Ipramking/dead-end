import Phaser from 'phaser';
import { bus } from '../core/bus';
import { getGame } from '../core/GameManager';
import { LevelManager } from '../game/LevelManager';
import { biomeFor } from '../game/biomes';

class DeathFx {
  private levelManager = new LevelManager();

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

  private setupListeners() {
    bus.on('death', (payload) => {
      const scene = getGame().activeScene;
      if (!scene) return;
      this.initTexture(scene);

      const cause = (payload.cause as string) || 'unknown';
      const x = (payload.x as number) || 0;
      const y = (payload.y as number) || 0;

      this.triggerHitStop(scene);
      this.playDeathExplosion(scene, cause, x, y);
    });

    bus.on('jump', () => {
      const scene = getGame().activeScene;
      if (!scene) return;
      this.initTexture(scene);

      const playerView = (scene.cameras.main as any)._follow as Phaser.GameObjects.Container | null;
      if (playerView) {
        // Jump dust at player's feet
        this.playJumpDust(scene, playerView.x, playerView.y + 15);
      }
    });

    bus.on('land', () => {
      const scene = getGame().activeScene;
      if (!scene) return;
      this.initTexture(scene);

      const playerView = (scene.cameras.main as any)._follow as Phaser.GameObjects.Container | null;
      if (playerView) {
        // Land dust at player's feet
        this.playLandDust(scene, playerView.x, playerView.y + 15);
      }
    });

    bus.on('portal', () => {
      const scene = getGame().activeScene;
      if (!scene) return;
      this.initTexture(scene);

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
      this.initTexture(scene);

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

  private getBiomeColors() {
    const levelNum = getGame().save.get().currentLevel;
    const levelData = this.levelManager.dataFor(levelNum);
    return biomeFor(levelData.world);
  }

  private playDeathExplosion(scene: Phaser.Scene, cause: string, x: number, y: number) {
    const biome = this.getBiomeColors();

    if (cause === 'spike') {
      // Sharp explosion of red spike-colored pixels shooting upwards
      const tint = biome.spike;
      scene.add.particles(x, y, 'pixel-spark', {
        speed: { min: 140, max: 320 },
        angle: { min: 220, max: 320 },
        scale: { start: 1.5, end: 0.1 },
        lifespan: { min: 500, max: 900 },
        gravityY: 500,
        tint: tint,
        quantity: 35,
        emitting: false,
      }).explode(35);
    } else if (cause === 'void') {
      // Dark dissolving motes drifting down slowly into the abyss
      const tint = biome.platformShadow;
      scene.add.particles(x, y, 'pixel-spark', {
        speedY: { min: 40, max: 140 },
        speedX: { min: -30, max: 30 },
        scale: { start: 1.2, end: 0.1 },
        lifespan: { min: 1000, max: 1600 },
        tint: tint,
        quantity: 25,
        emitting: false,
      }).explode(25);
    } else if (cause === 'crush') {
      // Horizontal debris burst
      const tint = biome.platformShadow;
      scene.add.particles(x, y, 'pixel-spark', {
        speedX: { min: -280, max: 280 },
        speedY: { min: -60, max: 60 },
        scale: { start: 1.8, end: 0.2 },
        lifespan: { min: 400, max: 800 },
        tint: tint,
        quantity: 40,
        emitting: false,
      }).explode(40);
    } else {
      // General warning color explosion
      scene.add.particles(x, y, 'pixel-spark', {
        speed: { min: 80, max: 200 },
        scale: { start: 1.3, end: 0 },
        lifespan: 600,
        quantity: 20,
        emitting: false,
      }).explode(20);
    }
  }

  private playJumpDust(scene: Phaser.Scene, x: number, y: number) {
    const biome = this.getBiomeColors();
    scene.add.particles(x, y, 'pixel-spark', {
      speedY: { min: -10, max: -35 },
      speedX: { min: -40, max: 40 },
      scale: { start: 0.9, end: 0.1 },
      lifespan: { min: 250, max: 400 },
      tint: biome.platformTop,
      quantity: 6,
      emitting: false,
    }).explode(6);
  }

  private playLandDust(scene: Phaser.Scene, x: number, y: number) {
    const biome = this.getBiomeColors();
    scene.add.particles(x, y, 'pixel-spark', {
      speedX: { min: -120, max: 120 },
      speedY: { min: -10, max: -25 },
      scale: { start: 1.0, end: 0.1 },
      lifespan: { min: 300, max: 500 },
      tint: biome.platformTop,
      quantity: 10,
      emitting: false,
    }).explode(10);
  }

  private playPortalJuice(scene: Phaser.Scene, x: number, y: number) {
    const biome = this.getBiomeColors();
    // Swirling vortex drawing particles inside
    scene.add.particles(x, y, 'pixel-spark', {
      speed: { min: -80, max: -160 },
      scale: { start: 0.2, end: 1.2 },
      lifespan: 700,
      tint: biome.portal,
      quantity: 16,
      emitting: false,
    }).explode(16);
  }

  private playGravityFlipJuice(scene: Phaser.Scene, x: number, y: number) {
    const biome = this.getBiomeColors();
    // Outward ring blast
    scene.add.particles(x, y, 'pixel-spark', {
      speed: { min: 150, max: 250 },
      scale: { start: 1.2, end: 0.1 },
      lifespan: 300,
      tint: biome.portal,
      quantity: 18,
      emitting: false,
    }).explode(18);
  }
}

new DeathFx();
