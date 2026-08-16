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

import { getGame } from './GameManager';

export function getPaletteColor(baseColor: number): number {
  try {
    const game = getGame();
    if (!game || !game.save) return baseColor;
    const settings = game.save.get().settings;
    if (!settings || !settings.colorblind || settings.colorblind === 'none') return baseColor;
    
    const mode = settings.colorblind;
    if (mode === 'protanopia') {
      if (baseColor === COLOR.danger) return 0x0072b2; // blue
      if (baseColor === COLOR.success) return 0xf0e442; // yellow
      if (baseColor === COLOR.interactive) return 0x56b4e9; // sky blue
      if (baseColor === COLOR.warning) return 0xe69f00; // orange
    }
    if (mode === 'deuteranopia') {
      if (baseColor === COLOR.danger) return 0xd55e00; // vermillion
      if (baseColor === COLOR.success) return 0x009e73; // bluish green
      if (baseColor === COLOR.interactive) return 0x0072b2; // blue
      if (baseColor === COLOR.warning) return 0xf0e442; // yellow
    }
    if (mode === 'tritanopia') {
      if (baseColor === COLOR.danger) return 0xd55e00; // red-orange
      if (baseColor === COLOR.success) return 0x009e73; // green
      if (baseColor === COLOR.interactive) return 0xf0e442; // yellow
      if (baseColor === COLOR.warning) return 0xcc79a7; // reddish purple
    }
  } catch (e) {
    // Game/Save not ready yet during boot
  }
  return baseColor;
}
