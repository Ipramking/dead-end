// ─────────────────────────────────────────────────────────────
// EVENT BUS — a tiny global emitter for cross-cutting concerns that
// shouldn't be wired into gameplay code directly (audio, juice/FX).
// Systems subscribe here instead of editing GameScene/Player, which
// keeps those layers decoupled and lets features be built in parallel.
//
// Consumers (e.g. AudioSystem, DeathFx) call bus.on('death', …).
// Gameplay emits with bus.emit('death', { cause }).
// ─────────────────────────────────────────────────────────────

export type GameEventName =
  | 'jump'
  | 'land'
  | 'dash'
  | 'death'
  | 'death:fake'
  | 'portal'
  | 'question:open'
  | 'question:answer'
  | 'level:start'
  | 'level:complete'
  | 'hurt'
  | 'heal'
  | 'gravity:flip'
  | 'switch'
  | 'teleport'
  | 'victory'
  | 'settings:change'
  | 'trap:sting'
  | 'speak';

export interface GameEventPayload {
  [key: string]: unknown;
}

type Handler = (payload: GameEventPayload) => void;

class Bus {
  private map = new Map<GameEventName, Set<Handler>>();

  on(event: GameEventName, handler: Handler): () => void {
    let set = this.map.get(event);
    if (!set) { set = new Set(); this.map.set(event, set); }
    set.add(handler);
    return () => set!.delete(handler);
  }

  emit(event: GameEventName, payload: GameEventPayload = {}): void {
    const set = this.map.get(event);
    if (!set) return;
    for (const h of set) {
      try { h(payload); } catch (err) { console.error(`[bus:${event}]`, err); }
    }
  }
}

export const bus = new Bus();
