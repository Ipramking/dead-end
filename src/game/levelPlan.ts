// ─────────────────────────────────────────────────────────────
// LEVEL PLAN  (the 250-level progression as DATA, not 250 scenes)
// planFor(n) turns a level number into the parameters the composer uses:
// how big, how long, how many traps, which mechanics are unlocked, how
// non-linear, and whether it's a special beat. This encodes the design's
// phase structure and difficulty curve so the whole campaign is tuned in
// one readable place.
//
// Phases:
//   1–29   teach movement + the visual language (no questions yet)
//   30     first contact — the game starts talking (awareness gate)
//   30–60  deceptive interactions + choice consequences
//   61–100 the game learns your habits
//   101–150 layered deception, multi-directional structures
//   151–200 extreme combinations, aggressive interaction
//   201–240 player-specific trolling + final gauntlet
//   241–249 the end approaches
//   250    the conclusion (peaceful → victory → the reset)
// ─────────────────────────────────────────────────────────────

export interface LevelMechanics {
  fakes: boolean;      // fake (harmless) spikes — deception, from the teaching phase
  safeLand: boolean;   // safe-to-land spikes
  hidden: boolean;     // spikes that appear late
  delayed: boolean;    // spikes that arm after you pass (backtrack traps)
  movers: boolean;     // moving platforms ferrying gaps
  blades: boolean;     // rotating blades
  invisible: boolean;  // invisible (ghost) bridges over gaps
  oneway: boolean;     // one-way platforms (jump up through, land on top)
  shafts: boolean;     // vertical switchback shafts — climb up / drop down
  gravityZones: boolean; // flip-gravity chambers: floor blocked, walk the ceiling
  falling: boolean;    // platforms that drop away shortly after you stand
  trapdoor: boolean;   // a floor tile that LOOKS solid but drops out underfoot
  lasers: boolean;     // toggling laser beams (timing)
  projectiles: boolean;// turrets that fire timed projectiles
  crushers: boolean;   // slamming crusher blocks
  walls: boolean;      // crushing WALLS that sweep sideways across the path
  treacherousFloor: boolean; // safe-looking floor that turns deadly if you loiter
  triggered: boolean;  // traps that spring from what you DO (dawdle / sprint)
  combos: boolean;     // deliberately coordinated trap PAIRS (timing set-pieces)
  fakePortal: boolean; // a decoy exit somewhere on the path
  movingDoor: boolean; // a skittish exit that flees when approached
  checkpoints: boolean;// mid-level respawn flags
  fakeCheckpoint: boolean; // a decoy checkpoint
}

export interface LevelPlan {
  level: number;
  cols: number;        // grid width  (tiles) — bigger = longer / more screens
  rows: number;        // grid height (tiles)
  pathLength: number;  // how many path segments to lay (traversal length)
  trapTarget: number;  // desired number of hazards
  gapMax: number;      // widest jumpable gap
  nonlinearity: number; // 0..1 — how much the path goes up/down/backtracks
  mechanics: LevelMechanics;
  /** Special beats the composer renders differently. */
  special?: 'peaceful' | 'wall';
  /** 1..10 rough difficulty for tuning / display. */
  difficulty: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** The "wall" milestone levels — big skill checks (design). */
const WALLS = new Set([30, 50, 60, 100, 120, 150, 200, 220, 225, 240]);

export function planFor(n: number): LevelPlan {
  const level = clamp(Math.round(n), 1, 250);
  const t = level / 250; // 0..1 overall progress

  // Blend by phase (design decision 2026-08-16): early/mid levels are SHORT,
  // flat "deception rooms" that look trivially easy then betray you (the
  // reference-video feel); later levels grow into long, dense, multi-screen
  // gauntlets that COMBINE the tricks. `blend` runs 0 (pure room) → 1 (pure
  // gauntlet) across roughly levels 40→160.
  const blend = clamp((level - 40) / 120, 0, 1);

  // Short-room targets: small, flat, one or two meaningful deceptions.
  const rCols = clamp(28 + level * 0.14, 28, 48);
  const rPath = clamp(16 + level * 0.18, 16, 46);
  const rTrap = clamp(1 + level * 0.03, 1, 4);
  const rNL = clamp(0.05 + level * 0.0015, 0.05, 0.28);

  // Gauntlet targets: the sprawling multi-screen curves.
  const gCols = clamp(40 + level * 0.55, 40, 150);
  const gPath = clamp(28 + level * 1.9, 28, 520);
  const gTrap = clamp(3 + level * 0.26, 3, 65);
  const gNL = clamp((level - 8) / 160, 0.05, 0.9);

  let cols = Math.round(lerp(rCols, gCols, blend));
  let rows = Math.round(clamp(20 + level * 0.09, 20, 42));
  let pathLength = Math.round(lerp(rPath, gPath, blend));
  let trapTarget = Math.round(lerp(rTrap, gTrap, blend));
  let nonlinearity = lerp(rNL, gNL, blend);
  const gapMax = level < 10 ? 1 : level < 40 ? 2 : level < 120 ? 3 : 4;

  // Mechanics unlock roughly where the design introduces them.
  const mechanics: LevelMechanics = {
    safeLand: level >= 8,
    fakes: level >= 8,       // deception can teach before questions do
    movers: level >= 13,
    blades: level >= 16,
    hidden: level >= 35,
    delayed: level >= 41,
    invisible: level >= 63,
    oneway: level >= 25,
    shafts: level >= 45,
    gravityZones: level >= 78,
    falling: level >= 14,
    trapdoor: level >= 18,
    lasers: level >= 53,
    projectiles: level >= 43,
    crushers: level >= 106,
    walls: level >= 96,
    treacherousFloor: level >= 60,
    triggered: level >= 48,
    combos: level >= 85,
    fakePortal: level >= 22,
    movingDoor: level >= 70,
    checkpoints: level >= 40,
    fakeCheckpoint: level >= 57,
  };

  let special: LevelPlan['special'];
  if (WALLS.has(level)) {
    // The big milestone skill-checks: longer, denser, more multi-directional.
    special = 'wall';
    pathLength = Math.round(pathLength * 1.5);
    trapTarget = Math.round(trapTarget * 1.3);
    cols = Math.round(clamp(cols * 1.25, 40, 180));
    rows = Math.round(clamp(rows + 4, 20, 46));
    nonlinearity = clamp(nonlinearity + 0.2, 0.3, 0.95);
  }
  if (level === 250) {
    special = 'peaceful';
    pathLength = 260;
    trapTarget = 0;
    cols = 150;
    rows = 22;
  }

  const difficulty = clamp(1 + Math.round(t * 9), 1, 10);
  return { level, cols, rows, pathLength, trapTarget, gapMax, nonlinearity, mechanics, special, difficulty };
}
