# DEAD END

A 2D psychological rage-platformer that **remembers what you did**.

Early on it pretends to be a normal (if brutal) platformer. Around level 30 it *wakes up* —
it starts talking to you, asking you questions with hidden, massive consequences, and bending
the world based on how you've played. The game learns you while you think you're learning it.

> The game itself is the enemy.

## The twist under the hood

The game's "brain" is a tiny original scripting language — **Baby** — embedded as the event
engine. The C++-fast layer (Phaser + custom physics) renders and simulates the world; the *evil*
— dialogue, questions, choice consequences, terrain manipulation, the escalating personality —
is authored in `.baby` scripts under [`scripts/`](scripts/) that read the player's persistent
memory through host functions. New reactions are new script files, not engine rewrites.

## Stack

- **TypeScript + Vite + Phaser 3** — rendering, input, audio, scenes.
- **Custom fixed-timestep AABB physics** (gravity is a *vector*, so gravity-flip levels are a
  first-class mechanic). Phaser's own physics engines are not used.
- **Baby** — the embedded scripting language (`src/baby/`), the event/dialogue/consequence brain.
- Mobile (Capacitor) + desktop (Tauri) packaging planned.

## Run it

```bash
npm install
npm run dev      # play at http://localhost:5173
npm test         # unit tests (language, physics, gate, consequences)
npm run build    # typecheck + production build
```

## Controls

- Move: `A`/`D` or `←`/`→`
- Jump: `Space` / `W` / `↑` (variable height; coyote-time + jump-buffer)
- Pause: `Esc`

## Project shape

```
src/
  baby/        the embedded language (lexer, parser, interpreter, runtime)
  core/        GameManager, theme, constants, types
  physics/     custom AABB world + bodies (vector gravity)
  game/        Player, Level, LevelManager, biomes, level data
  input/       global keyboard state + InputManager
  systems/     save, memory, health, questions
  scripting/   host functions + event manager + gameplay-consequence surface
  scenes/      boot, intro, menu, loading, game
  ui/          hud, overlays (death, pause, question), toast, ui kit
scripts/       the .baby "brain": awareness gate, questions, dialogue
```
