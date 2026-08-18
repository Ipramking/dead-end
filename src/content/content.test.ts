import { describe, expect, it } from 'vitest';
import { QUESTIONS, pickQuestion } from './questionPool';
import { DIALOGUE, pickLine } from './dialoguePool';

const VALID = new Set([
  'none', 'heal', 'grant', 'grant_many', 'hurt', 'reveal', 'reverse',
  'hazards_add', 'hazards_clear', 'kill', 'skip',
  'gravity_flip', 'moon', 'heavy', 'hide_exit',
]);

describe('content pools — the game has a lot to say', () => {
  it('offers 150+ random questions', () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(150);
  });

  it('offers 150+ dialogue lines', () => {
    expect(DIALOGUE.length).toBeGreaterThanOrEqual(150);
  });

  it('every question is well-formed with valid effects', () => {
    const ids = new Set<string>();
    for (const q of QUESTIONS) {
      expect(q.text.length).toBeGreaterThan(0);
      expect(q.choices.length).toBeGreaterThanOrEqual(2);
      expect(ids.has(q.id)).toBe(false); // unique ids
      ids.add(q.id);
      for (const c of q.choices) {
        expect(c.label.length).toBeGreaterThan(0);
        expect(VALID.has(c.effect)).toBe(true);
      }
    }
  });

  it('every dialogue effect (when present) is valid', () => {
    for (const l of DIALOGUE) {
      expect(l.text.length).toBeGreaterThan(0);
      if (l.effect) expect(VALID.has(l.effect)).toBe(true);
    }
  });

  it('pickQuestion avoids repeats until the pool is exhausted', () => {
    const rng = () => Math.random();
    const asked = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const q = pickQuestion(300, rng, asked);
      expect(asked.has(q.id)).toBe(false);
      asked.add(q.id);
    }
  });

  it('pickLine respects minLevel gating', () => {
    // A low level should never surface a line gated to a much higher level.
    for (let i = 0; i < 60; i++) {
      const l = pickLine(5, () => Math.random());
      expect((l.minLevel ?? 0)).toBeLessThanOrEqual(5);
    }
  });
});
