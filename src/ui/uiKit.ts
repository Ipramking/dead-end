// ─────────────────────────────────────────────────────────────
// UI KIT — shared, on-brand building blocks so every screen shares
// one visual language (spec §47: consistent typography & hierarchy).
// Everything pulls colour from the theme; nothing hardcodes a hex.
// ─────────────────────────────────────────────────────────────

import Phaser from 'phaser';
import { COLOR, FONT, hex } from '../core/theme';

export interface ButtonOptions {
  size?: number;
  color?: number;
  hover?: number;
  emphasis?: boolean; // large primary action (e.g. PLAY)
}

export interface Button {
  container: Phaser.GameObjects.Container;
  setEnabled(on: boolean): void;
}

/** A crisp text button with hover + press feedback and a keyboard-free
 *  pointer flow. Works on touch and mouse. */
export function makeButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  opts: ButtonOptions = {},
): Button {
  const size = opts.size ?? (opts.emphasis ? 40 : 24);
  const base = opts.color ?? (opts.emphasis ? COLOR.text : COLOR.text2);
  const hover = opts.hover ?? (opts.emphasis ? COLOR.interactive : COLOR.text);

  const text = scene.add
    .text(0, 0, label, {
      fontFamily: FONT.display,
      fontSize: `${size}px`,
      color: hex(base),
    })
    .setOrigin(0.5)
    .setLetterSpacing(opts.emphasis ? 6 : 3);

  const container = scene.add.container(x, y, [text]);
  // Letter-spacing isn't fully counted in text.width, so add it back plus a
  // generous pad — the clickable box must be at least as wide as the glyphs,
  // with comfortable slop for imprecise mouse/touch input.
  const letterPad = label.length * (opts.emphasis ? 6 : 3);
  const w = Math.max(text.width + letterPad + 96, opts.emphasis ? 260 : 220);
  const h = (opts.emphasis ? text.height + 44 : text.height + 34);
  container.setSize(w, h);
  container.setInteractive(
    new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h),
    Phaser.Geom.Rectangle.Contains,
  );
  if (container.input) container.input.cursor = 'pointer'; // hand cursor

  let enabled = true;
  const setColor = (c: number) => text.setColor(hex(c));

  container.on('pointerover', () => {
    if (!enabled) return;
    setColor(hover);
    scene.tweens.add({ targets: container, scale: 1.06, duration: 120, ease: 'Quad.out' });
  });
  container.on('pointerout', () => {
    if (!enabled) return;
    setColor(base);
    scene.tweens.add({ targets: container, scale: 1, duration: 120, ease: 'Quad.out' });
  });
  container.on('pointerdown', () => {
    if (!enabled) return;
    scene.tweens.add({ targets: container, scale: 0.94, duration: 70, yoyo: true });
  });
  container.on('pointerup', () => {
    if (enabled) onClick();
  });

  return {
    container,
    setEnabled(on: boolean) {
      enabled = on;
      container.setAlpha(on ? 1 : 0.4);
      text.setColor(hex(on ? base : COLOR.textMuted));
    },
  };
}

/** A full-screen dark veil used behind overlays. */
export function veil(scene: Phaser.Scene, alpha = 0.72): Phaser.GameObjects.Rectangle {
  const { width, height } = scene.scale;
  return scene.add
    .rectangle(width / 2, height / 2, width, height, COLOR.bg, alpha)
    .setScrollFactor(0)
    .setDepth(1000);
}
