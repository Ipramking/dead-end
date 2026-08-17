import Phaser from 'phaser';
import { bus } from '../core/bus';
import { getGame } from '../core/GameManager';

class CharacterSkin {
  private isLanding = false;
  private landTimer: number | null = null;
  private trailTimer = 0;

  constructor() {
    bus.on('level:start', () => {
      this.initSkin();
    });

    bus.on('land', () => {
      this.isLanding = true;
      if (this.landTimer) window.clearTimeout(this.landTimer);
      this.landTimer = window.setTimeout(() => {
        this.isLanding = false;
      }, 150);
    });
  }

  private initSkin() {
    const game = getGame();
    const scene = game.activeScene;
    if (!scene) return;

    // Generate the procedural textures and animations
    this.generateCharacterSheet(scene);
    this.initAnimations(scene);

    const playerView = (scene.cameras.main as any)._follow as Phaser.GameObjects.Container | null;
    const player = (scene as any).player;

    if (!playerView || !player) return;

    // Hide original graphics and eyes
    // From Player.ts: c.add([shadow, g, eyes]);
    // index 0: shadow (keep)
    // index 1: g (graphics body) -> hide
    // index 2: eyes (container) -> hide
    const originalBody = playerView.list[1] as Phaser.GameObjects.Graphics;
    const originalEyes = playerView.list[2] as Phaser.GameObjects.Container;
    if (originalBody) originalBody.setVisible(false);
    if (originalEyes) originalEyes.setVisible(false);

    // Add our animated sprite if not already present
    let sprite = playerView.getByName('character-skin-sprite') as Phaser.GameObjects.Sprite | null;
    if (!sprite) {
      // Create sprite. Player size is W=22, H=30, container centered on player center.
      // So offset is (0, 0)
      sprite = scene.add.sprite(0, 0, 'character-sheet', 0);
      sprite.setName('character-skin-sprite');
      sprite.setOrigin(0.5);
      playerView.add(sprite);
    }

    // Set depth of the sprite inside container
    sprite.setDepth(10);

    // Register updater in scene
    scene.events.on('update', this.updateSkin, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off('update', this.updateSkin, this);
    });
  }

  private updateSkin(_time: number, delta: number) {
    const game = getGame();
    const scene = game.activeScene;
    if (!scene || !scene.sys.isActive()) return;

    const player = (scene as any).player;
    const playerView = (scene.cameras.main as any)._follow as Phaser.GameObjects.Container | null;
    if (!player || !playerView || player.dead) return;

    const sprite = playerView.getByName('character-skin-sprite') as Phaser.GameObjects.Sprite | null;
    if (!sprite) return;

    // Generate motion trails when moving fast (e.g. falling or jumping fast) or dashing
    const speed = Math.hypot(player.body.vel.x, player.body.vel.y);
    const isDashing = player.isDashing || player.state === 'dash';
    if (isDashing) {
      this.trailTimer -= delta;
      if (this.trailTimer <= 0) {
        this.trailTimer = 22; // super frequent trails during dash
        const colors = [0x00d1ff, 0xff00ff, 0x00ffcc];
        const color = colors[Math.floor(Math.random() * colors.length)];
        this.spawnAfterimage(scene, playerView.x, playerView.y, sprite, color);
      }
    } else if (speed > 180) {
      this.trailTimer -= delta;
      if (this.trailTimer <= 0) {
        this.trailTimer = 75; // Spawn every 75ms
        this.spawnAfterimage(scene, playerView.x, playerView.y, sprite, 0x00d1ff);
      }
    } else {
      this.trailTimer = 0;
    }

    // Wall slide detection
    // If not on ground, and touching wall in the direction we are facing
    const isWallSlide = !player.body.onGround && 
      ((player.body.againstLeft && player.facing === -1) || 
       (player.body.againstRight && player.facing === 1));

    // Determine animation
    if (isDashing) {
      sprite.play('char-dash', true);
    } else if (this.isLanding) {
      sprite.play('char-land', true);
    } else if (isWallSlide) {
      sprite.play('char-wall-slide', true);
    } else if (player.state === 'jump') {
      sprite.play('char-jump', true);
    } else if (player.state === 'fall') {
      sprite.play('char-fall', true);
    } else if (player.state === 'run') {
      sprite.play('char-run', true);
    } else {
      sprite.play('char-idle', true);
    }
  }

  private spawnAfterimage(scene: Phaser.Scene, x: number, y: number, sourceSprite: Phaser.GameObjects.Sprite, tintColor = 0x00d1ff) {
    const playerView = sourceSprite.parentContainer;
    if (!playerView) return;

    // Draw an additive, translucent copy of the player sprite at their current location
    const afterimage = scene.add.sprite(x, y, 'character-sheet', sourceSprite.frame.name);
    afterimage.setDepth(9); // Render behind the player view container (depth 10)
    afterimage.setScale(playerView.scaleX, playerView.scaleY);
    
    const settings = getGame().save.get().settings;
    const baseAlpha = settings.reducedMotion ? 0.2 : 0.55;
    afterimage.setAlpha(baseAlpha);
    
    afterimage.setTint(tintColor); // Custom neon color
    afterimage.setBlendMode(Phaser.BlendModes.ADD);

    const duration = settings.reducedMotion ? 180 : 320;
    scene.tweens.add({
      targets: afterimage,
      alpha: 0,
      scaleX: playerView.scaleX * 0.75,
      scaleY: playerView.scaleY * 0.75,
      duration: duration,
      ease: 'Sine.easeOut',
      onComplete: () => {
        afterimage.destroy();
      }
    });
  }

  private generateCharacterSheet(scene: Phaser.Scene) {
    if (scene.textures.exists('character-sheet')) return;

    // 10 frames * 32 width, 32 height
    const canvas = scene.textures.createCanvas('character-sheet', 32 * 10, 32);
    if (!canvas) return;
    const ctx = canvas.context;

    const drawBaseBody = (cx: number, cy: number, w: number, h: number, tint = '#ff3b3b') => {
      // Cape/Robe
      ctx.fillStyle = tint;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 6, w * 0.45, h * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dark shading on cape
      ctx.fillStyle = '#a81c1c';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 8, w * 0.4, h * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hood
      ctx.fillStyle = tint;
      ctx.beginPath();
      ctx.arc(cx, cy - 3, w * 0.5, 0, Math.PI * 2);
      ctx.fill();

      // Hood highlight
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 5, w * 0.35, 0, Math.PI * 2);
      ctx.fill();

      // Face cutout
      ctx.fillStyle = '#0b0d11';
      ctx.beginPath();
      ctx.ellipse(cx + 1, cy - 3, w * 0.33, h * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();

      // Glowing eyes
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#00d1ff';
      ctx.shadowBlur = 4;
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 3, 1.8, 0, Math.PI * 2);
      ctx.arc(cx + 4, cy - 3, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0; // reset
    };

    // Frame 0: Idle
    drawBaseBody(16, 16, 20, 26);

    // Frame 1: Run 0
    {
      const cx = 32 * 1 + 16;
      const cy = 16;
      ctx.strokeStyle = '#0b0d11';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 3, cy + 10); ctx.lineTo(cx - 6, cy + 15);
      ctx.moveTo(cx + 3, cy + 10); ctx.lineTo(cx + 6, cy + 15);
      ctx.stroke();
      drawBaseBody(cx + 1, cy, 20, 25);
    }

    // Frame 2: Run 1 (feet closed)
    {
      const cx = 32 * 2 + 16;
      const cy = 16;
      ctx.strokeStyle = '#0b0d11';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 1, cy + 10); ctx.lineTo(cx - 1, cy + 15);
      ctx.moveTo(cx + 1, cy + 10); ctx.lineTo(cx + 1, cy + 15);
      ctx.stroke();
      drawBaseBody(cx + 1, cy, 20, 25);
    }

    // Frame 3: Run 2
    {
      const cx = 32 * 3 + 16;
      const cy = 16;
      ctx.strokeStyle = '#0b0d11';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 3, cy + 10); ctx.lineTo(cx - 8, cy + 15);
      ctx.moveTo(cx + 3, cy + 10); ctx.lineTo(cx + 4, cy + 15);
      ctx.stroke();
      drawBaseBody(cx + 1, cy, 20, 25);
    }

    // Frame 4: Run 3 (feet closed)
    {
      const cx = 32 * 4 + 16;
      const cy = 16;
      ctx.strokeStyle = '#0b0d11';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 10); ctx.lineTo(cx, cy + 15);
      ctx.stroke();
      drawBaseBody(cx + 1, cy, 20, 25);
    }

    // Frame 5: Jump (vertical stretch)
    {
      const cx = 32 * 5 + 16;
      const cy = 16;
      ctx.strokeStyle = '#0b0d11';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 2, cy + 12); ctx.lineTo(cx - 2, cy + 16);
      ctx.moveTo(cx + 2, cy + 12); ctx.lineTo(cx + 2, cy + 16);
      ctx.stroke();
      drawBaseBody(cx, cy - 2, 18, 28);
    }

    // Frame 6: Fall (vertical stretch)
    {
      const cx = 32 * 6 + 16;
      const cy = 16;
      ctx.strokeStyle = '#0b0d11';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy + 11); ctx.lineTo(cx - 5, cy + 15);
      ctx.moveTo(cx + 4, cy + 11); ctx.lineTo(cx + 5, cy + 15);
      ctx.stroke();
      drawBaseBody(cx, cy - 1, 18, 28);
    }

    // Frame 7: Wall Slide (clinging to a wall on the right)
    {
      const cx = 32 * 7 + 16;
      const cy = 16;
      ctx.strokeStyle = '#0b0d11';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + 6, cy - 2); ctx.lineTo(cx + 10, cy - 2); // hand touching wall
      ctx.moveTo(cx + 4, cy + 10); ctx.lineTo(cx + 10, cy + 10); // foot
      ctx.stroke();

      // body
      ctx.fillStyle = '#ff3b3b';
      ctx.beginPath();
      ctx.ellipse(cx + 1, cy + 6, 8, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // hood
      ctx.beginPath();
      ctx.arc(cx + 2, cy - 3, 9, 0, Math.PI * 2);
      ctx.fill();

      // face cutout looking right
      ctx.fillStyle = '#0b0d11';
      ctx.beginPath();
      ctx.ellipse(cx + 5, cy - 3, 5, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + 6, cy - 3, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Frame 8: Land (squashed wide)
    {
      const cx = 32 * 8 + 16;
      const cy = 16;
      drawBaseBody(cx, cy + 3, 24, 20);
    }

    // Frame 9: Dash (squashed flat horizontally and stretched back)
    {
      const cx = 32 * 9 + 16;
      const cy = 16;
      ctx.strokeStyle = '#0b0d11';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      // Streaking cape/robes trailing back
      ctx.moveTo(cx - 8, cy + 3); ctx.lineTo(cx - 14, cy + 3);
      ctx.moveTo(cx - 6, cy + 9); ctx.lineTo(cx - 12, cy + 9);
      ctx.stroke();

      // Flat aerodynamic robe body
      ctx.fillStyle = '#ff3b3b';
      ctx.beginPath();
      ctx.ellipse(cx - 1, cy + 6, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hood pulled back
      ctx.beginPath();
      ctx.ellipse(cx - 1, cy - 2, 10, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Face cutout looking right
      ctx.fillStyle = '#0b0d11';
      ctx.beginPath();
      ctx.ellipse(cx + 4, cy - 2, 4, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Glowing eyes narrowed
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + 6, cy - 2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // CRITICAL: register the ten 32×32 sub-frames
    for (let i = 0; i < 10; i++) {
      canvas.add(i, 0, i * 32, 0, 32, 32);
    }

    canvas.refresh();
  }

  private initAnimations(scene: Phaser.Scene) {
    if (scene.anims.exists('char-idle')) return;

    scene.anims.create({
      key: 'char-idle',
      frames: [{ key: 'character-sheet', frame: '0' }],
    });

    scene.anims.create({
      key: 'char-run',
      frames: [
        { key: 'character-sheet', frame: '1' },
        { key: 'character-sheet', frame: '2' },
        { key: 'character-sheet', frame: '3' },
        { key: 'character-sheet', frame: '4' }
      ],
      frameRate: 11,
      repeat: -1,
    });

    scene.anims.create({
      key: 'char-jump',
      frames: [{ key: 'character-sheet', frame: '5' }],
    });

    scene.anims.create({
      key: 'char-fall',
      frames: [{ key: 'character-sheet', frame: '6' }],
    });

    scene.anims.create({
      key: 'char-wall-slide',
      frames: [{ key: 'character-sheet', frame: '7' }],
    });

    scene.anims.create({
      key: 'char-land',
      frames: [{ key: 'character-sheet', frame: '8' }],
    });

    scene.anims.create({
      key: 'char-dash',
      frames: [{ key: 'character-sheet', frame: '9' }],
    });
  }
}

new CharacterSkin();
export { CharacterSkin };
