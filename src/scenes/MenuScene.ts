// ─────────────────────────────────────────────────────────────
// MENU SCENE  (spec §2, §26)
// Atmospheric, minimal, no level select. PLAY dominates. PLAY resumes
// exactly where you stopped (or starts Level 1). SETTINGS / ABOUT are
// light overlays in Phase 1; QUIT is best-effort on web.
// ─────────────────────────────────────────────────────────────

import Phaser from 'phaser';
import { COLOR, FONT, hex } from '../core/theme';
import { getGame } from '../core/GameManager';
import { makeButton, veil } from '../ui/uiKit';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    document.getElementById('boot-fill')?.remove();
    const { width, height } = this.scale;

    // Deep, slowly breathing backdrop.
    const bg = this.add.graphics();
    bg.fillGradientStyle(COLOR.bg, COLOR.bg, COLOR.bgDeep, COLOR.bgDeep, 1);
    bg.fillRect(0, 0, width, height);
    this.driftingDots();

    // Logo.
    const title = this.add
      .text(width / 2, height * 0.3, 'DEAD END', {
        fontFamily: FONT.display,
        fontSize: '76px',
        color: hex(COLOR.text),
      })
      .setOrigin(0.5)
      .setLetterSpacing(10);
    this.tweens.add({ targets: title, y: height * 0.3 - 8, duration: 3200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    const game = getGame();
    const returning = game.save.get().currentLevel > 1 || game.save.get().deaths > 0;

    // PLAY/CONTINUE (dominant), then well-spaced secondary actions so the larger
    // hit areas never overlap.
    const cx = width / 2;
    const playBtnText = returning ? 'CONTINUE' : 'PLAY';
    makeButton(this, cx, height * 0.52, playBtnText, () => this.play(), { emphasis: true });
    const startY = height * 0.66;
    const gap = 60;
    makeButton(this, cx, startY, 'SETTINGS', () => {
      this.scene.pause();
      this.scene.launch('Settings', { returnTo: 'Menu' });
    });
    makeButton(this, cx, startY + gap, 'ABOUT', () =>
      this.info('ABOUT', 'DEAD END\nA game that remembers what you did.\nScripted by Baby.'));
    makeButton(this, cx, startY + gap * 2, 'QUIT', () => this.quit());

    // A small returning-player note (the game noticing you).
    if (returning) {
      this.add
        .text(cx, startY + gap * 2 + 46, 'continue where you left off', {
          fontFamily: FONT.body, fontSize: '14px', color: hex(COLOR.textMuted), fontStyle: 'italic',
        })
        .setOrigin(0.5);
    }

    this.cameras.main.fadeIn(400, 9, 10, 15);
  }

  private play(): void {
    const game = getGame();
    if (!game.save.get().firstRunDone) {
      this.showFirstLaunchWarning();
    } else {
      this.startLoad();
    }
  }

  private startLoad(): void {
    this.cameras.main.fadeOut(300, 9, 10, 15);
    this.time.delayedCall(320, () => this.scene.start('Loading'));
  }

  private showFirstLaunchWarning(): void {
    const { width, height } = this.scale;
    const group: Phaser.GameObjects.GameObject[] = [];
    const v = veil(this, 0.95);
    v.setInteractive();
    
    const t = this.add.text(width / 2, height * 0.22, 'WARNING', {
      fontFamily: FONT.display, fontSize: '38px', color: hex(COLOR.danger),
    }).setOrigin(0.5).setDepth(1001).setLetterSpacing(6);
    
    const warningBody = 
      "DEAD END is a psychological rage-platformer designed to study your behavior.\n\n" +
      "• This game contains flashing lights, camera shakes, and sudden traps.\n" +
      "• It will track and remember your actions, deaths, and choices.\n" +
      "• Some rooms are deceptive and will deliberately mislead you.\n" +
      "• Proceed only if you accept the experiment.";

    const b = this.add.text(width / 2, height * 0.52, warningBody, {
      fontFamily: FONT.body, fontSize: '16px', color: hex(COLOR.text2), align: 'center', lineSpacing: 6
    }).setOrigin(0.5).setDepth(1001);

    const proceedBtn = makeButton(this, width / 2, height * 0.8, 'I ACCEPT', () => {
      getGame().save.update({ firstRunDone: true });
      group.forEach((o) => o.destroy());
      this.startLoad();
    });
    proceedBtn.container.setDepth(1001);
    group.push(v, t, b, proceedBtn.container);
  }

  private quit(): void {
    // Best-effort on web; native wrappers can override.
    this.info('QUIT', 'Close the tab whenever you like.\n(The game will remember.)');
  }

  private info(title: string, body: string): void {
    const { width, height } = this.scale;
    const group: Phaser.GameObjects.GameObject[] = [];
    const v = veil(this, 0.82);
    v.setInteractive();
    const t = this.add.text(width / 2, height / 2 - 60, title, {
      fontFamily: FONT.display, fontSize: '34px', color: hex(COLOR.text),
    }).setOrigin(0.5).setDepth(1001).setLetterSpacing(4);
    const b = this.add.text(width / 2, height / 2 + 10, body, {
      fontFamily: FONT.body, fontSize: '18px', color: hex(COLOR.text2), align: 'center',
    }).setOrigin(0.5).setDepth(1001);
    const close = makeButton(this, width / 2, height / 2 + 90, 'BACK', () => {
      group.forEach((o) => o.destroy());
    });
    close.container.setDepth(1001);
    group.push(v, t, b, close.container);
  }

  private driftingDots(): void {
    const { width, height } = this.scale;
    for (let i = 0; i < 26; i++) {
      const d = this.add.circle(
        Math.random() * width, Math.random() * height,
        Math.random() * 1.6 + 0.6, COLOR.interactive, 0.5,
      );
      this.tweens.add({
        targets: d,
        y: d.y - (30 + Math.random() * 60),
        alpha: 0,
        duration: 4000 + Math.random() * 4000,
        repeat: -1,
        delay: Math.random() * 3000,
        onRepeat: () => { d.y = height + 10; d.x = Math.random() * width; d.setAlpha(0.5); },
      });
    }
  }
}
