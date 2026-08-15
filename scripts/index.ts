// ─────────────────────────────────────────────────────────────
// SCRIPT LIBRARY — every .baby file loaded into the runtime at boot.
// Vite's `?raw` imports the source text; GameManager compiles + runs
// each one so its hook-spells become callable. To add game reactions,
// author a new .baby file and register it here — no engine changes.
//
// `awareness` defines awake()/intensity()/speaking(), the gate every
// other script checks so interactions only begin at level 30+.
// ─────────────────────────────────────────────────────────────

import awareness from './events/awareness.baby?raw';
import onDeath from './events/on_death.baby?raw';
import onLevel from './events/on_level.baby?raw';
import questions from './events/questions.baby?raw';

export const SCRIPT_LIBRARY: Record<string, string> = {
  'events/awareness': awareness,
  'events/on_death': onDeath,
  'events/on_level': onLevel,
  'events/questions': questions,
};
