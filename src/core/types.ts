// ─────────────────────────────────────────────────────────────
// SHARED TYPES — the data shapes that flow between systems.
// Levels are data (spec §39); the save is a versioned document (§3).
// ─────────────────────────────────────────────────────────────

import type { DynamicSpec, SwitchSpec, TeleporterSpec } from '../game/dynamics';
import type { HazardSpec } from '../game/hazards';

/** Values Baby scripts and the save file can hold. Kept primitive & JSON-safe. */
export type MemoryValue = number | string | boolean;

/** A single solid/hazard/portal cell layout is expressed as an ASCII grid.
 *  Legend:
 *    '.' empty      '#' solid      '^' spike (hazard, points up)
 *    'P' player spawn/checkpoint    'E' exit portal
 *    'T' pressure plate (can trigger a question)
 *    'G' gravity pad (flips gravity when stepped on)
 *  Rows are TILE-sized; short rows are padded with empty space.
 */
export interface LevelData {
  id: number;
  /** Human name, shown nowhere in-game by default but useful for tooling. */
  name: string;
  /** Biome / world index (1 = Quiet Garden). Drives environment palette. */
  world: number;
  /** The level's guaranteed "memorable moment" — a seed-deterministic signature
   *  beat the director forces so every level has one (design §11, §38). Used by
   *  tooling/tests; may drive dialogue. Undefined for the peaceful finale. */
  signature?: string;
  /** ASCII rows describing the tile grid. */
  grid: string[];
  /** Moving / deceptive / crumbling platforms layered over the grid (§6–7). */
  dynamics?: DynamicSpec[];
  /** Switches that toggle door channels (§6). */
  switches?: SwitchSpec[];
  /** Teleporter pads (§6). */
  teleporters?: TeleporterSpec[];
  /** Deceptive hazards beyond the '^' grid char (§3, §5). */
  hazards?: HazardSpec[];
  /** Decoy portals that look like the exit but aren't (§7). Tile coords. */
  fakePortals?: Array<{ x: number; y: number }>;
  /** A "skittish" exit: when the player gets close the real portal FLEES to the
   *  next position here (all must be reachable path tiles); after the last it
   *  settles and is catchable. Undefined = a normal fixed portal (§7). */
  portalMoves?: Array<{ x: number; y: number }>;
  /** A tile that FAKES a death once — dark screen + death sting, then you're
   *  fine and play continues (design §22). Purely theatrical: never damages. */
  fakeDeath?: { x: number; y: number };
  /** Mid-level checkpoints — touching one moves your respawn point (§4). */
  checkpoints?: Array<{ x: number; y: number }>;
  /** Decoy checkpoints that look real but never save you (§7). */
  fakeCheckpoints?: Array<{ x: number; y: number }>;
}

/** The persistent save document (spec §3, §23). Versioned for migration. */
export interface SaveData {
  version: number;
  firstRunDone: boolean;
  /** 1-based current level index the player is on / resumes into. */
  currentLevel: number;
  /** Current + max health (spec §8). */
  health: number;
  maxHealth: number;
  /** true → the next level entry refills health to max (set on forward
   *  progress or a checkpoint bounce). false → a plain reload/re-entry
   *  keeps the hearts you had, so refreshing can't heal you (spec §8). */
  refillOnEnter: boolean;
  deaths: number;
  attempts: number;
  /** Free-form key/value memory the Baby brain reads & writes (spec §5, §37). */
  memory: Record<string, MemoryValue>;
  /** Lightweight play-style profile the brain reads (spec §6, §40). */
  behaviour: BehaviourData;
  /** Cross-session statistics the brain references (spec §17). */
  stats: StatsData;
  settings: GameSettings;
}

/** Persistent play statistics the game remembers about YOU (spec §17). */
export interface StatsData {
  /** Total time actually spent in levels, across all sessions (ms). */
  totalPlayMs: number;
  /** How many times the game has been launched. */
  sessions: number;
  /** Epoch ms of the last time the game was played (for "welcome back"). */
  lastPlayedAt: number;
  /** Best completion time per level number (ms). */
  fastestMs: Record<number, number>;
  /** Running tallies of YES/NO answers — the game notices your habits. */
  yes: number;
  no: number;
}

/** Raw counters the BehaviourSystem accumulates; derived metrics live there. */
export interface BehaviourData {
  jumps: number;
  idleMs: number;
  moveMs: number;
  levelsCompleted: number;
  totalLevelMs: number;
}

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  dialogueVolume: number; // the game's voice channel (spec §30)
  screenShake: boolean;
  reducedMotion: boolean;
  haptics: boolean;
  // Accessibility (wired by the Settings screen / Antigravity).
  colorblind: 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia';
  textScale: number; // 1 = default UI text size
}

/** How the player last died — drives death message + per-cause animation,
 *  particles, camera and sound (design §21). The FX layer keys off this. */
export type DeathCause =
  | 'spike'      // impaled
  | 'blade'      // sliced by a spinner
  | 'crush'      // crushed by a slamming block / wall
  | 'laser'      // burned by a beam
  | 'projectile' // hit by a turret shot
  | 'zone'       // killed by an invisible danger zone
  | 'void'       // fell off the bottom of the world
  | 'trapdoor'   // the floor dropped out and you fell
  | 'gravity'    // flung off the top when gravity was inverted
  | 'teleport'   // a teleport dropped you somewhere fatal
  | 'unknown';   // a scripted consequence (question / dialogue)
