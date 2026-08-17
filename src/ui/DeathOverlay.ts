// ─────────────────────────────────────────────────────────────
// DEATH OVERLAY  (spec §30, §31)
// Death is part of the personality — never a flat "YOU DIED" every
// time. The message varies with how much you've died and how. Buttons
// RETRY / QUIT. Any line the Baby brain said (via on_death) is shown
// beneath, italic, like the game muttering at you.
// ─────────────────────────────────────────────────────────────

import Phaser from 'phaser';
import { COLOR, FONT, hex } from '../core/theme';
import type { DeathCause } from '../core/types';
import { makeButton, veil } from './uiKit';

const FIRST = ['THAT WAS UNFORTUNATE.'];
const EARLY = ['YOU DIED.', 'NOPE.', 'DEAD.', 'THAT WAS UNFORTUNATE.'];
const MANY = ["YOU REALLY THOUGHT THAT WOULD WORK?", 'I WARNED YOU.', 'STILL HERE, THEN.'];

// Cause-specific flavour so a laser death doesn't read like a fall (§21).
const CAUSE_LINES: Partial<Record<DeathCause, string[]>> = {
  void: ['DOWN YOU GO.', 'INTO THE DARK.'],
  trapdoor: ['THE FLOOR LIED.', 'IT OPENED UNDER YOU.'],
  gravity: ['UP WAS A MISTAKE.', 'WRONG WAY DOWN.'],
  crush: ['FLAT.', 'SQUISH.'],
  blade: ['SLICED.', 'NEATLY DONE.'],
  laser: ['WELL DONE.', 'MEDIUM RARE.'],
  projectile: ['CAUGHT ONE.', 'INCOMING.'],
  zone: ['NOTHING WAS THERE. SOMETHING WAS.', 'THE EMPTY SPACE BIT.'],
};

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function messageFor(deaths: number, cause: DeathCause): string {
  if (deaths >= 8) return pick(MANY);          // escalation trumps flavour
  const lines = CAUSE_LINES[cause];
  if (lines) return pick(lines);               // cause-specific taunt
  return deaths <= 1 ? pick(FIRST) : pick(EARLY);
}

// The game keeps a running, escalating count of your deaths ON THIS LEVEL —
// frustration turned into a badge, and a running joke (spec §20).
const ATTEMPT_SNARK: Record<number, string> = {
  5: 'Warming up.',
  10: 'Stubborn.',
  20: 'Impressive commitment.',
  35: 'This one, then.',
  50: 'I admire the persistence. A little.',
  75: 'We live here now.',
  100: 'On THIS level. Extraordinary.',
};

export interface DeathOptions {
  cause: DeathCause;
  deaths: number;
  /** Deaths on THIS level (the attempt number that just failed). */
  attempts?: number;
  sayLine?: string;
  /** True when this death spent the last heart → bounce to checkpoint. */
  outOfHearts?: boolean;
  /** The checkpoint level the player returns to when out of hearts. */
  checkpointLevel?: number;
  onRetry: () => void;
  onQuit: () => void;
}

export class DeathOverlay {
  private group: Phaser.GameObjects.GameObject[] = [];

  constructor(private scene: Phaser.Scene) {}

  show(opts: DeathOptions): void {
    const { width, height } = this.scene.scale;
    const v = veil(this.scene, 0.8);

    const titleText = opts.outOfHearts ? 'OUT OF HEARTS.' : messageFor(opts.deaths, opts.cause);
    const title = this.scene.add
      .text(width / 2, height / 2 - 70, titleText, {
        fontFamily: FONT.display,
        fontSize: '46px',
        color: hex(COLOR.danger),
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1001)
      .setLetterSpacing(4);

    // Shrink long messages so they never run off the screen edges.
    const fit = Math.min(1, (width - 60) / Math.max(1, title.width));

    // Entrance: snap in with a tiny overshoot + screen kick handled by scene.
    title.setScale(fit * 0.85);
    this.scene.tweens.add({ targets: title, scale: fit, duration: 220, ease: 'Back.out' });

    this.group.push(v, title);

    // Sub-line: the game's muttered comment, or where you're being sent.
    const sub = opts.outOfHearts
      ? `Back to checkpoint — level ${String(opts.checkpointLevel ?? 1).padStart(3, '0')}.`
      : opts.sayLine
        ? `“${opts.sayLine}”`
        : undefined;
    if (sub) {
      const line = this.scene.add
        .text(width / 2, height / 2 - 22, sub, {
          fontFamily: FONT.body,
          fontSize: '18px',
          color: hex(COLOR.text2),
          fontStyle: 'italic',
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(1001)
        .setAlpha(0);
      this.scene.tweens.add({ targets: line, alpha: 1, delay: 260, duration: 320 });
      this.group.push(line);
    }

    // Attempt tally with escalating snark at milestones — a badge, not shame.
    if (!opts.outOfHearts && opts.attempts && opts.attempts >= 2) {
      const snark = ATTEMPT_SNARK[opts.attempts];
      const label = `ATTEMPT #${opts.attempts}${snark ? '   —   ' + snark : ''}`;
      const at = this.scene.add
        .text(width / 2, height / 2 + 12, label, {
          fontFamily: FONT.mono,
          fontSize: '14px',
          color: hex(snark ? COLOR.warning : COLOR.textMuted),
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(1001)
        .setAlpha(0);
      this.scene.tweens.add({ targets: at, alpha: 1, delay: 340, duration: 300 });
      this.group.push(at);
    }

    const retryLabel = opts.outOfHearts ? 'CONTINUE' : 'RETRY';
    const retry = makeButton(this.scene, width / 2, height / 2 + 48, retryLabel, () => {
      this.hide();
      opts.onRetry();
    }, { emphasis: true });
    const quit = makeButton(this.scene, width / 2, height / 2 + 104, 'QUIT', () => {
      this.hide();
      opts.onQuit();
    });
    retry.container.setScrollFactor(0).setDepth(1001);
    quit.container.setScrollFactor(0).setDepth(1001);
    this.group.push(retry.container, quit.container);
  }

  private hide(): void {
    for (const o of this.group) o.destroy();
    this.group = [];
  }
}
