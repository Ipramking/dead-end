import Phaser from 'phaser';
import { bus } from '../core/bus';
import { getGame } from '../core/GameManager';
import { COLOR } from '../core/theme';
import { VIEW } from '../core/constants';

class BackgroundFx {
  private gridSprite: Phaser.GameObjects.TileSprite | null = null;
  private glowSprite: Phaser.GameObjects.Sprite | null = null;
  private midGroundGfx: Phaser.GameObjects.Graphics | null = null;
  private nearGroundGfx: Phaser.GameObjects.Graphics | null = null;
  private neonGfx: Phaser.GameObjects.Graphics | null = null;
  private sparkEmitter: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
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
    this.createSparkTexture(scene);

    const width = VIEW.width;
    const height = VIEW.height;

    // 1. Solid deep sky backdrop
    const sky = scene.add.graphics();
    sky.setDepth(-12);
    sky.setScrollFactor(0);
    sky.fillGradientStyle(COLOR.bg, COLOR.bg, COLOR.bgDeep, COLOR.bgDeep, 1);
    sky.fillRect(0, 0, width, height);

    // 2. Parallax repeating grid (Distant slow backdrop)
    if (this.gridSprite) this.gridSprite.destroy();
    this.gridSprite = scene.add.tileSprite(width / 2, height / 2, width, height, 'bg-grid');
    this.gridSprite.setDepth(-11);
    this.gridSprite.setScrollFactor(0);
    this.gridSprite.setAlpha(0.24);

    const levelWidth = (scene as any).level?.pixelWidth || width * 3;
    const levelHeight = (scene as any).level?.pixelHeight || height;

    // 3. Parallax Support Layer A: Midground (Trusses & hanging wires)
    if (this.midGroundGfx) this.midGroundGfx.destroy();
    this.midGroundGfx = scene.add.graphics();
    this.midGroundGfx.setDepth(-10);
    this.midGroundGfx.setScrollFactor(0.18); // Very slow

    // Draw structural details in the deep midground
    for (let x = 100; x < levelWidth; x += 360) {
      // Small vertical frame lines
      this.midGroundGfx.fillStyle(0x0a0c12, 0.65);
      this.midGroundGfx.fillRect(x, -200, 16, levelHeight + 400);

      // Hanging catenary wires for industrial atmosphere
      this.midGroundGfx.lineStyle(1.5, 0x090b10, 0.55);

      const wire1 = new Phaser.Curves.QuadraticBezier(
        new Phaser.Math.Vector2(x, 150),
        new Phaser.Math.Vector2(x + 180, 260),
        new Phaser.Math.Vector2(x + 360, 150)
      );
      wire1.draw(this.midGroundGfx);

      const wire2 = new Phaser.Curves.QuadraticBezier(
        new Phaser.Math.Vector2(x, 300),
        new Phaser.Math.Vector2(x + 180, 390),
        new Phaser.Math.Vector2(x + 360, 300)
      );
      wire2.draw(this.midGroundGfx);
    }

    // 4. Parallax Support Layer B: Near-Background Columns & server blinking lights
    if (this.nearGroundGfx) this.nearGroundGfx.destroy();
    this.nearGroundGfx = scene.add.graphics();
    this.nearGroundGfx.setDepth(-8);
    this.nearGroundGfx.setScrollFactor(0.36); // Faster movement

    for (let x = 200; x < levelWidth; x += 400) {
      // Draw thicker pillars
      this.nearGroundGfx.fillStyle(0x10131d, 0.85);
      this.nearGroundGfx.fillRect(x, -200, 38, levelHeight + 400);

      // Cross structures
      this.nearGroundGfx.fillRect(x - 80, 100, 198, 10);
      this.nearGroundGfx.fillRect(x - 40, 420, 118, 10);

      // Truss X structure
      this.nearGroundGfx.lineStyle(2, 0x10131d, 0.8);
      this.nearGroundGfx.beginPath();
      this.nearGroundGfx.moveTo(x, 100);
      this.nearGroundGfx.lineTo(x + 38, 160);
      this.nearGroundGfx.moveTo(x + 38, 100);
      this.nearGroundGfx.lineTo(x, 160);
      this.nearGroundGfx.strokePath();
    }

    // 5. Ambient drifting sparks (Neon embers rising)
    if (this.sparkEmitter) {
      this.sparkEmitter.destroy();
      this.sparkEmitter = null;
    }
    const sparkParticles = scene.add.particles(0, 0, 'spark-mote', {
      x: { min: 0, max: levelWidth },
      y: { min: 0, max: levelHeight },
      quantity: 1,
      frequency: 280,
      lifespan: 5000,
      speedY: { min: -18, max: -6 },
      speedX: { min: -5, max: 5 },
      scale: { min: 0.12, max: 0.38 },
      alpha: { start: 0.7, end: 0 },
      blendMode: Phaser.BlendModes.ADD,
      tint: [COLOR.interactive, COLOR.danger, 0xffa800],
    });
    sparkParticles.setDepth(-6); // Behind terrain, in front of background girders
    this.sparkEmitter = sparkParticles;

    // 6. Spotlight radial glow centered on player (Behind solids)
    if (this.glowSprite) this.glowSprite.destroy();
    this.glowSprite = scene.add.sprite(0, 0, 'player-glow');
    this.glowSprite.setDepth(1); // Behind solids (depth 2) and player (depth 10)
    this.glowSprite.setBlendMode(Phaser.BlendModes.ADD);

