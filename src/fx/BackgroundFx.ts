import Phaser from 'phaser';
import { bus } from '../core/bus';
import { getGame } from '../core/GameManager';
import { COLOR } from '../core/theme';
import { VIEW } from '../core/constants';

class BackgroundFx {
  private gridSprite: Phaser.GameObjects.TileSprite | null = null;
  private glowSprite: Phaser.GameObjects.Sprite | null = null;
  private backgroundGfx: Phaser.GameObjects.Graphics | null = null;
  private neonGfx: Phaser.GameObjects.Graphics | null = null;
  private scene: Phaser.Scene | null = null;

  constructor() {
    bus.on('level:start', () => {
      this.initBackground();
    });

    bus.on('gravity:flip', () => {
      this.flash(COLOR.interactive);
    });

    bus.on('death', () => {
      this.flash(COLOR.danger);
    });

    bus.on('portal', () => {
      this.flash(COLOR.success);
    });
  }

  private flash(color: number) {
    if (!this.scene) return;
    const f = this.scene.cameras.main;
    f.flash(220, (color >> 16) & 255, (color >> 8) & 255, color & 255, true);
  }

  private initBackground() {
    const game = getGame();
    const scene = game.activeScene;
    if (!scene) return;

    this.scene = scene;

    // Create textures if not present
    this.createGridTexture(scene);
    this.createGlowTexture(scene);

    const width = VIEW.width;
    const height = VIEW.height;

    // 1. Solid deep sky backdrop
    const sky = scene.add.graphics();
    sky.setDepth(-10);
    sky.setScrollFactor(0);
    sky.fillGradientStyle(COLOR.bg, COLOR.bg, COLOR.bgDeep, COLOR.bgDeep, 1);
    sky.fillRect(0, 0, width, height);

    // 2. Parallax repeating grid
    if (this.gridSprite) this.gridSprite.destroy();
    this.gridSprite = scene.add.tileSprite(width / 2, height / 2, width, height, 'bg-grid');
    this.gridSprite.setDepth(-9);
    this.gridSprite.setScrollFactor(0);
    this.gridSprite.setAlpha(0.22);

    // 3. Parallax support beams/pipes (Industrial Atmosphere)
    if (this.backgroundGfx) this.backgroundGfx.destroy();
    this.backgroundGfx = scene.add.graphics();
    this.backgroundGfx.setDepth(-8);
    this.backgroundGfx.setScrollFactor(0.28); // Slower movement

    const levelWidth = (scene as any).level?.pixelWidth || width * 3;
    const levelHeight = (scene as any).level?.pixelHeight || height;

    for (let x = 150; x < levelWidth; x += 400) {
      // Draw vertical pillar
      this.backgroundGfx.fillStyle(0x0e1017, 0.85);
      this.backgroundGfx.fillRect(x, -200, 32, levelHeight + 400);

      // Draw horizontal cross beam
      this.backgroundGfx.fillRect(x - 100, 180, 200, 12);
      this.backgroundGfx.fillRect(x - 50, 380, 100, 12);

      // Simple truss diagonals
      this.backgroundGfx.lineStyle(2, 0x0e1017, 0.6);
      this.backgroundGfx.beginPath();
      this.backgroundGfx.moveTo(x, 180);
      this.backgroundGfx.lineTo(x + 32, 230);
      this.backgroundGfx.moveTo(x + 32, 180);
      this.backgroundGfx.lineTo(x, 230);
      this.backgroundGfx.strokePath();
    }

    // 4. Spotlight radial glow centered on player (Behind solids)
    if (this.glowSprite) this.glowSprite.destroy();
    this.glowSprite = scene.add.sprite(0, 0, 'player-glow');
    this.glowSprite.setDepth(1); // Behind solids (depth 2) and player (depth 10)
    this.glowSprite.setBlendMode(Phaser.BlendModes.ADD);

    // 5. Additive Neon glow overlay graphics
    if (this.neonGfx) this.neonGfx.destroy();
    this.neonGfx = scene.add.graphics();
    this.neonGfx.setDepth(4); // Just above portal
    this.neonGfx.setBlendMode(Phaser.BlendModes.ADD);

    // Set portal blend mode to ADD for glow
    const level = (scene as any).level;
    if (level && level.portalView) {
      level.portalView.list.forEach((child: any) => {
        if (child.setBlendMode) {
          child.setBlendMode(Phaser.BlendModes.ADD);
        }
      });
    }

    // Wire updater into the scene update loop
    scene.events.on('update', this.updateBackground, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off('update', this.updateBackground, this);
    });
  }

  private updateBackground(time: number, _delta: number) {
    const scene = this.scene;
    if (!scene || !scene.sys.isActive()) return;

    const cam = scene.cameras.main;

    // Scroll repeating background grid based on camera scroll
    if (this.gridSprite) {
      this.gridSprite.tilePositionX = cam.scrollX * 0.12;
      this.gridSprite.tilePositionY = cam.scrollY * 0.12;
    }

    // Position player glow
    const playerView = (cam as any)._follow as Phaser.GameObjects.Container | null;
    if (playerView && this.glowSprite) {
      this.glowSprite.setPosition(playerView.x, playerView.y);
      // Pulsate player glow subtly over time
      const pulse = 0.85 + 0.15 * Math.sin(time / 240);
      this.glowSprite.setScale(pulse);
    }

    // Render neon glow on interactive assets (Teleporters/Switches/GravityPads)
    if (this.neonGfx) {
      this.neonGfx.clear();
      const level = (scene as any).level;
      if (level) {
        const TILE = 32;
        const pulse = 0.5 + 0.5 * Math.sin(time / 200);

        // 1. Gravity Pads: neon cyan rings pulsing
        for (const p of level.gravityPads ?? []) {
          const cx = p.x * TILE + TILE / 2;
          const cy = p.y * TILE + TILE / 2;
          this.neonGfx.lineStyle(1.5, COLOR.interactive, 0.45 + pulse * 0.35);
          this.neonGfx.strokeCircle(cx, cy, 14 + pulse * 4);
        }

        // 2. Switches: small indicator dot glow
        for (const s of level.switches ?? []) {
          const px = s.x * TILE;
          const py = s.y * TILE;
          const on = level.channels[s.channel] === true;
          this.neonGfx.fillStyle(on ? COLOR.success : COLOR.interactive, 0.4 + pulse * 0.3);
          this.neonGfx.fillCircle(px + TILE / 2, py + TILE - 12, 4 + pulse * 1.5);
        }

        // 3. Teleporters: outer glowing boundary
        for (const t of level.teleporters ?? []) {
          const w = (t.w ?? 1) * TILE;
          const h = (t.h ?? 1) * TILE;
          const cx = t.x * TILE + w / 2;
          const cy = t.y * TILE + h / 2;
          this.neonGfx.lineStyle(2, 0x35e0e0, 0.3 + pulse * 0.25);
          this.neonGfx.strokeCircle(cx, cy, Math.min(w, h) * 0.6 + pulse * 2);
        }
      }
    }
  }

  private createGridTexture(scene: Phaser.Scene) {
    if (scene.textures.exists('bg-grid')) return;
    const canvas = scene.textures.createCanvas('bg-grid', 64, 64);
    if (canvas) {
      const ctx = canvas.context;
      ctx.strokeStyle = '#181b24'; // surface line
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 64); ctx.lineTo(0, 0); ctx.lineTo(64, 0);
      ctx.stroke();
      canvas.refresh();
    }
  }

  private createGlowTexture(scene: Phaser.Scene) {
    if (scene.textures.exists('player-glow')) return;
    const canvas = scene.textures.createCanvas('player-glow', 256, 256);
    if (canvas) {
      const ctx = canvas.context;
      const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      grad.addColorStop(0, 'rgba(0, 209, 255, 0.16)'); // interactive tint
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      canvas.refresh();
    }
  }
}

new BackgroundFx();
