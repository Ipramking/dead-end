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
  | 'grant_many'   // +3 max hearts (a real reward)
  | 'hurt'         // -1 heart
  | 'reveal'       // show the safe path
  | 'reverse'      // invert controls (temporary, telegraphed)
  | 'hazards_add'  // more danger
  | 'hazards_clear'// remove danger
  | 'kill'         // instant death (rare, brutal)
  | 'skip'         // skip the level (rare, mercy)
  | 'gravity_flip' // flip gravity for the rest of the level (brutal deception)
  | 'moon'         // low gravity — floaty, everything changes
  | 'heavy'        // heavy gravity — jumps barely clear
  | 'hide_exit';   // the portal vanishes — find it blind

export function applyEffect(token: EffectToken, g: GameplayHooks | null): void {
  if (!g || token === 'none') return;
  switch (token) {
    case 'heal': g.fullHeal(); break;
    case 'grant': g.grantHearts(1); break;
    case 'grant_many': g.grantHearts(3); break;
    case 'hurt': g.damage(1); break;
    case 'reveal': g.revealPath(); break;
    case 'reverse': g.reverseControls(true); break;
    case 'hazards_add': g.addHazards(); break;
    case 'hazards_clear': g.disableHazards(); break;
    case 'kill': g.kill(); break;
    case 'skip': g.skipLevel(); break;
    case 'gravity_flip': g.flipGravity(); break;
    case 'moon': g.setGravityScale(0.55); break;
    case 'heavy': g.setGravityScale(1.6); break;
    case 'hide_exit': g.hidePortal(); break;
  }
}
