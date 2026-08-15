// ─────────────────────────────────────────────────────────────
// BOOT SCENE — the very first scene. No heavy assets in Phase 1
// (visuals are procedural), so this just decides where to send the
// player: the one-time first-launch warning, or straight to the menu.
// ─────────────────────────────────────────────────────────────

import Phaser from 'phaser';
import { getGame } from '../core/GameManager';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    // Remove the HTML boot-fill now that Phaser is drawing.
    document.getElementById('boot-fill')?.remove();

    const game = getGame();
    // First run ever → the warning (spec §27). Otherwise → menu.
    if (!game.save.get().firstRunDone) this.scene.start('Intro');
    else this.scene.start('Menu');
  }
}
