import { describe, expect, it } from 'vitest';
import { DynamicObject } from './dynamics';

describe('reactive platforms', () => {
  it('a "ridden" mover stays perfectly still until the player lands on it', () => {
    const m = new DynamicObject({ type: 'mover', x: 5, y: 5, w: 3, h: 0.5, axis: 'x', range: 4, speed: 80, startWhen: 'ridden' });
    const x0 = m.x;
    // Not ridden yet → no motion no matter how long.
    for (let i = 0; i < 60; i++) m.update(1 / 60);
    expect(m.x).toBe(x0);

    // The player lands on it → next updates start carrying it.
    m.notifyStanding();
    for (let i = 0; i < 30; i++) { m.update(1 / 60); if (i < 29) m.notifyStanding(); }
    expect(Math.abs(m.x - x0)).toBeGreaterThan(2);
  });

  it('a normal mover moves from the start', () => {
    const m = new DynamicObject({ type: 'mover', x: 5, y: 5, w: 3, h: 0.5, axis: 'x', range: 4, speed: 80 });
    const x0 = m.x;
    for (let i = 0; i < 20; i++) m.update(1 / 60);
    expect(Math.abs(m.x - x0)).toBeGreaterThan(1);
  });
});
