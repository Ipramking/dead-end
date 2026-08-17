import Phaser from 'phaser';
import { bus } from '../core/bus';
import { getGame } from '../core/GameManager';

class CameraSystem {
  private targetZoom = 1.0;
  private isDead = false;
  private isQuestionOpen = false;

  constructor() {
    this.setupListeners();
  }

  private setupListeners() {
    bus.on('level:start', () => {
      const scene = getGame().activeScene;
      if (!scene) return;

      this.isDead = false;
      this.isQuestionOpen = false;
      this.targetZoom = 1.0;

      const level = (scene as any).level;
      const playerView = (scene as any).player?.view;
      const cam = scene.cameras.main;

      if (level) {
        cam.setBounds(0, 0, level.pixelWidth, level.pixelHeight);
        
        const isVerticalShaft = level.rows > level.cols * 1.5;
        if (isVerticalShaft) {
          // Shorter vertical deadzone and faster vertical tracking for shaft responsiveness
          cam.setDeadzone(160, 48);
          if (playerView) {
            cam.startFollow(playerView, true, 0.12, 0.28);
          }
        } else {
          cam.setDeadzone(160, 120);
          if (playerView) {
            cam.startFollow(playerView, true, 0.12, 0.12);
          }
        }

        // Apply a base zoom pull-back for large maps/rooms
        if (level.pixelWidth > 1200 || level.pixelHeight > 800) {
          this.targetZoom = 0.95;
        }
      }

      // Hook post update update loop
      const updateCamera = () => {
        if (!scene.sys.isActive()) return;
        this.update(scene);
      };
      
      scene.events.on(Phaser.Scenes.Events.POST_UPDATE, updateCamera);
      scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        scene.events.off(Phaser.Scenes.Events.POST_UPDATE, updateCamera);
      });
    });

    bus.on('gravity:flip', () => {
      const scene = getGame().activeScene;
      if (!scene) return;

      const cam = scene.cameras.main;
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
    });

    bus.on('death', (payload) => {
      this.isDead = true;
      const scene = getGame().activeScene;
      if (!scene) return;

      const cause = (payload.cause as string) || 'unknown';
      const cam = scene.cameras.main;
      const settings = getGame().save.get().settings;

      // Death zoom
      this.targetZoom = 1.25;

      if (!settings.reducedMotion) {
        // Distinct camera reactions per cause
        if (cause === 'crush') {
          // Vertical squishing shake
          cam.shake(150, new Phaser.Math.Vector2(0, 0.018));
        } else if (cause === 'laser') {
          // Sharp fast screen shake
          cam.shake(200, 0.015);
        } else if (cause === 'spike' || cause === 'blade') {
          // Heavy impact punch shake
          cam.shake(120, 0.014);
        } else if (cause === 'gravity') {
          // Inverted vertical bounce shake
          cam.shake(180, new Phaser.Math.Vector2(0, 0.012));
        } else {
          // General camera shake
          cam.shake(100, 0.008);
        }
      }
    });

    bus.on('portal', () => {
      const scene = getGame().activeScene;
      if (!scene) return;

      const cam = scene.cameras.main;
      const settings = getGame().save.get().settings;

      this.targetZoom = 1.1; // Pull in on portal entry
      if (!settings.reducedMotion) {
        cam.fade(600, 0, 0, 0);
      }
    });

    bus.on('question:open', () => {
      this.isQuestionOpen = true;
      this.targetZoom = 1.15; // Push in to focus on question
    });

    bus.on('question:answer', () => {
      this.isQuestionOpen = false;
      const scene = getGame().activeScene;
      const level = (scene as any)?.level;
      if (level && (level.pixelWidth > 1200 || level.pixelHeight > 800)) {
        this.targetZoom = 0.95;
      } else {
        this.targetZoom = 1.0;
      }
    });

    bus.on('trap:sting' as any, () => {
      const scene = getGame().activeScene;
      if (!scene) return;

      const settings = getGame().save.get().settings;
      if (this.isDead || this.isQuestionOpen || settings.reducedMotion) return;

      // Small dynamic impact-zoom trigger
      const baseZoom = this.targetZoom;
      this.targetZoom = baseZoom * 1.06;

      scene.time.delayedCall(160, () => {
        if (!this.isDead && !this.isQuestionOpen) {
          this.targetZoom = baseZoom;
        }
      });
    });

    bus.on('victory', () => {
      this.targetZoom = 1.05;
      const scene = getGame().activeScene;
      const settings = getGame().save.get().settings;
      if (scene && !settings.reducedMotion) {
        scene.tweens.add({
          targets: this,
          targetZoom: 1.02,
          duration: 3500,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.inOut'
        });
      }
    });

    // Make sure we unsubscribe from all bus listeners when the application is reloaded/destroyed if needed,
    // though the system is a global singleton, we keep it clean.
  }

  private update(scene: Phaser.Scene) {
    const cam = scene.cameras.main;
    const settings = getGame().save.get().settings;

    let target = this.targetZoom;

    // Pull back slightly when player moves very fast (speed zoom zoom out)
    if (!this.isDead && !this.isQuestionOpen && !settings.reducedMotion) {
      const player = (scene as any).player;
      if (player && player.body) {
        const vx = player.body.vel.x;   // PhysicsBody uses `vel`, not `velocity`
        const vy = player.body.vel.y;
        const speed = Math.sqrt(vx * vx + vy * vy);
        if (speed > 160) {
          const factor = Phaser.Math.Clamp((speed - 160) / 300, 0, 1);
          target = this.targetZoom - factor * 0.08;
        }
      }
    }

    // Smoothly interpolate camera zoom
    const lerpSpeed = this.isDead ? 0.15 : 0.06;
    cam.zoom = Phaser.Math.Linear(cam.zoom, target, lerpSpeed);
  }
}

new CameraSystem();
export { CameraSystem };
