import Phaser from 'phaser';
import { bus } from '../core/bus';
import { getGame } from '../core/GameManager';
import { COLOR, FONT, hex, getPaletteColor } from '../core/theme';
import { VIEW } from '../core/constants';
import { planFor } from '../game/levelPlan';

class BackgroundFx {
  private gridSprite: Phaser.GameObjects.TileSprite | null = null;
  private glowSprite: Phaser.GameObjects.Sprite | null = null;
  private midGroundRts: Phaser.GameObjects.RenderTexture[] = [];
  private nearGroundRts: Phaser.GameObjects.RenderTexture[] = [];
  private neonGfx: Phaser.GameObjects.Graphics | null = null;
  private hostileOverlay: Phaser.GameObjects.Graphics | null = null;
  private sparkEmitter: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private scene: Phaser.Scene | null = null;

  private questionVeil: Phaser.GameObjects.Rectangle | null = null;
  private scanlines: Phaser.GameObjects.TileSprite | null = null;

  private difficulty = 1;
  private special = '';
  private level = 1;
  private signature = '';
  private vignette: Phaser.GameObjects.Sprite | null = null;
  private dashSpeedLinesTimer = 0;

  constructor() {
    bus.on('level:start', (data: any) => {
      this.initBackground(data);
    });

    bus.on('gravity:flip', () => {
      this.flash(getPaletteColor(COLOR.interactive));
    });

    bus.on('death', () => {
      this.flash(getPaletteColor(COLOR.danger));
    });

    bus.on('portal', () => {
      this.flash(getPaletteColor(COLOR.success));
    });

    bus.on('speak', () => {
      this.playSpeakGlitch();
    });

    bus.on('question:open', () => {
      this.setQuestionAmbience(true);
    });

    bus.on('question:answer', () => {
      this.setQuestionAmbience(false);
    });

    bus.on('level:complete', (payload: any) => {
      this.showLevelCompleteCard(payload?.level ?? this.level);
    });

    bus.on('settings:change', () => {
      this.reinit();
    });

    bus.on('victory', () => {
      const scene = getGame().activeScene;
      if (scene) {
        this.playVictoryParticles(scene);
      }
    });

    bus.on('dash', () => {
      this.dashSpeedLinesTimer = 160;
    });
  }

  /** Draw a static overlay ONCE via a callback and bake it into RenderTexture
   *  strips (≤1920px each, so we never blow past a GPU's max texture size).
   *  Returns the strips so the caller can destroy them on re-init. */
  private bakeStrips(
    scene: Phaser.Scene,
    depth: number,
    scrollFactor: number,
    worldW: number,
    minY: number,
    h: number,
    drawFn: (g: Phaser.GameObjects.Graphics) => void,
  ): Phaser.GameObjects.RenderTexture[] {
    const g = scene.make.graphics({ x: 0, y: 0 });
    drawFn(g);
    const out: Phaser.GameObjects.RenderTexture[] = [];
    const STRIP = 1920;
    for (let x = 0; x < worldW; x += STRIP) {
      const sw = Math.min(STRIP, worldW - x);
      const rt = scene.add.renderTexture(x, minY, sw, h).setOrigin(0, 0).setDepth(depth).setScrollFactor(scrollFactor);
      rt.draw(g, -x, -minY);
      out.push(rt);
    }
    g.destroy();
    return out;
  }

  private reinit() {
    if (this.scene) {
      this.initBackground({
        level: this.level,
        difficulty: this.difficulty,
        special: this.special
      });
    }
  }

  private flash(color: number) {
    if (!this.scene) return;
    const settings = getGame().save.get().settings;
    if (settings.reducedMotion) return; // skip flashing in reduced motion mode
    const f = this.scene.cameras.main;
    f.flash(220, (color >> 16) & 255, (color >> 8) & 255, color & 255, true);
  }

