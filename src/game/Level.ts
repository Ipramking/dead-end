// ─────────────────────────────────────────────────────────────
// LEVEL  (spec §5, §6, §39)
// A runtime level built from data: parses the ASCII grid into solids,
// spikes, a spawn and a portal; implements SolidGrid for the physics
// world; renders the environment with the biome palette; and answers
// hazard / portal queries. Levels are pure data, so new ones are just
// new grids — no engine changes.
// ─────────────────────────────────────────────────────────────

import Phaser from 'phaser';
import { TILE } from '../core/constants';
import type { LevelData } from '../core/types';
import type { PhysicsBody } from '../physics/PhysicsBody';
import type { SolidGrid } from '../physics/PhysicsWorld';
import { biomeFor, type Biome } from './biomes';
import { DynamicObject, type SwitchSpec, type TeleporterSpec } from './dynamics';

interface Pt { x: number; y: number; }

export class Level implements SolidGrid {
  readonly cols: number;
  readonly rows: number;
  readonly biome: Biome;
  readonly spawn: Pt = { x: 0, y: 0 };
  readonly portal: Pt = { x: 0, y: 0 };

  private solid: boolean[][] = [];
  private spikes: Pt[] = [];
  /** Pressure plates ('T') — stepping one can trigger a question. */
  readonly plates: Pt[] = [];
  /** Gravity pads ('G') — stepping one flips gravity. */
  readonly gravityPads: Pt[] = [];
  /** Moving / fake / vanishing / breakable / door platforms (§6–7). */
  readonly dynamics: DynamicObject[] = [];
  /** Named on/off states that switches set and doors read. */
  readonly channels: Record<string, boolean> = {};
  readonly switches: SwitchSpec[] = [];
  readonly teleporters: TeleporterSpec[] = [];
  private switchGfx?: Phaser.GameObjects.Graphics;
  private portalView?: Phaser.GameObjects.Container;
  private spikeGfx?: Phaser.GameObjects.Graphics;

  constructor(readonly data: LevelData) {
    this.rows = data.grid.length;
    this.cols = Math.max(...data.grid.map((r) => r.length));
    this.biome = biomeFor(data.world);
    this.parse();
    for (const spec of data.dynamics ?? []) {
      const d = new DynamicObject(spec);
      d.bindChannels(this.channels);
      this.dynamics.push(d);
    }
    for (const s of data.switches ?? []) {
      this.switches.push(s);
      if (!(s.channel in this.channels)) this.channels[s.channel] = false;
    }
    for (const t of data.teleporters ?? []) this.teleporters.push(t);
  }

  // ── switches / channels (spec §6) ─────────────────────────
  toggleChannel(channel: string): void {
    this.channels[channel] = !this.channels[channel];
  }

  setChannel(channel: string, on: boolean): void {
    this.channels[channel] = on;
  }

  private switchOccupied: boolean[] = [];

  /** Apply switch logic for the body's position. Toggle-switches flip their
   *  channel on the frame you step on; hold-switches are on only while stood
   *  on. Returns true if any channel changed (for a click/sfx). */
  handleSwitches(body: PhysicsBody): boolean {
    let changed = false;
    this.switches.forEach((s, i) => {
      const over = this.overlapsTile(body, { x: s.x, y: s.y });
      const was = this.switchOccupied[i] ?? false;
      if (s.mode === 'hold') {
        if (this.channels[s.channel] !== over) { this.channels[s.channel] = over; changed = true; }
      } else if (over && !was) {
        this.toggleChannel(s.channel);
        changed = true;
      }
      this.switchOccupied[i] = over;
    });
    return changed;
  }

  /** A teleporter the body overlaps (with its destination), or null. */
  teleporterAt(body: PhysicsBody): TeleporterSpec | null {
    for (const t of this.teleporters) {
      const w = t.w ?? 1;
      const h = t.h ?? 1;
      const tx = t.x * TILE;
      const ty = t.y * TILE;
      if (body.right > tx && body.left < tx + w * TILE && body.bottom > ty && body.top < ty + h * TILE) {
        return t;
      }
    }
    return null;
  }

  /** Advance moving/toggling platforms one fixed step (called by the scene). */
  updateDynamics(dt: number): void {
    for (const d of this.dynamics) d.update(dt);
  }

