import { createButton } from './Widgets.js';
import { COLORS, textStyle } from './theme.js';
import { POWERUPS } from '../core/catalog.js';

const WIDTH = 960;

function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60).toString().padStart(2, '0');
  const seconds = (total % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

export class GameHud {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.objects = [];
    const maxHearts = options.maxHearts || 3;
    const coinTotal = options.coinTotal || 0;

    const panel = scene.add
      .rectangle(8, 8, 388, 44, 0x0a1024, 0.68)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(50);
    this.objects.push(panel);

    this.hearts = [];
    for (let i = 0; i < maxHearts; i += 1) {
      const heart = scene.add
        .image(22 + i * 25, 20, 'heart')
        .setScale(1.3)
        .setScrollFactor(0)
        .setDepth(51);
      this.hearts.push(heart);
      this.objects.push(heart);
    }

    const coinIcon = scene.add.image(104, 20, 'coin').setScale(1.2).setScrollFactor(0).setDepth(51);
    this.objects.push(coinIcon);
    this.coinText = scene.add
      .text(120, 20, `0 / ${coinTotal}`, textStyle(17, '#ffffff', { fontStyle: 'bold', stroke: '#1b2340', strokeThickness: 4 }))
      .setOrigin(0, 0.5).setScrollFactor(0).setDepth(51);
    this.objects.push(this.coinText);

    this.timeText = scene.add
      .text(218, 20, '00:00', textStyle(17, '#ffe066', { fontStyle: 'bold', stroke: '#1b2340', strokeThickness: 4 }))
      .setOrigin(0, 0.5).setScrollFactor(0).setDepth(51);
    this.objects.push(this.timeText);

    this.levelText = scene.add
      .text(WIDTH / 2, 68, options.levelName || '', textStyle(16, '#e8f4ff', {
        fontStyle: 'bold', stroke: '#1b2340', strokeThickness: 4,
      }))
      .setOrigin(0.5).setScrollFactor(0).setDepth(51);
    this.objects.push(this.levelText);

    this.scoreText = scene.add
      .text(WIDTH - 108, 20, 'SCORE 0', textStyle(16, '#dff3ff', { fontStyle: 'bold', stroke: '#1b2340', strokeThickness: 4 }))
      .setOrigin(1, 0.5).setScrollFactor(0).setDepth(51);
    this.objects.push(this.scoreText);

    this.pauseButton = createButton(scene, {
      x: WIDTH - 32,
      y: 32,
      w: 52,
      h: 44,
      label: 'II',
      fontSize: 18,
      accent: COLORS.teal,
      onClick: options.onPause || (() => {}),
    });
    this.pauseButton.objects.forEach((object) => {
      if (object.setScrollFactor) object.setScrollFactor(0);
      if (object.setDepth) object.setDepth(52);
    });

    this.powerButtons = POWERUPS.map((power, index) => {
      const button = createButton(scene, {
        x: 36 + index * 72,
        y: 508,
        w: 66,
        h: 34,
        label: `${index + 1} ${power.short}`,
        fontSize: 11,
        accent: power.color,
        onClick: () => options.onPower?.(power.id),
      });
      button.objects.forEach((object) => {
        if (object.setScrollFactor) object.setScrollFactor(0);
        if (object.setDepth) object.setDepth(52);
      });
      return button;
    });
    this.powerLabels = POWERUPS.map((power) => power.short);
  }

  setHearts(value) {
    this.hearts.forEach((heart, index) => heart.setTexture(index < value ? 'heart' : 'heart-empty'));
  }

  setCoins(value, total) {
    this.coinText.setText(`${value} / ${total}`);
  }

  setTime(ms) {
    this.timeText.setText(formatTime(ms));
  }

  setScore(value) {
    this.scoreText.setText(`SCORE ${Math.max(0, Math.round(value))}`);
  }

  setLevel(name, number) {
    this.levelText.setText(`LEVEL ${number} · ${name.toUpperCase()}`);
  }

  refreshPowers(save, manager, now) {
    const inventory = save && save.inventory ? save.inventory : {};
    this.powerButtons.forEach((button, index) => {
      const id = POWERUPS[index].id;
      const count = inventory[id] || 0;
      const active = manager && manager.isActive(id, now);
      const shielded = id === 'shield' && manager && manager.shieldCharges > 0;
      button.setLabel(`${index + 1} ${this.powerLabels[index]}${count ? ` x${count}` : ''}`);
      button.text.setAlpha(count > 0 || active || shielded ? 1 : 0.42);
    });
  }

  setVisible(value) {
    this.objects.forEach((object) => object.setVisible(value));
    this.pauseButton.objects.forEach((object) => object.setVisible(value));
    this.powerButtons.forEach((button) => button.objects.forEach((object) => object.setVisible(value)));
  }

  destroy() {
    this.objects.forEach((object) => object.destroy());
    this.objects = [];
    this.pauseButton.destroy();
    this.powerButtons.forEach((button) => button.destroy());
  }
}
