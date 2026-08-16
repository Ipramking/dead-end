import { describe, expect, it } from 'vitest';
import { TUTORIALS } from './tutorials';
import { portalReachable } from '../reach';

describe('hand-authored tutorials 6–29', () => {
  it('cover levels 6..29 in order', () => {
    expect(TUTORIALS.map((t) => t.id)).toEqual(
      Array.from({ length: 24 }, (_, i) => 6 + i),
    );
  });

  it('each has exactly one spawn and one portal', () => {
    for (const t of TUTORIALS) {
      const flat = t.grid.join('');
      expect((flat.match(/P/g) || []).length, `level ${t.id} spawn`).toBe(1);
      expect((flat.match(/E/g) || []).length, `level ${t.id} portal`).toBe(1);
    }
  });

  it('are all beatable (portal reachable from spawn)', () => {
    for (const t of TUTORIALS) {
      expect(portalReachable(t), `level ${t.id} "${t.name}" reachable`).toBe(true);
    }
  });
});
