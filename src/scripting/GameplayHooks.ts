// ─────────────────────────────────────────────────────────────
// GAMEPLAY HOOKS  (spec §11)
// The set of "massive consequence" verbs a question answer can inflict
// on the LIVE level. The active GameScene implements this and registers
// itself with the GameManager; the consequence host functions delegate
// here. When no level is running, every call is a safe no-op.
//
// These are deliberately big and level-altering — never "+1 health".
// ─────────────────────────────────────────────────────────────

export interface GameplayHooks {
  // positive
  fullHeal(): void;
  grantHearts(n: number): void;
  disableHazards(): void;
  revealPath(): void;
  skipLevel(): void;

  // negative
  damage(n: number): void;
  kill(): void;
  addHazards(): void;
  hidePortal(): void;
  reverseControls(on: boolean): void;

  // physics-bending (uses our gravity vector)
  setGravityScale(factor: number): void;
  flipGravity(): void;
}
