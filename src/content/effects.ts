// ─────────────────────────────────────────────────────────────
// CONTENT EFFECTS  (data-driven consequences)
// So the 150+ questions and the talking-dialogue can be pure DATA, each
// choice / line just names an effect token; applyEffect maps it to the
// live GameplayHooks. New content never needs new code.
// ─────────────────────────────────────────────────────────────

import type { GameplayHooks } from '../scripting/GameplayHooks';

export type EffectToken =
  | 'none'
  | 'heal'         // restore to full
  | 'grant'        // +1 max heart
  | 'hurt'         // -1 heart
  | 'reveal'       // show the safe path
  | 'reverse'      // invert controls (temporary, telegraphed)
  | 'hazards_add'  // more danger
  | 'hazards_clear'// remove danger
  | 'kill'         // instant death (rare, brutal)
  | 'skip';        // skip the level (rare, mercy)

export function applyEffect(token: EffectToken, g: GameplayHooks | null): void {
  if (!g || token === 'none') return;
  switch (token) {
    case 'heal': g.fullHeal(); break;
    case 'grant': g.grantHearts(1); break;
    case 'hurt': g.damage(1); break;
    case 'reveal': g.revealPath(); break;
    case 'reverse': g.reverseControls(true); break;
    case 'hazards_add': g.addHazards(); break;
    case 'hazards_clear': g.disableHazards(); break;
    case 'kill': g.kill(); break;
    case 'skip': g.skipLevel(); break;
  }
}
