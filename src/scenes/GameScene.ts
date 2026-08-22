// ─────────────────────────────────────────────────────────────
// GAME SCENE  (spec §4, §20, §32)
// Runs one level: builds the world, steps the custom physics on a
// fixed accumulator, follows with the camera, draws the HUD, and
// resolves win/death. Death and level events route through the Baby
// brain (GameManager → EventManager → .baby hooks). This is where the
// engine ↔ Baby ↔ memory loop is visible in play.
// ─────────────────────────────────────────────────────────────

import Phaser from 'phaser';
import { COLOR, FONT, hex } from '../core/theme';
import { PHYSICS, TILE } from '../core/constants';
import { getGame } from '../core/GameManager';
import { bus } from '../core/bus';
import { debug } from '../core/debug';
import type { DeathCause } from '../core/types';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { InputManager } from '../input/InputManager';
import { Player } from '../game/Player';
import { Level } from '../game/Level';
import type { HazardSpec } from '../game/hazards';
import { LevelManager } from '../game/LevelManager';
import { planFor } from '../game/levelPlan';
import { Hud } from '../ui/Hud';
import { Toast } from '../ui/Toast';
import { DeathOverlay } from '../ui/DeathOverlay';
import { PauseOverlay } from '../ui/PauseOverlay';
import { QuestionOverlay } from '../ui/QuestionOverlay';
import type { GameplayHooks } from '../scripting/GameplayHooks';
import type { PendingQuestion } from '../systems/QuestionSystem';
import { applyEffect } from '../content/effects';

export class GameScene extends Phaser.Scene implements GameplayHooks {
  private levels = new LevelManager();
  private level!: Level;
  private world!: PhysicsWorld;
  private player!: Player;
  private controls!: InputManager;
  private hud!: Hud;
  private toast!: Toast;
  private deathOverlay!: DeathOverlay;
  private pauseOverlay!: PauseOverlay;
  private questionOverlay!: QuestionOverlay;

  private fpsText?: Phaser.GameObjects.Text;
  private paused = false;
  private dying = false;
  private completing = false;
  private questioning = false;
  private capturingDeathSay = false;
  private pendingSay: string | null = null;
  private baseGravityY = PHYSICS.gravity;
  private unsub: () => void = () => {};

  // Trigger bookkeeping.
  private idleTime = 0;
  private idleAsked = false;
  private gravityCooldown = 0;
  private teleCooldown = 0;
  private platesFired = new Set<number>();
  private fakesTouched = new Set<number>();
  private cpActivated = new Set<number>();
  private fakeCpTouched = new Set<number>();
  private fakeDeathDone = false; // the one-shot "the game pretends to kill you" beat

  // Ghost of your PREVIOUS attempt — replayed FAST + faint on retry, so only a
  // player paying close attention catches where their last run went and died.
  private recording: Array<{ x: number; y: number }> = [];
  private ghostPath: Array<{ x: number; y: number }> | null = null;
  private ghost?: Phaser.GameObjects.Arc;
  private ghostIdx = 0;
  private ghostStride = 5;
  private habitCalled = false; // the game weaponizes your playstyle, once per level

  // Reversed-controls consequence state (temporary + telegraphed).
  private reverseIndicator?: Phaser.GameObjects.Text;
  private reverseTimer?: Phaser.Time.TimerEvent;

  constructor() {
    super('Game');
  }

