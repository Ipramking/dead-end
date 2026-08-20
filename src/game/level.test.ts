import { describe, expect, it } from 'vitest';
import { LevelManager } from './LevelManager';
import { Level } from './Level';
import { LEVEL_01 } from './levels/level01';
import { LEVEL_02 } from './levels/level02';
import { LEVEL_04 } from './levels/level04';
import { LEVEL_06 } from './levels/level06';
import { LEVEL_07 } from './levels/level07';
import { LEVEL_08 } from './levels/level08';
import { LEVEL_09 } from './levels/level09';
import { LEVEL_10 } from './levels/level10';
import { LEVEL_11 } from './levels/level11';
import { LEVEL_12 } from './levels/level12';
import { LEVEL_13 } from './levels/level13';
import { LEVEL_14 } from './levels/level14';
import { LEVEL_15 } from './levels/level15';
import { LEVEL_16 } from './levels/level16';
import { LEVEL_18 } from './levels/level18';
import { LEVEL_19 } from './levels/level19';
import { biomeFor } from './biomes';
import { PhysicsBody } from '../physics/PhysicsBody';
import { TILE } from '../core/constants';
import type { LevelData } from '../core/types';

describe('checkpoints — where you land when you run out of hearts', () => {
  const lm = new LevelManager();

  it('levels below 10 fall back to level 1', () => {
    expect(lm.checkpointFor(1)).toBe(1);
    expect(lm.checkpointFor(5)).toBe(1);
    expect(lm.checkpointFor(9)).toBe(1);
  });

  it('otherwise falls back to the nearest lower multiple of 10', () => {
    expect(lm.checkpointFor(10)).toBe(10);
    expect(lm.checkpointFor(17)).toBe(10);
    expect(lm.checkpointFor(20)).toBe(20);
    expect(lm.checkpointFor(38)).toBe(30);
    expect(lm.checkpointFor(101)).toBe(100);
  });
});

