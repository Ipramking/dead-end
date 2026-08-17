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
import { SettingsScene } from './scenes/SettingsScene';
// Add-on systems that self-initialise via the event bus / scene seams.
import './systems/AudioSystem';
import './ui/TouchControls';
import './fx/DeathFx';
import './fx/BackgroundFx';
import './fx/CharacterSkin';
import './systems/ColorblindSystem';
import './systems/TrapTellsSystem';
import './systems/CameraSystem';

// Create the persistent game brain up front (loads save + Baby scripts).
getGame();
// Attach the global keyboard listener once, so held keys survive level swaps.
initKeyboardState();

// Dev-only inspector — dynamically imported so it is tree-shaken out of
// production builds entirely (design §43: no debug functionality shipped).
if (import.meta.env.DEV) {
  import('./systems/DebugOverlay').then((m) => m.initDebugOverlay());
}

// Dev jump: ?level=N starts (and resumes) from any level for testing.
// Also skips the intro so it's fast. Not a real level-select (design §2).
{
  const n = parseInt(new URLSearchParams(location.search).get('level') ?? '', 10);
  if (Number.isFinite(n) && n >= 1 && n <= 250) {
    getGame().save.update({ currentLevel: n, firstRunDone: true, refillOnEnter: true });
    console.log(`%c[dev] jumped to level ${n}`, 'color:#00d1ff');
  }
}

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
  scene: [BootScene, IntroScene, MenuScene, LoadingScene, GameScene, VictoryScene, SettingsScene],
});
