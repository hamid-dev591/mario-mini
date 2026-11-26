import Phaser from 'phaser';
import { drawBackdrop, addClouds, addForegroundDetails } from '../ui/Backdrop.js';
import { createButton, createPanel } from '../ui/Widgets.js';
import { entrance } from '../ui/motion.js';
import { textStyle } from '../ui/theme.js';
import { transitionTo } from '../ui/transitions.js';
import { audioBridge } from '../core/audio.js';
import { animation } from '../core/animation.js';

const K = Phaser.Input.Keyboard.KeyCodes;

export class CreditsScene extends Phaser.Scene {
  constructor() {
    super('Credits');
  }

  create() {
    if (animation.shouldAnimate('menu')) this.cameras.main.fadeIn(180, 8, 14, 30);
    this.transitioning = false;

    drawBackdrop(this);
    addClouds(this, 0.8);
    addForegroundDetails(this);

    const panel = createPanel(this, 480, 278, 680, 360);
    const title = this.add
      .text(480, 128, 'CREDITS', textStyle(46, '#ffe066', { fontStyle: 'bold', stroke: '#1b2340', strokeThickness: 7 }))
      .setOrigin(0.5);

    const lines = [
      'Developer',
      'HamidDev',
      '',
      'Game project',
      'MINI MARIO',
      '',
      'Engine',
      'Phaser 3',
      '',
      'Website technology',
      'JavaScript and Vite',
      '',
      'An open-source project',
    ];
    const body = this.add
      .text(480, 156, lines.join('\n'), textStyle(16, '#e8f4ff', { align: 'center', lineSpacing: 2 }))
      .setOrigin(0.5, 0);

    const hero = this.add.sprite(185, 432, 'hero').setScale(2.2);
    const coin = this.add.sprite(790, 432, 'coin').setScale(2);

    this.backButton = createButton(this, {
      x: 480,
      y: 448,
      w: 220,
      h: 48,
      label: 'BACK',
      fontSize: 20,
      accent: 0x2ec4b6,
      sound: 'back',
      onClick: () => transitionTo(this, 'MainMenu'),
    });
    this.backButton.setSelected(true);

    entrance(this, [panel, title, body, hero, coin, this.backButton.graphics, this.backButton.text], {
      fromY: 16,
      stagger: 40,
      duration: 340,
    });

    this.keyHandler = (event) => {
      if (event.keyCode === K.ESC || event.keyCode === K.ENTER || event.keyCode === K.SPACE) {
        event.preventDefault();
        audioBridge.unlock();
        audioBridge.back();
        transitionTo(this, 'MainMenu');
      }
    };
    this.input.keyboard.on('keydown', this.keyHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard.off('keydown', this.keyHandler);
    });
  }
}
