// ─────────────────────────────────────────────────────────────
// HUD  (spec §9, §25)
// Minimal, fixed to the camera: hearts top-left, LEVEL NNN top-right.
// Hearts up to a threshold, then a compact "♥ N". Critical health
// gives a subtle pulse. The game may hide/manipulate this later.
// ─────────────────────────────────────────────────────────────

import Phaser from 'phaser';
import { COLOR, FONT, hex } from '../core/theme';
import type { HealthSystem } from '../systems/HealthSystem';

const HEART_LIMIT = 8; // above this we switch to "♥ N"

export class Hud {
  private hearts: Phaser.GameObjects.Text;
  private levelText: Phaser.GameObjects.Text;
  private pulse?: Phaser.Tweens.Tween;
  private unsub: () => void;

  constructor(private scene: Phaser.Scene, private health: HealthSystem, level: number) {
    this.hearts = scene.add
      .text(20, 16, '', { fontFamily: FONT.body, fontSize: '24px', color: hex(COLOR.danger) })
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
    if (max <= HEART_LIMIT) {
      const full = '♥ '.repeat(Math.max(0, current)).trim();
      const empty = '♡ '.repeat(Math.max(0, max - current)).trim();
      this.hearts.setText([full, empty].filter(Boolean).join(' '));
    } else {
      this.hearts.setText(`♥ ${current}/${max}`);
    }

    // Critical: gentle heartbeat pulse; otherwise steady.
    const critical = current <= 1 && current > 0;
    if (critical && !this.pulse) {
      this.pulse = this.scene.tweens.add({
        targets: this.hearts,
        alpha: 0.35,
        duration: 420,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut',
      });
    } else if (!critical && this.pulse) {
      this.pulse.stop();
      this.pulse = undefined;
      this.hearts.setAlpha(1);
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
  }
}
