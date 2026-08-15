// ─────────────────────────────────────────────────────────────
// QUESTION OVERLAY  (spec §7, §10)
// The screen darkens. The world holds its breath. The game asks you
// something — and the wording alone is meant to unsettle. Options fade
// in only after the question finishes typing, so you have to sit with
// it. The consequences are never shown here; that's the whole point.
// ─────────────────────────────────────────────────────────────

import Phaser from 'phaser';
import { COLOR, FONT, hex } from '../core/theme';
import type { PendingQuestion } from '../systems/QuestionSystem';
import { makeButton } from './uiKit';

export class QuestionOverlay {
  private group: Phaser.GameObjects.GameObject[] = [];
  private open = false;

  constructor(private scene: Phaser.Scene) {}

  get isOpen(): boolean {
    return this.open;
  }

  show(q: PendingQuestion, onPick: (choice: number) => void): void {
    if (this.open) return;
    this.open = true;
    const { width, height } = this.scene.scale;

    // Heavy darken — the world recedes.
    const veil = this.scene.add
      .rectangle(width / 2, height / 2, width, height, COLOR.bg, 0)
      .setScrollFactor(0)
      .setDepth(1100);
    this.scene.tweens.add({ targets: veil, fillAlpha: 0.92, duration: 420, ease: 'Quad.out' });

    // A thin unsettling frame line.
    const line = this.scene.add
      .rectangle(width / 2, height * 0.34, width * 0.6, 2, COLOR.interactive, 0.5)
      .setScrollFactor(0).setDepth(1101).setScale(0, 1);
    this.scene.tweens.add({ targets: line, scaleX: 1, duration: 500, delay: 200, ease: 'Quad.out' });

    // The question — typed out, one character at a time.
    const text = this.scene.add
      .text(width / 2, height * 0.42, '', {
        fontFamily: FONT.display,
        fontSize: '34px',
        color: hex(COLOR.text),
        align: 'center',
        wordWrap: { width: width - 160 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1101)
      .setLetterSpacing(2);

    this.group.push(veil, line, text);

    const full = q.text;
    let i = 0;
    this.scene.time.addEvent({
      delay: 34,
      repeat: full.length - 1,
      startAt: 250,
      callback: () => { i++; text.setText(full.slice(0, i)); },
    });

    // Options fade in only after the question has finished typing.
    const optionsDelay = 250 + full.length * 34 + 250;
    q.options.forEach((label, idx) => {
      const btn = makeButton(
        this.scene,
        width / 2,
        height * 0.6 + idx * 52,
        label,
        () => {
          this.hide();
          onPick(idx);
        },
        { emphasis: idx === 0 },
      );
      btn.container.setScrollFactor(0).setDepth(1101).setAlpha(0);
      this.scene.tweens.add({
        targets: btn.container,
        alpha: 1,
        y: { from: height * 0.6 + idx * 52 + 12, to: height * 0.6 + idx * 52 },
        duration: 320,
        delay: optionsDelay + idx * 90,
        ease: 'Quad.out',
      });
      this.group.push(btn.container);
    });
  }

  private hide(): void {
    this.open = false;
    for (const o of this.group) o.destroy();
    this.group = [];
  }
}
