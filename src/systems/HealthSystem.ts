// ─────────────────────────────────────────────────────────────
// HEALTH SYSTEM  (spec §8, §9)
// Data-driven scaling max health. Refills to max at each level start.
// Emits change events so the HUD can react (hearts + low-health pulse).
// ─────────────────────────────────────────────────────────────

import { maxHealthForLevel } from '../data/health';
import type { SaveSystem } from './SaveSystem';

export type HealthListener = (current: number, max: number) => void;

export class HealthSystem {
  private listeners = new Set<HealthListener>();

  constructor(private save: SaveSystem) {}

  get current(): number {
    return this.save.get().health;
  }

  get max(): number {
    return this.save.get().maxHealth;
  }

  get isCritical(): boolean {
    return this.current <= 1;
  }

  /** Begin a level: set max from the scaling table and refill (spec §8). */
  enterLevel(level: number): void {
    const max = maxHealthForLevel(level);
    this.save.update({ maxHealth: max, health: max });
    this.emit();
  }

  /** Apply damage; returns true if this drop killed the player. */
  hurt(amount = 1): boolean {
    const next = Math.max(0, this.current - amount);
    this.save.update({ health: next });
    this.emit();
    return next <= 0;
  }

  heal(amount = 1): void {
    const next = Math.min(this.max, this.current + amount);
    this.save.update({ health: next });
    this.emit();
  }

  refill(): void {
    this.save.update({ health: this.max });
    this.emit();
  }

  /** Grant extra hearts by raising max and topping up (a big reward, §11). */
  grant(extra: number): void {
    const max = this.max + Math.max(0, Math.floor(extra));
    this.save.update({ maxHealth: max, health: max });
    this.emit();
  }

  onChange(fn: HealthListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(): void {
    for (const fn of this.listeners) fn(this.current, this.max);
  }
}
