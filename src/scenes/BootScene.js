import Phaser from 'phaser';
import { createSpriteTextures } from '../ui/sprites.js';
import { loadSettings } from '../core/settings.js';
import { audioBridge } from '../core/audio.js';
import { animation } from '../core/animation.js';
import { applyPixelPerfect } from '../core/display.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    if (!this.textures.exists('hero-sheet')) createSpriteTextures(this);

    const settings = loadSettings();
    audioBridge.apply(settings);
    audioBridge.install();
    animation.apply(settings);
    applyPixelPerfect(settings.pixelPerfect);

    this.scene.start('MainMenu');
  }
}
