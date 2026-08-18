# DEAD END — Antigravity work order

> ## ROUND 14 (current) — PLATFORM OVERHAUL + stop telegraphing the lies
> Round 13 (dash feel + mobile dash) is **merged** — great. Also: I fixed a
> crash in your CameraSystem (it read `player.body.velocity`; our PhysicsBody
> uses `player.body.vel` — there is no `velocity`. Threw every frame in the
> POST_UPDATE zoom. Use `.vel`). This is your biggest round: the platforms look
> like plain collision rectangles, and the deception is over-telegraphed. Branch
> `feat/antigravity-14` off latest `master`. Same hands-off rules (no gameplay/
> geometry/content/logic files; render via bus + getGame() seams + your own FX/UI;
> never call `.update()` on a gameplay object; pair `bus.on` with its unsub on
> SHUTDOWN). Builds green, `npm test` + `npm run validate` pass. PR to master.
>
> ── A. PLATFORM VISUAL LANGUAGE (the main job) ──
> Keep the simple rectangle collision — upgrade only the PRESENTATION. In the
> dynamic + grid tile renderer (TrapTellsSystem draws dynamics; the static grid
> tiles are drawn in Level.build's tile pass — if you need a seam there, tell me
> and I'll expose one, do NOT edit Level.ts). Give every platform:
>   - a darker matte body, a BRIGHTER top edge (the collision surface must read
>     instantly), a slightly darker bottom edge, subtle bevel/corner treatment,
>     a soft drop shadow beneath, faint interior lines/noise. Clean, futuristic,
>     minimalist-neon — NOT rocks/grass. Depth via light, not heavy 3D.
>   - Visual VARIANTS off the same geometry (dynamic.type already tells you which):
>     mover = faint animated indicator/mechanical ease; breakable = segmented +
>     cracks that deepen with `breakProgress`; vanish = edge flicker/glitch before
>     it goes; falling(trapdoor) = sag/shake warning (`breakTimer`); oneway =
>     bright top surface, hollow underside; ghost = invisible (leave it).
>   - Land reaction: tiny impact squash + a few pooled particles + (subtle) shake.
>   - Destruction (breakable/falling): warning → vibrate → crack/fragment → drop →
>     particles → gone, FAST so retries stay instant. Pool everything.
> Visual hierarchy (§13): normal platforms barely lit; interactive slightly more;
> checkpoint distinct; PORTAL strongest; hazards readable but not always obvious.
> Colour must NOT alone reveal safe-vs-dangerous.
>
> ── B. STOP TELEGRAPHING THE LIES (critical for the deception overhaul) ──
> The game just went deception-forward: most spikes are now fakes/ambushes. The
> illusion breaks if the FX announces them. Rules:
>   - A `harmless` spike must render **IDENTICAL** to a lethal one — remove the
>     0.72-alpha tell in TrapTellsSystem. Same for a `fake` platform vs a real
>     one: identical until touched.
>   - No PRE-interaction tell for deception. Post-interaction feedback is fine
>     (a breakable cracks once you STAND on it; a trapdoor shakes once you're on
>     it). The difference: don't reveal a trap before the player commits.
>   - `hiddenUntilNear` / `trigger` spikes: keep them invisible until they arm,
>     then a SHARP pop-out (you already do this) — good, that's a reaction not a
>     pre-tell. Just don't pre-highlight them.
>   - You MAY keep an ultra-subtle, learnable clue on a lie (a faint shimmer, a
>     hair-off tint) — the design allows a discoverable pattern — but it must be
>     subtle enough that a new player won't catch it.
>
> ── C. HAZARD ANIMATION polish (§16 of the platform brief) ──
> spikes anticipate→pop→retract; blades ease; crushers vibrate→slam→impact
> particles; lasers charge→flicker→fire→cooldown; projectiles muzzle-flash→trail→
> impact. You have most of this in TrapTells — refine timing + pool particles.
>
> Performance (§17): pool particles/emitters, lightweight shapes, no per-frame
> allocations — this must stay smooth on mobile.
>
> FYI I'm doing the gameplay half in parallel: identical-platforms-different-
> behaviour placement, "floor collapses behind you" and "moving platform carries
> you into a hazard" set-pieces, and more misdirection levels. If you need a new
> bus event or a render seam (e.g. into the static tile pass), ask and I'll add it.
> Quality bar: "simple geometry, extremely polished presentation." PR to master.
>
> ---
> (Earlier rounds below.)

> ## ROUND 13 — make the new toys FEEL amazing
> Round 12 (escalating atmosphere, per-signature tells, audio polish, finale,
> menu/loading) is **merged** — great work. Since then I added a "fun pass" on
> the gameplay side, and it needs your feel/juice. Branch `feat/antigravity-13`
> off latest `master`. Same hands-off rules (no gameplay/geometry/content/logic
> files; layer via bus + getGame() seams + your own systems/FX/UI). Builds green,
> `npm test` + `npm run validate` pass. PR to master.
>
> New seams I added for you:
>   - **DASH** (unlocked level ≥ 60): emits a `bus.emit('dash')` on each dash, the
>     Player has a new state `'dash'`, and `getGame().activeScene.player.isDashing`
>     is true during the burst (~0.13s). Give it EVERYTHING: a sharp whoosh SFX
>     (via AudioSystem, respect sfxVolume), a motion trail / afterimage streak in
>     the dash direction, a tiny speed-line screen effect, and a distinct dash
>     pose/anim in CharacterSkin (read the 'dash' state). Make it the most
>     satisfying button in the game. Respect settings.reducedMotion (tone down).
>   - **The dash needs a MOBILE button.** In TouchControls add a dash button
>     (bottom-right cluster, big touch target, no overlap with jump) that calls
>     `getGame().activeControls?.setTouch({ dash: true })` on press. Also confirm
>     the on-screen controls don't cover the playfield on small screens.
>   - **GAMEPAD** already works (I wired it): left stick/D-pad move, A jump, Start
>     pause, X/bumper dash — verify the mapping feels right on a real pad.
>
> Do NOT edit these (they're mine, and gameplay-coupled): the GHOST replay (a
> faint dot in GameScene that zips through your last run — leave it; suggest
> ideas in the PR and I'll implement), the ATTEMPT-snark death overlay, and the
> HABIT-callout traps. But your `speak` audio + camera already react to those, so
> they'll feel richer for free.
>
> Also: the dash "unlock" moment (level 60) currently just speaks a line. If you
> want to flourish it (a shimmer / chime when the gift is granted), tell me and
> I'll fire a dedicated bus event you can hang visuals on.
>
> Quality bar: dashing should feel CRISP and powerful; the game should feel
> alive and premium on both desktop AND a real phone. PR to master; flag any
> gameplay bug rather than editing gameplay files.
>
> ---
> (Earlier rounds below.)

> ## ROUND 12 — the polish pass: make it feel PREMIUM
> Round 11 (per-cause death FX, CameraSystem, particle pooling, Phaser
> code-split, music layers, dialogue-volume) is **merged** — excellent, it wired
> to every seam cleanly. This round is the final FEEL pass (design §24–28, §29,
> §46). Branch `feat/antigravity-12` off latest `master`. Same hands-off rules
> (no gameplay/geometry/content/logic files; layer via bus + getGame() seams +
> your own systems/FX/UI). Builds green, `npm test` + `npm run validate` pass.
>
> 1. **Atmosphere that escalates with progression (§24).** Use `difficulty`
>    (1..10) + `special` + `signature` from the `level:start` bus to ramp the
>    mood: early levels calm/clean, deep levels tenser, more unsettling. Refine
>    BackgroundFx (parallax/drift/ambient particles), transitions, portal glow.
>    Keep contrast HIGH and gameplay objects READABLE — don't over-bloom. The
>    environment should sometimes *hide* information (that's the deception).
> 2. **Per-signature mood (§25, §42).** `level:start` now carries `signature`
>    (e.g. 'the-exit-lies', 'floor-bites', 'fake-death', 'the-gauntlet'). Give a
>    subtle, LEARNABLE visual/audio tell to a few of them — a faint shimmer on a
>    lying portal, a too-quiet room, a slightly-off floor tint — without
>    over-telling. Environmental psychology: some rooms should look SAFE/pretty
>    and some empty rooms should feel calm right before they bite. (I'm authoring
>    the actual set-piece LEVELS in parallel; you make them READ.)
> 3. **Audio polish (§26).** You added music layers — now refine cross-fades,
>    make trap SFX readable, use deliberate SILENCE in tense moments, and give
>    Level 250 its own calm track. A few trap cues may mislead, but stay fair.
> 4. **Level 250 finale presentation (§28).** React to the `victory` bus event:
>    a calm, beautiful finale — soft music swell, gentle particles, a congrat_
>    ulation beat, then the developer-message moment. The twist LOGIC + the
>    beat sequence are MINE (VictoryScene / GameManager.finishGame — do NOT edit
>    those); you layer the music/visuals via the bus so it lands as a real
>    ending, not corrupted data. If you need an extra event fired from the
>    finale, tell me and I'll add it.
> 5. **Menu / loading / first-launch polish (§29).** Atmospheric menu that hints
>    at the game's personality (PLAY/CONTINUE dominant, no level-select),
>    flavored loading text, the once-only first-launch warning. Subtle, premium.
> 6. **Carryover — on real hardware.** Confirm audio isn't harsh/repetitive,
>    character anims (idle/run/jump/fall/land) read, touch controls don't overlap
>    the playfield, and the new GAMEPAD input feels right (I added it: left stick/
>    D-pad move, A jump, Start pause).
>
> Quality bar (§46): does it feel memorable, alive, premium? Does Level 30 feel
> like a transformation, 100 more dangerous, 200 like mastery, 250 like an actual
> finale? PR to master; flag any gameplay bug rather than editing gameplay files.
>
> ---
> (Earlier rounds below.)

> ## ROUND 10 — ship the platforms + the polish you skipped
> Round 9 (trap tells + audio stings) is **merged to `master`** — thank you, it
> reads great. Two bugs were fixed on merge (noted so you can learn the seam):
> (1) your update handler called `h.update()`/`d.update()`, but GameScene's fixed
> step ALREADY advances hazards/dynamics via `Level.updateHazards/updateDynamics`
> — that double-stepped the sim (blades/movers/timers ran 2×). Tells now run on
> `POST_UPDATE`, **read-only** — never call `.update()` on a gameplay object.
> (2) `initTells` added a `gravity:flip` bus listener every level with no cleanup;
> now unsubscribed on `SHUTDOWN`. Always pair `bus.on(...)` with the unsub it
> returns, tied to scene SHUTDOWN.
>
> Round 8 was never delivered (no `feat/antigravity-8` branch) — those platform
> items are this round. Branch `feat/antigravity-10` off latest `master`. Same
> hands-off rules (no gameplay/geometry/content files; layer via bus + `getGame()`
> seams). **You own real-hardware work I can't do here** (no device/Playwright):
>
> 1. **Tauri desktop — actually set it up.** Only script aliases exist; there is NO
>    `src-tauri/` or `tauri.conf.json` and no `@tauri-apps` deps. Init Tauri, point
>    it at the Vite `dist` build, get the Windows desktop app to build + launch with
>    correct window sizing/input. Document exact commands in the PR.
> 2. **Android APK smoke-test.** The Capacitor `android/` project is scaffolded but
>    never built. `npx cap sync` → build a debug APK → confirm it launches, touch
>    controls work, viewport fits, safe areas respected. Note the commands.
> 3. **App icon + splash** — one on-brand icon/splash wired for both Android + Tauri.
> 4. **On-device audio + character review** — play through on a phone AND desktop;
>    confirm music/SFX/voice/stings aren't harsh or repetitive, balance levels, use
>    `difficulty` on `level:start` for per-phase variation; confirm idle/run/jump/
>    fall/land read correctly.
> 5. **Mobile UX pass** — touch-control size/placement on a real phone; nothing
>    overlaps the playfield.
>
> Coming from my side (build against these once merged, don't block on them):
> multi-directional **vertical shafts** (camera already handles tall levels — verify
> it feels good climbing), a **relocating door**, and trap **combinations**. If a
> shaft/room needs a camera or visual tell, that's yours next round.
>
> Builds green, `npm test` passes, PR to `master`. Flag any gameplay bug in the PR
> rather than editing gameplay files.
>
> ---
> (Earlier rounds below.)

> ## ROUND 9 — SELL the deception (render the traps' tells)
> The user wants the terrain itself to be the antagonist: spikes that pop out of
> the floor, retract, hide in walls, appear on approach; safe-looking floor that
> turns deadly; walls that move/crush; blades, projectiles, falling objects;
> fake gaps / fake portals / fake safe zones; gravity flips; multi-directional
> routes. **Almost all of this logic already exists** in `game/hazards.ts`,
> `game/dynamics.ts`, `game/composer.ts` — the mechanics WORK but they don't yet
> LOOK dangerous or deceptive. That's your round: make the deception *read*.
> Branch `feat/antigravity-9` off latest `master`. Same hands-off rules (render
> via the bus + `getGame().activeScene` seams; do NOT edit gameplay/geometry/
> content files — I own `hazards.ts`, `dynamics.ts`, `composer.ts`, `levelPlan.ts`,
> `Level.ts`, `modules.ts`, `levels/*`).
>
> The hazard renderer (wherever you draw hazards/dynamics each frame) already
> calls `hazard.isVisible()` / `hazard.syncView()` and `dyn.syncView()`. New
> logic seams I just added for you:
>   - **Behaviour-triggered spikes** (`spec.trigger = 'jump' | 'idle' | 'speed'`):
>     inert + `isVisible() === false` until they spring, then they latch lethal.
>     `hazard.justSprang` is `true` on the single frame it pops out — read it to
>     play a **snap/pop-out tell** (spike shoots up out of the floor, dust, a
>     sharp SFX, tiny shake). Without a tell these feel unfair; WITH one they feel
>     evil-but-legible. This is the highest-value item.
>   - `hiddenUntilNear` / `retractNear` spikes already flip `isVisible()` — animate
>     the emerge/retract instead of popping instantly.
>   - `harmless` hazards must look **identical** to real ones (don't over-tell the
>     0.72 alpha — a faint tell is fine, an obvious one kills the deception).
>   - `dynamics.ts` `breakable.breakProgress` (0..1) and `falling` warning-top are
>     there — sell the "this won't hold" cracking/shaking before it goes.
>   - `vanish` blink, `ghost` (invisible solid), `mover`/`oneway` all have draw
>     paths; make movers read as *machinery* and fake platforms as *bait*.
> Also: **camera** for vertical shafts + gravity-flip (follow up/down smoothly,
> a clear flip transition), and **audio stings** per trap type (pop-out, crush
> wind-up, laser charge, projectile, gravity flip) layered by `difficulty`.
>
> Builds green, `npm test` passes, PR to `master`. Flag any gameplay bug in the
> PR rather than editing gameplay files.
>
> ---
> (Earlier rounds below.)

> ## ROUND 8 — finish platform + AV on real hardware
> Round 7 merged (global colour-blind, Settings polish, Android scaffold). Now
> finish the platform + audio/character work ON REAL DEVICES. Branch
> `feat/antigravity-8` off latest `master`. Same hands-off rules (no gameplay /
> geometry / content files; layer via the bus + `getGame()` seams).
>
> 1. **Tauri desktop build** — actually build + run the desktop app (Windows at
>    least); fix `tauri.conf.json` so the `dist` build loads, window sizing/input
>    work. Document the exact commands in the PR.
> 2. **Android build smoke-test** — you scaffolded `android/`; now `npx cap sync`
>    + build a debug APK and confirm it launches, touch controls work, viewport
>    fits. Note the commands.
> 3. **App icon + splash** — a simple on-brand icon/splash for mobile + desktop.
> 4. **Audio review on real hardware** — play through in a browser AND a device;
>    confirm music/SFX/voice aren't harsh/repetitive; balance levels; use
>    `difficulty` on `level:start` for per-phase variation.
> 5. **Character animation review** — confirm idle/run/jump/fall/wall-slide/land
>    read correctly in-game on real hardware; refine the sprite/timing.
> 6. **Mobile UX pass** — verify touch-control size/placement on a phone; make sure
>    nothing overlaps the playfield; respect safe areas.
>
> Builds green, `npm test` passes, PR to `master`. Note in the PR any gameplay bug
> you spot (I'll fix it) rather than editing gameplay files.
>
> ---
> (Earlier rounds below.)

> ## ROUND 7 — accessibility that actually works + packaging + polish
> Round 6 merged. Two bugs from it were fixed by Claude (Settings backdrop was
> translucent so the menu bled through; long death titles overflowed) — note the
> pattern: any full-screen overlay you own needs a FULLY OPAQUE backdrop, and any
> centred text must scale to fit the screen width. Branch `feat/antigravity-7` off
> latest `master`. Same hands-off rules (no gameplay/geometry/content files).
>
> 1. **Global colour-blind mode (the important one).** Right now `colorblind`
>    only recolours YOUR FX — the actual gameplay hazards (spikes/portal/etc,
>    rendered by Claude with `COLOR.*`) are unaffected, so the mode doesn't truly
>    help. Implement a **global post-process** (a camera/renderer colour-shift
>    pipeline or full-screen tint pass) driven by `settings.colorblind` so the
>    WHOLE screen remaps for protan/deuter/tritan. React to `settings:change`.
> 2. **Build & test packaging (was #13, still open).** Actually BUILD and smoke-
>    test Capacitor (Android) and Tauri (desktop): confirm the `npm run build`
>    output loads, input works, viewport fits. Fix config; document exact commands
>    in the PR. This is the biggest remaining gap.
> 3. **Settings screen polish.** Now that it's opaque, refine the layout (spacing,
>    a header, clear selected-row highlight, mobile touch targets); scroll if rows
>    don't fit small screens.
> 4. **Audio per-phase variation (#15).** Use `difficulty` on `level:start` to
>    evolve the music/ambience across the campaign; confirm nothing is harsh.
> 5. **Character animation review (#16).** Confirm idle/run/jump/fall/wall-slide/
>    land read correctly in-game on real hardware; refine the sprite.
>
> Builds green, `npm test` passes, desktop + mobile, no hands-off edits, PR to
> `master`.
>
> ---
> (Earlier rounds below.)

> ## ROUND 6 — UX, accessibility, platform & AV review
> Rounds 1–5 merged (audio, character, atmosphere, HUD, voice). This round is a
> bigger, self-contained UX/platform pass. Branch `feat/antigravity-6` off latest
> `master`. New files / your own visual files only. Do NOT edit gameplay/geometry
> files: `Level.ts`, `GameScene.ts`, `dynamics.ts`, `hazards.ts`, `composer.ts`,
> `levelPlan.ts`, `modules.ts`, `types.ts`, `LevelManager.ts`, `health.ts`,
> `src/content/**`, `scripts/**`. Use the seams below.
>
> **9. Real Settings screen.** A new `SettingsScene` (register it in `main.ts` and
>    link it from `MenuScene`/`PauseOverlay` via a small BACK-able overlay you
>    own). Read/write `getGame().save.get().settings` and persist with
>    `getGame().save.update({ settings: { ...current, ... } })`. Cover: master /
>    music / sfx volume, screen shake, reduced motion, haptics, and the new
>    accessibility fields `colorblind` ('none'|'protanopia'|'deuteranopia'|
>    'tritanopia') and `textScale` (number, 1 = default). Your `AudioSystem`
>    already reads the volumes — honour them live.
>
> **10. Level-complete / transition pacing.** A cohesive title-card / transition
>    layer keyed off the bus: `level:start` (`{level,difficulty,special}`) for
>    intro cards (esp. `special==='wall'` and `'peaceful'`), `portal` /
>    `level:complete` for a "LEVEL nnn COMPLETE / HEALTH RESTORED" beat. Render on
>    `getGame().activeScene`; don't change the gameplay flow, just dress it.
>
> **11. Accessibility, fully wired.** Apply `settings.colorblind` (recolour your
>    FX/HUD palettes; you may add a global tint/shader overlay), `settings.textScale`
>    (scale your HUD/overlay text), and make sure `reducedMotion` / `screenShake`
>    are respected everywhere in your FX (BackgroundFx, DeathFx, voice glitch).
>
> **12. First-time control hint / onboarding.** A one-time overlay on the first
>    gameplay (move / jump / pause), dismissed on input. Gate it with a flag you
>    own: `getGame().memory.get('hint_shown')` / `.set('hint_shown', 1)`.
>
> **13. Build & test packaging.** Actually BUILD and smoke-test the Capacitor
>    (Android/iOS) and Tauri (desktop) targets you configured. Fix config so
>    `npm run build` output loads under each (paths, viewport, input). Document the
>    build commands in the PR.
>
> **15. Audio review.** Play through in a browser; confirm music/SFX/voice actually
>    sound good and aren't harsh or repetitive. Tune. Add per-phase music variation
>    if you can (use the `difficulty` on `level:start`).
>
> **16. Character/art review.** Confirm the red-hooded character animates correctly
>    in-game on real hardware (idle/run/jump/fall/wall-slide/land), fix any frame
>    issues, and polish the sprite if needed.
>
> Definition of done: builds green, `npm test` passes, works desktop + mobile
> viewport, no edits to the hands-off files, PR against `master`.
>
> ---
> (Earlier rounds below.)

> ## ROUND 5 — give the voice a body (audio + presence)
> The game now TALKS a lot: 150+ pooled questions + 150+ ambient dialogue lines,
> distributed after level 30 (content + logic are Claude's — do NOT touch
> `src/content/**`, `scripts/**`, or gameplay files). Your job: make it *feel*
> like something is speaking. Branch `feat/antigravity-5` off latest `master`.
>
> New signal: the bus now emits **`speak` `{ text }`** every time the game says a
> line, and **`question:open` `{ id }`** when a question appears.
> 1. **Voice audio** — a short, distinct, unsettling tone/sting on every `speak`
>    (subtle, non-repetitive; vary pitch a little). A heavier sting on
>    `question:open`. Respect `settings.sfxVolume`.
> 2. **Ambient presence** — a faint screen/vignette pulse or glitch on `speak`
>    (overlay only, brief, respect `settings.reducedMotion`) so a line *lands*.
> 3. **Question overlay ambience** — extra darkening/scanline/hum while a
>    question is open (listen to `question:open` / `question:answer`; don't edit
>    the overlay code — layer your own FX on `getGame().activeScene`).
> 4. Keep escalating the round-4 atmosphere with `difficulty`.
>
> Do NOT edit: `src/content/**`, `scripts/**`, `Toast.ts`, `QuestionOverlay.ts`,
> `GameScene.ts`, `hostFunctions.ts`, or any gameplay/geometry file. Layer via
> the bus + `activeScene`. Build green, tests pass, PR against `master`.
>
> ---
> (Earlier rounds below.)

> ## ROUND 4 — escalating atmosphere across the 250-level campaign
> Rounds 1–3 are merged. Thank you — and note I fixed your CharacterSkin sprite
> sheet (frames weren't registered) and a death-freeze (hit-stop never resumed).
>
> The game is now a **250-level campaign** driven by `src/game/levelPlan.ts` +
> `composer.ts` (do NOT edit those — gameplay/geometry are Claude's). Your job:
> make the **atmosphere escalate** with difficulty. Branch `feat/antigravity-4`
> off the latest `master`. New files / your own visual files only. Use the seams.
>
> 1. **Escalating BackgroundFx** — the `level:start` bus event now carries
>    `{ level, world, difficulty (1..10), special }`. Scale the mood with
>    `difficulty`: calm/soft early, progressively darker, more hostile lighting,
>    denser/faster ambient motes, more aggressive neon as it climbs. Keep the ONE
>    dark-industrial identity (no biomes) — intensify it, don't reskin it.
> 2. **Milestone presentation** — when `special === 'wall'`, a brief dramatic
>    title card / vignette on level start ("THE WALL", etc.). When
>    `special === 'peaceful'` (level 250), flip to a genuinely calm, bright,
>    beautiful look — the one gentle level before the ending.
> 3. **Hazard neon polish** — additive glow on spikes/blades/portals scaled a bit
>    by difficulty (overlay only; never change collision or the hazard geometry).
> 4. **HUD** — optionally show `LEVEL nnn / 250` and a small difficulty indicator
>    (design §10 iconography). Keep it minimal; the game may hide it.
>
> Do NOT touch: `levelPlan.ts`, `composer.ts`, `modules.ts`, `hazards.ts`,
> `dynamics.ts`, `Level.ts`, `GameScene.ts`, `types.ts`, `LevelManager.ts`,
> `health.ts`, `scripts/**`. Flag any gameplay bug in the PR; I'll fix it in-lane.
> Build green, `npm test` passes, works desktop + mobile, PR against `master`.
>
> ---
> (Earlier rounds below for reference.)

> ## ROUND 2 — the visual skin & atmosphere
> Round 1 (audio, touch, death FX, packaging) is **merged into `master`**. Thank you.
> Now read **`TERRAIN.md`** — the terrain overhaul is split; you own the **visual skin**. Work on a
> fresh branch `feat/antigravity-2` off the latest `master`. New files only; use the seams (event
> bus + `getGame().activeScene` / `activeControls`); do NOT edit gameplay/geometry files.
>
> Build to the official design sheet (dark industrial geometry, high contrast, neon accents; palette
> already in `src/core/theme.ts`):
> 1. **Character** (design §1) — the red hooded figure sprite + animations (idle/run/jump/fall/
>    wall-slide/land). Claude will expose a `Player.setSkin(frames, config)` seam; until it lands,
>    build the sprite sheet + animation config as an asset module and a `CharacterSkin` that plugs
>    into that seam. Simple silhouette, highly readable, small.
> 2. **Atmosphere** — a `BackgroundFx` (new file) rendering BEHIND gameplay via
>    `getGame().activeScene`: layered background, parallax, subtle lighting/glow, ambient motes.
>    React to `bus` events. NEVER affect collision.
> 3. **Neon / juice polish** — additive glow on hazards/portals/switches, transitions, hit-stop,
>    keyed off the bus. Overlay only.
> 4. **HUD icons** (design §10) — heart/skull/clock/flag/portal icon art + a `HudIcons` module the
>    HUD can opt into.
> 5. Continue audio/packaging as needed.
>
> **Do NOT** build biomes 2–5 — the design mandates ONE visual identity. Leave the palettes you
> already added; they're unused and harmless.
> Definition of done: builds green, `npm test` passes, works desktop + mobile viewport, no edits to
> Claude's gameplay/geometry files, PR against `master`.
>
> ---
> (Round 1 order, for reference, below.)

# DEAD END — Antigravity work order (round 1, completed)

You (Antigravity) are building **half** of DEAD END's remaining features **in parallel** with
another agent (Claude) who owns the core engine. This document is your contract. Read
`README.md` first for the big picture, then follow the rules below **exactly** to avoid merge
conflicts.

## Ground rules

1. **Work on a branch.** `git checkout -b feat/antigravity` off `master`. Do NOT commit to
   `master`. Open a PR when a bucket is done; we merge in.
2. **Own your files. Do not edit the "hands-off" list.** If you think you need a change in a
   hands-off file, add a `// ANTIGRAVITY-NEEDS:` comment in YOUR file describing the seam you
   want and move on — don't edit theirs.
3. **Subscribe, don't wire.** Cross-cutting hooks come through the event bus
   (`src/core/bus.ts`) and the seams on `GameManager`. Prefer those over editing gameplay code.
4. **Keep the quality bar (README/spec §47):** real art direction, consistent typography from
   `src/core/theme.ts`, no placeholder rectangles in shipped UI, mobile + desktop.
5. **Every change must pass** `npm run build` (tsc + vite) and `npm test`. Add tests for logic.
6. **No AI attribution in commits.** Plain messages; the human is the sole author.

## Hands-off files (Claude owns these — do NOT edit)

```
src/physics/**          src/game/Player.ts      src/game/Level.ts
src/game/LevelManager.ts  src/game/levels/**    src/scenes/GameScene.ts
src/core/GameManager.ts   src/core/bus.ts        src/baby/**   scripts/**
src/systems/SaveSystem.ts src/systems/MemorySystem.ts
src/systems/HealthSystem.ts  src/systems/QuestionSystem.ts
src/scripting/**          src/input/**
```

You MAY add ONE import line to `src/main.ts` per system (to self-init it). Coordinate if it
conflicts.

## Seams available to you

- **Event bus** — `import { bus } from './core/bus'`. Subscribe:
  `bus.on('death', ({cause,x,y}) => …)`. Events currently emitted:
  `jump`, `land`, `death` (`{cause,x,y}`), `portal`, `question:open` (`{id}`),
  `question:answer` (`{id,choice}`), `level:start` (`{level,world}`),
  `level:complete` (`{level}`), `gravity:flip`. Need another emit point? Add a
  `// ANTIGRAVITY-NEEDS:` note; Claude will add it.
- **Active scene + input** — `import { getGame } from './core/GameManager'`.
  `getGame().activeScene` is the live `Phaser.Scene` (add your GameObjects to it);
  `getGame().activeControls?.setTouch({left,right,jump})` drives movement from touch.
  Both are `null` when no level is running — always null-check.
- **Theme** — `src/core/theme.ts` (`COLOR`, `CSS`, `FONT`, `hex()`). Use it everywhere.
- **Biome palette shape** — `src/game/biomes.ts` exports `BIOMES` and the `Biome` interface.
  You append worlds 2–5 here (see bucket 4). This is the ONE game/ file you own.

---

## Your buckets

### Bucket 1 — Audio (spec §33–34)  ▷ files: `src/systems/AudioSystem.ts`, `src/audio/**`, `public/audio/**`
Build an `AudioSystem` that self-initialises on import and subscribes to the bus.
- Original, royalty-free (or generated) music that **evolves** by world / level / the game's
  "intensity" (rises after level 30). Layered ambience. **Use silence deliberately** in tense
  moments.
- SFX for `jump`, `land`, `death` (vary by `cause`), `portal`, `question:open`,
  `gravity:flip`, plus UI clicks.
- Respect settings: read `getGame().save.get().settings` (`masterVolume`, `musicVolume`,
  `sfxVolume`). React to menu vs gameplay via `level:start`.
- Wire-up: add `import './systems/AudioSystem'` to `src/main.ts` (one line).

### Bucket 2 — Biomes 2–5 palettes + art direction (spec §18–19)  ▷ file: `src/game/biomes.ts` (+ any `src/fx` bg helpers)
Append `Biome` entries `2..5` to `BIOMES`:
- 2 The Machinery, 3 The Inverted City, 4 The Forgotten Place, 5 The Impossible.
- Follow the colour progression (soft/safe → intense → surreal/near-black). Keep the UI dark;
  only the environment recolours. Optionally add parallax/background helpers that read the
  current biome (Claude's Level calls `biomeFor(world)` — just fill the palettes richly).
- Do NOT design level geometry (that's Claude's `levels/**`).

### Bucket 3 — Touch controls + mobile/desktop packaging (spec §36)  ▷ files: `src/ui/TouchControls.ts`, `capacitor.config.ts`, `tauri.conf.json`, config only
- A `TouchControls` overlay: left / right / JUMP buttons, on-brand, adjustable size, safe-area
  aware, only shown on touch devices (or when `?touch=1`). Drive input via
  `getGame().activeControls?.setTouch(...)`. Add haptics via the Vibration API, gated by
  `settings.haptics`.
- Mount it from a small always-on UI overlay scene you register in `src/main.ts` (append to the
  scene array), OR instantiate against `getGame().activeScene` on `level:start`.
- Packaging: add Capacitor (Android/iOS) and Tauri (desktop) configs + npm scripts. Verify
  `npm run build` output loads under each. Landscape-first (spec §36).

### Bucket 4 — Death FX variety + juice pass (spec §21, §24, §30)  ▷ files: `src/fx/**`
- A `DeathFx` system (self-init, subscribes to `bus.on('death', {cause,x,y})`) that plays a
  distinct particle/animation burst per cause (`spike`, `void`, `crush`, `unknown`) at the
  player's position on `getGame().activeScene`.
- Add tasteful juice on `jump`/`land`/`portal`/`gravity:flip` (dust, impact rings, hit-stop)
  — subtle, not constant. Respect `settings.reducedMotion` and `settings.screenShake`.
- Do NOT change death *logic* (Claude owns respawn/checkpoints); you only add the visuals.

---

## Definition of done per bucket
Builds green, tests pass, works on desktop + a mobile viewport, uses the theme, no edits to
hands-off files (beyond the allowed one-line `main.ts` import), PR opened against `master`.