  create(): void {
    // Phaser REUSES the scene instance on restart/re-entry, so class-field
    // flags survive from the previous level. Reset them or the next level can
    // boot into a stuck state (found by Antigravity — real bug).
    this.paused = false;
    this.dying = false;
    this.completing = false;
    this.questioning = false;
    this.capturingDeathSay = false;
    this.pendingSay = null;
    this.idleTime = 0;
    this.idleAsked = false;
    this.gravityCooldown = 0;
    this.teleCooldown = 0;
    this.platesFired.clear();
    this.fakesTouched.clear();
    this.cpActivated.clear();
    this.fakeCpTouched.clear();
    this.fakeDeathDone = false;
    // A fresh level = no ghost yet; the recording starts clean.
    this.recording = [];
    this.ghostPath = null;
    this.ghost?.destroy();
    this.ghost = undefined;
    this.habitCalled = false;
    this.reverseIndicator = undefined;
    this.reverseTimer = undefined;

    const game = getGame();
    const levelNum = game.save.get().currentLevel;

    this.level = this.levels.build(levelNum);
    this.world = new PhysicsWorld(this.level);
    this.world.dynamics = this.level.dynamics; // moving/deceptive platforms
    this.controls = new InputManager();

    this.drawSky();
    this.level.build(this);
    this.spawnParticles();

    this.player = new Player(this, this.world, this.controls, this.level.spawn.x, this.level.spawn.y);
    this.player.setDashEnabled(levelNum >= 60); // the dash is unlocked partway through

    // Camera: follow the player within the level bounds.
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.level.pixelWidth, Math.max(this.level.pixelHeight, this.scale.height));
    cam.startFollow(this.player.view, true, 0.12, 0.12);
    cam.setDeadzone(160, 120);
    cam.fadeIn(360, 9, 10, 15);

    this.hud = new Hud(this, game.health, levelNum);
    // FPS readout — dev builds, or add ?fps=1 to the URL. Never ships otherwise.
    if (import.meta.env.DEV || location.search.includes('fps')) {
      this.fpsText = this.add.text(6, this.scale.height - 18, '', {
        fontFamily: FONT.mono, fontSize: '12px', color: hex(COLOR.success),
      }).setScrollFactor(0).setDepth(2000);
    }
    this.toast = new Toast(this);
    this.deathOverlay = new DeathOverlay(this);
    this.pauseOverlay = new PauseOverlay(this);
    this.questionOverlay = new QuestionOverlay(this);

    // Route the game's voice: death lines are captured for the overlay,
    // everything else drifts in as a toast.
    this.unsub = game.onSay((text) => {
      if (this.capturingDeathSay) this.pendingSay = text;
      else this.toast.show(text);
    });

    // Expose the live consequence surface to the Baby brain, and publish
    // the scene + input as seams for add-on systems (audio/FX/touch).
    game.setGameplay(this);
    game.activeScene = this;
    game.activeControls = this.controls;

    // Begin the level (refills health, bumps attempts, fires on_level_start).
    game.startLevel(levelNum);
    bus.emit('level:start', {
      level: levelNum,
      world: this.level.data.world,
      difficulty: planFor(levelNum).difficulty, // 1..10, for escalating atmosphere
      special: planFor(levelNum).special ?? '',
      signature: this.level.data.signature ?? '', // the level's memorable beat (§38)
    });

    // Question triggers: a beat after the level settles, and once more at a
    // random moment mid-level. The Baby brain decides whether to actually ask.
    this.time.delayedCall(1300, () => this.tryAsk('start'));
    this.time.delayedCall(Phaser.Math.Between(4500, 8500), () => this.tryAsk('explore'));

    // Deep in, the game weaponizes how YOU play — and says so.
    this.time.delayedCall(1500, () => this.maybeHabitCallout(levelNum));

    // The dash unlock: the game hands you a new toy, exactly once.
    if (levelNum >= 60 && Number(game.memory.get('dash_shown', 0)) === 0) {
      game.memory.set('dash_shown', 1);
      this.time.delayedCall(900, () => game.speak('A gift. Shift to dash.'));
    }

