import { describe, expect, it } from 'vitest';
import { planFor } from './levelPlan';

describe('level plan — the 250-level curve', () => {
  it('marks the milestone wall levels and makes them bigger', () => {
    expect(planFor(100).special).toBe('wall');
    expect(planFor(200).special).toBe('wall');
    // A wall is longer/denser than a nearby ordinary level.
    expect(planFor(100).pathLength).toBeGreaterThan(planFor(97).pathLength);
    expect(planFor(100).trapTarget).toBeGreaterThan(planFor(97).trapTarget);
  });

  it('level 250 is the peaceful finale with no traps', () => {
    const p = planFor(250);
    expect(p.special).toBe('peaceful');
    expect(p.trapTarget).toBe(0);
  });

  it('difficulty and size climb with progression', () => {
    expect(planFor(200).difficulty).toBeGreaterThan(planFor(10).difficulty);
    expect(planFor(200).pathLength).toBeGreaterThan(planFor(10).pathLength);
  });

  it('mechanics unlock on the ramp, not before', () => {
    expect(planFor(5).mechanics.blades).toBe(false);
    expect(planFor(20).mechanics.blades).toBe(true);
    expect(planFor(10).mechanics.hidden).toBe(false);
    expect(planFor(60).mechanics.hidden).toBe(true);
  });
});
