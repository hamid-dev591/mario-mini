import { createButton, createPanel } from './Widgets.js';
import { COLORS, textStyle } from './theme.js';
import { animation } from '../core/animation.js';

const WIDTH = 960;
const HEIGHT = 540;

function createOverlay(scene, options) {
  const objects = [];
  const shade = scene.add.graphics().setDepth(80).setScrollFactor(0);
  shade.fillStyle(0x050a18, 0.86);
  shade.fillRect(0, 0, WIDTH, HEIGHT);
  objects.push(shade);
  objects.push(
    scene.add.zone(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT).setInteractive().setDepth(80).setScrollFactor(0),
  );

  const panelHeight = options.panelHeight || 300;
  const panel = createPanel(scene, WIDTH / 2, HEIGHT / 2, options.panelWidth || 580, panelHeight)
    .setDepth(81)
    .setScrollFactor(0);
  objects.push(panel);

  const title = scene.add
    .text(WIDTH / 2, HEIGHT / 2 - panelHeight / 2 + 46, options.title, textStyle(options.titleSize || 38, options.color || '#ffe066', {
      fontStyle: 'bold', stroke: '#1b2340', strokeThickness: 7,
    }))
    .setOrigin(0.5)
    .setDepth(83)
    .setScrollFactor(0);
  objects.push(title);

  let bodyY = HEIGHT / 2 - panelHeight / 2 + 88;
  if (options.emblem) {
    const emblem = scene.add.text(WIDTH / 2, bodyY, options.emblem, textStyle(48, options.color || '#ffe066', {
      fontStyle: 'bold', stroke: '#1b2340', strokeThickness: 6,
    })).setOrigin(0.5).setDepth(83).setScrollFactor(0);
    objects.push(emblem);
    if (animation.shouldAnimate('effect')) {
      animation.addTween(
        scene,
        { targets: emblem, y: bodyY - 8, scale: 1.08, duration: 780, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' },
        'effect',
        () => { emblem.y = bodyY; emblem.setScale(1); },
      );
    }
    bodyY += 52;
  }

  const subtitle = scene.add
    .text(WIDTH / 2, bodyY, options.subtitle || '', textStyle(options.bodySize || 16, '#dff3ff', {
      align: 'center', lineSpacing: 6, stroke: '#1b2340', strokeThickness: 4,
    }))
    .setOrigin(0.5, 0)
    .setDepth(83)
    .setScrollFactor(0);
  objects.push(subtitle);

  const buttons = options.buttons.map((spec, index) => {
    const count = options.buttons.length;
    const cols = options.columns || count;
    const rows = Math.ceil(count / cols);
    const col = index % cols;
    const row = Math.floor(index / cols);
    const spacingX = options.spacingX || 190;
    const spacingY = 58;
    const x = WIDTH / 2 + (col - (Math.min(cols, count - row * cols) - 1) / 2) * spacingX;
    const y = HEIGHT / 2 + panelHeight / 2 - 48 - (rows - 1 - row) * spacingY;
    const button = createButton(scene, {
      x,
      y,
      w: options.buttonWidth || 168,
      h: 46,
      label: spec.label,
      fontSize: 17,
      accent: spec.accent || COLORS.teal,
      sound: spec.sound || 'click',
      onClick: spec.onClick,
    });
    button.objects.forEach((object) => {
      if (object.setDepth) object.setDepth(84);
      if (object.setScrollFactor) object.setScrollFactor(0);
    });
    return button;
  });

  if (animation.shouldAnimate('menu')) {
    scene.cameras.main.flash(120, 255, 240, 180, false);
    animation.addTween(
      scene,
      { targets: title, scale: 1.04, duration: 220, yoyo: true, ease: 'Sine.easeOut' },
      'menu',
      () => title.setScale(1),
    );
  }

  return {
    buttons,
    objects,
    destroy() {
      buttons.forEach((button) => button.destroy());
      objects.forEach((object) => object.destroy());
    },
  };
}

function timeLabel(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export function createGameOverOverlay(scene, stats, handlers) {
  return createOverlay(scene, {
    title: 'GAME OVER',
    color: '#ff7f9e',
    emblem: '☠',
    panelHeight: 380,
    subtitle:
      `${stats.levelName}  ·  ${timeLabel(stats.elapsedMs)}  ·  ${stats.deaths} total deaths\n` +
      `Coins this run: ${stats.runCoins}   Enemies beaten: ${stats.enemies}\n` +
      `${stats.penaltyText}\n` +
      'Checkpoint, unlocks, hats and saved coins are preserved.',
    buttons: [
      { label: 'RETRY', accent: COLORS.accent, onClick: handlers.onRetry },
      { label: 'LEVEL SELECT', accent: COLORS.purple, onClick: handlers.onLevels },
      { label: 'MAIN MENU', accent: COLORS.teal, sound: 'back', onClick: handlers.onMenu },
    ],
    columns: 3,
    spacingX: 170,
    buttonWidth: 155,
  });
}

export function createLevelCompleteOverlay(scene, data, handlers) {
  const buttons = [
    { label: 'NEXT LEVEL', accent: COLORS.grass, onClick: handlers.onNext },
    { label: 'PLAY AGAIN', accent: COLORS.purple, onClick: handlers.onReplay },
    { label: 'LEVEL SELECT', accent: COLORS.blue, onClick: handlers.onLevels },
    { label: 'MAIN MENU', accent: COLORS.teal, sound: 'back', onClick: handlers.onMenu },
  ].filter((button) => button.label !== 'NEXT LEVEL' || handlers.onNext);

  return createOverlay(scene, {
    title: data.isFinal ? 'ALL LEVELS CLEAR!' : 'LEVEL COMPLETE!',
    color: '#ffe066',
    emblem: '★',
    panelHeight: 400,
    subtitle:
      `${data.levelName}  ·  Time ${timeLabel(data.elapsedMs)}  ·  Score ${data.reward.score}\n` +
      `Coins ${data.coins} / ${data.total}   Secrets ${data.secrets}   Enemies ${data.enemies}\n` +
      `Reward: +${data.reward.coins} coins` +
      (data.rewardGranted ? '' : ' (already claimed)') +
      `   ${data.reward.allCoins ? 'ALL COINS BONUS!' : ''}\n` +
      `Best time ${data.bestTime ? timeLabel(data.bestTime) : '--:--'}  ·  Wallet ${data.wallet}`,
    buttons,
    columns: 2,
    spacingX: 190,
    buttonWidth: 170,
  });
}

export function createPauseOverlay(scene, handlers) {
  return createOverlay(scene, {
    title: 'PAUSED',
    color: '#ffe066',
    panelHeight: 280,
    subtitle: 'Press P to resume · ESC for the main menu',
    buttons: [
      { label: 'RESUME', accent: COLORS.grass, onClick: handlers.onResume },
      { label: 'SETTINGS', accent: COLORS.teal, sound: 'toggle', onClick: handlers.onSettings },
      { label: 'MENU', accent: COLORS.accent, sound: 'back', onClick: handlers.onMenu },
    ],
  });
}
