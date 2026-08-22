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
import { Hazard, type HazardSpec, type Projectile } from './hazards';
import type { DeathCause } from '../core/types';

interface Pt { x: number; y: number; }

export class Level implements SolidGrid {
  readonly cols: number;
  readonly rows: number;
  readonly biome: Biome;
  readonly spawn: Pt = { x: 0, y: 0 };
  readonly portal: Pt = { x: 0, y: 0 };

  private solid: boolean[][] = [];
  /** Deceptive hazards (spikes/blades/zones) — the antagonist (§3, §5). */
  readonly hazards: Hazard[] = [];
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
  /** Decoy exits that look real but don't complete the level (§7). */
  readonly fakePortals: Pt[] = [];
  /** Mid-level checkpoints (§4) and their decoys (§7). */
  readonly checkpoints: Pt[] = [];
  readonly fakeCheckpoints: Pt[] = [];
  private activeCp: Pt | null = null;
  private cpGfx?: Phaser.GameObjects.Graphics;
  private switchGfx?: Phaser.GameObjects.Graphics;
  private portalView?: Phaser.GameObjects.Container;
  /** Skittish-exit flee targets (pixel centres) and how many remain. */
  private portalMoves: Pt[] = [];
  private fleeIndex = 0;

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
    for (const spec of data.hazards ?? []) {
      const h = new Hazard(spec);
      h.bindChannels(this.channels);
      this.hazards.push(h);
    }
    for (const p of data.fakePortals ?? []) this.fakePortals.push({ x: p.x, y: p.y });
    for (const p of data.checkpoints ?? []) this.checkpoints.push({ x: p.x, y: p.y });
    for (const p of data.fakeCheckpoints ?? []) this.fakeCheckpoints.push({ x: p.x, y: p.y });
    // Skittish exit: store flee targets as pixel centres.
    for (const p of data.portalMoves ?? [])
      this.portalMoves.push({ x: p.x * TILE + TILE / 2, y: p.y * TILE + TILE / 2 });
  }

  /** If the exit is skittish and the player is getting close while it still has
   *  somewhere to flee, jump it to the next spot and return true. It flees at a
   *  wider radius than {@link reachedPortal} catches, so it can't be caught until
   *  it has run out of moves — then it settles and is beatable. */
  fleePortal(body: PhysicsBody): boolean {
    if (this.fleeIndex >= this.portalMoves.length) return false;
    const dx = body.centerX - this.portal.x;
    const dy = body.centerY - this.portal.y;
    if (Math.hypot(dx, dy) > TILE * 2.4) return false;
    const next = this.portalMoves[this.fleeIndex++];
    this.portal.x = next.x;
    this.portal.y = next.y;
    this.portalView?.setPosition(next.x, next.y);
    return true;
  }

  private touchingTile(body: PhysicsBody, p: Pt): boolean {
    const dx = body.centerX - (p.x * TILE + TILE / 2);
    const dy = body.centerY - (p.y * TILE + TILE / 2);
    return Math.hypot(dx, dy) < TILE * 0.8;
  }

  /** Index of a fake portal the body is touching, or -1. */
  fakePortalAt(body: PhysicsBody): number {
    return this.fakePortals.findIndex((p) => this.touchingTile(body, p));
  }

  // ── checkpoints (§4, §7) ──────────────────────────────────
  checkpointAt(body: PhysicsBody): number {
    return this.checkpoints.findIndex((p) => this.touchingTile(body, p));
  }

  fakeCheckpointAt(body: PhysicsBody): number {
    return this.fakeCheckpoints.findIndex((p) => this.touchingTile(body, p));
  }

  /** Make a reached checkpoint the new respawn point. */
  activateCheckpoint(i: number): void {
    const c = this.checkpoints[i];
    if (!c) return;
    this.activeCp = { x: c.x * TILE + TILE / 2, y: c.y * TILE + TILE / 2 };
    this.cpGfx?.setData('active', i);
  }

  /** Where to put the player on a normal (heart-losing) respawn. */
  respawnPoint(): Pt {
    return this.activeCp ?? this.spawn;
  }

  private projectiles: Projectile[] = [];
  private projGfx?: Phaser.GameObjects.Graphics;

  /** Advance hazards + shooters + live projectiles one fixed step. */
  updateHazards(dt: number, body: PhysicsBody): void {
    for (const h of this.hazards) {
      h.update(dt, body);
      const shot = h.tickShooter(dt);
      if (shot) this.projectiles.push(shot);
    }
    // Move projectiles; drop expired, off-map, or ones that hit a wall.
    for (const p of this.projectiles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    this.projectiles = this.projectiles.filter((p) =>
      p.life > 0 &&
      p.x > -TILE && p.x < this.pixelWidth + TILE &&
      p.y > -TILE && p.y < this.pixelHeight + TILE * 3 &&
      !this.isSolid(Math.floor(p.x / TILE), Math.floor(p.y / TILE)),
    );
  }

  /** Remove every hazard — the "make it easier" reward. */
  clearHazards(): void {
    for (const h of this.hazards) h.gfx?.destroy();
    this.hazards.length = 0;
  }

  /** Drop new hazards onto the world — the "you asked for this" punishment. */
  addHazards(specs: HazardSpec[], scene: Phaser.Scene): void {
    for (const spec of specs) {
      const h = new Hazard(spec);
      h.bindChannels(this.channels);
      h.draw(scene, this.biome.spike);
      this.hazards.push(h);
    }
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
        if (s.channel === 'exit_door') {
          if (!this.channels[s.channel]) {
            this.channels[s.channel] = true;
            changed = true;
          }
        } else {
          this.toggleChannel(s.channel);
          changed = true;
        }
      }
      // If exit_door is already open, keep switchOccupied as true so it doesn't double-trigger
      this.switchOccupied[i] = s.channel === 'exit_door' && this.channels[s.channel] ? true : over;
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
        if (ch === '^') this.hazards.push(new Hazard({ kind: 'spike', x, y, w: 1, h: 1, killInset: 5 }));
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
  /** The death cause if the body is killed right now, else null. Checks the
   *  void (top/bottom) then every hazard's live lethality (§3, §5). */
  hazardHit(body: PhysicsBody): DeathCause | null {
    if (body.bottom < -TILE * 3) return 'gravity'; // flung off the TOP (inverted gravity)
    if (body.top > this.voidY) {
      // Off the bottom: a sprung trapdoor if a fallen falling-platform is above
      // this column, otherwise an ordinary void fall.
      for (const d of this.dynamics) {
        if (d.type === 'falling' && !d.isSolidNow() &&
            body.centerX > d.left - TILE && body.centerX < d.right + TILE) return 'trapdoor';
      }
      return 'void';
    }
    for (const h of this.hazards) {
      if (h.hits(body)) return h.cause();
    }
    // Projectile hits (a small box around each shot).
    const r = 6;
    for (const p of this.projectiles) {
      if (body.right > p.x - r && body.left < p.x + r && body.bottom > p.y - r && body.top < p.y + r) {
        return 'projectile';
      }
    }
    return null;
  }

  /** True if the body is on the level's one-shot fake-death tile (§22). The
   *  caller triggers the theatrics and clears it — it never damages. */
  fakeDeathAt(body: PhysicsBody): boolean {
    return !!this.data.fakeDeath && this.touchingTile(body, this.data.fakeDeath);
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
    // Add a 4-pixel upward tolerance so standing exactly on a tile triggers it reliably.
    const normalOverlap = body.right > tx && body.left < tx + TILE && body.bottom > ty - 4 && body.top < ty + TILE;
    // For inverted gravity/upside-down navigation, also trigger if the player is directly above the switch on the ceiling.
    const columnMatch = body.right > tx && body.left < tx + TILE;
    const isAboveSwitch = body.bottom < ty - TILE;
    return normalOverlap || (columnMatch && isAboveSwitch);
  }

  // ── rendering ─────────────────────────────────────────────
  build(scene: Phaser.Scene): void {
    this.drawSolids(scene);
    this.drawTriggers(scene);
    for (const d of this.dynamics) d.draw(scene, this.biome);
    this.drawTeleporters(scene);
    this.switchGfx = scene.add.graphics().setDepth(3);
    this.redrawSwitches();
    for (const h of this.hazards) h.draw(scene, this.biome.spike);
    this.projGfx = scene.add.graphics().setDepth(5);
    this.drawFakePortals(scene);
    this.cpGfx = scene.add.graphics().setDepth(3);
    this.drawCheckpoints();
    this.portalView = this.drawPortal(scene);
  }

  private drawCheckpoints(): void {
    const g = this.cpGfx;
    if (!g) return;
    g.clear();
    // Real + fake look identical — a small flag on a pole (design §10).
    const flag = (p: Pt) => {
      const px = p.x * TILE + TILE / 2;
      const py = p.y * TILE + TILE;
      g.fillStyle(this.biome.platformShadow, 1);
      g.fillRect(px - 1, py - TILE, 2, TILE); // pole
      g.fillStyle(this.biome.portal, 0.9);
      g.fillTriangle(px + 1, py - TILE, px + 1, py - TILE + 9, px + 12, py - TILE + 4);
    };
    for (const p of this.checkpoints) flag(p);
    for (const p of this.fakeCheckpoints) flag(p);
  }

  private drawFakePortals(scene: Phaser.Scene): void {
    // Identical to the real exit — the deception is that there's more than one.
    const g = scene.add.graphics().setDepth(4);
    for (const p of this.fakePortals) {
      const cx = p.x * TILE + TILE / 2;
      const cy = p.y * TILE + TILE / 2;
      g.fillStyle(this.biome.portal, 0.12);
      g.fillCircle(cx, cy, TILE * 1.15);
      g.lineStyle(3, this.biome.portal, 0.9);
      g.strokeCircle(cx, cy, TILE * 0.7);
      g.fillStyle(this.biome.portal, 0.85);
      g.fillCircle(cx, cy, TILE * 0.34);
    }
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

  setPortalVisible(on: boolean): void {
    this.portalView?.setVisible(on);
  }

  get portalPos(): Pt {
    return { ...this.portal };
  }

  private drawSolids(scene: Phaser.Scene): void {
    // Draw every tile ONCE into an offscreen Graphics, then bake it into static
    // RenderTexture strips. A Graphics re-tessellates all of its thousands of
    // rects every frame; a RenderTexture is a single textured quad — a huge
    // win on wide levels. Strips stay ≤1920px so we never exceed a GPU's max
    // texture size (mobile can be 4096) even on the widest maps.
    const g = scene.make.graphics({ x: 0, y: 0 });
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

    const stripCols = 60; // 60 × 32 = 1920px per strip
    const h = this.rows * TILE;
    for (let sx = 0; sx < this.cols; sx += stripCols) {
      const sw = Math.min(stripCols, this.cols - sx) * TILE;
      const worldX = sx * TILE;
      const rt = scene.add.renderTexture(worldX, 0, sw, h).setOrigin(0, 0).setDepth(2);
      rt.draw(g, -worldX, 0); // shift so this strip's slice lands at the RT origin
    }
    g.destroy();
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
    for (const h of this.hazards) h.syncView();
    if (this.projGfx) {
      this.projGfx.clear();
      this.projGfx.fillStyle(this.biome.spike, 1);
      for (const p of this.projectiles) {
        this.projGfx.fillCircle(p.x, p.y, 5);
        this.projGfx.fillStyle(0xffffff, 0.5);
        this.projGfx.fillCircle(p.x, p.y, 2);
        this.projGfx.fillStyle(this.biome.spike, 1);
      }
    }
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
