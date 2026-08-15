// ─────────────────────────────────────────────────────────────
// GLOBAL KEYBOARD STATE
// A single set of window listeners, attached ONCE for the whole app.
// Why not use Phaser's per-scene keyboard? Because a key that is held
// DOWN across a scene/level transition never fires a fresh `keydown`,
// so a freshly-created per-scene listener thinks the key is up — you
// can't move on the new level until you release and press again.
// A persistent global listener never resets, so held-key state carries
// across every level cleanly.
// ─────────────────────────────────────────────────────────────

const down = new Set<string>();
let inited = false;

// Keys the game uses — we preventDefault these so arrows/space don't
// scroll or trigger stray browser behaviour during play.
const GAME_CODES = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
  'KeyA', 'KeyD', 'KeyW', 'Space', 'Escape',
]);

export function initKeyboardState(): void {
  if (inited || typeof window === 'undefined') return;
  inited = true;

  window.addEventListener('keydown', (e) => {
    down.add(e.code);
    if (GAME_CODES.has(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    down.delete(e.code);
  });
  // If focus leaves the tab (alt-tab), drop everything so keys don't stick.
  window.addEventListener('blur', () => down.clear());
}

export function keyDown(code: string): boolean {
  return down.has(code);
}
