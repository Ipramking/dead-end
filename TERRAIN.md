# DEAD END — Terrain, Hazards & the 250-Level System

This is the plan for the big terrain overhaul, built to the official design sheet. It is split
between **Claude** (gameplay logic, geometry, the level composer) and **Antigravity** (the visual
skin: character, atmosphere, effects). Read this + `ANTIGRAVITY.md` before touching terrain.

## North star (design sheet §16)
> Simple geometry. Complex structures. Deceptive behaviour. Unpredictable rules.
> Consistent visual language. Always technically beatable. **The terrain itself is the antagonist.**

- **ONE visual identity** — no biomes. A small set of reusable geometric pieces, endlessly
  rearranged and repurposed. The palette is fixed in `src/core/theme.ts` (design §9).
- **250 levels** — impossible to hand-author with unique assets. Levels are **composed from
  modules by a deterministic generator** (seed = level number) with a difficulty ramp and a
  **guaranteed-beatable** path. Same pieces, new arrangement + new behaviour each time.

## The vocabulary (design sheet §2–7) — implement as data, drive by behaviour

**Building blocks (§2):** solid blocks, thin/thick platforms, walls, floors, corners, ledges,
columns, slopes, gaps, shafts, floating platforms. Special surfaces: one-way (up/down),
pass-through, breakable, disappear, temporary.

**Hazards (§3, §5):** spikes with variants — normal / fake(harmless) / hidden(appears late) /
delayed(arms after passing) / retractable(vanishes when close) / safe-to-land(top safe, sides
kill) / reverse-danger(spike safe, floor/air around it kills) / required(must land on it) /
conditional(changes with player action) / appear-disappear. Spike wall, spike ceiling, falling
spikes. Blades static/moving/rotating. Crusher. Laser (h/v). Fire/electric floor. Projectiles
straight/arc/burst/tracking. Falling object. Invisible **instant-death zone** (collision ≠ visual).

**Interactive (§4):** portal(exit) + **fake portal**, door(locked/open) + button/switch/pressure
plate, teleporter, gravity switch, moving wall, checkpoint + **fake checkpoint**, invisible block,
moving/falling platform.

**Structures (§6) & deception (§7):** straight(deceptive), vertical, backtracking, loop,
multi-route, shaft/air-pockets, reverse-gravity zone, return-to-start. Traps: obvious-route-wrong,
spike-safe-floor-deadly, must-land-on-spike, hidden-path-under-gap, safe-now-deadly-later,
fake-portal. **Every death must teach something; nothing is ever impossible (§13–14).**

---

## Ownership split

### CLAUDE owns — gameplay logic + functional geometry (the game that WORKS)
1. **Hazard system** (`src/game/hazards.ts`): all spike variants, blades, lasers, crusher,
   projectiles, decoupled/invisible kill zones, conditional (channel/behaviour-gated). Logic +
   clean geometric rendering in the fixed palette.
2. **Terrain behaviours**: one-way platforms, pass-through, invisible blocks, falling/temporary
   platforms, moving walls — collision in `PhysicsWorld` + `dynamics.ts` (extend existing
   mover/fake/vanish/breakable/door/ghost).
3. **Interactive logic**: fake portal, button vs switch vs pressure-plate, gravity switch,
   checkpoints + fake checkpoints, teleporter (have most; add the rest).
4. **Modular geometry** (`src/game/modules.ts`): `GridBuilder` + reusable stampers (platform,
   wall, floor, column, room, shaft, stairs, corner, ledge, gap) — the pieces the composer uses.
5. **The 250-level composer** (`src/game/composer.ts`): `buildLevel(n)` deterministically assembles
   a non-linear level (right/up/left/down, backtracking, loops, multi-route) from modules, unlocks
   mechanics on a ramp (see below), decorates with deception, and **guarantees a beatable path**
   (carve-path-first, then decorate; BFS/jump-reachability safety check).
6. Non-linear support (camera/portal-anywhere already work) + `LevelManager` reads the composer.

### ANTIGRAVITY owns — the visual skin & atmosphere (the game that's BEAUTIFUL)
Work on branch `feat/antigravity-2`. New files only; use the seams below; do NOT edit Claude's
gameplay/geometry files. See `ANTIGRAVITY.md` for the exact contract.
1. **Character** (design §1): the red hooded figure sprite + animations (idle/run/jump/fall/
   wall-slide/land), wired via the `Player` skin seam Claude exposes (`Player.setSkin`). Replaces
   the placeholder silhouette.
2. **Atmosphere**: background layers, parallax, lighting/glow, ambient particles — a `BackgroundFx`
   that renders BEHIND gameplay via `getGame().activeScene`, reacting to `bus` events. Never
   affects collision.
3. **Neon/juice polish**: additive glow on hazards/portals/switches, transitions, hit-stop tuning —
   overlay effects only, keyed off the bus.
4. **HUD icon art** (design §10): heart/skull/clock/flag/portal iconography as assets + a small
   `HudIcons` module Claude's HUD can opt into.
5. Continue audio + packaging as needed.

**Dropped from Antigravity's first order:** biomes 2–5 (design mandates ONE identity). The palettes
already added are harmless/unused; leave them.

---

## Difficulty ramp across 250 levels (composer)
- **1–10 Fundamentals:** solid geometry, normal spikes, simple gaps/jumps. Teach movement.
- **11–29 Expansion:** moving/breakable/fake/one-way platforms, shafts, first backtracking. Still
  silent (no game voice).
- **30 The Awakening:** the game wakes (already gated in `awareness.baby`); interactions begin.
- **30–80 Deception:** fake/hidden/delayed spikes, decoupled kill zones, blades, loops,
  multi-route, gravity switches, "safe-now-deadly-later" state changes.
- **81–160 Combination:** layered hazards, projectiles, conditional traps, longer non-linear maps,
  fake portals/checkpoints.
- **161–250 Mastery:** everything at once; reverse-gravity zones, return-to-start loops, the world
  actively rewriting itself; ramp toward the ending (§43–45 endgame already built).
- Health scaling (`src/data/health.ts`) already covers to 101+ (12 hearts).

## Fairness guarantee (design §14 — never impossible)
The composer builds a **guaranteed traversable spine first** (each connection within run/jump
range), places the portal at its end, THEN decorates with deception that never blocks the spine.
A reachability check (BFS over solids + jump arcs) asserts spawn→portal before a level ships; if it
ever fails, fall back to the bare spine. Determinism (seed = level id) means a level is identical
each attempt, so it's learnable.

## Build order (Claude)
1. Hazard system + invisible/decoupled zones (in progress).
2. Terrain behaviours (one-way, falling, invisible, moving wall) in dynamics/physics.
3. Modules (`GridBuilder`) + interactive gaps.
4. The composer + reachability check + ramp; wire `LevelManager` to it (levels 1–250).
5. Fake portal / checkpoints / gravity switch / button.
6. Player skin seam for Antigravity's character.
