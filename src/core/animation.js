import Phaser from 'phaser';

const SPEED_FACTORS = { slow: 1.5, normal: 1, fast: 0.6 };

class AnimationManager {
  constructor() {
    this.enabled = true;
    this.background = true;
    this.menu = true;
    this.performanceMode = false;
    this.speed = 'normal';
    this.entries = new Map();
    this.factories = new Map();
    this.trackedScenes = new WeakSet();
  }

  apply(settings) {
    const previousSpeed = this.speed;
    const changed =
      this.enabled !== settings.animationsEnabled ||
      this.background !== settings.backgroundAnimations ||
      this.menu !== settings.menuAnimations ||
      this.performanceMode !== settings.performanceMode ||
      this.speed !== settings.animationSpeed;

    this.enabled = settings.animationsEnabled !== false;
    this.background = settings.backgroundAnimations !== false;
    this.menu = settings.menuAnimations !== false;
    this.performanceMode = !!settings.performanceMode;
    this.speed = SPEED_FACTORS[settings.animationSpeed] ? settings.animationSpeed : 'normal';

    const speedChanged = previousSpeed !== this.speed;
    // Speed changes restart looping tweens; switches just stop or resume registered loops.
    if (changed) this.refresh({ recreate: this.enabled && speedChanged });
  }

  shouldAnimate(category = 'menu') {
    if (!this.enabled) return false;
    if (category === 'background' || category === 'decorative') {
      return this.background && !this.performanceMode;
    }
    if (category === 'effect') return !this.performanceMode;
    if (category === 'menu') return this.menu;
    return true;
  }

  duration(base, category = 'menu') {
    let factor = SPEED_FACTORS[this.speed] || 1;
    if (this.performanceMode && category === 'menu') factor *= 0.75;
    return Math.max(1, Math.round((base || 300) * factor));
  }

  frameRate(base) {
    const factor = SPEED_FACTORS[this.speed] || 1;
    return Math.max(1, Math.round((base || 8) / factor));
  }

  trackScene(scene) {
    if (!scene || this.trackedScenes.has(scene)) return;
    this.trackedScenes.add(scene);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.clearScene(scene));
  }

  addTween(scene, config, category = 'menu', reset = null, restart = null) {
    this.trackScene(scene);

    if (restart) this.factories.set(restart, { scene, category, start: restart, tween: null });

    if (!this.shouldAnimate(category)) {
      if (reset) reset();
      return null;
    }

    const tween = scene.tweens.add({
      ...config,
      duration: this.duration(config.duration, category),
    });

    const entry = { tween, scene, category, reset, restart };
    this.entries.set(tween, entry);
    if (restart) this.factories.get(restart).tween = tween;
    tween.once('complete', () => this.entries.delete(tween));
    tween.once('stop', () => this.entries.delete(tween));
    return tween;
  }

  refresh({ recreate = false } = {}) {
    for (const [tween, entry] of [...this.entries]) {
      const allowed = this.shouldAnimate(entry.category);
      if (allowed && !recreate) continue;
      tween.stop();
      if (entry.reset) entry.reset();
      this.entries.delete(tween);
    }

    for (const factory of this.factories.values()) {
      if (!this.shouldAnimate(factory.category)) continue;
      if (recreate || !factory.tween || !factory.tween.isPlaying()) {
        factory.tween = factory.start();
      }
    }
  }

  prune() {
    for (const [tween] of [...this.entries]) {
      if (!tween.isPlaying()) this.entries.delete(tween);
    }
  }

  clearScene(scene) {
    // Scenes are reused after restart; allow a fresh shutdown listener next time.
    this.trackedScenes.delete(scene);
    for (const [tween, entry] of [...this.entries]) {
      if (entry.scene !== scene) continue;
      tween.stop();
      if (entry.reset) entry.reset();
      this.entries.delete(tween);
    }
    for (const [key, factory] of [...this.factories]) {
      if (factory.scene === scene) this.factories.delete(key);
    }
  }
}

export const animation = new AnimationManager();
