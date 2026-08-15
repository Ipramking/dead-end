// ─────────────────────────────────────────────────────────────
// THEME — the one source of truth for colour and type.
// Master spec §17. Baked here so nothing in the UI hardcodes a hex.
// Biomes recolour the *environment* layer only (see game/Level).
// ─────────────────────────────────────────────────────────────

/** Numeric colours for Phaser (0xRRGGBB). */
export const COLOR = {
  bg: 0x090a0f,
  bgDeep: 0x11131a,
  surface: 0x181b24,
  surfaceElevated: 0x20242f,
  text: 0xf4f4f5,
  text2: 0xa6a9b4,
  textMuted: 0x686c78,
  danger: 0xff3b4a,
  warning: 0xffb020,
  success: 0x53e38c,
  interactive: 0x7c6cff,
} as const;

/** CSS string versions of the same palette (for DOM/HTML overlays). */
export const CSS = Object.fromEntries(
  Object.entries(COLOR).map(([k, v]) => [k, '#' + v.toString(16).padStart(6, '0')]),
) as Record<keyof typeof COLOR, string>;

/** Convert a 0xRRGGBB colour into a "#rrggbb" string. */
export function hex(color: number): string {
  return '#' + (color & 0xffffff).toString(16).padStart(6, '0');
}

export const FONT = {
  // A clean geometric system stack; real webfonts land in the polish phase.
  display: '"Space Grotesk", "Segoe UI", system-ui, sans-serif',
  body: '"Inter", "Segoe UI", system-ui, sans-serif',
  mono: '"JetBrains Mono", "Cascadia Code", ui-monospace, monospace',
} as const;
