import Phaser from 'phaser';
import { audioBridge } from '../core/audio.js';
import { hoverButton, pressButton } from './motion.js';
import { COLORS, textStyle } from './theme.js';

function shade(color, amount) {
  const r = (color >> 16) & 0xff;
  const g = (color >> 8) & 0xff;
  const b = color & 0xff;
  const adjust = (v) => Math.max(0, Math.min(255, Math.round(amount >= 0 ? v + (255 - v) * amount : v * (1 + amount))));
  return (adjust(r) << 16) | (adjust(g) << 8) | adjust(b);
}

export function createButton(scene, options) {
  const {
    x,
    y,
    w,
    h,
    label,
    onClick,
    onHover,
    accent = COLORS.accent,
    fontSize = 22,
    sound = 'click',
    hoverSound = true,
  } = options;

  const zone = scene.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
  const graphics = scene.add.graphics();
  const text = scene.add
    .text(x, y, label, textStyle(fontSize, '#ffffff', { fontStyle: 'bold', stroke: '#0b1226', strokeThickness: 5 }))
    .setOrigin(0.5);

  let pressStarted = false;
  const releasePress = () => {
    if (!button.pressed && !pressStarted) return;
    button.pressed = false;
    pressStarted = false;
    button.redraw();
  };
  const onGlobalUp = () => releasePress();

  const button = {
    objects: [zone, graphics, text],
    zone,
    graphics,
    text,
    onClick,
    selected: false,
    hovered: false,
    pressed: false,

    setLabel(value) {
      text.setText(value);
    },

    setSelected(value) {
      button.selected = value;
      button.redraw();
    },

    setFocus(value) {
      button.setSelected(value);
    },

    redraw() {
      graphics.clear();
      const left = x - w / 2;
      const top = y - h / 2;
      const active = button.selected || button.hovered;
      const fill = button.pressed ? shade(accent, -0.28) : active ? shade(accent, 0.16) : accent;

      graphics.fillStyle(0x050a18, 0.65);
      graphics.fillRect(left + 3, top + 4, w, h);
      graphics.fillStyle(COLORS.dark, 1);
      graphics.fillRect(left - 2, top - 2, w + 4, h + 4);
      graphics.fillStyle(0x24345c, 1);
      graphics.fillRect(left, top, w, h);
      graphics.fillStyle(fill, 1);
      graphics.fillRect(left + 3, top + 3, w - 6, h - 8);
      graphics.fillStyle(0xffffff, 0.3);
      graphics.fillRect(left + 3, top + 3, w - 6, 3);
      graphics.fillStyle(0x000000, 0.22);
      graphics.fillRect(left + 3, top + h - 8, w - 6, 3);
      graphics.lineStyle(1, shade(accent, 0.4), active ? 0.95 : 0.5);
      graphics.strokeRect(left + 1, top + 1, w - 2, h - 2);

      if (active) {
        graphics.fillStyle(COLORS.gold, 1);
        graphics.fillTriangle(left - 17, y - 7, left - 17, y + 7, left - 6, y);
        graphics.fillRect(left + 2, top + 2, 4, h - 4);
      }

      text.setAlpha(button.pressed ? 0.72 : 1);
    },

    destroy() {
      scene.input.off(Phaser.Input.Events.POINTER_UP, onGlobalUp);
      scene.input.off(Phaser.Input.Events.POINTER_UP_OUTSIDE, onGlobalUp);
      scene.input.off(Phaser.Input.Events.GAME_OUT, onGlobalUp);
      button.objects.forEach((object) => object.destroy());
    },
  };

  zone.on('pointerover', () => {
    button.hovered = true;
    button.redraw();
    audioBridge.unlock();
    if (hoverSound) audioBridge.hover();
    hoverButton(scene, button, true);
    if (onHover) onHover();
  });
  zone.on('pointerout', () => {
    button.hovered = false;
    button.pressed = false;
    button.redraw();
    hoverButton(scene, button, false);
  });
  zone.on('pointerdown', () => {
    pressStarted = true;
    button.pressed = true;
    button.redraw();
    audioBridge.unlock();
    pressButton(scene, button);
  });
  zone.on('pointerup', () => {
    if (!pressStarted) return;
    pressStarted = false;
    button.pressed = false;
    button.redraw();
    audioBridge.unlock();
    if (sound === 'back') audioBridge.back();
    else if (sound === 'toggle') audioBridge.toggle();
    else if (sound === 'click') audioBridge.click();
    if (onClick) onClick();
  });
  scene.input.on(Phaser.Input.Events.POINTER_UP, onGlobalUp);
  scene.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, onGlobalUp);
  scene.input.on(Phaser.Input.Events.GAME_OUT, onGlobalUp);

  button.redraw();
  return button;
}

