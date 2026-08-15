// ─────────────────────────────────────────────────────────────
// THEME — the one source of truth for colour and type.
// Master spec §17. Baked here so nothing in the UI hardcodes a hex.
// Biomes recolour the *environment* layer only (see game/Level).
// ─────────────────────────────────────────────────────────────

/** Numeric colours for Phaser (0xRRGGBB). From the official design sheet
 *  (§9 palette): dark industrial base + high-contrast neon accents. This is
 *  the ONE visual identity — no per-biome palettes. */
export const COLOR = {
  bg: 0x0b0d11,
  bgDeep: 0x151822,
  surface: 0x1f2430,
  surfaceElevated: 0x2b2f3e,
  text: 0xffffff,
  text2: 0xa6a9a6,
  textMuted: 0x6b6f7a,
  danger: 0xff3b3b,
  warning: 0xffa800,
  success: 0x00e676,
  interactive: 0x00d1ff,
  accent: 0x98ccff,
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
