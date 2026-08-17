import Phaser from 'phaser';
import { bus } from '../core/bus';
import { getGame } from '../core/GameManager';
import { COLOR, FONT, hex } from '../core/theme';
import { VIEW } from '../core/constants';

class TouchControls {
  private container: Phaser.GameObjects.Container | null = null;

  constructor() {
    bus.on('level:start', () => {
      this.setupTouchControls();
    });
  }

  private isTouchDevice(): boolean {
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const forceTouch = window.location.search.includes('touch=1');
    return forceTouch || hasTouch;
  }

  private setupTouchControls() {
    if (!this.isTouchDevice()) return;

    const game = getGame();
    const scene = game.activeScene;
    if (!scene) return;

    // Remove existing touch controls if any
    if (this.container) {
      this.container.destroy();
      this.container = null;
    }

    const width = VIEW.width;
    const height = VIEW.height;

    // Create a container for touch controls
    const container = scene.add.container(0, 0);
    container.setScrollFactor(0);
    container.setDepth(950);
    this.container = container;

    // Button states
    let leftDown = false;
    let rightDown = false;
    let jumpDown = false;

    const updateControls = () => {
      game.activeControls?.setTouch({
        left: leftDown,
        right: rightDown,
        jump: jumpDown,
      });
    };

    const triggerVibe = () => {
      const settings = game.save.get().settings;
      if (settings.haptics && navigator.vibrate) {
        navigator.vibrate(30);
      }
    };

    // Helper to create a touch button
    const createButton = (
      x: number,
      y: number,
      label: string,
      onDown: () => void,
      onUp: () => void
    ) => {
      const size = 45; // radius
      const bg = scene.add.circle(0, 0, size, COLOR.surface, 0.45);
      bg.setStrokeStyle(2.5, COLOR.interactive, 0.6);

      const txt = scene.add
        .text(0, 0, label, {
          fontFamily: FONT.display,
          fontSize: label.length > 2 ? '18px' : '36px',
          color: hex(COLOR.text),
        })
        .setOrigin(0.5);

      const btnContainer = scene.add.container(x, y, [bg, txt]);
      btnContainer.setSize(size * 2, size * 2);
      btnContainer.setInteractive(new Phaser.Geom.Circle(0, 0, size), Phaser.Geom.Circle.Contains);

      btnContainer.on('pointerdown', () => {
        bg.setFillStyle(COLOR.interactive, 0.8);
        bg.setStrokeStyle(3, COLOR.text, 0.95);
        triggerVibe();
        onDown();
      });

      const handleRelease = () => {
        bg.setFillStyle(COLOR.surface, 0.45);
        bg.setStrokeStyle(2.5, COLOR.interactive, 0.6);
        onUp();
      };

      btnContainer.on('pointerup', handleRelease);
      btnContainer.on('pointerout', handleRelease);

      container.add(btnContainer);
    };

    // Layout
    // Left & Right on the bottom-left corner
    createButton(
      75,
      height - 70,
      '←',
      () => {
        leftDown = true;
        updateControls();
      },
      () => {
        leftDown = false;
        updateControls();
      }
    );
    createButton(
      185,
      height - 70,
      '→',
      () => {
        rightDown = true;
        updateControls();
      },
      () => {
        rightDown = false;
        updateControls();
      }
    );

    // Jump on the bottom-right corner
    createButton(
      width - 80,
      height - 70,
      'JUMP',
      () => {
        jumpDown = true;
        updateControls();
      },
      () => {
        jumpDown = false;
        updateControls();
      }
    );

    // Dash button (bottom-right cluster, no overlap with jump) if level >= 60
    const levelNum = game.save.get().currentLevel;
    if (levelNum >= 60) {
      createButton(
        width - 200,
        height - 70,
        'DASH',
        () => {
          game.activeControls?.setTouch({ dash: true });
        },
        () => {}
      );
    }
  }
}

new TouchControls();
