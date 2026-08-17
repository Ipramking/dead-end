// ─────────────────────────────────────────────────────────────
// INPUT MANAGER  (spec §1, §36)
// Turns raw device input into an abstract "intent" the Player reads.
// Reads from a persistent GLOBAL keyboard listener (see keyboardState)
// so held keys survive level transitions — no more "dead controls on a
// new level". Touch buttons and control-reversal layer on top here.
//
// Desktop: A/Left ←  D/Right →  Space/W/Up = jump  Esc = pause.
// Gamepad: left stick / D-pad = move, A (button 0) / D-pad-up = jump,
//   Start (button 9) = pause. Polled via the browser Gamepad API.
// ─────────────────────────────────────────────────────────────

import { keyDown } from './keyboardState';

const STICK_DEADZONE = 0.35;

/** The first connected gamepad, or null (browser Gamepad API — no Phaser dep). */
function pad(): Gamepad | null {
  const gps = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
  for (const g of gps) if (g && g.connected) return g;
  return null;
}

function padButton(i: number): boolean {
  const g = pad();
  return !!g && !!g.buttons[i]?.pressed;
}

/** -1 / 0 / +1 from the left stick or D-pad. */
function padMoveX(): number {
  const g = pad();
  if (!g) return 0;
  const ax = g.axes[0] ?? 0;
  if (ax < -STICK_DEADZONE || g.buttons[14]?.pressed) return -1; // left / D-pad ←
  if (ax > STICK_DEADZONE || g.buttons[15]?.pressed) return 1;   // right / D-pad →
  return 0;
}

export class InputManager {
  private jumpLatched = false;
  private pauseLatched = false;
  private dashLatched = false;
  private prevJumpDown = false;
  private prevPauseDown = false;
  private prevDashDown = false;

  // Virtual state from on-screen touch controls (spec §36).
  private touchLeft = false;
  private touchRight = false;
  private touchJumpHeld = false;

  // A question consequence can invert left/right (spec §11).
  private reversed = false;

  /** Poll once per render frame to update press-edge latches. */
  update(): void {
    const jumpDown = this.rawJumpDown();
    if (jumpDown && !this.prevJumpDown) this.jumpLatched = true;
    this.prevJumpDown = jumpDown;

    const pauseDown = keyDown('Escape') || padButton(9); // gamepad Start
    if (pauseDown && !this.prevPauseDown) this.pauseLatched = true;
    this.prevPauseDown = pauseDown;

    // Dash: Shift on keyboard, X / bumper on a gamepad.
    const dashDown = keyDown('ShiftLeft') || keyDown('ShiftRight') || padButton(2) || padButton(5);
    if (dashDown && !this.prevDashDown) this.dashLatched = true;
    this.prevDashDown = dashDown;
  }

  /** True once per physical dash press. */
  consumeDashPress(): boolean {
    if (this.dashLatched) {
      this.dashLatched = false;
      return true;
    }
    return false;
  }

  private rawJumpDown(): boolean {
    return keyDown('Space') || keyDown('KeyW') || keyDown('ArrowUp') || this.touchJumpHeld
      || padButton(0) || padButton(12); // gamepad A / D-pad up
  }

  /** -1 left, +1 right, 0 none. Inverted while `reversed` is on. */
  moveX(): number {
    let x = 0;
    if (keyDown('ArrowLeft') || keyDown('KeyA') || this.touchLeft) x -= 1;
    if (keyDown('ArrowRight') || keyDown('KeyD') || this.touchRight) x += 1;
    x = Math.sign(x + padMoveX());
    return this.reversed ? -x : x;
  }

  jumpHeld(): boolean {
    return this.rawJumpDown();
  }

  /** True once per physical jump press. */
  consumeJumpPress(): boolean {
    if (this.jumpLatched) {
      this.jumpLatched = false;
      return true;
    }
    return false;
  }

  consumePausePress(): boolean {
    if (this.pauseLatched) {
      this.pauseLatched = false;
      return true;
    }
    return false;
  }

  /** Invert horizontal controls (a question consequence). */
  setReversed(on: boolean): void {
    this.reversed = on;
  }

  get isReversed(): boolean {
    return this.reversed;
  }

  // ── touch hooks (used by the on-screen controls) ──────────
  setTouch(state: { left?: boolean; right?: boolean; jump?: boolean; dash?: boolean }): void {
    if (state.left !== undefined) this.touchLeft = state.left;
    if (state.right !== undefined) this.touchRight = state.right;
    if (state.jump !== undefined) {
      if (state.jump && !this.touchJumpHeld) this.jumpLatched = true;
      this.touchJumpHeld = state.jump;
    }
    if (state.dash) this.dashLatched = true; // an on-screen dash button can pulse this
  }
}