    // The game mutters to itself periodically once it's awake (Baby decides
    // whether to actually speak, and a line may quietly do something).
    this.time.addEvent({
      delay: Phaser.Math.Between(14000, 22000),
      loop: true,
      callback: () => {
        if (!this.paused && !this.dying && !this.completing && !this.questioning) {
          getGame().events.fire('maybe_speak');
        }
      },
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
  }

  /** Ask the brain whether to interrupt with a question; show it if so. */
  private tryAsk(context: string): void {
    if (this.questioning || this.dying || this.completing || this.paused) return;
    const game = getGame();
    game.events.fire('maybe_ask', context);
    const q = game.questions.consume();
    if (q) this.openQuestion(q);
  }

  private openQuestion(q: PendingQuestion): void {
    this.questioning = true;
    if (getGame().save.get().settings.screenShake) this.cameras.main.shake(120, 0.004);
    bus.emit('question:open', { id: q.id });
    this.questionOverlay.show(q, (choice) => {
      bus.emit('question:answer', { id: q.id, choice });
      getGame().recordAnswer(q.options[choice] ?? ''); // notice YES/NO habits (§17)
      if (q.effects && q.effects.length) {
        // Pool question — the engine applies the effect + speaks the line.
        applyEffect(q.effects[choice] ?? 'none', this);
        const line = q.says?.[choice];
        if (line) getGame().speak(line);
        getGame().memory.set(`answered:${q.id}`, choice);
      } else {
        // Scripted question — the Baby brain handles it.
        getGame().answerQuestion(q.id, choice);
      }
      this.questioning = false;
    });
  }

  override update(time: number, delta: number): void {
    if (this.fpsText) this.fpsText.setText(`${Math.round(this.game.loop.actualFps)} fps`);
    this.controls.update();
    this.level.update(time);
    this.player.syncView(delta);
    this.tickGhost(); // fleeting replay of your last attempt (plays regardless of state)

    // Pause toggle.
    if (this.controls.consumePausePress() && !this.dying && !this.completing && !this.questioning) {
      this.togglePause();
    }
    this.gravityCooldown = Math.max(0, this.gravityCooldown - delta / 1000);
    this.teleCooldown = Math.max(0, this.teleCooldown - delta / 1000);
    if (this.paused || this.dying || this.completing || this.questioning) return;

    // Fixed-step physics — advance platforms first so the player rides them.
    this.world.run(delta / 1000, (dt) => {
      this.level.updateDynamics(dt);
      this.level.updateHazards(dt, this.player.body);
      this.player.fixedUpdate(dt);
      // Learn how they play: moving vs standing still (spec §40).
      getGame().behaviour.sample(dt, Math.abs(this.player.body.vel.x) > 6);
    });

    // Record this attempt's path so the next attempt can replay it as a ghost.
    this.recording.push({ x: this.player.x, y: this.player.y });

    // Environmental triggers (checked before hazards so a pad can save you).
    this.checkGravityPads();
    this.checkPlates();
    this.checkIdle(delta / 1000);
    if (this.level.handleSwitches(this.player.body)) bus.emit('switch');
    this.checkTeleporters();

    // Resolve outcomes after the step.
    const hazard = this.level.hazardHit(this.player.body);
    if (hazard) {
      this.die(hazard);
      return;
    }
    // A skittish exit darts away as you close in — until it runs out of moves.
    if (this.level.fleePortal(this.player.body)) {
      getGame().speak('Almost.');
      bus.emit('portal', { level: getGame().save.get().currentLevel });
      if (getGame().save.get().settings.screenShake) this.cameras.main.shake(140, 0.005);
    }
    if (this.level.reachedPortal(this.player.body)) {
      this.complete();
      return;
    }

    // Decoy exits: early on they just mutter. Deep in (level ≥ 90) a decoy
    // PUNISHES — touching it flings you back to the level's start (no heart
    // lost; a pure setback, so it stays fair). The exit lies AND bites.
    const fake = this.level.fakePortalAt(this.player.body);
    if (fake >= 0 && !this.fakesTouched.has(fake)) {
      this.fakesTouched.add(fake);
      if (getGame().save.get().currentLevel >= 90) {
        const cp = this.level.respawnPoint();
        this.player.respawn(cp.x, cp.y);
        this.resetGravity();
        this.cameras.main.flash(220, 124, 40, 40);
        getGame().speak('Wrong one. Back you go.');
      } else {
        getGame().speak('Not that one.');
        if (getGame().save.get().settings.screenShake) this.cameras.main.shake(120, 0.005);
      }
    }

    // Checkpoints: real ones move your respawn; decoys just lie.
    const cp = this.level.checkpointAt(this.player.body);
    if (cp >= 0 && !this.cpActivated.has(cp)) {
      this.cpActivated.add(cp);
      this.level.activateCheckpoint(cp);
      this.cameras.main.flash(160, 0, 230, 118);
    }
    const fcp = this.level.fakeCheckpointAt(this.player.body);
    if (fcp >= 0 && !this.fakeCpTouched.has(fcp)) {
      this.fakeCpTouched.add(fcp);
      getGame().speak("That won't save you.");
    }

    // Fake death (§22): the screen blacks out with a death sting… then you're
    // fine and play continues. Pure theatre — no damage, fires once.
    if (!this.fakeDeathDone && this.level.fakeDeathAt(this.player.body)) {
      this.fakeDeathDone = true;
      bus.emit('death:fake', { x: this.player.x, y: this.player.y });
      const cam = this.cameras.main;
      cam.fadeOut(150, 0, 0, 0);
      this.time.delayedCall(260, () => cam.fadeIn(240, 0, 0, 0));
    }
  }

  // ── environmental question / gravity triggers ─────────────
  private checkGravityPads(): void {
    if (this.gravityCooldown > 0) return;
    if (this.level.gravityPadHit(this.player.body)) {
      this.gravityCooldown = 0.55; // debounce so we don't flip every frame
      this.flipGravity();
      bus.emit('gravity:flip');
      this.cameras.main.flash(200, 124, 108, 255);
      if (getGame().save.get().settings.screenShake) this.cameras.main.shake(140, 0.006);
    }
  }

  private checkPlates(): void {
    if (this.questioning) return;
    const pid = this.level.plateHit(this.player.body);
    if (pid >= 0 && !this.platesFired.has(pid)) {
      this.platesFired.add(pid);
      getGame().memory.set('trigger_id', pid);
      this.tryAsk('plate');
    }
  }

  private checkIdle(dt: number): void {
    // Standing still on the ground long enough gets the game's attention.
    const still = Math.abs(this.player.body.vel.x) < 6 && this.player.body.onGround;
    this.idleTime = still ? this.idleTime + dt : 0;
    if (this.idleTime > 6 && !this.idleAsked && !this.questioning) {
      this.idleAsked = true;
      this.tryAsk('idle');
    }
  }

  private checkTeleporters(): void {
    if (this.teleCooldown > 0) return;
    const t = this.level.teleporterAt(this.player.body);
    if (!t) return;
    this.teleCooldown = 0.7; // avoid instant bounce-back
    this.player.body.setCenter(t.toX * TILE + TILE / 2, t.toY * TILE + TILE / 2);
    this.player.body.vel.x = 0;
    this.player.body.vel.y = 0;
    this.cameras.main.flash(200, 53, 224, 224);
    bus.emit('teleport');
  }

  // ── death ─────────────────────────────────────────────────
  // Losing a heart sends you back to the START of the level with your
  // remaining hearts. Run OUT of hearts and you're bounced back to the
  // last checkpoint level (1, 10, 20, …), where health refills.
  private die(cause: DeathCause): void {
    if (this.dying) return;
    if (debug.invincible) return; // dev overlay: walk through everything
    this.dying = true;
    const game = getGame();

    // Feedback: kick the camera, fade the character out.
    if (game.save.get().settings.screenShake) this.cameras.main.shake(180, 0.012);
    this.player.dead = true;
    bus.emit('death', { cause, x: this.player.x, y: this.player.y });
    this.tweens.add({ targets: this.player.view, alpha: 0, scaleX: 0.2, scaleY: 0.2, duration: 260 });

    // The run that just failed becomes the ghost the next attempt must watch for.
    if (this.recording.length > 5) this.ghostPath = this.recording.slice();

    // Spend a heart. `outOfHearts` when that was the last one.
    const outOfHearts = game.health.hurt(1);

    // Let the brain react (may say a line we capture for the overlay).
    this.capturingDeathSay = true;
    this.pendingSay = null;
    game.registerDeath(cause);
    if (outOfHearts) game.events.fire('on_out_of_hearts');
    this.capturingDeathSay = false;

    const checkpoint = this.levels.checkpointFor(game.save.get().currentLevel);
    const attemptsHere = Number(game.memory.get(`deaths@${game.save.get().currentLevel}`, 0));
    this.time.delayedCall(460, () => {
      this.deathOverlay.show({
        cause,
        deaths: game.save.get().deaths,
        attempts: attemptsHere,
        sayLine: this.pendingSay ?? undefined,
        outOfHearts,
        checkpointLevel: checkpoint,
        onRetry: () => (outOfHearts ? this.bounceToCheckpoint(checkpoint) : this.respawn()),
        onQuit: () => this.toMenu(),
      });
    });
  }

  /** Lost a heart: back to the level's beginning, hearts intact. */
  /** Return gravity to normal — so you never respawn or restart upside-down
   *  after dying in a flipped (gravity-pad) section. */
  private resetGravity(): void {
    this.world.gravity.y = this.baseGravityY;
    this.gravityCooldown = 0;
  }

  private respawn(): void {
    const cp = this.level.respawnPoint();
    this.player.respawn(cp.x, cp.y);
    this.resetGravity();
    this.cameras.main.flash(160, 9, 10, 15);
    this.dying = false;
    this.idleTime = 0;
    this.recording = [];   // start recording the new attempt fresh
    this.startGhost();     // …and release the ghost of the last one
    // Dying wipes the slate: controls (and any reversal) return to normal.
    this.reverseControls(false);
    // After respawning, the game may interrupt about how much you've died.
    this.time.delayedCall(700, () => this.tryAsk('death'));
  }

  /** Spawn the previous attempt's ghost — a faint cyan shadow that zips through the
   *  whole run at normal speed, drawing a trail showing exactly where you went. */
  private startGhost(): void {
    this.ghost?.destroy();
    this.ghost = undefined;
    const path = this.ghostPath;
    if (!path || path.length < 6) return;
    if (getGame().save.get().settings.reducedMotion) return;
    this.ghostIdx = 0;
    this.ghostStride = 1; // Play at normal real-time speed
    this.ghost = this.add.circle(path[0].x, path[0].y, 8, 0x00d1ff, 0.35).setDepth(2);
  }

  /** Advance the ghost at normal speed; draw a fading trail particle. */
  private tickGhost(): void {
    const g = this.ghost;
    const path = this.ghostPath;
    if (!g || !path) return;
    this.ghostIdx += this.ghostStride;
    if (this.ghostIdx >= path.length) { g.destroy(); this.ghost = undefined; return; }
    const p = path[this.ghostIdx];
    g.setPosition(p.x, p.y);
    g.setAlpha(0.35 * (1 - this.ghostIdx / path.length));

    // Spawn a fading trail circle
    const trail = this.add.circle(p.x, p.y, 6, 0x00d1ff, 0.18).setDepth(2);
    this.tweens.add({
      targets: trail,
      alpha: 0,
      scale: 0.5,
      duration: 350,
      onComplete: () => trail.destroy()
    });
  }

  /** The "it remembers you" promise as GAMEPLAY: deep in, the game reads your
   *  established playstyle, drops a trap that punishes exactly that habit, and
   *  tells you it's doing it. Sparse + deterministic; the trap is always fair
   *  (stop the habit and it never fires). */
  private maybeHabitCallout(levelNum: number): void {
    if (this.habitCalled || levelNum < 90 || levelNum % 15 !== 0) return;
    const tile = this.floorTileAhead();
    if (!tile) return;
    const b = getGame().behaviour;
    let spec: HazardSpec | null = null;
    let line = '';
    if (b.isRusher) { spec = { kind: 'spike', x: tile.x, y: tile.y, trigger: 'speed' }; line = 'You always rush. Not here.'; }
    else if (b.isWaiter) { spec = { kind: 'zone', x: tile.x, y: tile.y, w: 2, h: 1, trigger: 'idle', triggerIdle: 1.0 }; line = 'Still waiting. I noticed.'; }
    else if (b.isJumpy) { spec = { kind: 'spike', x: tile.x, y: tile.y, trigger: 'jump' }; line = 'You jump at everything.'; }
    if (!spec) return;
    this.habitCalled = true;
    this.level.addHazards([spec], this);
    getGame().speak(line);
    this.cameras.main.flash(120, 124, 108, 255);
  }

  /** A floored, walkable tile a little ahead of spawn to hang a habit-trap on. */
  private floorTileAhead(): { x: number; y: number } | null {
    const grid = this.level.data.grid;
    const sx = Math.round(this.level.spawn.x / TILE);
    const sy = Math.round(this.level.spawn.y / TILE);
    for (let x = sx + 5; x < Math.min((grid[0]?.length ?? 0) - 1, sx + 20); x++) {
      if (grid[sy]?.[x] === '.' && grid[sy + 1]?.[x] === '#') return { x, y: sy };
    }
    return null;
  }

  /** Out of hearts: fall back to the last checkpoint level and refill. */
  private bounceToCheckpoint(checkpoint: number): void {
    // Out of hearts → checkpoint refills you (spec §8).
    getGame().save.update({ currentLevel: checkpoint, refillOnEnter: true });
    this.cameras.main.fadeOut(280, 9, 10, 15);
    this.time.delayedCall(300, () => this.scene.restart()); // create() refills via startLevel
  }

  // ── completion ────────────────────────────────────────────
  private complete(): void {
    if (this.completing) return;
    this.completing = true;
    const game = getGame();
    const levelNum = game.save.get().currentLevel;

    bus.emit('portal', { level: levelNum });

    // Final level → the genuine ending (no more trolling), not another level.
    if (this.levels.isLast(levelNum)) {
      game.events.fire('on_level_complete');
      bus.emit('level:complete', { level: levelNum });
      this.cameras.main.fadeOut(1000, 9, 10, 15);
      this.time.delayedCall(1050, () => this.scene.start('Victory'));
      return;
    }

    game.completeLevel(); // fires on_level_complete, advances currentLevel
    bus.emit('level:complete', { level: levelNum });

    const { width, height } = this.scale;
    const title = this.add
      .text(width / 2, height / 2 - 20, `LEVEL ${String(levelNum).padStart(3, '0')} COMPLETE`, {
        fontFamily: FONT.display,
        fontSize: '40px',
        color: hex(COLOR.success),
      })
      .setOrigin(0.5).setScrollFactor(0).setDepth(1001).setLetterSpacing(3).setAlpha(0);
    const sub = this.add
      .text(width / 2, height / 2 + 34, 'HEALTH RESTORED', {
        fontFamily: FONT.body, fontSize: '18px', color: hex(COLOR.text2),
      })
      .setOrigin(0.5).setScrollFactor(0).setDepth(1001).setAlpha(0).setLetterSpacing(4);

    this.tweens.add({ targets: title, alpha: 1, y: height / 2 - 30, duration: 400, ease: 'Back.out' });
    this.tweens.add({ targets: sub, alpha: 1, delay: 260, duration: 400 });

    this.cameras.main.fade(900, 9, 10, 15, false, (_c: unknown, p: number) => {
      if (p >= 1) this.scene.restart(); // next level (clamped in P1 → loops L1)
    });
    // Ensure restart even if fade callback shape differs across versions.
    this.time.delayedCall(1400, () => this.scene.restart());
  }

  // ── pause ─────────────────────────────────────────────────
  private togglePause(): void {
    if (this.pauseOverlay.isOpen) {
      this.paused = false;
      this.pauseOverlay.hide();
      return;
    }
    this.paused = true;
    this.pauseOverlay.show({
      onResume: () => { this.paused = false; },
      onRestart: () => { this.paused = false; const c = this.level.respawnPoint(); this.player.respawn(c.x, c.y); this.resetGravity(); },
      onQuit: () => { this.paused = false; this.toMenu(); },
    });
  }

  private toMenu(): void {
    this.cameras.main.fadeOut(280, 9, 10, 15);
    this.time.delayedCall(300, () => this.scene.start('Menu'));
  }

  // ── environment visuals ───────────────────────────────────
  private drawSky(): void {
    const g = this.add.graphics().setScrollFactor(0).setDepth(0);
    g.fillGradientStyle(
      this.level.biome.skyTop, this.level.biome.skyTop,
      this.level.biome.skyBottom, this.level.biome.skyBottom, 1,
    );
    g.fillRect(0, 0, this.scale.width, this.scale.height);
  }

  private spawnParticles(): void {
    // Subtle drifting motes so the world feels alive even when idle (§22).
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffffff, 1).fillCircle(4, 4, 3);
    g.generateTexture('mote', 8, 8);
    g.destroy();

    this.add.particles(0, 0, 'mote', {
      x: { min: 0, max: this.level.pixelWidth },
      y: { min: 0, max: this.level.pixelHeight },
      quantity: 1,
      frequency: 260,
      lifespan: 6000,
      speedY: { min: -12, max: -3 },
      speedX: { min: -6, max: 6 },
      scale: { min: 0.15, max: 0.5 },
      alpha: { start: 0.55, end: 0 }, // fade out over the mote's life
      tint: this.level.biome.particle,
    }).setDepth(1);
  }

