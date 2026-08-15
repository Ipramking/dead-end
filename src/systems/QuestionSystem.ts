// ─────────────────────────────────────────────────────────────
// QUESTION SYSTEM  (spec §7, §10)
// Bridges the SYNCHRONOUS Baby brain to the ASYNCHRONOUS question UI.
// A Baby hook (maybe_ask) calls the host fn `ask(...)`, which enqueues
// a pending question here and returns instantly (never blocks the loop).
// The GameScene notices the pending question, darkens the screen, and
// shows it. When the player answers, the choice is routed back into the
// brain (on_answer) where the real — hidden — consequences happen.
// ─────────────────────────────────────────────────────────────

export interface PendingQuestion {
  id: string;
  text: string;
  options: string[];
}

export class QuestionSystem {
  private pending: PendingQuestion | null = null;

  /** Called (indirectly) by a Baby script via the `ask` host function. */
  enqueue(id: string, text: string, options: string[]): void {
    // Clamp to a sane 2–3 options; the UI is built for that.
    const opts = options.filter((o) => o && o.length).slice(0, 3);
    this.pending = { id, text, options: opts.length ? opts : ['OK'] };
  }

  hasPending(): boolean {
    return this.pending !== null;
  }

  /** Take the pending question (if any) and clear the slot. */
  consume(): PendingQuestion | null {
    const p = this.pending;
    this.pending = null;
    return p;
  }
}
