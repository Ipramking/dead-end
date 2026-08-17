// ─────────────────────────────────────────────────────────────
// GAME MANAGER  (spec §37)
// The spine. Owns the persistent systems and the Baby brain, wires the
// host-function seam, loads the script library, and exposes a single
// object the scenes talk to. One instance for the whole app.
// ─────────────────────────────────────────────────────────────

import { BabyRuntime } from '../baby/runtime';
import { bus } from './bus';
import { SaveSystem } from '../systems/SaveSystem';
import { MemorySystem } from '../systems/MemorySystem';
import { HealthSystem } from '../systems/HealthSystem';
import { BehaviourSystem } from '../systems/BehaviourSystem';
import { EventManager } from '../scripting/EventManager';
import { buildHostFunctions } from '../scripting/hostFunctions';
import { QuestionSystem } from '../systems/QuestionSystem';
import type { GameplayHooks } from '../scripting/GameplayHooks';
import { SCRIPT_LIBRARY } from '../../scripts';
import type { DeathCause } from './types';
import type Phaser from 'phaser';
import type { InputManager } from '../input/InputManager';

type SayListener = (text: string) => void;

export class GameManager {
  readonly save: SaveSystem;
  readonly memory: MemorySystem;
  readonly health: HealthSystem;
  readonly behaviour: BehaviourSystem;
  readonly baby: BabyRuntime;
  readonly events: EventManager;
  readonly questions = new QuestionSystem();

  /** The live level's consequence surface (set by the active GameScene). */
  private gameplay: GameplayHooks | null = null;

  // Seams for parallel feature work (audio/FX/touch). The active GameScene
  // publishes itself + its input here so add-on systems (DeathFx, touch
  // controls) can render into the scene and drive input without editing
  // gameplay code. Null whenever no level is running.
  activeScene: Phaser.Scene | null = null;
  activeControls: InputManager | null = null;

  private sayListeners = new Set<SayListener>();
  /** Snapshot of firstRun *at boot* — the intro/NG+ decisions read this,
   *  not the live flag (which flips the moment we start). */
  readonly wasFirstRun: boolean;
  /** How many times the game was finished before this boot (NG+ memory). */
  readonly completions: number;
  /** True if the player is returning after a long gap (spec §17, §20). */
  readonly returnedAfterBreak: boolean;

  private levelStartMs = 0;      // when the current attempt began (for fastest-time)
  private welcomedThisSession = false;

  constructor() {
    this.save = new SaveSystem();
    this.wasFirstRun = !this.save.get().firstRunDone;
    this.completions = this.save.getCompletions();

    // Session bookkeeping: a >6h gap since last play = "welcome back".
    const stats = this.save.get().stats;
    const now = Date.now();
    this.returnedAfterBreak = stats.lastPlayedAt > 0 && now - stats.lastPlayedAt > 6 * 3600_000;
    this.save.mutate((d) => { d.stats.sessions += 1; d.stats.lastPlayedAt = now; });

    this.memory = new MemorySystem(this.save);
    this.health = new HealthSystem(this.save);
    this.behaviour = new BehaviourSystem(this.save);

    // The Baby brain. `show` (debug) and dialogue both surface here.
    this.baby = new BabyRuntime((line) => console.log('%c[baby]', 'color:#7c6cff', line));
    this.events = new EventManager(this.baby);

    this.bindHostFunctions();
    this.loadScripts();
  }

  private bindHostFunctions(): void {
    const host = buildHostFunctions({
      memory: this.memory,
      health: this.health,
      behaviour: this.behaviour,
      say: (text) => this.say(text),
      currentLevel: () => this.save.get().currentLevel,
      isFirstRun: () => this.wasFirstRun,
      returnedAfterBreak: () => this.returnedAfterBreak,
      stats: () => this.save.get().stats,
      enqueueQuestion: (id, text, options, effects, says) =>
        this.questions.enqueue(id, text, options, effects, says),
      gameplay: () => this.gameplay,
    });
    this.baby.bindAll(host);
  }

