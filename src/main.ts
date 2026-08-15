// ─────────────────────────────────────────────────────────────
// MAIN — boots Phaser and the game singleton, registers every scene.
// Phaser handles rendering / input / audio / scene flow; our custom
// physics and the Baby brain live inside the scenes.
// ─────────────────────────────────────────────────────────────

import Phaser from 'phaser';
import { COLOR } from './core/theme';
import { VIEW } from './core/constants';
import { getGame } from './core/GameManager';
import { initKeyboardState } from './input/keyboardState';
import { BootScene } from './scenes/BootScene';
import { IntroScene } from './scenes/IntroScene';
import { MenuScene } from './scenes/MenuScene';
import { LoadingScene } from './scenes/LoadingScene';
import { GameScene } from './scenes/GameScene';
import { VictoryScene } from './scenes/VictoryScene';
// Add-on systems that self-initialise via the event bus / scene seams.
import './systems/AudioSystem';
import './ui/TouchControls';
import './fx/DeathFx';
import './fx/BackgroundFx';
import './fx/CharacterSkin';

// Create the persistent game brain up front (loads save + Baby scripts).
getGame();
// Attach the global keyboard listener once, so held keys survive level swaps.
initKeyboardState();

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: COLOR.bg,
  width: VIEW.width,
  height: VIEW.height,
  // FIT + centre letterboxes cleanly on any phone or desktop viewport.
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  render: {
    antialias: true,
    roundPixels: false,
  },
  // We run our OWN physics — Phaser's physics engines stay off.
  scene: [BootScene, IntroScene, MenuScene, LoadingScene, GameScene, VictoryScene],
});