describe('level parsing — trigger tiles', () => {
  it('level 01 is interaction-free (no plates before level 30)', () => {
    const lvl = new Level(LEVEL_01);
    expect(lvl.plates.length).toBe(0);
  });

  it('level 02 exposes the four gravity flip pads (the flip corridor)', () => {
    const lvl = new Level(LEVEL_02);
    expect(lvl.gravityPads.length).toBe(4);
    expect(lvl.plates.length).toBe(0);
  });

  it('level 06 parses its hidden-spike vocabulary (rebuilt, verified beatable)', () => {
    const lvl = new Level(LEVEL_06);
    expect(lvl.hazards.length).toBe(15);
    expect(lvl.checkpoints.length).toBe(1);
  });

  it('level 07 parses its floor-lies dynamics (fake / falling / vanish)', () => {
    const lvl = new Level(LEVEL_07);
    expect(lvl.dynamics.length).toBe(3);
    expect(lvl.dynamics.map((d) => d.type).sort()).toEqual(['fake', 'falling', 'vanish']);
    expect(lvl.checkpoints.length).toBe(1);
  });

  it('level 08 parses correctly with deceptive spikes and state-changing channels', () => {
    const lvl = new Level(LEVEL_08);
    expect(lvl.hazards.length).toBe(32); // 32 hazards configured in LEVEL_08
    expect(lvl.dynamics.length).toBe(2);
    expect(lvl.switches.length).toBe(1);
    expect(lvl.checkpoints.length).toBe(1);
  });

  it('level 09 parses its deceptive terrain (rebuilt, verified beatable)', () => {
    const lvl = new Level(LEVEL_09);
    expect(lvl.hazards.length).toBe(3);
    expect(lvl.dynamics.length).toBe(6); // falling×2, mover×2, fake, vanish
    expect(lvl.checkpoints.length).toBe(1);
  });

  it('level 10 parses correctly with spatial traversal dynamics', () => {
    const lvl = new Level(LEVEL_10);
    expect(lvl.hazards.length).toBe(4); // 4 hazards configured in LEVEL_10
    expect(lvl.dynamics.length).toBe(3);
    expect(lvl.switches.length).toBe(1);
    expect(lvl.checkpoints.length).toBe(1);
  });

  it('level 11 parses correctly with environmental destruction collapse dynamics', () => {
    const lvl = new Level(LEVEL_11);
    expect(lvl.hazards.length).toBe(3); // 3 hazards configured in LEVEL_11
    expect(lvl.dynamics.length).toBe(16);
    expect(lvl.checkpoints.length).toBe(1);
  });

  it('level 12 parses correctly with moving terrain and teleport network dynamics', () => {
    const lvl = new Level(LEVEL_12);
    expect(lvl.hazards.length).toBe(7); // 7 hazards configured in LEVEL_12
    expect(lvl.dynamics.length).toBe(7); // maze movers replaced by a solid climb
    expect(lvl.teleporters.length).toBe(2);
    expect(lvl.checkpoints.length).toBe(1);
  });

  it('level 13 parses correctly with closing wall and collapsing platform dynamics', () => {
    const lvl = new Level(LEVEL_13);
    expect(lvl.hazards.length).toBe(5); // 5 hazards configured in LEVEL_13
    expect(lvl.dynamics.length).toBe(12);
    expect(lvl.teleporters.length).toBe(2);
    expect(lvl.switches.length).toBe(1);
    expect(lvl.checkpoints.length).toBe(1);
  });

  it('level 14 parses correctly with choice forks, fake portals, and reactive dynamics', () => {
    const lvl = new Level(LEVEL_14);
    expect(lvl.hazards.length).toBe(12); // 12 hazards configured in LEVEL_14
    expect(lvl.dynamics.length).toBe(13);
    expect(lvl.teleporters.length).toBe(5);
    expect(lvl.checkpoints.length).toBe(1);
  });

  it('level 15 parses correctly with deceptive terrain, portals, and hazards', () => {
    const lvl = new Level(LEVEL_15);
    expect(lvl.hazards.length).toBe(16);
    expect(lvl.dynamics.length).toBe(17);
    expect(lvl.teleporters.length).toBe(3);
    expect(lvl.checkpoints.length).toBe(3);
  });

  it('level 16 parses correctly with momentum terrain, closing doors, and speed traps', () => {
    const lvl = new Level(LEVEL_16);
    expect(lvl.hazards.length).toBe(17);
    expect(lvl.dynamics.length).toBe(21);
    expect(lvl.teleporters.length).toBe(2);
    expect(lvl.checkpoints.length).toBe(3);
  });

  it('level 18 parses correctly with reactive floor dynamics, gravity flip, and chase blades', () => {
    const lvl = new Level(LEVEL_18);
    expect(lvl.hazards.length).toBe(17);
    expect(lvl.dynamics.length).toBe(28);
    expect(lvl.teleporters.length).toBe(1);
    expect(lvl.checkpoints.length).toBe(2);
  });

  it('level 19 parses correctly with state-dependent doors, ejectors, and backtrack loop teleporters', () => {
    const lvl = new Level(LEVEL_19);
    expect(lvl.hazards.length).toBe(16);
    expect(lvl.dynamics.length).toBe(12);
    expect(lvl.teleporters.length).toBe(3);
    expect(lvl.checkpoints.length).toBe(2);
  });
});

describe('switches, doors, teleporters', () => {
  it('a door opens/closes with its switch channel', () => {
    const lvl = new Level(LEVEL_04);
    const door = lvl.dynamics.find((d) => d.type === 'door')!;
    expect(door).toBeTruthy();
    // Channel starts off → gate is shut (solid).
    expect(door.isSolidNow()).toBe(true);
    lvl.toggleChannel('teleporter_active');
    expect(door.isSolidNow()).toBe(false); // open
    lvl.toggleChannel('teleporter_active');
    expect(door.isSolidNow()).toBe(true); // shut again
  });

  it('level 04 wires a switch and a teleporter', () => {
    const lvl = new Level(LEVEL_04);
    expect(lvl.switches.length).toBe(3);
    expect(lvl.teleporters.length).toBe(2);
    expect(lvl.teleporters[0].toX).toBe(35);
  });
});

describe('fake portals — decoy exits', () => {
  it('parses and detects a decoy-portal touch', () => {
    const data: LevelData = {
      id: 1, name: 't', world: 1,
      grid: ['....', '####'],
      fakePortals: [{ x: 2, y: 0 }],
    };
    const lvl = new Level(data);
    expect(lvl.fakePortals.length).toBe(1);
    const body = new PhysicsBody(2 * TILE, 0, 20, 20); // right at the decoy
    expect(lvl.fakePortalAt(body)).toBe(0);
    const away = new PhysicsBody(0, 0, 10, 10);
    expect(lvl.fakePortalAt(away)).toBe(-1);
  });
});

