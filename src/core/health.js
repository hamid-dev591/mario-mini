// Small, reusable health model. Damage source tracking plus a global
// invulnerability window prevents a single hazard from draining many hearts.
export class HealthSystem {
  constructor(options = {}) {
    this.max = options.max || 3;
    this.invulnerabilityMs = options.invulnerabilityMs || 900;
    this.onDamage = options.onDamage || (() => {});
    this.onDeath = options.onDeath || (() => {});
    this.reset();
  }

  reset() {
    this.value = this.max;
    this.invulnerableUntil = 0;
    this.lastSource = null;
    this.lastDamageAt = -Infinity;
  }

  get current() {
    return this.value;
  }

  isInvulnerable(now) {
    return now < this.invulnerableUntil;
  }

  update(now) {
    if (this.lastSource && now >= this.invulnerableUntil) this.lastSource = null;
  }

  damage(amount = 1, source = 'hazard', now = 0) {
    if (this.value <= 0) return false;
    if (this.isInvulnerable(now)) return false;
    if (source === this.lastSource && now - this.lastDamageAt < this.invulnerabilityMs) return false;

    this.value = Math.max(0, this.value - amount);
    this.lastSource = source;
    this.lastDamageAt = now;
    this.invulnerableUntil = now + this.invulnerabilityMs;

    if (this.value === 0) this.onDeath(source);
    else this.onDamage(this.value, source);
    return true;
  }

  heal(amount = 1, now = 0) {
    if (this.value <= 0) return false;
    const before = this.value;
    this.value = Math.min(this.max, this.value + amount);
    if (this.value !== before) this.onDamage(this.value, 'heal', now);
    return this.value !== before;
  }
}
