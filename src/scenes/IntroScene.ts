// ─────────────────────────────────────────────────────────────
// INTRO SCENE  (spec §27)
// Shown once, on the very first launch. Warns without spoiling the
// gimmick. A slow, deliberate sequence of lines, then it steps aside
// forever (firstRunDone flag). Mystery is the point.
// ─────────────────────────────────────────────────────────────

import Phaser from 'phaser';
import { COLOR, FONT, hex } from '../core/theme';
import { getGame } from '../core/GameManager';

const LINES = ['WELCOME.', 'Before we begin...', 'You should probably be patient.', 'Good luck.'];
// New Game+ — the game "remembers" you beat it, even after the wipe (§22).
const NG_LINES = ['Welcome back.', 'You again.', 'You know how this goes now.', "...don't you?"];

export class IntroScene extends Phaser.Scene {
  constructor() {
    super('Intro');
  }

  create(): void {
    document.getElementById('boot-fill')?.remove();
    this.cameras.main.setBackgroundColor(COLOR.bg);
    const { width, height } = this.scale;

    const line = this.add
      .text(width / 2, height / 2, '', {
        fontFamily: FONT.display,
        fontSize: '34px',
        color: hex(COLOR.text),
        align: 'center',
      })
      .setOrigin(0.5)
      .setLetterSpacing(2);

    const skipHint = this.add
      .text(width / 2, height - 40, 'tap to continue', {
        fontFamily: FONT.body, fontSize: '14px', color: hex(COLOR.textMuted),
      })
      .setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: skipHint, alpha: 1, delay: 1200, duration: 800 });

    // On a second run the game greets you differently — it remembers.
    const lines = getGame().completions > 0 ? NG_LINES : LINES;

    let i = 0;
    const showNext = () => {
      if (i >= lines.length) return this.finish();
      line.setText(lines[i]).setAlpha(0);
      this.tweens.add({
        targets: line,
        alpha: 1,
        duration: 700,
        hold: 900,
        yoyo: true,
        onComplete: () => { i++; this.time.delayedCall(250, showNext); },
      });
    };
    showNext();

    // Tap/click skips straight to the menu (still marks first-run done).
    this.input.once('pointerdown', () => this.finish());
  }

  private finish(): void {
    getGame().completeFirstRun();
    this.cameras.main.fadeOut(400, 9, 10, 15);
    this.time.delayedCall(420, () => this.scene.start('Menu'));
  }
}
