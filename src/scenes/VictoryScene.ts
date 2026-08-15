// ─────────────────────────────────────────────────────────────
// VICTORY SCENE  (spec §43–45, §22)
// For once, the game doesn't troll you. A genuine, beautiful ending:
// the world brightens, it thanks you, a developer message — and then,
// after you've had your moment, the final twist: it wipes your save
// (only its own data) and welcomes you "back". A hidden meta flag
// survives, so the next run quietly remembers you beat it (NG+).
// ─────────────────────────────────────────────────────────────

import Phaser from 'phaser';
import { COLOR, FONT, hex } from '../core/theme';
import { getGame } from '../core/GameManager';
import { bus } from '../core/bus';

interface Beat {
  lines: string[];
  hold: number; // ms before auto-advancing
  onEnter?: () => void;
  color?: number;
  size?: number;
}

export class VictoryScene extends Phaser.Scene {
  private beats: Beat[] = [];
  private index = -1;
  private group: Phaser.GameObjects.GameObject[] = [];
  private advancing = false;

  constructor() {
    super('Victory');
  }

  create(): void {
    const { width, height } = this.scale;

    // A warm, beautiful backdrop — the first time the world feels kind.
    const bg = this.add.graphics().setDepth(0);
    bg.fillGradientStyle(0x241a2e, 0x1a2340, 0x2a3a55, 0x3d5a5b, 1);
    bg.fillRect(0, 0, width, height);
    this.risingLight(width, height);
    this.cameras.main.fadeIn(1200, 0, 0, 0);
    bus.emit('victory');

    const dev = [
      'A MESSAGE FROM THE DEVELOPER',
      '',
      'You survived every trap.',
      'Every trick. Every terrible decision.',
      'Every time you thought you finally understood me.',
      '',
      'Thank you for staying.',
      '— The Developer',
    ];

    this.beats = [
      { lines: ['YOU DID IT.'], hold: 2600, color: COLOR.success, size: 56 },
      { lines: dev, hold: 6000, color: COLOR.text, size: 20 },
      { lines: ['CONGRATULATIONS.'], hold: 2800, color: COLOR.text, size: 44 },
      { lines: ['PREPARING YOUR REWARD...'], hold: 2200, color: COLOR.text2, size: 24 },
      {
        lines: ['RESETTING EXPERIENCE...'],
        hold: 2400,
        color: COLOR.danger,
        size: 24,
        onEnter: () => getGame().finishGame(), // record completion + wipe save
      },
      { lines: ['SAVE DATA RESET.'], hold: 1800, color: COLOR.textMuted, size: 22 },
      { lines: ['WELCOME BACK.'], hold: 2600, color: COLOR.text, size: 40 },
    ];

    // Tap anywhere to hurry to the next beat.
    this.input.on('pointerdown', () => this.next());
    this.next();
  }

  private next(): void {
    if (this.advancing) return;
    this.advancing = true;
    this.time.delayedCall(60, () => { this.advancing = false; });

    this.index += 1;
    if (this.index >= this.beats.length) {
      this.cameras.main.fadeOut(700, 0, 0, 0);
      this.time.delayedCall(750, () => this.scene.start('Menu'));
      return;
    }

    for (const o of this.group) o.destroy();
    this.group = [];

    const beat = this.beats[this.index];
    beat.onEnter?.();

    const { width, height } = this.scale;
    const block = this.add
      .text(width / 2, height / 2, beat.lines.join('\n'), {
        fontFamily: beat.size && beat.size >= 40 ? FONT.display : FONT.body,
        fontSize: `${beat.size ?? 28}px`,
        color: hex(beat.color ?? COLOR.text),
        align: 'center',
        lineSpacing: 8,
      })
      .setOrigin(0.5)
      .setAlpha(0)
      .setDepth(10);
    if (beat.size && beat.size >= 40) block.setLetterSpacing(4);
    this.group.push(block);
    this.tweens.add({ targets: block, alpha: 1, duration: 700, ease: 'Quad.out' });

    this.time.delayedCall(beat.hold, () => this.next());
  }

  private risingLight(width: number, height: number): void {
    for (let i = 0; i < 30; i++) {
      const d = this.add.circle(
        Math.random() * width, height + Math.random() * 40,
        Math.random() * 2 + 1, 0xbfe8c9, 0.6,
      ).setDepth(1);
      this.tweens.add({
        targets: d,
        y: -20,
        alpha: 0,
        duration: 6000 + Math.random() * 5000,
        delay: Math.random() * 4000,
        repeat: -1,
        onRepeat: () => { d.y = height + 10; d.x = Math.random() * width; d.setAlpha(0.6); },
      });
    }
  }
}