export function createSlider(scene, options) {
  const { x, y, w, value, onChange, onHover } = options;
  const left = x - w / 2;

  const zone = scene.add.zone(x, y, w, 30).setInteractive({ useHandCursor: true });
  const graphics = scene.add.graphics();
  const valueText = scene.add.text(x + w / 2 + 28, y, '', textStyle(18, '#ffe066', { fontStyle: 'bold' })).setOrigin(0, 0.5);

  let current = 0;
  let focused = false;
  let dragging = false;

  const slider = {
    objects: [zone, graphics, valueText],

    getValue() {
      return current;
    },

    setValue(next) {
      current = Math.round(Phaser.Math.Clamp(next, 0, 100));
      slider.draw();
    },

    setFocus(value) {
      focused = value;
      slider.draw();
    },

    adjust(direction) {
      slider.setValue(current + direction * 10);
      if (onChange) onChange(current);
    },

    draw() {
      graphics.clear();
      const fillWidth = Math.round((w * current) / 100);
      const knob = left + fillWidth;

      graphics.fillStyle(COLORS.dark, 1);
      graphics.fillRect(left - 3, y - 10, w + 6, 20);
      graphics.fillStyle(0x2b3a67, 1);
      graphics.fillRect(left, y - 5, w, 10);
      graphics.fillStyle(COLORS.grass, 1);
      graphics.fillRect(left, y - 5, fillWidth, 10);
      graphics.fillStyle(0xd8f5a0, 1);
      graphics.fillRect(left, y - 5, fillWidth, 3);
      graphics.fillStyle(0xffffff, 1);
      graphics.fillRect(knob - 4, y - 11, 8, 22);
      graphics.fillStyle(COLORS.gold, 1);
      graphics.fillRect(left - 1, y - 8, 2, 4);
      graphics.fillRect(left + w / 2 - 1, y - 8, 2, 4);
      graphics.fillRect(left + w - 1, y - 8, 2, 4);

      if (focused) {
        graphics.lineStyle(2, COLORS.gold, 1);
        graphics.strokeRect(left - 8, y - 15, w + 16, 30);
      }

      valueText.setText(`${current}%`);
    },

    destroy() {
      scene.input.off(Phaser.Input.Events.POINTER_UP, onSliderUp);
      scene.input.off(Phaser.Input.Events.POINTER_UP_OUTSIDE, onSliderUp);
      scene.input.off(Phaser.Input.Events.GAME_OUT, onSliderUp);
      scene.input.off(Phaser.Input.Events.POINTER_MOVE, onSliderMove);
      slider.objects.forEach((object) => object.destroy());
    },
  };

  function onSliderUp() {
    dragging = false;
  }

  function onSliderMove(pointer) {
    if (dragging) setFromPointer(pointer);
  }

  function setFromPointer(pointer) {
    const ratio = Phaser.Math.Clamp((pointer.x - left) / w, 0, 1);
    slider.setValue(ratio * 100);
    if (onChange) onChange(current);
  }

  zone.on('pointerdown', (pointer) => {
    audioBridge.unlock();
    dragging = true;
    slider.setFocus(true);
    setFromPointer(pointer);
  });
  zone.on('pointerover', () => {
    if (onHover) onHover();
  });
  scene.input.on(Phaser.Input.Events.POINTER_MOVE, onSliderMove);
  scene.input.on(Phaser.Input.Events.POINTER_UP, onSliderUp);
  scene.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, onSliderUp);
  scene.input.on(Phaser.Input.Events.GAME_OUT, onSliderUp);

  slider.setValue(value);
  return slider;
}

export function createPanel(scene, x, y, w, h, alpha = 0.96) {
  const graphics = scene.add.graphics();
  const left = x - w / 2;
  const top = y - h / 2;

  graphics.fillStyle(0x050a18, 0.6);
  graphics.fillRect(left - 6, top - 6, w + 12, h + 12);
  graphics.fillStyle(COLORS.panel, alpha);
  graphics.fillRect(left, top, w, h);
  graphics.lineStyle(3, COLORS.border, 1);
  graphics.strokeRect(left, top, w, h);
  graphics.lineStyle(1, COLORS.borderLight, 0.7);
  graphics.strokeRect(left + 5, top + 5, w - 10, h - 10);
  graphics.fillStyle(COLORS.grass, 1);
  graphics.fillRect(left + 4, top + 4, w - 8, 5);
  graphics.fillStyle(COLORS.teal, 1);
  graphics.fillRect(left + 4, top + h - 9, w - 8, 5);

  [[left, top], [left + w - 10, top], [left, top + h - 10], [left + w - 10, top + h - 10]].forEach(([cx, cy]) => {
    graphics.fillStyle(COLORS.gold, 0.9);
    graphics.fillRect(cx, cy, 10, 10);
  });

  return graphics;
}
