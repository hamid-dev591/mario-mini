import Phaser from 'phaser';
import { drawBackdrop, addClouds, addForegroundDetails } from '../ui/Backdrop.js';
import { createButton, createPanel } from '../ui/Widgets.js';
import { entrance } from '../ui/motion.js';
import { textStyle, COLORS } from '../ui/theme.js';
import { transitionTo } from '../ui/transitions.js';
import { audioBridge } from '../core/audio.js';
import { animation } from '../core/animation.js';
import { loadSave } from '../core/save.js';
import { LEVELS } from '../level/levels.js';

const K = Phaser.Input.Keyboard.KeyCodes;

function timeLabel(ms) {
  if (!ms) return '--:--';
  const total = Math.floor(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super('LevelSelect');
  }

  create() {
    if (animation.shouldAnimate('menu')) this.cameras.main.fadeIn(180, 8, 14, 30);
    this.transitioning = false;
    const save = loadSave();
    drawBackdrop(this);
    addClouds(this, 0.5);
    addForegroundDetails(this);

    const panel = createPanel(this, 480, 270, 900, 440, 0.93);
    const title = this.add.text(480, 84, 'SELECT A LEVEL', textStyle(38, '#ffe066', {
      fontStyle: 'bold', stroke: '#1b2340', strokeThickness: 7,
    })).setOrigin(0.5);
    this.add.text(480, 122, save ? `Wallet: ${save.wallet} coins · ${save.unlocked} of ${LEVELS.length} levels unlocked` : 'No save yet — start with Green Hills',
      textStyle(14, '#dff3ff', { stroke: '#1b2340', strokeThickness: 3 })).setOrigin(0.5);

    this.cards = LEVELS.map((level, index) => this.createCard(level, index, save));
    this.selected = 0;
    this.refreshSelection();

    this.backButton = createButton(this, {
      x: 480, y: 486, w: 180, h: 36, label: 'BACK', fontSize: 16,
      accent: COLORS.teal, sound: 'back', onClick: () => transitionTo(this, 'MainMenu'),
    });

    entrance(this, [panel, title, ...this.cards.flatMap((card) => card.objects)], {
      fromY: 14, stagger: 24, duration: 280,
    });
    this.bindKeys();
  }

  createCard(level, index, save) {
    const x = 122 + index * 168;
    const y = 280;
    const unlocked = !!save && index + 1 <= save.unlocked;
    const record = save && save.records ? save.records[level.id] : null;
    const graphics = this.add.graphics();
    const accent = level.palette.accent;
    const lockedColor = 0x2d3550;

    graphics.fillStyle(0x0a1024, 0.7);
    graphics.fillRect(x - 74 + 4, y - 112 + 5, 148, 224);
    graphics.fillStyle(COLORS.panel, 0.98);
    graphics.fillRect(x - 74, y - 112, 148, 224);
    graphics.lineStyle(2, unlocked ? accent : lockedColor, unlocked ? 0.9 : 0.5);
    graphics.strokeRect(x - 74, y - 112, 148, 224);

    // Mini preview: themed sky, ground strip and a tiny landmark silhouette.
    graphics.fillStyle(level.palette.sky[1], unlocked ? 1 : 0.4);
    graphics.fillRect(x - 68, y - 106, 136, 96);
    graphics.fillStyle(level.palette.far[2], unlocked ? 1 : 0.4);
    graphics.fillTriangle(x - 60, y - 12, x - 12, y - 70, x + 36, y - 12);
    graphics.fillStyle(level.palette.blockTop, unlocked ? 1 : 0.4);
    graphics.fillRect(x - 68, y - 18, 136, 8);
    graphics.fillStyle(level.palette.blockBody, unlocked ? 1 : 0.4);
    graphics.fillRect(x - 68, y - 10, 136, 14);
    if (!unlocked) {
      graphics.fillStyle(0x050a18, 0.68);
      graphics.fillRect(x - 68, y - 106, 136, 110);
    }

    const number = this.add.text(x, y - 92, `${index + 1}`, textStyle(28, unlocked ? '#ffffff' : '#7f8aa8', {
      fontStyle: 'bold', stroke: '#1b2340', strokeThickness: 5,
    })).setOrigin(0.5);
    const name = this.add.text(x, y - 50, level.name.toUpperCase(), textStyle(13, unlocked ? '#ffffff' : '#8b96b4', {
      fontStyle: 'bold', align: 'center', wordWrap: { width: 136 }, stroke: '#1b2340', strokeThickness: 3,
    })).setOrigin(0.5);
    const status = this.add.text(x, y + 4, !unlocked ? '🔒 LOCKED' : record && record.completed ? 'COMPLETE' : 'UNLOCKED',
      textStyle(13, unlocked ? (record && record.completed ? '#a8f06b' : '#ffe066') : '#8b96b4', {
        fontStyle: 'bold', stroke: '#1b2340', strokeThickness: 3,
      })).setOrigin(0.5);
    const best = this.add.text(x, y + 44,
      unlocked ? `BEST ${timeLabel(record && record.bestTimeMs)}\nSCORE ${record ? record.bestScore : 0}` : 'Finish the previous level',
      textStyle(12, '#cfe4f7', { align: 'center', stroke: '#1b2340', strokeThickness: 3 })).setOrigin(0.5);

    const zone = this.add.zone(x, y, 148, 224).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => { this.selected = index; this.refreshSelection(); audioBridge.hover(); });
    zone.on('pointerdown', () => this.choose(index));
    return { level, unlocked, objects: [graphics, number, name, status, best, zone], zone, graphics };
  }

  refreshSelection() {
    this.cards.forEach((card, index) => {
      card.graphics.lineStyle(index === this.selected ? 4 : 2, index === this.selected ? COLORS.gold : (card.unlocked ? card.level.palette.accent : 0x2d3550), 1);
      card.graphics.strokeRect(122 + index * 168 - 74, 168, 148, 224);
    });
  }

  choose(index) {
    const card = this.cards[index];
    if (!card || this.transitioning) return;
    if (!card.unlocked) {
      audioBridge.back();
      this.cameras.main.shake(90, 0.003);
      return;
    }
    audioBridge.click();
    transitionTo(this, 'Game', { levelId: card.level.id });
  }

  bindKeys() {
    this.keyHandler = (event) => {
      if ([K.LEFT, K.A].includes(event.keyCode)) {
        this.selected = Phaser.Math.Wrap(this.selected - 1, 0, this.cards.length);
        this.refreshSelection();
        audioBridge.hover();
      } else if ([K.RIGHT, K.D].includes(event.keyCode)) {
        this.selected = Phaser.Math.Wrap(this.selected + 1, 0, this.cards.length);
        this.refreshSelection();
        audioBridge.hover();
      } else if ([K.ENTER, K.SPACE].includes(event.keyCode)) {
        event.preventDefault();
        this.choose(this.selected);
      } else if (event.keyCode === K.ESC) {
        transitionTo(this, 'MainMenu');
      }
    };
    this.input.keyboard.on('keydown', this.keyHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard.off('keydown', this.keyHandler));
  }
}