  /** Compile + run every script so its hook-spells become callable. */
  private loadScripts(): void {
    for (const [name, source] of Object.entries(SCRIPT_LIBRARY)) {
      try {
        this.baby.run(name, source);
      } catch (err) {
        console.error(`[baby] failed to load script '${name}':`, err);
      }
    }
  }

  // ── dialogue channel (say → UI + console) ─────────────────
  onSay(fn: SayListener): () => void {
    this.sayListeners.add(fn);
    return () => this.sayListeners.delete(fn);
  }

  private say(text: string): void {
    console.log('%c“' + text + '”', 'color:#a6a9b4;font-style:italic');
    bus.emit('speak', { text });
    for (const fn of this.sayListeners) fn(text);
  }

  /** Public voice channel (used by pool-question answers + dialogue). */
  speak(text: string): void {
    this.say(text);
  }

  // ── convenience wiring the scenes use ─────────────────────

  /** The active GameScene registers/clears its consequence surface. */
  setGameplay(hooks: GameplayHooks | null): void {
    this.gameplay = hooks;
  }

  /** Route a chosen answer into the brain, where consequences fire.
   *  The choice is also remembered (spec §5) for future manipulation. */
  answerQuestion(id: string, choice: number): void {
    this.memory.set(`answered:${id}`, choice);
    this.events.fire('on_answer', id, choice);
  }

  /** Mark the first-run warning as seen. */
  completeFirstRun(): void {
    this.save.update({ firstRunDone: true });
  }

  /** Called by GameScene when a level begins. */
  startLevel(level: number): void {
    this.save.update({ currentLevel: level });
    this.health.enterLevel(level);
    this.memory.increment('attempts');
    this.levelStartMs = Date.now();
    // Returning after a break gets one quiet acknowledgement per session,
    // before the awareness gate — the game noticing you came back (§20).
    if (this.returnedAfterBreak && !this.welcomedThisSession) {
      this.welcomedThisSession = true;
      this.say('Welcome back.');
    }
    this.events.fire('on_level_start');
  }

  /** Record a YES/NO answer so the game can notice habits (spec §17, §20). */
  recordAnswer(optionText: string): void {
    const t = optionText.trim().toUpperCase();
    if (t === 'YES') this.save.mutate((d) => { d.stats.yes += 1; });
    else if (t === 'NO') this.save.mutate((d) => { d.stats.no += 1; });
  }

  /** Called by GameScene when the player dies. */
  registerDeath(cause: DeathCause): void {
    const level = this.save.get().currentLevel;
    this.save.mutate((d) => { d.deaths += 1; });
    this.memory.increment('deaths');
    this.memory.increment(`deaths@${level}`);
    this.memory.set('last_death_cause', cause);
    this.events.fire('on_death', cause);
  }

  /** Called by GameScene when the portal is reached. */
  completeLevel(): void {
    const level = this.save.get().currentLevel;
    // Record play time + a new personal-best for this level.
    if (this.levelStartMs > 0) {
      const elapsed = Date.now() - this.levelStartMs;
      this.save.mutate((d) => {
        d.stats.totalPlayMs += elapsed;
        const best = d.stats.fastestMs[level];
        if (!best || elapsed < best) d.stats.fastestMs[level] = elapsed;
      });
      this.levelStartMs = 0;
    }
    this.events.fire('on_level_complete');
    const next = level + 1;
    // Forward progress into a new level refills health (spec §8).
    this.save.update({ currentLevel: next, refillOnEnter: true });
  }

  /** The final twist (spec §45): record the win in the surviving meta key,
   *  then wipe all progression. New Game+ will quietly remember. */
  finishGame(): void {
    this.events.fire('on_finish');
    this.save.recordCompletion();
    this.save.wipe();
  }
}

// App-wide singleton, created once in main.ts.
let instance: GameManager | null = null;
export function getGame(): GameManager {
  if (!instance) instance = new GameManager();
  return instance;
}
