// ─────────────────────────────────────────────────────────────
// HUD  (spec §9, §25)
// Minimal, fixed to the camera: hearts top-left, LEVEL NNN top-right.
// Hearts up to a threshold, then a compact "♥ N". Critical health
// gives a subtle pulse. The game may hide/manipulate this later.
// ─────────────────────────────────────────────────────────────

import Phaser from 'phaser';
import { COLOR, FONT, hex } from '../core/theme';
import type { HealthSystem } from '../systems/HealthSystem';
import { HudIcons } from './HudIcons';

const HEART_LIMIT = 8; // above this we switch to "♥ N"

export class Hud {
  private hearts: Phaser.GameObjects.Text;
  private levelText: Phaser.GameObjects.Text;
  private pulse?: Phaser.Tweens.Tween;
  private unsub: () => void;
  private heartImages: Phaser.GameObjects.Image[] = [];

  constructor(private scene: Phaser.Scene, private health: HealthSystem, level: number) {
    // Initialize Hud Icons
    HudIcons.init(scene);

    this.hearts = scene.add
      .text(52, 14, '', { fontFamily: FONT.body, fontSize: '20px', color: hex(COLOR.danger) })
      .setScrollFactor(0)
      .setDepth(900);

    this.levelText = scene.add
      .text(scene.scale.width - 20, 18, `LEVEL ${String(level).padStart(3, '0')}`, {
        fontFamily: FONT.display,
        fontSize: '18px',
        color: hex(COLOR.text2),
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(900)
      .setLetterSpacing(3);

    this.render(this.health.current, this.health.max);
    this.unsub = this.health.onChange((c, m) => this.render(c, m));
  }

  private render(current: number, max: number): void {
    // Clear old images
    this.heartImages.forEach((img) => img.destroy());
    this.heartImages = [];

    if (this.pulse) {
      this.pulse.stop();
      this.pulse = undefined;
    }

    if (max <= HEART_LIMIT) {
      this.hearts.setVisible(false);
      for (let i = 0; i < max; i++) {
        const isFull = i < current;
        const texture = isFull ? 'hud-heart' : 'hud-heart-empty';
        const img = this.scene.add
          .image(32 + i * 28, 26, texture)
          .setScrollFactor(0)
          .setDepth(900);
        this.heartImages.push(img);
      }
    } else {
      this.hearts.setVisible(true).setText(`${current}/${max}`);
      const img = this.scene.add
        .image(32, 26, 'hud-heart')
        .setScrollFactor(0)
        .setDepth(900);
      this.heartImages.push(img);
    }

    // Critical: gentle heartbeat pulse; otherwise steady.
    const critical = current <= 1 && current > 0;
    if (critical && this.heartImages.length > 0) {
      this.pulse = this.scene.tweens.add({
        targets: this.heartImages,
        alpha: 0.35,
        duration: 420,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut',
      });
    }
  }

  setLevel(level: number): void {
    this.levelText.setText(`LEVEL ${String(level).padStart(3, '0')}`);
  }

  destroy(): void {
    this.unsub();
    this.pulse?.stop();
    this.hearts.destroy();
    this.levelText.destroy();
    this.heartImages.forEach((img) => img.destroy());
  }
}