    // 7. Additive Neon glow overlay graphics
    if (this.neonGfx) this.neonGfx.destroy();
    this.neonGfx = scene.add.graphics();
    this.neonGfx.setDepth(4); // Just above portal/hazards (depth 3)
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
      this.gridSprite.tilePositionX = cam.scrollX * 0.10;
      this.gridSprite.tilePositionY = cam.scrollY * 0.10;
    }

    // Position player glow
    const playerView = (cam as any)._follow as Phaser.GameObjects.Container | null;
    if (playerView && this.glowSprite) {
      this.glowSprite.setPosition(playerView.x, playerView.y);
      // Pulsate player glow subtly over time
      const pulse = 0.85 + 0.15 * Math.sin(time / 240);
      this.glowSprite.setScale(pulse);
    }

    // Render neon glow on interactive assets and custom hazards (Spikes, Blades, GravityPads)
    if (this.neonGfx) {
      this.neonGfx.clear();
      const level = (scene as any).level;
      if (level) {
        const TILE = 32;
        const pulse = 0.5 + 0.5 * Math.sin(time / 200);

        // A. Gravity Pads: neon cyan rings pulsing
        for (const p of level.gravityPads ?? []) {
          const cx = p.x * TILE + TILE / 2;
          const cy = p.y * TILE + TILE / 2;
          this.neonGfx.lineStyle(1.5, COLOR.interactive, 0.45 + pulse * 0.35);
          this.neonGfx.strokeCircle(cx, cy, 14 + pulse * 4);
        }

        // B. Switches: small indicator dot glow
        for (const s of level.switches ?? []) {
          const px = s.x * TILE;
          const py = s.y * TILE;
          const on = level.channels[s.channel] === true;
          this.neonGfx.fillStyle(on ? COLOR.success : COLOR.interactive, 0.4 + pulse * 0.3);
          this.neonGfx.fillCircle(px + TILE / 2, py + TILE - 12, 4 + pulse * 1.5);
        }

        // C. Teleporters: outer glowing boundary
        for (const t of level.teleporters ?? []) {
          const w = (t.w ?? 1) * TILE;
          const h = (t.h ?? 1) * TILE;
          const cx = t.x * TILE + w / 2;
          const cy = t.y * TILE + h / 2;
          this.neonGfx.lineStyle(2, 0x35e0e0, 0.3 + pulse * 0.25);
          this.neonGfx.strokeCircle(cx, cy, Math.min(w, h) * 0.6 + pulse * 2);
        }

        // D. Hazards (Spikes & Blades): Additive neon overlays
        for (const h of level.hazards ?? []) {
          if (!h.isVisible()) continue;

          // Harmless/fake hazards glow with distinct cyan/accent colors instead of danger red
          const isLethal = h.isLethalNow();
          const baseColor = h.spec.harmless ? COLOR.accent : COLOR.danger;
          const opacity = isLethal ? (0.4 + pulse * 0.3) : 0.15;

          if (h.kind === 'spike') {
            // Draw a glowing bottom line under the spike base
            this.neonGfx.fillStyle(baseColor, opacity * 0.4);
            this.neonGfx.fillRect(h.x, h.y + h.h - 4, h.w, 4);

            // Glowing triangle outlines around the spike visual tips
            this.neonGfx.lineStyle(1.5, baseColor, opacity * 0.7);
            const teeth = Math.max(1, Math.round(h.w / (TILE / 3)));
            const tw = h.w / teeth;
            for (let i = 0; i < teeth; i++) {
              const bx = h.x + i * tw;
              this.neonGfx.strokeTriangle(bx, h.y + h.h, bx + tw / 2, h.y, bx + tw, h.y + h.h);
            }
          } else if (h.kind === 'blade') {
            const cx = h.x + h.w / 2;
            const cy = h.y + h.h / 2;
            const r = Math.min(h.w, h.h) / 2;

            // Translucent glowing circle trail representing high friction
            this.neonGfx.lineStyle(2.5, baseColor, opacity * 0.6);
            this.neonGfx.strokeCircle(cx, cy, r + pulse * 2);

            // Additive glowing rotating blade spokes
            for (let k = 0; k < 4; k++) {
              const a = h.angle + (k * Math.PI) / 2;
              this.neonGfx.lineStyle(1.5, baseColor, opacity * 0.85);
              this.neonGfx.beginPath();
              this.neonGfx.moveTo(cx, cy);
              this.neonGfx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
              this.neonGfx.strokePath();
            }
          }
        }

        // E. Portal: swirling vortex neon effect
        const portal = level.portal;
        if (portal) {
          const cx = portal.x;
          const cy = portal.y;
          this.neonGfx.lineStyle(1.5, COLOR.success, 0.45 + pulse * 0.35);
          this.neonGfx.beginPath();
          for (let i = 0; i < 40; i++) {
            const angle = 0.25 * i + time * 0.005;
            const radius = 2 + i * 0.9;
            const px = cx + radius * Math.cos(angle);
            const py = cy + radius * Math.sin(angle);
            if (i === 0) this.neonGfx.moveTo(px, py);
            else this.neonGfx.lineTo(px, py);
          }
          this.neonGfx.strokePath();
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

  private createSparkTexture(scene: Phaser.Scene) {
    if (scene.textures.exists('spark-mote')) return;
    const canvas = scene.textures.createCanvas('spark-mote', 8, 8);
    if (canvas) {
      const ctx = canvas.context;
      const grad = ctx.createRadialGradient(4, 4, 0, 4, 4, 4);
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.6)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 8, 8);
      canvas.refresh();
    }
  }
}

new BackgroundFx();
export { BackgroundFx };