  private parse(): void {
    for (let y = 0; y < this.rows; y++) {
      this.solid[y] = [];
      const row = this.data.grid[y];
      for (let x = 0; x < this.cols; x++) {
        const ch = row[x] ?? '.';
        this.solid[y][x] = ch === '#';
        if (ch === '^') this.spikes.push({ x, y });
        if (ch === 'T') this.plates.push({ x, y });
        if (ch === 'G') this.gravityPads.push({ x, y });
        if (ch === 'P') { this.spawn.x = x * TILE + TILE / 2; this.spawn.y = y * TILE + TILE / 2; }
        if (ch === 'E') { this.portal.x = x * TILE + TILE / 2; this.portal.y = y * TILE + TILE / 2; }
      }
    }
  }

  // ── SolidGrid ─────────────────────────────────────────────
  isSolid(tx: number, ty: number): boolean {
    if (ty < 0 || ty >= this.rows || tx < 0 || tx >= this.cols) return false;
    return this.solid[ty][tx];
  }

  get pixelWidth(): number { return this.cols * TILE; }
  get pixelHeight(): number { return this.rows * TILE; }
  /** Fall below this y and you're in the void (spec §30 falling death). */
  get voidY(): number { return this.pixelHeight + TILE * 2; }

  // ── queries the scene runs each step ──────────────────────
  /** 'spike' if overlapping a spike, 'void' if fallen out, else null.
   *  Under flipped gravity you can also "fall" off the TOP of the world. */
  hazardHit(body: PhysicsBody): 'spike' | 'void' | null {
    if (body.top > this.voidY || body.bottom < -TILE * 3) return 'void';
    // Shrink the spike hitbox so grazing the base isn't an instant kill (fair, §41).
    const pad = 6;
    for (const s of this.spikes) {
      const sx = s.x * TILE + pad;
      const sy = s.y * TILE + TILE * 0.4;
      const sw = TILE - pad * 2;
      const sh = TILE * 0.6;
      if (
        body.right > sx && body.left < sx + sw &&
        body.bottom > sy && body.top < sy + sh
      ) return 'spike';
    }
    return null;
  }

  reachedPortal(body: PhysicsBody): boolean {
    const dx = body.centerX - this.portal.x;
    const dy = body.centerY - this.portal.y;
    return Math.hypot(dx, dy) < TILE * 0.8;
  }

  /** Index of a pressure plate the body is standing on, or -1. */
  plateHit(body: PhysicsBody): number {
    return this.plates.findIndex((p) => this.overlapsTile(body, p));
  }

  /** True if the body overlaps any gravity pad. */
  gravityPadHit(body: PhysicsBody): boolean {
    return this.gravityPads.some((p) => this.overlapsTile(body, p));
  }

  private overlapsTile(body: PhysicsBody, t: Pt): boolean {
    const tx = t.x * TILE;
    const ty = t.y * TILE;
    return body.right > tx && body.left < tx + TILE && body.bottom > ty && body.top < ty + TILE;
  }

  // ── rendering ─────────────────────────────────────────────
  build(scene: Phaser.Scene): void {
    this.drawSolids(scene);
    this.drawTriggers(scene);
    for (const d of this.dynamics) d.draw(scene, this.biome);
    this.drawTeleporters(scene);
    this.switchGfx = scene.add.graphics().setDepth(3);
    this.redrawSwitches();
    this.spikeGfx = scene.add.graphics().setDepth(3);
    this.redrawSpikes();
    this.portalView = this.drawPortal(scene);
  }

  private drawTeleporters(scene: Phaser.Scene): void {
    const g = scene.add.graphics().setDepth(3);
    for (const t of this.teleporters) {
      const w = (t.w ?? 1) * TILE;
      const h = (t.h ?? 1) * TILE;
      const cx = t.x * TILE + w / 2;
      const cy = t.y * TILE + h / 2;
      g.fillStyle(0x35e0e0, 0.12);
      g.fillCircle(cx, cy, Math.max(w, h) * 0.85);
      g.lineStyle(2, 0x35e0e0, 0.9);
      g.strokeCircle(cx, cy, Math.min(w, h) * 0.5);
      g.fillStyle(0x35e0e0, 0.7);
      g.fillCircle(cx, cy, Math.min(w, h) * 0.22);
    }
  }

  private redrawSwitches(): void {
    const g = this.switchGfx;
    if (!g) return;
    g.clear();
    for (const s of this.switches) {
      const on = this.channels[s.channel] === true;
      const px = s.x * TILE;
      const py = s.y * TILE;
      g.fillStyle(this.biome.platformShadow, 1);
      g.fillRoundedRect(px + 6, py + TILE - 12, TILE - 12, 10, 3);
      g.fillStyle(on ? 0x53e38c : 0x686c78, on ? 1 : 0.9);
      g.fillRoundedRect(px + 9, py + TILE - 16, TILE - 18, 7, 3);
    }
  }