  private cleanup(): void {
    this.unsub();
    const g = getGame();
    g.setGameplay(null);
    if (g.activeScene === this) g.activeScene = null;
    g.activeControls = null;
    this.hud?.destroy();
    this.toast?.destroy();
    this.ghost?.destroy();
    this.ghost = undefined;
    this.reverseIndicator?.destroy();
    this.reverseIndicator = undefined;
    this.reverseTimer?.remove();
    this.reverseTimer = undefined;
  }

  // ── GameplayHooks: MASSIVE question consequences (spec §11) ──
  fullHeal(): void {
    getGame().health.refill();
    this.cameras.main.flash(220, 60, 200, 120);
  }

  grantHearts(n: number): void {
    getGame().health.grant(n);
    this.cameras.main.flash(220, 60, 200, 120);
  }

  disableHazards(): void {
    this.level.clearHazards();
    this.cameras.main.flash(180, 80, 180, 255);
  }

  revealPath(): void {
    // A bright beacon at the portal + a guiding pulse — mercy, for once.
    const p = this.level.portalPos;
    const beam = this.add
      .rectangle(p.x, p.y - TILE * 5, 6, TILE * 10, COLOR.success, 0.5)
      .setDepth(5);
    this.tweens.add({ targets: beam, alpha: 0, duration: 2600, ease: 'Sine.out' });
    this.level.setPortalVisible(true);
  }

