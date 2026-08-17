// ─────────────────────────────────────────────────────────────
// LOADING SCENE  (spec §28)
// Never a generic spinner. A short, faintly menacing beat with a line
// that hints the game has opinions about you. Phase 1 has no heavy
// assets, so this is a deliberate atmospheric pause into the level.
// ─────────────────────────────────────────────────────────────

import Phaser from 'phaser';
import { COLOR, FONT, hex } from '../core/theme';

const LINES = [
  'PLEASE DON\'T BLAME ME.',
  'REMEMBER: THE GAME IS WATCHING.',
  'GENERATING SOMETHING YOU\'LL PROBABLY HATE...',
  'STRAIGHTENING THE SPIKES...',
  'PRETENDING TO BE FAIR...',
  'CALIBRATING TRUST FILTERS...',
  'ANALYZING YOUR REACTION TIME...',
  'PREPARING THE RETRY SEQUENCE...',
  'ENSURING COMPLIANCE...',
  'YOU ARE STILL ALIVE. FOR NOW.',
  'DECEPTIVE LAYOUT READY...',
];

export class LoadingScene extends Phaser.Scene {
  constructor() {
    super('Loading');
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(COLOR.bg);

    const line = LINES[Math.floor(Math.random() * LINES.length)];
    const t = this.add
      .text(width / 2, height / 2, line, {
        fontFamily: FONT.display, fontSize: '22px', color: hex(COLOR.text2), align: 'center',
      })
      .setOrigin(0.5).setLetterSpacing(2).setAlpha(0);

    const dots = this.add
      .text(width / 2, height / 2 + 40, '', {
        fontFamily: FONT.mono, fontSize: '22px', color: hex(COLOR.interactive),
      })
      .setOrigin(0.5);
    this.time.addEvent({
      delay: 220, repeat: -1,
      callback: () => dots.setText('.'.repeat(((dots.text.length + 1) % 4))),
    });

    this.tweens.add({ targets: t, alpha: 1, duration: 500 });
    this.cameras.main.fadeIn(300, 9, 10, 15);

    this.time.delayedCall(1500, () => {
      this.cameras.main.fadeOut(300, 9, 10, 15);
      this.time.delayedCall(320, () => this.scene.start('Game'));
    });
  }
}
