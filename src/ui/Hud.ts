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
import { planFor } from '../game/levelPlan';

const HEART_LIMIT = 8; // above this we switch to "♥ N"

export class Hud {
  private hearts: Phaser.GameObjects.Text;
  private levelText: Phaser.GameObjects.Text;
  private difficultyText: Phaser.GameObjects.Text;
  private pulse?: Phaser.Tweens.Tween;
  private unsub: () => void;
  private heartImages: Phaser.GameObjects.Image[] = [];
  private prevHealth = 0;

  constructor(private scene: Phaser.Scene, private health: HealthSystem, level: number) {
    // Initialize Hud Icons
    HudIcons.init(scene);

    this.prevHealth = health.current;

    this.hearts = scene.add
      .text(52, 14, '', { fontFamily: FONT.body, fontSize: '20px', color: hex(COLOR.danger) })
      .setScrollFactor(0)
      .setDepth(900);

    this.levelText = scene.add
      .text(scene.scale.width - 20, 18, `LEVEL ${String(level).padStart(3, '0')} / 250`, {
        fontFamily: FONT.display,
        fontSize: '18px',
        color: hex(COLOR.text2),
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(900)
      .setLetterSpacing(3);

    this.difficultyText = scene.add
      .text(scene.scale.width - 20, 42, '', {
        fontFamily: FONT.mono,
        fontSize: '11px',
        color: hex(COLOR.textMuted),
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(900)
      .setLetterSpacing(2);

    this.updateDifficultyIndicator(level);

    this.render(this.health.current, this.health.max);
    this.unsub = this.health.onChange((c, m) => this.render(c, m));
  }

  private render(current: number, max: number): void {
    // Spawn broken heart effects if health decreased
    if (current < this.prevHealth && this.prevHealth > 0) {
      if (max <= HEART_LIMIT) {
        for (let i = current; i < this.prevHealth; i++) {
          this.spawnBrokenHeart(32 + i * 28, 26);
        }
      } else {
        this.spawnBrokenHeart(32, 26);
      }
    }
    this.prevHealth = current;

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

  private spawnBrokenHeart(x: number, y: number): void {
    // Create half-heart sprites
    const leftHalf = this.scene.add.image(x - 4, y, 'hud-heart-left').setScrollFactor(0).setDepth(910);
    const rightHalf = this.scene.add.image(x + 4, y, 'hud-heart-right').setScrollFactor(0).setDepth(910);

    // Left half falls left and spins
    this.scene.tweens.add({
      targets: leftHalf,
      x: x - 22,
      y: y + 42,
      angle: -60,
      alpha: 0,
      duration: 600,
      ease: 'Cubic.easeIn',
      onComplete: () => leftHalf.destroy(),
    });

    // Right half falls right and spins
    this.scene.tweens.add({
      targets: rightHalf,
      x: x + 22,
      y: y + 42,
      angle: 60,
      alpha: 0,
      duration: 600,
      ease: 'Cubic.easeIn',
      onComplete: () => rightHalf.destroy(),
    });
  }

  private updateDifficultyIndicator(level: number): void {
    const plan = planFor(level);
    const diff = plan.difficulty; // 1..10
    const colorHex = diff <= 3 ? hex(COLOR.success) : diff <= 7 ? hex(COLOR.warning) : hex(COLOR.danger);
    const dots = '▲'.repeat(diff) + '△'.repeat(10 - diff);
    this.difficultyText.setText(dots).setColor(colorHex);
  }

  setLevel(level: number): void {
    this.levelText.setText(`LEVEL ${String(level).padStart(3, '0')} / 250`);
    this.updateDifficultyIndicator(level);
  }

  destroy(): void {
    this.unsub();
    this.pulse?.stop();
    this.hearts.destroy();
    this.levelText.destroy();
    this.difficultyText.destroy();
    this.heartImages.forEach((img) => img.destroy());
  }
}
