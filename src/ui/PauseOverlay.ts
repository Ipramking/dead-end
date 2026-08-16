// ─────────────────────────────────────────────────────────────
// PAUSE OVERLAY  (spec §29)
// RESUME / RESTART CHECKPOINT / SETTINGS / QUIT. Occasionally the game
// needles you for pausing.
// ─────────────────────────────────────────────────────────────

import Phaser from 'phaser';
import { COLOR, FONT, hex } from '../core/theme';
import { makeButton, veil } from './uiKit';

const SNARK = ['Already taking a break?', 'Catching your breath?', "It's not going anywhere."];

export class PauseOverlay {
  private group: Phaser.GameObjects.GameObject[] = [];
  private open = false;

  constructor(private scene: Phaser.Scene) {}

  get isOpen(): boolean {
    return this.open;
  }

  show(handlers: { onResume: () => void; onRestart: () => void; onQuit: () => void }): void {
    if (this.open) return;
    this.open = true;
    const { width, height } = this.scene.scale;

    const v = veil(this.scene, 0.7);
    const title = this.scene.add
      .text(width / 2, height / 2 - 130, 'PAUSED', {
        fontFamily: FONT.display,
        fontSize: '40px',
        color: hex(COLOR.text),
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1001)
      .setLetterSpacing(8);
    this.group.push(v, title);

    // 1-in-3 chance of a snarky subtitle.
    if (Math.random() < 0.34) {
      const s = this.scene.add
        .text(width / 2, height / 2 - 92, SNARK[Math.floor(Math.random() * SNARK.length)], {
          fontFamily: FONT.body,
          fontSize: '16px',
          color: hex(COLOR.textMuted),
          fontStyle: 'italic',
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(1001);
      this.group.push(s);
    }

    const items: Array<[string, () => void]> = [
      ['RESUME', () => { this.hide(); handlers.onResume(); }],
      ['RESTART CHECKPOINT', () => { this.hide(); handlers.onRestart(); }],
      ['SETTINGS', () => {
        this.scene.scene.pause();
        this.scene.scene.launch('Settings', { returnTo: this.scene.scene.key });
      }],
      ['QUIT', () => { this.hide(); handlers.onQuit(); }],
    ];
    items.forEach(([label, fn], i) => {
      const b = makeButton(this.scene, width / 2, height / 2 - 60 + i * 50, label, fn);
      b.container.setScrollFactor(0).setDepth(1001);
      this.group.push(b.container);
    });
  }

  hide(): void {
    for (const o of this.group) o.destroy();
    this.group = [];
    this.open = false;
  }
}
