import { describe, expect, it } from 'vitest';
import { SET_PIECES } from './setpieces';
import { dataFor } from '../registry';
import { portalReachable } from '../reach';

describe('environmental-psychology set-pieces (§25, §38)', () => {
  it('override the composer at their level numbers and stay beatable', () => {
    for (const [numStr, make] of Object.entries(SET_PIECES)) {
      const n = Number(numStr);
      const data = make();
      // dataFor returns the curated level, not the composed one.
      expect(dataFor(n).name).toBe(data.name);
      expect(dataFor(n).signature).toBe(data.signature);
      // Exactly one spawn + portal, and provably reachable.
      const flat = data.grid.join('');
      expect((flat.match(/P/g) || []).length).toBe(1);
      expect((flat.match(/E/g) || []).length).toBe(1);
      expect(portalReachable(data), `${data.name} reachable`).toBe(true);
    }
  });

  it('"Pins" is a wall of spikes that are ALL harmless', () => {
    const pins = SET_PIECES[88]();
    const spikes = pins.hazards ?? [];
    expect(spikes.length).toBeGreaterThan(20);
    expect(spikes.every((h) => h.harmless === true)).toBe(true);
  });

  it('"The Obvious Way" — the visible exit is a decoy, the real one is elsewhere', () => {
    const lvl = SET_PIECES[133]();
    expect((lvl.fakePortals ?? []).length).toBe(1); // the lying exit
  });
});
