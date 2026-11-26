import { POWERUP_BY_ID, POWERUPS } from './catalog.js';
import { usePower } from './shop.js';

// Runtime power-up state. Permanent ownership lives in the save; temporary
// effects live here and are discarded on death or scene shutdown.
export class PowerupManager {
  constructor({ health, onFeedback = () => {} } = {}) {
    this.health = health;
    this.onFeedback = onFeedback;
    this.effects = new Map();
    this.shieldCharges = 0;
    this.starUntil = 0;
  }

  activate(id, now = 0) {
    const power = POWERUP_BY_ID[id];
    if (!power) return { ok: false, reason: 'invalid-item' };

    if (id === 'shield' && this.shieldCharges > 0) {
      this.onFeedback(power, 'SHIELD READY');
      return { ok: true, instant: true };
    }
    if (id === 'heart' && this.health && this.health.current >= this.health.max) {
      this.onFeedback(power, 'HEARTS FULL');
      return { ok: true, instant: true };
    }

    const purchased = usePower(id);
    if (!purchased.ok) return { ok: false, reason: purchased.reason };

    if (id === 'heart') {
      const healed = this.health ? this.health.heal(2, now) : false;
      this.onFeedback(power, healed ? 'HEARTS RESTORED' : 'HEARTS FULL');
      return { ok: true, instant: true };
    }

    if (id === 'shield') {
      this.shieldCharges = 1;
      this.onFeedback(power, 'SHIELD READY');
      return { ok: true, instant: true };
    }

    this.effects.set(id, { id, until: now + power.duration, duration: power.duration });
    if (id === 'invulnerability') this.starUntil = now + power.duration;
    this.onFeedback(power, power.name.toUpperCase());
    return { ok: true, instant: false };
  }

  isActive(id, now) {
    const effect = this.effects.get(id);
    return !!effect && now < effect.until;
  }

  speedMultiplier(now) {
    return this.isActive('speed', now) ? 1.45 : 1;
  }

  canDoubleJump(now) {
    return this.isActive('doubleJump', now);
  }

  magnetRadius(now) {
    return this.isActive('magnet', now) ? 170 : 0;
  }

  isStarActive(now) {
    return now < this.starUntil;
  }

  // Returns true when a shield absorbed the hit.
  absorbDamage() {
    if (this.shieldCharges <= 0) return false;
    this.shieldCharges -= 1;
    return true;
  }

  update(now) {
    for (const [id, effect] of [...this.effects]) {
      if (now >= effect.until) this.effects.delete(id);
    }
    if (this.starUntil && now >= this.starUntil) this.starUntil = 0;
  }

  clearTemporary() {
    this.effects.clear();
    this.shieldCharges = 0;
    this.starUntil = 0;
    if (this.health) {
      this.health.invulnerableUntil = 0;
      this.health.lastSource = null;
    }
  }

  activeList(now) {
    const list = [];
    if (this.shieldCharges > 0) list.push({ id: 'shield', label: 'SHIELD', remaining: null });
    POWERUPS.forEach((power) => {
      const effect = this.effects.get(power.id);
      if (!effect || now >= effect.until) return;
      list.push({ id: power.id, label: power.short, remaining: Math.max(0, effect.until - now) });
    });
    return list;
  }
}