describe('skittish exit — the relocating door', () => {
  // Flat floor on row 1; real exit 'E' at tile (5,0), one flee target at (9,0).
  const data: LevelData = {
    id: 1, name: 't', world: 1,
    grid: ['P....E...#', '#########'],
    portalMoves: [{ x: 8, y: 0 }],
  };
  const at = (tx: number, ty: number) =>
    new PhysicsBody(tx * TILE + TILE / 2 - 11, ty * TILE + TILE / 2 - 15, 22, 30);

  it('flees when approached, then settles and is catchable', () => {
    const lvl = new Level(data);
    const approach = at(5, 0); // ~on the exit, but we check flee first (as GameScene does)
    expect(lvl.fleePortal(approach)).toBe(true);  // darts away to (8,0)
    expect(lvl.fleePortal(approach)).toBe(false); // no moves left, and you're not near the new spot
    const chase = at(8, 0);
    expect(lvl.fleePortal(chase)).toBe(false);    // out of moves — it holds still now
    expect(lvl.reachedPortal(chase)).toBe(true);  // caught at its resting place
  });

  it('a normal exit never flees', () => {
    const lvl = new Level({ id: 1, name: 't', world: 1, grid: ['P...E', '#####'] });
    expect(lvl.fleePortal(at(4, 0))).toBe(false);
  });
});

describe('death causes + fake death', () => {
  it('falling off the bottom is void; off the top is a gravity death', () => {
    const lvl = new Level({ id: 1, name: 't', world: 1, grid: ['P...E', '#####'] });
    const belowFloor = new PhysicsBody(2 * TILE, lvl.voidY + TILE, 22, 30);
    expect(lvl.hazardHit(belowFloor)).toBe('void');
    const offTop = new PhysicsBody(2 * TILE, -TILE * 5, 22, 30);
    expect(lvl.hazardHit(offTop)).toBe('gravity');
  });

  it('detects the one-shot fake-death tile', () => {
    const lvl = new Level({ id: 1, name: 't', world: 1, grid: ['P....E', '######'], fakeDeath: { x: 3, y: 0 } });
    const onIt = new PhysicsBody(3 * TILE + TILE / 2 - 11, 0 * TILE + TILE / 2 - 15, 22, 30);
    expect(lvl.fakeDeathAt(onIt)).toBe(true);
    const away = new PhysicsBody(0, 0, 10, 10);
    expect(lvl.fakeDeathAt(away)).toBe(false);
  });
});

describe('checkpoints — mid-level respawn (and decoys)', () => {
  it('activating a checkpoint moves the respawn point', () => {
    const data: LevelData = {
      id: 1, name: 't', world: 1,
      grid: ['P...E', '#####'],
      checkpoints: [{ x: 3, y: 0 }],
    };
    const lvl = new Level(data);
    expect(lvl.respawnPoint()).toEqual(lvl.spawn); // starts at spawn
    const body = new PhysicsBody(3 * TILE, 0, 20, 20);
    expect(lvl.checkpointAt(body)).toBe(0);
    lvl.activateCheckpoint(0);
    expect(lvl.respawnPoint().x).toBeCloseTo(3 * TILE + TILE / 2, 0);
  });

  it('fake checkpoints are detected but never change respawn', () => {
    const lvl = new Level({ id: 1, name: 't', world: 1, grid: ['..', '##'], fakeCheckpoints: [{ x: 1, y: 0 }] });
    expect(lvl.fakeCheckpoints.length).toBe(1);
    const body = new PhysicsBody(1 * TILE, 0, 20, 20);
    expect(lvl.fakeCheckpointAt(body)).toBe(0);
    expect(lvl.respawnPoint()).toEqual(lvl.spawn);
  });
});

describe('projectiles — shooters spawn shots that can kill', () => {
  it('a shooter fires down its column and the projectile hits the player', () => {
    const data: LevelData = {
      id: 1, name: 't', world: 1,
      grid: ['....', '....', '####'],
      hazards: [{ kind: 'shooter', x: 1, y: 0, w: 1, h: 1, dirX: 0, dirY: 1, interval: 0.1, speed: 200 }],
    };
    const lvl = new Level(data);
    const body = new PhysicsBody(38, 30, 20, 20); // under the turret column
    let hit = false;
    for (let i = 0; i < 120 && !hit; i++) {
      lvl.updateHazards(1 / 120, body);
      if (lvl.hazardHit(body) === 'projectile') hit = true;
    }
    expect(hit).toBe(true);
  });
});

describe('biomes registry', () => {
  it('falls back to biome 1 for any unknown world (single visual identity)', () => {
    expect(biomeFor(1).name).toBe('The Quiet Garden');
    expect(biomeFor(99).name).toBe('The Quiet Garden');
  });
});
