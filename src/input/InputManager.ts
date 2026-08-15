// ─────────────────────────────────────────────────────────────
// INPUT MANAGER  (spec §1, §36)
// Turns raw device input into an abstract "intent" the Player reads.
// Reads from a persistent GLOBAL keyboard listener (see keyboardState)
// so held keys survive level transitions — no more "dead controls on a
// new level". Touch buttons and control-reversal layer on top here.
//
// Desktop: A/Left ←  D/Right →  Space/W/Up = jump  Esc = pause.
// ─────────────────────────────────────────────────────────────

import { keyDown } from './keyboardState';

export class InputManager {
  private jumpLatched = false;
  private pauseLatched = false;
  private prevJumpDown = false;
  private prevPauseDown = false;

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

    const pauseDown = keyDown('Escape');
    if (pauseDown && !this.prevPauseDown) this.pauseLatched = true;
    this.prevPauseDown = pauseDown;
  }

  private rawJumpDown(): boolean {
    return keyDown('Space') || keyDown('KeyW') || keyDown('ArrowUp') || this.touchJumpHeld;
  }

  /** -1 left, +1 right, 0 none. Inverted while `reversed` is on. */
  moveX(): number {
    let x = 0;
    if (keyDown('ArrowLeft') || keyDown('KeyA') || this.touchLeft) x -= 1;
    if (keyDown('ArrowRight') || keyDown('KeyD') || this.touchRight) x += 1;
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
  setTouch(state: { left?: boolean; right?: boolean; jump?: boolean }): void {
    if (state.left !== undefined) this.touchLeft = state.left;
    if (state.right !== undefined) this.touchRight = state.right;
    if (state.jump !== undefined) {
      if (state.jump && !this.touchJumpHeld) this.jumpLatched = true;
      this.touchJumpHeld = state.jump;
    }
  }
}
