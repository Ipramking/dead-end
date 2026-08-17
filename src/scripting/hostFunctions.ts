// ─────────────────────────────────────────────────────────────
// HOST FUNCTIONS — the engine's API exposed to Baby scripts.
// These are the verbs the "game brain" speaks: read the player's
// memory, write it, talk to the player, hurt/heal. Every call is
// non-blocking and returns fast (never stalls the game loop).
//
// New verbs (spawn_trap, set_gravity, ask_question, transform_section…)
// get added here in later phases without changing the language.
// ─────────────────────────────────────────────────────────────

import type { Value } from '../baby/interpreter';
import type { HealthSystem } from '../systems/HealthSystem';
import type { MemorySystem } from '../systems/MemorySystem';
import type { BehaviourSystem } from '../systems/BehaviourSystem';
import type { GameplayHooks } from './GameplayHooks';
import type { StatsData } from '../core/types';
import type { EffectToken } from '../content/effects';
import { applyEffect } from '../content/effects';
import { pickQuestion } from '../content/questionPool';
import { pickLine } from '../content/dialoguePool';

export interface HostContext {
  memory: MemorySystem;
  health: HealthSystem;
  behaviour: BehaviourSystem;
  /** Where `say(...)` lines go (dialogue channel → UI + console). */
  say: (text: string) => void;
  /** Current level id, so scripts can scope memory per-level. */
  currentLevel: () => number;
  /** Whether this is the player's very first run. */
  isFirstRun: () => boolean;
  /** Whether the player returned after a long gap (spec §17, §20). */
  returnedAfterBreak: () => boolean;
  /** Persistent cross-session statistics the brain references (spec §17). */
  stats: () => StatsData;
  /** Queue a question for the UI (spec §7). Pool questions pass effects/says. */
  enqueueQuestion: (
    id: string,
    text: string,
    options: string[],
    effects?: EffectToken[],
    says?: string[],
  ) => void;
  /** The live level's consequence surface, or null when none is running. */
  gameplay: () => GameplayHooks | null;
}

/** Build the native-function table bound into the Baby runtime. */
export function buildHostFunctions(
  ctx: HostContext,
): Record<string, (...args: Value[]) => Value> {
  // Which pool questions we've already shown this session (avoid repeats).
  const askedThisSession = new Set<string>();

  return {
    // ── talking ────────────────────────────────────────────
    say: (text) => {
      ctx.say(String(text));
      return null;
    },

    // ── memory ─────────────────────────────────────────────
    recall: (key) => ctx.memory.get(String(key), 0),
    remember: (key, value) => {
      ctx.memory.set(String(key), value as number | string | boolean);
      return null;
    },
    forget: (key) => {
      ctx.memory.set(String(key), 0);
      return null;
    },

    // ── level-scoped death count helper ────────────────────
    deaths_here: () => Number(ctx.memory.get(`deaths@${ctx.currentLevel()}`, 0)),
    deaths_total: () => Number(ctx.memory.get('deaths', 0)),

    // ── cross-session memory the game references (spec §17, §20) ──
    returned_after_break: () => ctx.returnedAfterBreak(),
    play_minutes: () => Math.floor(ctx.stats().totalPlayMs / 60000),
    fastest_here: () => {
      const f = ctx.stats().fastestMs[ctx.currentLevel()];
      return f ? Math.round(f / 1000) : 0; // seconds, or 0 if never beaten
    },
    mostly_yes: () => ctx.stats().yes > ctx.stats().no + 2,
    mostly_no: () => ctx.stats().no > ctx.stats().yes + 2,

    // ── health ─────────────────────────────────────────────
    heal: (n) => {
      ctx.health.heal(Number(n ?? 1));
      return null;
    },
    hurt: (n) => {
      ctx.health.hurt(Number(n ?? 1));
      return null;
    },
    health_now: () => ctx.health.current,
    health_max: () => ctx.health.max,

    // ── run state ──────────────────────────────────────────
    is_first_run: () => ctx.isFirstRun(),
    level: () => ctx.currentLevel(),

    // ── randomness (the brain uses this to feel unpredictable) ──
    // chance(pct) → yes with pct% probability. random_int(n) → 0..n-1.
    chance: (pct) => Math.random() * 100 < Number(pct ?? 0),
    random_int: (n) => Math.floor(Math.random() * Math.max(1, Number(n ?? 1))),

    // ── behaviour profile (spec §6, §40) — "the game learns you" ──
    is_waiter: () => ctx.behaviour.isWaiter,
    is_cautious: () => ctx.behaviour.isCautious,
    is_rusher: () => ctx.behaviour.isRusher,
    is_jumpy: () => ctx.behaviour.isJumpy,
    idle_ratio: () => Math.round(ctx.behaviour.idleRatio * 100),
    jumps_per_level: () => Math.round(ctx.behaviour.jumpsPerLevel),
    avg_time: () => Math.round(ctx.behaviour.avgLevelSeconds),

    // ── questions (spec §7) ────────────────────────────────
    // ask_question(id, text, optA, optB[, optC]) — pops a question; the
    // answer comes back into the brain via the on_answer hook. (Named
    // `ask_question`, not `ask`, since `ask` is a reserved Baby keyword.)
    ask_question: (id, text, ...opts) => {
      ctx.enqueueQuestion(String(id), String(text), opts.map((o) => String(o)));
      return null;
    },

    // ask_random() — pull one of the 150+ pool questions (post-awakening).
    // Its per-choice effects/lines ride along; the engine applies them.
    ask_random: () => {
      const q = pickQuestion(ctx.currentLevel(), Math.random, askedThisSession);
      askedThisSession.add(q.id);
      ctx.enqueueQuestion(
        q.id,
        q.text,
        q.choices.map((c) => c.label),
        q.choices.map((c) => c.effect),
        q.choices.map((c) => c.say ?? ''),
      );
      return null;
    },

    // say_random() — the game just talks. Sometimes the line does something.
    say_random: () => {
      const line = pickLine(ctx.currentLevel(), Math.random);
      ctx.say(line.text);
      if (line.effect) applyEffect(line.effect, ctx.gameplay());
      return null;
    },

    // ── MASSIVE consequences (spec §11) — affect the live level ──
    full_heal: () => { ctx.gameplay()?.fullHeal(); return null; },
    grant_hearts: (n) => { ctx.gameplay()?.grantHearts(Number(n ?? 1)); return null; },
    disable_hazards: () => { ctx.gameplay()?.disableHazards(); return null; },
    reveal_path: () => { ctx.gameplay()?.revealPath(); return null; },
    skip_level: () => { ctx.gameplay()?.skipLevel(); return null; },

    damage: (n) => { ctx.gameplay()?.damage(Number(n ?? 1)); return null; },
    kill: () => { ctx.gameplay()?.kill(); return null; },
    add_hazards: () => { ctx.gameplay()?.addHazards(); return null; },
    hide_portal: () => { ctx.gameplay()?.hidePortal(); return null; },
    reverse_controls: (on) => { ctx.gameplay()?.reverseControls(on !== false); return null; },

    gravity_scale: (f) => { ctx.gameplay()?.setGravityScale(Number(f ?? 1)); return null; },
    flip_gravity: () => { ctx.gameplay()?.flipGravity(); return null; },
  };
}
