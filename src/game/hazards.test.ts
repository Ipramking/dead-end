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

  it('a crusher is lethal on contact and moves on its cycle', () => {
    const h = new Hazard({ kind: 'crusher', x: 5, y: 8, w: 2, h: 2, axis: 'y', range: 3, speed: 170 });
    const b = new PhysicsBody(5 * TILE + 4, 8 * TILE + 4, 22, 30);
    h.update(0.01, b);
    expect(h.hits(b)).toBe(true);
    const y0 = h.top;
    for (let i = 0; i < 30; i++) h.update(0.02, b);
    expect(Math.abs(h.top - y0)).toBeGreaterThan(4); // it travelled
  });

  it('a shooter is harmless itself but fires a projectile on its interval', () => {
    const h = new Hazard({ kind: 'shooter', x: 5, y: 5, w: 1, h: 1, dirX: 0, dirY: 1, interval: 0.5, speed: 150 });
    expect(h.isLethalNow()).toBe(false);
    expect(h.tickShooter(0.2)).toBeNull();
    const p = h.tickShooter(0.4)!; // 0.6s total ≥ interval
    expect(p).not.toBeNull();
    expect(p.vy).toBeGreaterThan(0); // firing downward
  });

  it('a jump-triggered spike is inert + invisible until the player jumps near it', () => {
    const h = new Hazard({ kind: 'spike', x: 5, y: 10, w: 1, h: 1, trigger: 'jump' });
    const b = overlapping();
    b.onGround = true;
    h.update(dt, b); // grounded near it → still hidden + safe
    expect(h.isVisible()).toBe(false);
    expect(h.isLethalNow()).toBe(false);
    // Now they jump: leave the ground rising.
    b.onGround = false;
    b.vel.y = -400;
    h.update(dt, b);
    expect(h.isVisible()).toBe(true);
    expect(h.isLethalNow()).toBe(true); // it sprang and latched
  });

  it('a speed-triggered spike springs only when the player moves too fast', () => {
    const h = new Hazard({ kind: 'spike', x: 5, y: 10, w: 1, h: 1, trigger: 'speed', triggerSpeed: 200 });
    const b = overlapping();
    b.vel.x = 120; // strolling
    h.update(dt, b);
    expect(h.isLethalNow()).toBe(false);
    b.vel.x = 300; // sprinting
    h.update(dt, b);
    expect(h.isLethalNow()).toBe(true);
  });

  it('an idle-triggered spike springs after you stand still too long', () => {
    const h = new Hazard({ kind: 'spike', x: 5, y: 10, w: 1, h: 1, trigger: 'idle', triggerIdle: 0.5 });
    const b = overlapping();
    b.onGround = true;
    b.vel.x = 0;
    for (let i = 0; i < 20; i++) h.update(0.05, b); // ~1s of standing still
    expect(h.isLethalNow()).toBe(true);
  });

  it('each hazard kind reports its own death cause (§21)', () => {
    expect(new Hazard({ kind: 'spike', x: 0, y: 0 }).cause()).toBe('spike');
    expect(new Hazard({ kind: 'blade', x: 0, y: 0 }).cause()).toBe('blade');
    expect(new Hazard({ kind: 'crusher', x: 0, y: 0 }).cause()).toBe('crush');
    expect(new Hazard({ kind: 'laser', x: 0, y: 0 }).cause()).toBe('laser');
    expect(new Hazard({ kind: 'zone', x: 0, y: 0 }).cause()).toBe('zone');
    expect(new Hazard({ kind: 'shooter', x: 0, y: 0 }).cause()).toBe('projectile');
  });

  it('a land-triggered spike springs the frame the player touches down', () => {
    const h = new Hazard({ kind: 'spike', x: 5, y: 10, w: 1, h: 1, trigger: 'land' });
    const b = overlapping();
    b.onGround = false; // airborne over it
    h.update(dt, b);
    expect(h.isLethalNow()).toBe(false);
    b.onGround = true; // just landed
    h.update(dt, b);
    expect(h.isLethalNow()).toBe(true);
  });

  it('a move-triggered spike springs when the player moves within range', () => {
    const h = new Hazard({ kind: 'spike', x: 5, y: 10, w: 1, h: 1, trigger: 'move' });
    const b = overlapping();
    b.vel.x = 0;
    h.update(dt, b);
    expect(h.isLethalNow()).toBe(false);
    b.vel.x = 40;
    h.update(dt, b);
    expect(h.isLethalNow()).toBe(true);
  });

  it('a backtrack spike springs only when the player turns back after passing', () => {
    const h = new Hazard({ kind: 'spike', x: 5, y: 10, w: 1, h: 1, trigger: 'backtrack', triggerRange: 6 });
    const passing = new PhysicsBody(8 * TILE, 10 * TILE + 2, 22, 30); // moved past to the right
    passing.vel.x = 60;
    h.update(dt, passing);
    expect(h.isLethalNow()).toBe(false);
    const returning = new PhysicsBody(6 * TILE, 10 * TILE + 2, 22, 30); // coming back left
    returning.vel.x = -60;
    h.update(dt, returning);
    expect(h.isLethalNow()).toBe(true);
  });

  it('a timer trap arms after its delay regardless of the player', () => {
    const h = new Hazard({ kind: 'spike', x: 5, y: 10, w: 1, h: 1, trigger: 'timer', triggerDelay: 0.5 });
    const far = new PhysicsBody(40 * TILE, 10 * TILE, 22, 30); // nowhere near it
    h.update(0.2, far);
    expect(h.isLethalNow()).toBe(false);
    for (let i = 0; i < 6; i++) h.update(0.1, far); // >0.5s total
    expect(h.isLethalNow()).toBe(true);
  });

  it('a cooldown trap re-disarms so it can pulse and fire again', () => {
    const h = new Hazard({ kind: 'spike', x: 5, y: 10, w: 1, h: 1, trigger: 'move', cooldown: 0.5 });
    const b = overlapping();
    b.vel.x = 40;
    h.update(dt, b);
    expect(h.isLethalNow()).toBe(true);     // sprang
    b.vel.x = 0;
    for (let i = 0; i < 40; i++) h.update(0.02, b); // ~0.8s of stillness > cooldown
    expect(h.isLethalNow()).toBe(false);    // cooled back down / disarmed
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