  skipLevel(): void {
    if (!this.completing) this.complete();
  }

  damage(n: number): void {
    if (getGame().health.hurt(n)) this.die('unknown');
  }

  kill(): void {
    this.die('unknown');
  }

  addHazards(): void {
    // Drop fresh teeth a few tiles AHEAD of the player (avoidable — jump them),
    // so it's fair in any composed level, not fixed to one layout.
    const px = Math.floor(this.player.body.centerX / TILE);
    const py = Math.floor(this.player.body.centerY / TILE);
    const f = this.player.facing;
    this.level.addHazards([
      { kind: 'spike', x: px + f * 3, y: py, w: 1, h: 1, killInset: 5 },
      { kind: 'spike', x: px + f * 4, y: py, w: 1, h: 1, killInset: 5 },
    ], this);
    if (getGame().save.get().settings.screenShake) this.cameras.main.shake(220, 0.01);
  }

  hidePortal(): void {
    this.level.setPortalVisible(false);
  }

  reverseControls(on: boolean): void {
    this.controls.setReversed(on);
    this.reverseTimer?.remove();
    this.reverseTimer = undefined;

    if (on) {
      // Telegraph it clearly so it reads as the game's doing, not a bug.
      if (!this.reverseIndicator) {
        this.reverseIndicator = this.add
          .text(this.scale.width / 2, 40, '⇄  CONTROLS REVERSED', {
            fontFamily: FONT.body, fontSize: '16px', color: hex(COLOR.danger),
          })
          .setOrigin(0.5, 0)
          .setScrollFactor(0)
          .setDepth(920);
      }
      this.reverseIndicator.setVisible(true).setAlpha(1);
      this.tweens.add({ targets: this.reverseIndicator, alpha: 0.4, duration: 500, yoyo: true, repeat: -1 });
      // It wears off on its own after a few seconds.
      this.reverseTimer = this.time.delayedCall(9000, () => this.reverseControls(false));
    } else if (this.reverseIndicator) {
      this.tweens.killTweensOf(this.reverseIndicator);
      this.reverseIndicator.setVisible(false);
    }
  }

  setGravityScale(factor: number): void {
    this.world.gravity.y = this.baseGravityY * factor;
  }

  flipGravity(): void {
    this.world.gravity.y *= -1;
  }
}
