// ─────────────────────────────────────────────────────────────
// MODULES / GRID BUILDER  (design sheet §2, §15)
// A small vocabulary of reusable geometric pieces the level composer
// stamps into a grid. One consistent visual language; the behaviour is
// what changes. GridBuilder accumulates the tile grid plus the data
// arrays (hazards / dynamics / switches / teleporters) and hands back a
// finished LevelData.
// ─────────────────────────────────────────────────────────────

import type { LevelData } from '../core/types';
import type { DynamicSpec, SwitchSpec, TeleporterSpec } from './dynamics';
import type { HazardSpec } from './hazards';

export class GridBuilder {
  readonly grid: string[][];
  readonly hazards: HazardSpec[] = [];
  readonly dynamics: DynamicSpec[] = [];
  readonly switches: SwitchSpec[] = [];
  readonly teleporters: TeleporterSpec[] = [];
  readonly fakePortals: Array<{ x: number; y: number }> = [];
  readonly checkpoints: Array<{ x: number; y: number }> = [];
  readonly fakeCheckpoints: Array<{ x: number; y: number }> = [];

  constructor(readonly cols: number, readonly rows: number) {
    this.grid = Array.from({ length: rows }, () => Array<string>(cols).fill('.'));
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && x < this.cols && y >= 0 && y < this.rows;
  }

  set(x: number, y: number, ch: string): void {
    if (this.inBounds(x, y)) this.grid[y][x] = ch;
  }

  get(x: number, y: number): string {
    return this.inBounds(x, y) ? this.grid[y][x] : '#';
  }

  // ── reusable geometric pieces (§2) ────────────────────────
  /** Solid block/floor region. */
  solidRect(x0: number, x1: number, y0: number, y1: number): void {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, '#');
  }

  /** A thin platform: one tile tall, w wide. */
  platform(x: number, y: number, w: number): void {
    for (let i = 0; i < w; i++) this.set(x + i, y, '#');
  }

  /** A vertical column / wall. */
  column(x: number, y0: number, y1: number): void {
    for (let y = y0; y <= y1; y++) this.set(x, y, '#');
  }

  /** A staircase of 1-tile steps — always climbable. dir +1 = up-right. */
  stairs(x: number, y: number, steps: number, dir = 1, floorTo?: number): void {
    for (let i = 0; i < steps; i++) {
      const sx = x + i * dir;
      const sy = y - i;
      this.set(sx, sy, '#');
      if (floorTo !== undefined) this.column(sx, sy + 1, floorTo);
    }
  }

  spawn(x: number, y: number): void { this.set(x, y, 'P'); }
  portal(x: number, y: number): void { this.set(x, y, 'E'); }

  // ── hazards / interactives as data ────────────────────────
  spike(x: number, y: number, opts: Partial<HazardSpec> = {}): void {
    this.hazards.push({ kind: 'spike', x, y, w: 1, h: 1, killInset: 5, ...opts });
  }

  hazard(spec: HazardSpec): void { this.hazards.push(spec); }
  dynamic(spec: DynamicSpec): void { this.dynamics.push(spec); }
  switchAt(spec: SwitchSpec): void { this.switches.push(spec); }
  teleporter(spec: TeleporterSpec): void { this.teleporters.push(spec); }

  fakePortal(x: number, y: number): void { this.fakePortals.push({ x, y }); }
  checkpoint(x: number, y: number): void { this.checkpoints.push({ x, y }); }
  fakeCheckpoint(x: number, y: number): void { this.fakeCheckpoints.push({ x, y }); }

  toLevelData(id: number, name: string, world = 1): LevelData {
    return {
      id,
      name,
      world,
      grid: this.grid.map((row) => row.join('')),
      hazards: this.hazards,
      dynamics: this.dynamics,
      switches: this.switches,
      teleporters: this.teleporters,
      fakePortals: this.fakePortals,
      checkpoints: this.checkpoints,
      fakeCheckpoints: this.fakeCheckpoints,
    };
  }
}
