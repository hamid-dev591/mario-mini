import Phaser from 'phaser';
import { drawBackdrop, addClouds, addForegroundDetails, addTwinkles } from '../ui/Backdrop.js';
import { createButton, createPanel } from '../ui/Widgets.js';
import { entrance } from '../ui/motion.js';
import { textStyle, COLORS } from '../ui/theme.js';
import { transitionTo } from '../ui/transitions.js';
import { audioBridge } from '../core/audio.js';
import { animation } from '../core/animation.js';
import { clearSave, loadSave } from '../core/save.js';
import { showConfirmDialog } from '../ui/confirm.js';
import { LEVELS } from '../level/levels.js';

const K = Phaser.Input.Keyboard.KeyCodes;

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super('MainMenu');
  }

  create() {
    if (animation.shouldAnimate('menu')) this.cameras.main.fadeIn(180, 8, 14, 30);
    this.transitioning = false;
    this.confirmDialog = null;
    this.confirming = false;

    drawBackdrop(this);
    addClouds(this);
    addTwinkles(this);
    addForegroundDetails(this);

    const banner = createPanel(this, 480, 92, 700, 118);
    banner.setAlpha(0.94);
    this.add.text(484, 86, 'MINI MARIO', textStyle(62, '#0b1226', {
      fontStyle: 'bold', stroke: '#0b1226', strokeThickness: 12,
    })).setOrigin(0.5);
    this.add.text(478, 80, 'MINI MARIO', textStyle(62, '#fff0a8', {
      fontStyle: 'bold', stroke: '#243b6b', strokeThickness: 8,
    })).setOrigin(0.5);
    this.add.text(480, 130, 'FIVE LEVELS · SHOP · POWERS · HATS', textStyle(15, '#dff3ff', {
      fontStyle: 'bold', stroke: '#1b2340', strokeThickness: 4,
    })).setOrigin(0.5);

    const save = loadSave();
    this.save = save;
    this.createCharacter(save);

    const panel = createPanel(this, 578, 300, 342, 410, 0.92);
    this.add.text(578, 116, save ? `WALLET  ${save.wallet} COINS` : 'NEW ADVENTURE', textStyle(16, '#ffe066', {
      fontStyle: 'bold', stroke: '#1b2340', strokeThickness: 4,
    })).setOrigin(0.5);

    const entries = [];
    if (save) {
      entries.push({
        label: 'CONTINUE', accent: COLORS.grass,
        action: () => transitionTo(this, 'Game', { continue: true }),
      });
    }
    entries.push({
      label: 'PLAY', accent: COLORS.accent,
      action: () => transitionTo(this, 'Game', save ? { continue: true } : { newGame: true }),
    });
    entries.push({
      label: 'NEW GAME', accent: COLORS.purple,
      action: () => this.showNewGameConfirm(),
    });
    entries.push({ label: 'LEVEL SELECT', accent: COLORS.blue, action: () => transitionTo(this, 'LevelSelect') });
    entries.push({ label: 'SHOP', accent: COLORS.gold, action: () => transitionTo(this, 'Shop') });
    entries.push({ label: 'SETTINGS', accent: COLORS.teal, action: () => transitionTo(this, 'Settings') });
    entries.push({ label: 'CREDITS', accent: COLORS.blue, action: () => transitionTo(this, 'Credits') });
    entries.push({ label: 'EXIT', accent: 0xb87cff, sound: 'back', action: () => this.exitGame() });
    if (save) {
      entries.push({ label: 'RESET PROGRESS', accent: 0xef476f, sound: 'back', action: () => this.showResetConfirm() });
    }

    this.menuItems = entries.map((item, index) => createButton(this, {
      x: 578,
      y: 150 + index * 38,
      w: 290,
      h: 32,
      label: item.label,
      fontSize: 16,
      accent: item.accent,
      sound: item.sound || 'click',
      onClick: item.action,
      onHover: () => this.select(index, true),
    }));

    this.footer = this.add.text(480, 522, '↑ ↓  Navigate     ENTER  Select     ESC  Back', textStyle(13, '#e6f4ff', {
      stroke: '#1b2340', strokeThickness: 3,
    })).setOrigin(0.5);
    this.notice = this.add.text(260, 500, 'Close this tab to exit the game.', textStyle(14, '#ffe066', {
      stroke: '#1b2340', strokeThickness: 3, align: 'center',
    })).setOrigin(0.5).setAlpha(0);

    const entranceObjects = [
      banner, panel, this.footer,
      ...this.menuItems.flatMap((button) => [button.graphics, button.text]),
    ];
    entrance(this, entranceObjects, { fromY: 14, stagger: 24, duration: 300 });

    this.bindKeys();
    this.select(0);
  }

  createCharacter(save) {
    this.add.rectangle(270, 478, 180, 20, COLORS.dirt);
    this.add.rectangle(270, 470, 180, 7, COLORS.grass);
    const container = this.add.container(270, 420);
    const hero = this.add.sprite(0, 0, 'hero').setScale(2.6);
    container.add(hero);
    const hatId = save && save.equippedHat;
    if (hatId && this.textures.exists(`hat-${hatId}`)) {
      container.add(this.add.image(0, -26, `hat-${hatId}`).setOrigin(0.5, 1).setScale(2.6));
    }
    this.add.sprite(380, 400, 'coin').setScale(1.6);

    const baseY = 420;
    const start = () => animation.addTween(this, {
      targets: container, y: baseY - 5, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    }, 'decorative', () => { container.y = baseY; }, start);
    start();
  }

  exitGame() {
    audioBridge.unlock();
    audioBridge.back();
    try {
      window.close();
    } catch {
      // Browsers block window.close() for tabs they did not open.
    }
    this.notice.setAlpha(1);
    this.time.delayedCall(3200, () => {
      if (this.notice.active) this.notice.setAlpha(0);
    });
  }

  showNewGameConfirm() {
    if (this.confirming) return;
    audioBridge.unlock();
    this.confirming = true;
    this.confirmDialog = showConfirmDialog(this, {
      title: 'START A NEW GAME?',
      message: 'This clears coins, hats, unlocks and progress.\nSettings are kept.',
      onConfirm: () => {
        clearSave();
        transitionTo(this, 'Game', { newGame: true });
      },
      onCancel: () => this.closeConfirm(),
    });
  }

  showResetConfirm() {
    if (this.confirming) return;
    audioBridge.unlock();
    this.confirming = true;
    this.confirmDialog = showConfirmDialog(this, {
      title: 'RESET PROGRESS?',
      message: 'This deletes coins, checkpoints and level completion.\nSettings are kept.',
      onConfirm: () => {
        clearSave();
        if (this.confirmDialog) this.confirmDialog.destroy();
        this.confirmDialog = null;
        this.confirming = false;
        audioBridge.click();
        this.scene.restart();
      },
      onCancel: () => this.closeConfirm(),
    });
  }

  closeConfirm() {
    if (!this.confirmDialog) return;
    this.confirmDialog.destroy();
    this.confirmDialog = null;
    this.confirming = false;
    audioBridge.back();
    this.select(this.selected);
  }

  bindKeys() {
    this.keyHandler = (event) => {
      if (this.confirming) {
        event.preventDefault();
        if ([K.UP, K.DOWN, K.W, K.S].includes(event.keyCode)) {
          this.confirmDialog.setIndex(1 - this.confirmDialog.index);
          audioBridge.hover();
        } else if ([K.ENTER, K.SPACE].includes(event.keyCode)) {
          if (this.confirmDialog.index === 0) this.confirmDialog.buttons[0].onClick();
          else this.closeConfirm();
        } else if (event.keyCode === K.ESC) {
          this.closeConfirm();
        }
        return;
      }
      if ([K.UP, K.W].includes(event.keyCode)) {
        event.preventDefault();
        this.select(this.selected - 1, true);
      } else if ([K.DOWN, K.S].includes(event.keyCode)) {
        event.preventDefault();
        this.select(this.selected + 1, true);
      } else if ([K.ENTER, K.SPACE].includes(event.keyCode)) {
        event.preventDefault();
        this.activate();
      }
    };
    this.input.keyboard.on('keydown', this.keyHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard.off('keydown', this.keyHandler));
  }

  select(index, playSound = false) {
    if (!this.menuItems.length) return;
    const next = Phaser.Math.Wrap(index, 0, this.menuItems.length);
    const changed = next !== this.selected;
    this.selected = next;
    this.menuItems.forEach((button, i) => button.setSelected(i === this.selected));
    if (playSound && changed) audioBridge.hover();
  }

  activate() {
    const item = this.menuItems[this.selected];
    if (item && item.onClick) item.onClick();
  }
}
