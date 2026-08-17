// ─────────────────────────────────────────────────────────────
// DEV DEBUG OVERLAY (design §43) — a developer inspector layered over the
// running level. DYNAMICALLY imported only under import.meta.env.DEV (see
// main.ts), so it never ships in a production build. Reads gameplay state via
// the same getGame().activeScene seam the FX systems use; never edits it.
//
// Keys (while playing):
//   `  (backquote)   toggle the overlay
//   B                toggle hitboxes / kill boxes / trigger zones
//   H                toggle hidden-hazard reveal
//   I                toggle invincibility
//   [ / ]            jump to previous / next level
//   R                restart the current level
//   K                preview the next death FX (cycles causes)
// ─────────────────────────────────────────────────────────────

import Phaser from 'phaser';
import { getGame } from '../core/GameManager';
import { bus } from '../core/bus';
import { debug } from '../core/debug';
import { TILE } from '../core/constants';
import { FONT } from '../core/theme';
import { portalReachable } from '../game/reach';
import type { DeathCause } from '../core/types';

const CAUSES: DeathCause[] = ['spike', 'blade', 'crush', 'laser', 'projectile', 'zone', 'void', 'trapdoor', 'gravity', 'teleport'];

class DebugOverlay {
  private gfx?: Phaser.GameObjects.Graphics;   // world-space boxes
  private text?: Phaser.GameObjects.Text;      // screen-space HUD
  private scene?: Phaser.Scene;
  private causeIdx = 0;

  constructor() {
    bus.on('level:start', () => this.bind());
    window.addEventListener('keydown', (e) => this.onKey(e));
    // eslint-disable-next-line no-console
    console.log('%c[debug] overlay ready — press ` to toggle', 'color:#00d1ff');
  }

  private bind(): void {
    const scene = getGame().activeScene ?? undefined;
    if (!scene) return;
    this.scene = scene;
    this.gfx = scene.add.graphics().setDepth(9000);
    this.text = scene.add.text(8, 8, '', {
      fontFamily: FONT.mono, fontSize: '12px', color: '#00d1ff',
    }).setScrollFactor(0).setDepth(9001);
    const draw = () => this.draw();
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, draw);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.POST_UPDATE, draw);
      this.gfx = this.text = this.scene = undefined;
    });
  }

  private onKey(e: KeyboardEvent): void {
    const s = this.scene as any;
    switch (e.code) {
      case 'Backquote': debug.enabled = !debug.enabled; break;
      case 'KeyB': if (debug.enabled) debug.showBoxes = !debug.showBoxes; break;
      case 'KeyH': if (debug.enabled) debug.revealHidden = !debug.revealHidden; break;
      case 'KeyI': if (debug.enabled) debug.invincible = !debug.invincible; break;
      case 'BracketLeft': if (debug.enabled) this.jump(-1); break;
      case 'BracketRight': if (debug.enabled) this.jump(1); break;
      case 'KeyR': if (debug.enabled && s?.scene) s.scene.restart(); break;
      case 'KeyK':
        if (debug.enabled && s?.player) {
          bus.emit('death', { cause: CAUSES[this.causeIdx], x: s.player.x, y: s.player.y });
          this.causeIdx = (this.causeIdx + 1) % CAUSES.length;
        }
        break;
    }
  }

  private jump(dir: number): void {
    const game = getGame();
    const next = Math.min(250, Math.max(1, game.save.get().currentLevel + dir));
    game.save.update({ currentLevel: next, refillOnEnter: true });
    (this.scene as any)?.scene?.restart();
  }

  private draw(): void {
    const g = this.gfx;
    const t = this.text;
    const scene = this.scene as any;
    if (!g || !t || !scene) return;
    g.clear();
    if (!debug.enabled) { t.setText(''); return; }

    const level = scene.level;
    const player = scene.player;
    if (!level || !player) return;

    if (debug.showBoxes) {
      const b = player.body;
      g.lineStyle(1, 0x53e38c, 0.9).strokeRect(b.pos.x, b.pos.y, b.width, b.height); // player

      for (const h of level.hazards ?? []) {
        const spec = (h as any).spec ?? {};
        const inset = spec.killInset ?? 0;
        const armed = (h as any).armed;
        const lethal = typeof h.isLethalNow === 'function' ? h.isLethalNow() : true;
        // kill box (red solid = lethal now, dim = inert/hidden)
        g.lineStyle(1, 0xff3b3b, lethal ? 0.9 : 0.3)
          .strokeRect(h.x + inset, h.y + inset, h.w - inset * 2, h.h - inset * 2);
        // trigger / approach zone
        const range = (spec.trigger || spec.hiddenUntilNear) ? (spec.triggerRange ?? 3) * TILE : 0;
        if (range > 0) {
          g.lineStyle(1, 0xffb020, 0.5).strokeCircle(h.x + h.w / 2, h.y + h.h / 2, range);
        }
        // reveal hidden/armed-later hazards even if the game hides them
        if (debug.revealHidden && !armed) {
          g.lineStyle(1, 0xff00ff, 0.7).strokeRect(h.x, h.y, h.w, h.h);
        }
      }

      for (const d of level.dynamics ?? []) {
        g.lineStyle(1, 0x00d1ff, 0.7).strokeRect(d.x, d.y, d.w, d.h);
      }
    }

    const p = player.body;
    const causeNext = CAUSES[this.causeIdx];
    const lvl = getGame().save.get().currentLevel;
    const reachable = portalReachable(level.data);
    t.setText([
      `LVL ${lvl}  seed ${lvl}  sig:${level.data.signature ?? '—'}`,
      `reachable: ${reachable ? 'YES' : 'NO'}   invincible: ${debug.invincible ? 'ON' : 'off'}`,
      `hearts ${getGame().health.current}/${getGame().health.max}   deaths ${getGame().save.get().deaths}`,
      `pos ${p.pos.x.toFixed(0)},${p.pos.y.toFixed(0)}  vel ${p.vel.x.toFixed(0)},${p.vel.y.toFixed(0)}  ground:${p.onGround}`,
      `hazards ${(level.hazards ?? []).length}  dynamics ${(level.dynamics ?? []).length}`,
      `[\`]hud [B]boxes [H]hidden [I]invinc [ [ ] ]lvl [R]restart [K]death:${causeNext}`,
    ].join('\n'));
  }
}

export function initDebugOverlay(): void {
  new DebugOverlay();
}
