// ─────────────────────────────────────────────────────────────
// TOAST — the game's quiet voice during play. When the Baby brain
// calls say(...) mid-level, the line drifts in near the top, holds,
// then fades. Typewriter reveal keeps it feeling "spoken" (spec §14).
// ─────────────────────────────────────────────────────────────

import Phaser from 'phaser';
import { COLOR, FONT, hex } from '../core/theme';

export class Toast {
  private text: Phaser.GameObjects.Text;
  private timer?: Phaser.Time.TimerEvent;
  private typeEvent?: Phaser.Time.TimerEvent;

  constructor(private scene: Phaser.Scene) {
    this.text = scene.add
      .text(scene.scale.width / 2, 66, '', {
        fontFamily: FONT.body,
        fontSize: '20px',
        color: hex(COLOR.text2),
        fontStyle: 'italic',
        align: 'center',
        wordWrap: { width: scene.scale.width - 120 },
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(950)
      .setAlpha(0);
  }

  show(line: string): void {
    this.timer?.remove();
    this.typeEvent?.remove();
    const full = `“${line}”`;
    this.text.setText('').setAlpha(1);
    this.scene.tweens.add({ targets: this.text, y: { from: 54, to: 66 }, duration: 260, ease: 'Quad.out' });

    let i = 0;
    this.typeEvent = this.scene.time.addEvent({
      delay: 24,
      repeat: full.length - 1,
      callback: () => {
        i++;
        this.text.setText(full.slice(0, i));
      },
    });

    this.timer = this.scene.time.delayedCall(2600 + line.length * 40, () => {
      this.scene.tweens.add({ targets: this.text, alpha: 0, duration: 500 });
    });
  }

  destroy(): void {
    this.timer?.remove();
    this.typeEvent?.remove();
    this.text.destroy();
  }
}
