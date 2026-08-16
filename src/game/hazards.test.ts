import { describe, expect, it } from 'vitest';
import { Hazard } from './hazards';
import { PhysicsBody } from '../physics/PhysicsBody';
import { TILE } from '../core/constants';

// A body sitting right inside a hazard at tile (5, 10).
const overlapping = () => new PhysicsBody(5 * TILE + 2, 10 * TILE + 2, 22, 30);
const dt = 1 / 60;

describe('deceptive hazards (design §5) — same look, different rules', () => {
  it('a normal spike kills on contact', () => {
    const h = new Hazard({ kind: 'spike', x: 5, y: 10, w: 1, h: 1 });
    const b = overlapping();
    h.update(dt, b);
    expect(h.hits(b)).toBe(true);
  });

  it('a fake spike looks dangerous but is harmless', () => {
    const h = new Hazard({ kind: 'spike', x: 5, y: 10, w: 1, h: 1, harmless: true });
    const b = overlapping();
    h.update(dt, b);
    expect(h.isVisible()).toBe(true);
    expect(h.hits(b)).toBe(false);
  });

  it('a delayed spike arms only AFTER you pass it (backtrack trap)', () => {
    const h = new Hazard({ kind: 'spike', x: 5, y: 10, w: 1, h: 1, armAfterPass: true });
    const before = new PhysicsBody(3 * TILE, 10 * TILE + 2, 22, 30); // still left of it
    h.update(dt, before);
    expect(h.isLethalNow()).toBe(false);
    const after = new PhysicsBody(8 * TILE, 10 * TILE + 2, 22, 30); // now past it
    h.update(dt, after);
    expect(h.isLethalNow()).toBe(true);
  });

  it('a safe-to-land spike: landing on top is fine, sides kill', () => {
    const h = new Hazard({ kind: 'spike', x: 5, y: 10, w: 1, h: 1, landable: true });
    const landing = new PhysicsBody(5 * TILE + 2, 10 * TILE - 26, 22, 30); // feet at the top
    landing.vel.y = 120; // coming down
    h.update(dt, landing);
    expect(h.hits(landing)).toBe(false);

    const fromSide = overlapping();
    fromSide.vel.y = -60; // moving up into it
    h.update(dt, fromSide);
    expect(h.hits(fromSide)).toBe(true);
  });

  it('an invisible zone is unseen but lethal (collision ≠ visual, §6)', () => {
    const h = new Hazard({ kind: 'zone', x: 5, y: 10, w: 1, h: 1 });
    const b = overlapping();
    h.update(dt, b);
    expect(h.isVisible()).toBe(false);
    expect(h.hits(b)).toBe(true);
  });

  it('a laser is lethal only while its beam is on', () => {
    const h = new Hazard({ kind: 'laser', x: 5, y: 8, w: 1, h: 4, onTime: 0.5, offTime: 0.5, phase: 0 });
    const b = new PhysicsBody(5 * TILE + 2, 9 * TILE, 22, 30); // inside the beam
    h.update(0.01, b);
    expect(h.hits(b)).toBe(true); // beam on at t≈0
    for (let i = 0; i < 60; i++) h.update(0.01, b); // advance ~0.6s → off window
    expect(h.isLethalNow()).toBe(false);
  });

  it('a conditional hazard is lethal only while its channel matches', () => {
    const channels: Record<string, boolean> = { trap: false };
    const h = new Hazard({ kind: 'spike', x: 5, y: 10, w: 1, h: 1, channel: 'trap' });
    h.bindChannels(channels);
    const b = overlapping();
    h.update(dt, b);
    expect(h.hits(b)).toBe(false); // off → safe
    channels.trap = true;
    expect(h.hits(b)).toBe(true); // on → lethal
  });
});
