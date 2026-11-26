import Phaser from 'phaser';
import { isLandscape, shouldShowTouchControls, vibrate } from '../core/device.js';

const ACTIONS = ['left', 'right', 'jump', 'pause'];
const LABELS = { left: '◀', right: '▶', jump: 'JUMP', pause: 'II' };

function makeVirtualKey() {
  return { isDown: false, _justDown: false };
}

export class TouchControls {
  constructor(scene, settings, handlers = {}) {
    this.scene = scene;
    this.settings = { ...settings };
    this.handlers = handlers;
    this.active = true;
    this.keys = Object.fromEntries(ACTIONS.map((action) => [action, makeVirtualKey()]));
    this.pointers = Object.fromEntries(ACTIONS.map((action) => [action, new Set()]));
    this.buttons = {};

    this.layer = document.createElement('div');
    this.layer.className = 'mm-touch-layer';
    this.layer.setAttribute('aria-label', 'Touch game controls');

    ACTIONS.forEach((action) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `mm-touch-btn mm-touch-${action}`;
      button.textContent = LABELS[action];
      button.setAttribute('aria-label', `${action} control`);
      button.addEventListener('pointerdown', (event) => this.onDown(action, event));
      button.addEventListener('pointerup', (event) => this.onUp(action, event));
      button.addEventListener('pointercancel', (event) => this.onUp(action, event));
      button.addEventListener('lostpointercapture', (event) => this.onUp(action, event));
      button.addEventListener('contextmenu', (event) => event.preventDefault());
      this.layer.appendChild(button);
      this.buttons[action] = button;
    });

    this.hint = document.createElement('div');
    this.hint.className = 'mm-orientation-hint';
    this.hint.textContent = 'Rotate to landscape for the best view';
    this.hint.setAttribute('aria-hidden', 'true');

    document.body.appendChild(this.layer);
    document.body.appendChild(this.hint);

    this.onResize = () => this.refresh();
    this.onBlur = () => this.clearAll();
    this.onVisibility = () => {
      if (document.hidden) this.clearAll();
    };

    scene.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibility);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy());

    this.applySettings(settings);
    this.refresh();
    requestAnimationFrame(() => {
      if (!this.destroyed) this.refresh();
    });
  }

  onDown(action, event) {
    if (!this.active) return;
    event.preventDefault();

    const set = this.pointers[action];
    const key = this.keys[action];
    const first = set.size === 0;
    set.add(event.pointerId);
    key.isDown = true;
    if (first) key._justDown = true;

    this.buttons[action].classList.add('is-down');
    try {
      this.buttons[action].setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is optional; pointerup still fires on the button.
    }

    if (first && action === 'jump') vibrate(this.settings, 12);
    if (first && action === 'pause' && this.handlers.onPause) this.handlers.onPause();
  }

  onUp(action, event) {
    if (event && event.preventDefault) event.preventDefault();
    const set = this.pointers[action];
    set.delete(event ? event.pointerId : 0);
    if (set.size === 0) {
      this.keys[action].isDown = false;
      this.buttons[action].classList.remove('is-down');
    }
  }

  clearAll() {
    ACTIONS.forEach((action) => {
      this.pointers[action].clear();
      this.keys[action].isDown = false;
      this.keys[action]._justDown = false;
      this.buttons[action].classList.remove('is-down');
    });
  }

  applySettings(settings) {
    this.settings = { ...settings };
    this.layer.style.setProperty('--touch-size', `${settings.touchSize}px`);
    this.layer.style.setProperty('--touch-opacity', String(settings.touchOpacity / 100));
    this.refresh();
  }

  setActive(active) {
    this.active = !!active;
    if (!this.active) this.clearAll();
    this.updateVisibility();
  }

  updateVisibility() {
    const show = this.active && shouldShowTouchControls(this.settings);
    this.layer.style.display = show ? 'block' : 'none';
    this.hint.style.display = show && !isLandscape() ? 'block' : 'none';
  }

  refresh() {
    if (this.destroyed) return;
    const canvas = this.scene.game.canvas;
    if (canvas && canvas.getBoundingClientRect) {
      const rect = canvas.getBoundingClientRect();
      this.layer.style.left = `${rect.left}px`;
      this.layer.style.top = `${rect.top}px`;
      this.layer.style.width = `${rect.width}px`;
      this.layer.style.height = `${rect.height}px`;
    }
    this.applyLayout();
    this.updateVisibility();
  }

  applyLayout() {
    const width = this.layer.clientWidth || 960;
    const height = this.layer.clientHeight || 540;
    const size = Math.max(44, Math.min(this.settings.touchSize, Math.round(height * 0.24)));
    const gap = this.settings.touchLayout === 'compact' ? 8 : 12;
    const pad = Math.max(8, Math.round(Math.min(width, height) * 0.025));
    const bottomPad = this.settings.touchLayout === 'low' ? Math.max(4, pad - 4) : pad;
    const moveLeft = this.settings.touchLayout === 'compact' ? Math.round(width * 0.05) : pad;

    const place = (action, x, y, dimension) => {
      const button = this.buttons[action];
      button.style.width = `${dimension}px`;
      button.style.height = `${dimension}px`;
      button.style.left = `${x}px`;
      button.style.top = `${y}px`;
      button.style.fontSize = `${Math.max(11, Math.round(dimension * 0.28))}px`;
    };

    place('left', moveLeft, height - bottomPad - size, size);
    place('right', moveLeft + size + gap, height - bottomPad - size, size);
    place('jump', width - pad - size, height - bottomPad - size, size);

    const pauseSize = Math.max(38, Math.round(size * 0.7));
    place('pause', width - pad - pauseSize, pad, pauseSize);
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.clearAll();
    this.scene.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onResize);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.layer.remove();
    this.hint.remove();
  }
}