  private initBackground(data?: any) {
    const game = getGame();
    const scene = game.activeScene;
    if (!scene) return;

    this.scene = scene;

    // Capture escalating difficulty, special flags, and signatures
    const levelNum = data?.level ?? game.save.get().currentLevel;
    const plan = planFor(levelNum);
    this.level = levelNum;
    this.difficulty = data?.difficulty ?? plan.difficulty ?? 1;
    this.special = data?.special ?? plan.special ?? '';
    this.signature = data?.signature ?? (plan as any).signature ?? '';

    const isPeaceful = this.special === 'peaceful' || this.level === 250;

    // Create textures if not present
    this.createGridTexture(scene);
    this.createGlowTexture(scene);
    this.createSparkTexture(scene);
    this.createVignetteTexture(scene);

    const width = VIEW.width;
    const height = VIEW.height;

    // Clean up old graphics overlays
    if (this.hostileOverlay) {
      this.hostileOverlay.destroy();
      this.hostileOverlay = null;
    }

    if (this.questionVeil) {
      this.questionVeil.destroy();
      this.questionVeil = null;
    }

    if (this.scanlines) {
      this.scanlines.destroy();
      this.scanlines = null;
    }

    // 1. Sky Backdrop
    let skyTopColor = getPaletteColor(COLOR.bg);
    let skyBottomColor = getPaletteColor(COLOR.bgDeep);

    if (isPeaceful || this.signature === 'safe-pretty') {
      skyTopColor = 0xb2ebf2; // Soft cyan sky
      skyBottomColor = 0xfff9c4; // Soothing yellow sunset
    } else if (this.signature === 'the-gauntlet' || this.difficulty >= 8) {
      skyTopColor = 0x220505; // Volcanic magma red
      skyBottomColor = 0x050101; // Suffocating deep red/black
    } else if (this.difficulty >= 4) {
      skyTopColor = 0x0b070f; // Tense dark violet
      skyBottomColor = 0x140d1c;
    }

    // Adapt colors for colorblindness profiles
    skyTopColor = getPaletteColor(skyTopColor);
    skyBottomColor = getPaletteColor(skyBottomColor);

    const sky = scene.add.graphics();
    sky.setDepth(-12);
    sky.setScrollFactor(0);
    sky.fillGradientStyle(skyTopColor, skyTopColor, skyBottomColor, skyBottomColor, 1);
    sky.fillRect(0, 0, width, height);

    // 2. Parallax repeating grid (Distant slow backdrop)
    if (this.gridSprite) this.gridSprite.destroy();
    this.gridSprite = scene.add.tileSprite(width / 2, height / 2, width, height, 'bg-grid');
    this.gridSprite.setDepth(-11);
    this.gridSprite.setScrollFactor(0);

    const gridAlpha = isPeaceful ? 0.07 : 0.12 + (this.difficulty / 10) * 0.28;
    this.gridSprite.setAlpha(gridAlpha);
    if (isPeaceful) {
      this.gridSprite.setTint(getPaletteColor(0x00bcd4)); // Soft teal tint
    } else {
      this.gridSprite.clearTint();
    }

    const levelWidth = (scene as any).level?.pixelWidth || width * 3;
    const levelHeight = (scene as any).level?.pixelHeight || height;

    // 3. Parallax Support Layer A: Midground (Trusses & hanging wires)
    // Baked into static RenderTexture strips (drawn once) instead of a live
    // Graphics that re-tessellates its curves every frame — a real perf win.
    this.midGroundRts.forEach((r) => r.destroy());
    const pillarColor = isPeaceful ? 0x90a4ae : 0x0a0c12;
    const cableColor = isPeaceful ? 0xb0bec5 : 0x090b10;
    this.midGroundRts = this.bakeStrips(scene, -10, 0.18, levelWidth, -200, levelHeight + 400, (g) => {
      for (let x = 100; x < levelWidth; x += 360) {
        g.fillStyle(pillarColor, isPeaceful ? 0.4 : 0.65);
        g.fillRect(x, -200, 16, levelHeight + 400);
        g.lineStyle(1.5, cableColor, isPeaceful ? 0.35 : 0.55);
        new Phaser.Curves.QuadraticBezier(
          new Phaser.Math.Vector2(x, 150), new Phaser.Math.Vector2(x + 180, 260), new Phaser.Math.Vector2(x + 360, 150),
        ).draw(g);
        new Phaser.Curves.QuadraticBezier(
          new Phaser.Math.Vector2(x, 300), new Phaser.Math.Vector2(x + 180, 390), new Phaser.Math.Vector2(x + 360, 300),
        ).draw(g);
      }
    });

    // 4. Parallax Support Layer B: Columns & supports
    this.nearGroundRts.forEach((r) => r.destroy());
    const nearPillarColor = isPeaceful ? 0xb0bec5 : 0x10131d;
    this.nearGroundRts = this.bakeStrips(scene, -8, 0.36, levelWidth, -200, levelHeight + 400, (g) => {
      for (let x = 200; x < levelWidth; x += 400) {
        g.fillStyle(nearPillarColor, isPeaceful ? 0.5 : 0.85);
        g.fillRect(x, -200, 38, levelHeight + 400);
        g.fillRect(x - 80, 100, 198, 10);
        g.fillRect(x - 40, 420, 118, 10);
        g.lineStyle(2, nearPillarColor, isPeaceful ? 0.45 : 0.8);
        new Phaser.Curves.QuadraticBezier(
          new Phaser.Math.Vector2(x, 100), new Phaser.Math.Vector2(x + 19, 130), new Phaser.Math.Vector2(x + 38, 100),
        ).draw(g);
      }
    });

    // 5. Hostile Reactor Overlay (throbbing red tint for diff 8..10)
    if (this.difficulty >= 8 && !isPeaceful) {
      this.hostileOverlay = scene.add.graphics();
      this.hostileOverlay.setDepth(-5);
      this.hostileOverlay.setScrollFactor(0);
      this.hostileOverlay.fillStyle(getPaletteColor(COLOR.danger), 1);
      this.hostileOverlay.fillRect(0, 0, width, height);
      this.hostileOverlay.setBlendMode(Phaser.BlendModes.ADD);
      this.hostileOverlay.setAlpha(0.04);
    }

    // 5b. Vignette overlay for atmospheric tension and hidden corners
    if (this.vignette) this.vignette.destroy();
    this.vignette = null;
    if (this.difficulty >= 4 && !isPeaceful) {
      this.vignette = scene.add.sprite(width / 2, height / 2, 'vignette')
        .setScrollFactor(0)
        .setDepth(99); // place just behind UI text but in front of gameplay
      const vigAlpha = 0.2 + (this.difficulty - 4) * 0.12;
      this.vignette.setAlpha(Phaser.Math.Clamp(vigAlpha, 0.2, 0.92));
    }

    // 6. Ambient drifting sparks (Neon embers rising)
    if (this.sparkEmitter) {
      this.sparkEmitter.destroy();
      this.sparkEmitter = null;
    }

    let sparkQuantity = 1;
    let sparkFreq = Math.max(80, 480 - this.difficulty * 40);
    let sparkSpeedY = { min: -10 - this.difficulty * 2, max: -4 - this.difficulty };
    let sparkScale = { min: 0.12, max: 0.38 };
    let sparkTints = [COLOR.interactive, COLOR.danger, 0xffa800].map(getPaletteColor);

    if (isPeaceful) {
      sparkQuantity = 1;
      sparkFreq = 180;
      sparkSpeedY = { min: -8, max: -3 };
      sparkScale = { min: 0.16, max: 0.4 };
      sparkTints = [0xfff9c4, 0xffffff]; // Warm sun dapples
    } else if (this.difficulty >= 8) {
      sparkQuantity = 2; // Extra dense sparks
      sparkFreq = 110;
      sparkSpeedY = { min: -32, max: -12 }; // Fast rising embers
      sparkScale = { min: 0.15, max: 0.45 };
      sparkTints = [COLOR.danger, 0xffa800].map(getPaletteColor); // Industrial meltdown sparks
    } else if (this.difficulty <= 3) {
      sparkQuantity = 1;
      sparkFreq = 480; // Sparse sparks
      sparkSpeedY = { min: -10, max: -4 };
      sparkScale = { min: 0.1, max: 0.28 };
      sparkTints = [COLOR.interactive].map(getPaletteColor); // Peaceful cold cyan
    }

    const sparkParticles = scene.add.particles(0, 0, 'spark-mote', {
      x: { min: 0, max: levelWidth },
      y: { min: 0, max: levelHeight },
      quantity: sparkQuantity,
      frequency: sparkFreq,
      lifespan: isPeaceful ? 6000 : 5000,
      speedY: sparkSpeedY,
      speedX: { min: -5, max: 5 },
      scale: sparkScale,
      alpha: { start: isPeaceful ? 0.4 : 0.7, end: 0 },
      blendMode: Phaser.BlendModes.ADD,
      tint: sparkTints,
    });
    sparkParticles.setDepth(-6);
    this.sparkEmitter = sparkParticles;

    // 7. Spotlight radial glow centered on player (Behind solids)
    if (this.glowSprite) this.glowSprite.destroy();
    this.glowSprite = scene.add.sprite(0, 0, 'player-glow');
    this.glowSprite.setDepth(1);
    this.glowSprite.setBlendMode(Phaser.BlendModes.ADD);
    if (isPeaceful) {
      this.glowSprite.setTint(0xfff9c4); // Warm golden light
    } else {
      this.glowSprite.setTint(getPaletteColor(COLOR.interactive));
    }

    // 8. Additive Neon glow overlay graphics
    if (this.neonGfx) this.neonGfx.destroy();
    this.neonGfx = scene.add.graphics();
    this.neonGfx.setDepth(4);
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

    // 9. Milestone presentation overlays
    if (this.special === 'wall') {
      this.showMilestoneCard(scene, 'THE WALL', 'A CAMPAIGN MILESTONE. SURVIVE.');
    } else if (isPeaceful) {
      this.showMilestoneCard(scene, 'A GENTLE PLACE', 'LEVEL 250. REST BEFORE THE END.');
    }

    // Onboarding controls hint check (Round 6)
    this.tryShowOnboarding();

    // Wire updater into the scene update loop
    scene.events.on('update', this.updateBackground, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off('update', this.updateBackground, this);
    });
  }

  private tryShowOnboarding() {
    if (!this.scene) return;
    const game = getGame();
    const hintShown = game.memory.get('hint_shown');
    if (!hintShown && this.level === 1) {
      this.showOnboardingHint();
    }
  }

  private showOnboardingHint() {
    const scene = this.scene;
    if (!scene) return;

    const { width, height } = VIEW;
    const scale = getGame().save.get().settings.textScale ?? 1;

    const overlayGroup = scene.add.group();

    // FULLY OPAQUE black backdrop
    const bg = scene.add.rectangle(width / 2, height / 2, width, height, 0x030305, 1.0)
      .setScrollFactor(0)
      .setDepth(1010);
    overlayGroup.add(bg);

    // Title text
    const title = scene.add.text(width / 2, height / 2 - 100 * scale, 'CALIBRATING INTERFACE...', {
      fontFamily: FONT.display,
      fontSize: `${Math.round(24 * scale)}px`,
      color: hex(getPaletteColor(COLOR.interactive)),
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1011)
      .setLetterSpacing(4);

    const maxTextWidth = width - 40;
    if (title.width > maxTextWidth) {
      title.setScale(maxTextWidth / title.width);
    }
    overlayGroup.add(title);

    // Blinking effect on calibration title
    scene.tweens.add({
      targets: title,
      alpha: 0.45,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut'
    });

    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.location.search.includes('touch=1');
    
    let mappingStr = '';
    if (isTouch) {
      mappingStr = 'ARROW BUTTONS  -  MOVE LEFT / RIGHT\nUP ARROW  -  JUMP\nCOG ICON  -  PAUSE MENU';
    } else {
      mappingStr = 'A / D  or  ← / →   -   MOVE\nW  or  ↑  or  SPACE  -   JUMP\nESCAPE / P   -   PAUSE GAME\nS  -  FLIP GRAVITY';
    }

    const mapping = scene.add.text(width / 2, height / 2 - 10 * scale, mappingStr, {
      fontFamily: FONT.mono,
      fontSize: `${Math.round(14 * scale)}px`,
      color: hex(COLOR.text),
      align: 'center',
      lineSpacing: 12
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1011);

    if (mapping.width > maxTextWidth) {
      mapping.setScale(maxTextWidth / mapping.width);
    }
    overlayGroup.add(mapping);

    const prompt = scene.add.text(width / 2, height / 2 + 110 * scale, 'CLICK SCREEN OR PRESS ANY KEY TO INITIALIZE', {
      fontFamily: FONT.body,
      fontSize: `${Math.round(12 * scale)}px`,
      color: hex(COLOR.text2),
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1011)
      .setLetterSpacing(2);

    if (prompt.width > maxTextWidth) {
      prompt.setScale(maxTextWidth / prompt.width);
    }
    overlayGroup.add(prompt);

    // Dismiss trigger
    const dismiss = () => {
      // Unregister click/key listeners
      scene.input.keyboard?.off('keydown', dismiss);
      scene.input.off('pointerdown', dismiss);

      // Save hint state
      getGame().memory.set('hint_shown', 1);

      // Fade out and clean up
      scene.tweens.add({
        targets: overlayGroup.getChildren(),
        alpha: 0,
        duration: 350,
        onComplete: () => {
          overlayGroup.destroy(true);
        }
      });
    };

    scene.input.keyboard?.once('keydown', dismiss);
    scene.input.once('pointerdown', dismiss);
  }

  private showLevelCompleteCard(levelNum: number) {
    const scene = this.scene;
    if (!scene) return;

    // 1. Hide default complete text if spawned by GameScene
    scene.children.list.forEach((child: any) => {
      if (child instanceof Phaser.GameObjects.Text) {
        if (child.text.includes('COMPLETE') || child.text.includes('HEALTH RESTORED')) {
          child.setVisible(false);
        }
      }
    });

    const { width, height } = VIEW;
    const scale = getGame().save.get().settings.textScale ?? 1;

    // FULLY OPAQUE backing veil
    const bg = scene.add.rectangle(width / 2, height / 2, width, height, 0x050508, 1.0)
      .setScrollFactor(0)
      .setDepth(1005)
      .setAlpha(0);

    // Main completion title card
    const title = scene.add.text(width / 2, height / 2 - 25, `LEVEL ${String(levelNum).padStart(3, '0')} COMPLETE`, {
      fontFamily: FONT.display,
      fontSize: `${Math.round(36 * scale)}px`,
      color: hex(getPaletteColor(COLOR.success)),
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1006)
      .setLetterSpacing(4)
      .setAlpha(0)
      .setScale(0.85);

    const maxTextWidth = width - 40;
    if (title.width > maxTextWidth) {
      title.setScale((maxTextWidth / title.width) * 0.85);
    }

    // Subtitle
    const sub = scene.add.text(width / 2, height / 2 + 30 * scale, 'SYSTEM COHERENT — HEALTH RESTORED', {
      fontFamily: FONT.body,
      fontSize: `${Math.round(15 * scale)}px`,
      color: hex(COLOR.text2),
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1006)
      .setLetterSpacing(3)
      .setAlpha(0);

    if (sub.width > maxTextWidth) {
      sub.setScale(maxTextWidth / sub.width);
    }

    // Portal success spark burst!
    const portal = (scene as any).level?.portal;
    if (portal) {
      this.playPortalExplosion(scene, portal.x, portal.y);
    }

    // Animation sequences
    scene.tweens.add({
      targets: bg,
      alpha: 1,
      duration: 250
    });

    scene.tweens.add({
      targets: title,
      alpha: 1,
      scale: title.scaleX === 0.85 ? 1 : title.scaleX, // scale up slightly or match target scale
      duration: 350,
      ease: 'Back.out'
    });

    scene.tweens.add({
      targets: sub,
      alpha: 1,
      delay: 240,
      duration: 350
    });

    // Hold, fade and destroy
    scene.time.delayedCall(1200, () => {
      scene.tweens.add({
        targets: [title, sub, bg],
        alpha: 0,
        duration: 400,
        onComplete: () => {
          title.destroy();
          sub.destroy();
          bg.destroy();
        }
      });
    });
  }

  private playPortalExplosion(scene: Phaser.Scene, x: number, y: number) {
    const sparks = scene.add.particles(x, y, 'spark-mote', {
      speed: { min: 120, max: 280 },
      scale: { start: 0.38, end: 0.05 },
      lifespan: { min: 400, max: 900 },
      gravityY: 150,
      tint: getPaletteColor(COLOR.success),
      quantity: 35,
      emitting: false,
      blendMode: Phaser.BlendModes.ADD
    });
    sparks.setDepth(5);
    sparks.explode(35);
  }

  private playVictoryParticles(scene: Phaser.Scene) {
    const { width, height } = VIEW;
    // Spawn floating golden sparks from bottom of screen continuously
    const goldSparks = scene.add.particles(0, 0, 'spark-mote', {
      x: { min: 0, max: width },
      y: { min: height, max: height + 20 },
      quantity: 2,
      frequency: 150,
      lifespan: { min: 3000, max: 6000 },
      speedY: { min: -45, max: -15 },
      speedX: { min: -10, max: 10 },
      scale: { min: 0.15, max: 0.45 },
      alpha: { start: 0.8, end: 0 },
      tint: [0xfff9c4, 0xffd54f, 0xffe082], // Golden palette
      blendMode: Phaser.BlendModes.ADD
    });
    goldSparks.setDepth(2);
    
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      goldSparks?.destroy();
    });
  }

  private showMilestoneCard(scene: Phaser.Scene, titleStr: string, subtitleStr: string) {
    const { width, height } = VIEW;
    const scale = getGame().save.get().settings.textScale ?? 1;
    
    // FULLY OPAQUE black cinematic background
    const bg = scene.add.rectangle(width / 2, height / 2, width, height, 0x050508, 1.0)
      .setScrollFactor(0)
      .setDepth(1000);

    const isPeaceful = this.special === 'peaceful';
    const titleColor = isPeaceful ? COLOR.success : COLOR.danger;

    // Title text
    const title = scene.add.text(width / 2, height / 2 - 25, titleStr, {
      fontFamily: FONT.display,
      fontSize: `${Math.round(44 * scale)}px`,
      color: hex(getPaletteColor(titleColor)),
      stroke: '#000000',
      strokeThickness: 4,
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1001)
      .setLetterSpacing(6)
      .setScale(0.85);

    const maxTextWidth = width - 40;
    if (title.width > maxTextWidth) {
      title.setScale((maxTextWidth / title.width) * 0.85);
    }

    // Subtitle text
    const sub = scene.add.text(width / 2, height / 2 + 30 * scale, subtitleStr, {
      fontFamily: FONT.body,
      fontSize: `${Math.round(13 * scale)}px`,
      color: hex(COLOR.text2),
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1001)
      .setLetterSpacing(4)
      .setAlpha(0);

    if (sub.width > maxTextWidth) {
      sub.setScale(maxTextWidth / sub.width);
    }

    // Screen kick/shake on milestone entry
    const settings = getGame().save.get().settings;
    if (!isPeaceful && settings.screenShake && !settings.reducedMotion) {
      scene.cameras.main.shake(1200, 0.003);
    }

    // Snappy entrance tween
    scene.tweens.add({
      targets: title,
      scale: title.scaleX === 0.85 ? 1 : title.scaleX,
      duration: 320,
      ease: 'Back.out',
    });

    scene.tweens.add({
      targets: sub,
      alpha: 1,
      delay: 280,
      duration: 400,
    });

    // Hold, then fade out and destroy
    scene.time.delayedCall(2200, () => {
      scene.tweens.add({
        targets: [title, sub],
        alpha: 0,
        y: '-=15',
        duration: 500,
        onComplete: () => {
          title.destroy();
          sub.destroy();
        }
      });

      scene.tweens.add({
        targets: bg,
        alpha: 0,
        duration: 750,
        onComplete: () => bg.destroy()
      });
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

    // Scroll scanlines if active (Round 5 overlay ambience)
    if (this.scanlines && this.scanlines.active) {
      const settings = getGame().save.get().settings;
      const scrollSpeed = settings.reducedMotion ? 0.08 : 0.45;
      this.scanlines.tilePositionY += scrollSpeed;
    }

    // Draw dash speed lines if active
    if (this.dashSpeedLinesTimer > 0) {
      this.dashSpeedLinesTimer -= _delta;
      if (this.neonGfx) {
        const settings = getGame().save.get().settings;
        const numLines = settings.reducedMotion ? 3 : 8;
        const player = (scene as any).player;
        const dashDir = player ? (player.facing ?? 1) : 1;

        this.neonGfx.lineStyle(1.5, 0x00d1ff, settings.reducedMotion ? 0.15 : 0.38);
        for (let k = 0; k < numLines; k++) {
          const seedY = (k * 73 + time * 0.4) % VIEW.height;
          const seedX = (k * 127 + time * 2) % VIEW.width;
          const len = 80 + Math.sin(k) * 45;

          const sx = dashDir > 0 ? seedX : VIEW.width - seedX;
          const rx = sx + cam.scrollX;
          const ry = seedY + cam.scrollY;
          this.neonGfx.beginPath();
          this.neonGfx.moveTo(rx, ry);
          this.neonGfx.lineTo(rx - len * dashDir, ry);
          this.neonGfx.strokePath();
        }
      }
    }

    // Position player glow
    const playerView = (cam as any)._follow as Phaser.GameObjects.Container | null;
    if (playerView && this.glowSprite) {
      this.glowSprite.setPosition(playerView.x, playerView.y);
      const pulse = 0.85 + 0.15 * Math.sin(time / 240);
      this.glowSprite.setScale(pulse);
    }

    // Pulse the hostile reactor overlay if active
    if (this.hostileOverlay) {
      this.hostileOverlay.setAlpha(0.02 + 0.02 * Math.sin(time / 160));
    }

    // Render neon glow on interactive assets and custom hazards
    if (this.neonGfx) {
      this.neonGfx.clear();
      const level = (scene as any).level;
      if (level) {
        const TILE = 32;
        const isPeaceful = this.special === 'peaceful';

        // Perf: only draw neon for elements inside the camera viewport (+margin).
        // Off-screen glow is invisible, so culling it keeps big levels smooth.
        const view = cam.worldView;
        const M = 80;
        const vis = (px: number, py: number) =>
          px >= view.x - M && px <= view.right + M && py >= view.y - M && py <= view.bottom + M;
        
        // Glow scale and pulsation speed escalate with difficulty
        const glowScale = isPeaceful ? 0.35 : 0.4 + (this.difficulty / 10) * 0.9;
        const pulseSpeed = isPeaceful ? 240 : Math.max(80, 200 - this.difficulty * 11);
        const pulse = 0.5 + 0.5 * Math.sin(time / pulseSpeed);

        // A. Gravity Pads
        for (const p of level.gravityPads ?? []) {
          const cx = p.x * TILE + TILE / 2;
          const cy = p.y * TILE + TILE / 2;
          if (!vis(cx, cy)) continue;
          this.neonGfx.lineStyle(1.5 * glowScale, getPaletteColor(COLOR.interactive), 0.45 + pulse * 0.35);
          this.neonGfx.strokeCircle(cx, cy, 14 + pulse * 4);
        }

        // B. Switches
        for (const s of level.switches ?? []) {
          const px = s.x * TILE;
          const py = s.y * TILE;
          if (!vis(px + TILE / 2, py)) continue;
          const on = level.channels[s.channel] === true;
          this.neonGfx.fillStyle(on ? getPaletteColor(COLOR.success) : getPaletteColor(COLOR.interactive), 0.4 + pulse * 0.3);
          this.neonGfx.fillCircle(px + TILE / 2, py + TILE - 12, 4 + pulse * 1.5);
        }

        // C. Teleporters
        for (const t of level.teleporters ?? []) {
          const w = (t.w ?? 1) * TILE;
          const h = (t.h ?? 1) * TILE;
          const cx = t.x * TILE + w / 2;
          const cy = t.y * TILE + h / 2;
          if (!vis(cx, cy)) continue;
          this.neonGfx.lineStyle(2 * glowScale, getPaletteColor(COLOR.interactive), 0.3 + pulse * 0.25);
          this.neonGfx.strokeCircle(cx, cy, Math.min(w, h) * 0.6 + pulse * 2);
        }

        // D. Hazards (Spikes & Blades)
        for (const h of level.hazards ?? []) {
          if (!h.isVisible()) continue;
          if (!vis(h.x + h.w / 2, h.y + h.h / 2)) continue;

          const isLethal = h.isLethalNow();
          // In peaceful level, render spikes/blades in calming yellow/gold
          const baseColor = isPeaceful ? 0xffe082 : (h.spec.harmless ? getPaletteColor(COLOR.accent) : getPaletteColor(COLOR.danger));
          const opacity = isLethal ? (0.4 + pulse * 0.3) * glowScale : 0.15;

          if (h.kind === 'spike') {
            this.neonGfx.fillStyle(baseColor, opacity * 0.4);
            this.neonGfx.fillRect(h.x, h.y + h.h - 4, h.w, 4);

            this.neonGfx.lineStyle(1.2 * glowScale, baseColor, opacity * 0.7);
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

            this.neonGfx.lineStyle(2 * glowScale, baseColor, opacity * 0.6);
            this.neonGfx.strokeCircle(cx, cy, r + pulse * 2);

            for (let k = 0; k < 4; k++) {
              const a = h.angle + (k * Math.PI) / 2;
              this.neonGfx.lineStyle(1.2 * glowScale, baseColor, opacity * 0.85);
              this.neonGfx.beginPath();
              this.neonGfx.moveTo(cx, cy);
              this.neonGfx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
              this.neonGfx.strokePath();
            }
          }
        }

        // E. Portal: swirling vortex with escalating additive outer glow
        const portal = level.portal;
        if (portal && vis(portal.x, portal.y)) {
          const cx = portal.x;
          const cy = portal.y;
          const portalColor = isPeaceful ? 0x00bcd4 : getPaletteColor(COLOR.success);
          
          // Faint shimmer on decoy exits if exit signature is active
          let outerGlowScale = glowScale;
          if (this.signature === 'the-exit-lies') {
            outerGlowScale *= 0.4;
          }

          this.neonGfx.lineStyle(3 * outerGlowScale, portalColor, 0.2 + pulse * 0.18);
          this.neonGfx.strokeCircle(cx, cy, 24 + pulse * 6);

          this.neonGfx.lineStyle(1.5 * glowScale, portalColor, 0.45 + pulse * 0.35);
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

        // F. Decoy Exit shimmers (signature tell for 'the-exit-lies')
        if (this.signature === 'the-exit-lies') {
          for (const fp of level.fakePortals ?? []) {
            const fcx = fp.x * TILE + TILE / 2;
            const fcy = fp.y * TILE + TILE / 2;
            if (!vis(fcx, fcy)) continue;
            const shimmer = 0.5 + 0.5 * Math.sin(time * 0.03 + fcx);
            if (Math.random() > 0.85) {
              this.neonGfx.lineStyle(1.5, 0xff00ff, shimmer * 0.4);
              this.neonGfx.strokeCircle(fcx, fcy, 16 + Math.random() * 3);
            }
          }
        }

        // G. Deceptive Spikes Warm Amber Tell Line (signature tell for 'floor-bites')
        if (this.signature === 'floor-bites') {
          for (const h of level.hazards ?? []) {
            if (h.kind === 'spike' && (h.spec.trigger || h.spec.hiddenUntilNear)) {
              if (!vis(h.x + h.w / 2, h.y + h.h / 2)) continue;
              const warmColor = 0xffa800; // Warm amber tell
              this.neonGfx.fillStyle(warmColor, 0.08 + 0.06 * Math.sin(time * 0.02 + h.x));
              this.neonGfx.fillRect(h.x, h.y + h.h - 3, h.w, 3);
            }
          }
        }
      }
    }
  }

  private playSpeakGlitch() {
    const scene = this.scene;
    if (!scene) return;

    const game = getGame();
    const settings = game.save.get().settings;
    const reduced = settings.reducedMotion;
    const shakeEnabled = settings.screenShake;

    if (reduced) {
      // Gentle, slow dark fade-in for reduced motion
      const overlay = scene.add.graphics();
      overlay.setDepth(940);
      overlay.setScrollFactor(0);
      overlay.fillStyle(0x000000, 0.15);
      overlay.fillRect(0, 0, VIEW.width, VIEW.height);
      scene.tweens.add({
        targets: overlay,
        alpha: 0,
        duration: 450,
        onComplete: () => overlay.destroy()
      });
    } else {
      // Snappy digital glitch twitch & slice
      if (shakeEnabled) {
        scene.cameras.main.shake(120, 0.003);
      }

      const overlay = scene.add.graphics();
      overlay.setDepth(940);
      overlay.setScrollFactor(0);

      // Vignette shadow
      overlay.fillStyle(0x000000, 0.25);
      overlay.fillRect(0, 0, VIEW.width, VIEW.height);

      // Neon glitch slices
      const sliceY1 = Phaser.Math.Between(40, VIEW.height - 40);
      const sliceH1 = Phaser.Math.Between(4, 14);
      overlay.fillStyle(getPaletteColor(COLOR.interactive), 0.35);
      overlay.fillRect(0, sliceY1, VIEW.width, sliceH1);

      if (Phaser.Math.Between(0, 10) > 5) {
        const sliceY2 = Phaser.Math.Between(40, VIEW.height - 40);
        const sliceH2 = Phaser.Math.Between(3, 10);
        overlay.fillStyle(getPaletteColor(COLOR.danger), 0.25);
        overlay.fillRect(0, sliceY2, VIEW.width, sliceH2);
      }

      scene.tweens.add({
        targets: overlay,
        alpha: 0,
        duration: 200,
        onComplete: () => overlay.destroy()
      });
    }
  }

  private setQuestionAmbience(active: boolean) {
    const scene = this.scene;
    if (!scene) return;

    const settings = getGame().save.get().settings;

    if (active) {
      this.createScanlinesTexture(scene);

      if (this.questionVeil) this.questionVeil.destroy();
      this.questionVeil = scene.add.rectangle(VIEW.width / 2, VIEW.height / 2, VIEW.width, VIEW.height, 0x000000, 0)
        .setDepth(942)
        .setScrollFactor(0);
      
      scene.tweens.add({
        targets: this.questionVeil,
        fillAlpha: 0.52, // Darken screen
        duration: 350
      });

      if (this.scanlines) this.scanlines.destroy();
      this.scanlines = scene.add.tileSprite(VIEW.width / 2, VIEW.height / 2, VIEW.width, VIEW.height, 'scanlines')
        .setDepth(943)
        .setScrollFactor(0)
        .setAlpha(0);
      
      const scanlineAlpha = settings.reducedMotion ? 0.45 : 0.95;
      scene.tweens.add({
        targets: this.scanlines,
        alpha: scanlineAlpha,
        duration: 350
      });
    } else {
      if (this.questionVeil) {
        const veil = this.questionVeil;
        scene.tweens.add({
          targets: veil,
          fillAlpha: 0,
          duration: 250,
          onComplete: () => veil.destroy()
        });
        this.questionVeil = null;
      }
      if (this.scanlines) {
        const sl = this.scanlines;
        scene.tweens.add({
          targets: sl,
          alpha: 0,
          duration: 250,
          onComplete: () => sl.destroy()
        });
        this.scanlines = null;
      }
    }
  }

  private createScanlinesTexture(scene: Phaser.Scene) {
    if (scene.textures.exists('scanlines')) return;
    const canvas = scene.textures.createCanvas('scanlines', 4, 4);
    if (canvas) {
      const ctx = canvas.context;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.18)'; // Subtle dark line
      ctx.fillRect(0, 0, 4, 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0)';
      ctx.fillRect(0, 1, 4, 3);
      canvas.refresh();
    }
  }

  private createGridTexture(scene: Phaser.Scene) {
    if (scene.textures.exists('bg-grid')) return;
    const canvas = scene.textures.createCanvas('bg-grid', 64, 64);
    if (canvas) {
      const ctx = canvas.context;
      ctx.strokeStyle = '#181b24';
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
      grad.addColorStop(0, 'rgba(0, 209, 255, 0.16)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      canvas.refresh();
    }
  }

  private createVignetteTexture(scene: Phaser.Scene) {
    if (scene.textures.exists('vignette')) return;
    const canvas = scene.textures.createCanvas('vignette', 512, 288); // 16:9 ratio
    if (canvas) {
      const ctx = canvas.context;
      const grad = ctx.createRadialGradient(256, 144, 100, 256, 144, 280);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.42)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.92)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 288);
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