  private drawTriggers(scene: Phaser.Scene): void {
    const g = scene.add.graphics().setDepth(2);

    // Pressure plates: a low, inviting pad with a warm rim.
    for (const p of this.plates) {
      const px = p.x * TILE;
      const py = p.y * TILE;
      g.fillStyle(this.biome.platformShadow, 1);
      g.fillRoundedRect(px + 3, py + TILE - 12, TILE - 6, 10, 3);
      g.fillStyle(this.biome.portal, 0.85);
      g.fillRoundedRect(px + 5, py + TILE - 11, TILE - 10, 5, 2);
    }

    // Gravity pads: a glowing tile with up/down chevrons.
    for (const p of this.gravityPads) {
      const px = p.x * TILE;
      const py = p.y * TILE;
      const cx = px + TILE / 2;
      const cy = py + TILE / 2;
      g.fillStyle(this.biome.portal, 0.16);
      g.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      g.lineStyle(2, this.biome.portal, 0.9);
      g.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
      g.fillStyle(this.biome.portal, 0.95);
      // up chevron + down chevron = "this flips you"
      g.fillTriangle(cx - 6, cy - 2, cx + 6, cy - 2, cx, cy - 9);
      g.fillTriangle(cx - 6, cy + 2, cx + 6, cy + 2, cx, cy + 9);
    }
  }

  // ── live mutation (question consequences, spec §7, §11) ───
  /** Remove every hazard — a "make it easier" reward. */
  clearSpikes(): void {
    this.spikes = [];
    this.redrawSpikes();
  }

  /** Drop new spikes onto the world — a "you asked for this" punishment. */
  addSpikes(pts: Pt[]): void {
    for (const p of pts) if (!this.spikes.some((s) => s.x === p.x && s.y === p.y)) this.spikes.push(p);
    this.redrawSpikes();
  }

  setPortalVisible(on: boolean): void {
    this.portalView?.setVisible(on);
  }

  get portalPos(): Pt {
    return { ...this.portal };
  }

  private drawSolids(scene: Phaser.Scene): void {
    const g = scene.add.graphics();
    g.setDepth(2);
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        if (!this.solid[y][x]) continue;
        const px = x * TILE;
        const py = y * TILE;
        // Body block.
        g.fillStyle(this.biome.platformFill, 1);
        g.fillRect(px, py, TILE, TILE);
        // Inner shadow at the bottom for depth.
        g.fillStyle(this.biome.platformShadow, 1);
        g.fillRect(px, py + TILE - 6, TILE, 6);
        // Grass/edge cap when the tile above is open.
        if (!this.isSolid(x, y - 1)) {
          g.fillStyle(this.biome.platformTop, 1);
          g.fillRect(px, py, TILE, 6);
        }
      }
    }
  }

  private redrawSpikes(): void {
    const g = this.spikeGfx;
    if (!g) return;
    g.clear();
    g.fillStyle(this.biome.spike, 1);
    for (const s of this.spikes) {
      const px = s.x * TILE;
      const py = s.y * TILE;
      // Three little sharp teeth so the danger reads clearly.
      const w = TILE / 3;
      for (let i = 0; i < 3; i++) {
        const bx = px + i * w;
        g.fillTriangle(bx, py + TILE, bx + w / 2, py + TILE * 0.35, bx + w, py + TILE);
      }
    }
  }

  private drawPortal(scene: Phaser.Scene): Phaser.GameObjects.Container {
    const c = scene.add.container(this.portal.x, this.portal.y);
    c.setDepth(4);
    const glow = scene.add.ellipse(0, 0, TILE * 2.4, TILE * 2.4, this.biome.portal, 0.14);
    const ring = scene.add.circle(0, 0, TILE * 0.7);
    ring.setStrokeStyle(3, this.biome.portal, 0.9);
    const core = scene.add.circle(0, 0, TILE * 0.34, this.biome.portal, 0.85);
    c.add([glow, ring, core]);
    c.setData('glow', glow);
    c.setData('core', core);
    return c;
  }

  /** Animate the portal pulse + dynamic platforms (called each render frame). */
  update(tMs: number): void {
    for (const d of this.dynamics) d.syncView();
    this.redrawSwitches();
    if (!this.portalView) return;
    const p = 0.5 + 0.5 * Math.sin(tMs / 320);
    const glow = this.portalView.getData('glow') as Phaser.GameObjects.Ellipse;
    const core = this.portalView.getData('core') as Phaser.GameObjects.Arc;
    glow.setScale(0.9 + p * 0.25).setAlpha(0.1 + p * 0.12);
    core.setScale(0.85 + p * 0.2);
    this.portalView.setRotation(tMs / 2600);
  }
}
