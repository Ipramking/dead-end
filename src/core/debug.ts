// ─────────────────────────────────────────────────────────────
// DEBUG STATE (design §43) — a tiny mutable flag bag the dev overlay
// writes and gameplay reads. Stays all-false in production (the overlay
// that flips these is dynamically imported only under import.meta.env.DEV),
// so reading `debug.invincible` in a hot path is a cheap, inert boolean.
// ─────────────────────────────────────────────────────────────

export const debug = {
  enabled: false,      // overlay drawn + keys live
  invincible: false,   // die() is a no-op
  showBoxes: true,     // hitboxes / kill boxes / trigger zones
  revealHidden: true,  // draw hidden/armed-later hazards even when invisible
};
