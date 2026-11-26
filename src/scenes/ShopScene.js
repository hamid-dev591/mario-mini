import Phaser from 'phaser';
import { drawBackdrop, addClouds, addForegroundDetails } from '../ui/Backdrop.js';
import { createButton, createPanel } from '../ui/Widgets.js';
import { entrance } from '../ui/motion.js';
import { textStyle, COLORS } from '../ui/theme.js';
import { transitionTo } from '../ui/transitions.js';
import { audioBridge } from '../core/audio.js';
import { animation } from '../core/animation.js';
import { HATS, POWERUPS } from '../core/catalog.js';
import { buyHat, buyPower, equipHat } from '../core/shop.js';
import { createSave, loadSave } from '../core/save.js';
import { showConfirmDialog } from '../ui/confirm.js';

const K = Phaser.Input.Keyboard.KeyCodes;

export class ShopScene extends Phaser.Scene {
  constructor() {
    super('Shop');
  }

  create() {
    if (animation.shouldAnimate('menu')) this.cameras.main.fadeIn(180, 8, 14, 30);
    this.transitioning = false;
    this.activeTab = 'powers';
    this.selected = 0;
    this.confirming = false;
    this.itemButtons = [];

    drawBackdrop(this);
    addClouds(this, 0.5);
    addForegroundDetails(this);
    const panel = createPanel(this, 480, 272, 900, 470, 0.94);
    const title = this.add.text(480, 76, 'THE COIN SHOP', textStyle(38, '#ffe066', {
      fontStyle: 'bold', stroke: '#1b2340', strokeThickness: 7,
    })).setOrigin(0.5);

    this.balanceText = this.add.text(480, 116, '', textStyle(17, '#ffffff', {
      fontStyle: 'bold', stroke: '#1b2340', strokeThickness: 4,
    })).setOrigin(0.5);

    this.tabs = [
      createButton(this, {
        x: 350, y: 150, w: 180, h: 36, label: 'POWER-UPS', fontSize: 16,
        accent: COLORS.accent, sound: 'toggle', onClick: () => this.switchTab('powers'),
      }),
      createButton(this, {
        x: 610, y: 150, w: 180, h: 36, label: 'HATS', fontSize: 16,
        accent: COLORS.purple, sound: 'toggle', onClick: () => this.switchTab('hats'),
      }),
    ];

    createPanel(this, 694, 320, 410, 292, 0.96);
    this.detailTitle = this.add.text(694, 208, '', textStyle(22, '#ffe066', {
      fontStyle: 'bold', stroke: '#1b2340', strokeThickness: 5,
    })).setOrigin(0.5);
    this.detailBody = this.add.text(694, 270, '', textStyle(15, '#dff3ff', {
      align: 'center', lineSpacing: 5, wordWrap: { width: 350 }, stroke: '#1b2340', strokeThickness: 3,
    })).setOrigin(0.5, 0);
    this.detailPrice = this.add.text(694, 336, '', textStyle(18, '#ffffff', {
      fontStyle: 'bold', stroke: '#1b2340', strokeThickness: 4,
    })).setOrigin(0.5);

    this.buyButton = createButton(this, {
      x: 610, y: 396, w: 160, h: 42, label: 'BUY', fontSize: 17,
      accent: COLORS.gold, onClick: () => this.buySelected(),
    });
    this.equipButton = createButton(this, {
      x: 790, y: 396, w: 160, h: 42, label: 'EQUIP', fontSize: 17,
      accent: COLORS.teal, onClick: () => this.equipSelected(),
    });

    this.feedback = this.add.text(694, 438, '', textStyle(14, '#a8f06b', {
      align: 'center', wordWrap: { width: 360 }, stroke: '#1b2340', strokeThickness: 3,
    })).setOrigin(0.5);

    this.backButton = createButton(this, {
      x: 480, y: 486, w: 180, h: 36, label: 'BACK', fontSize: 16,
      accent: COLORS.teal, sound: 'back', onClick: () => transitionTo(this, 'MainMenu'),
    });

    entrance(this, [panel, title, ...this.tabs.map((button) => button.graphics), this.backButton.graphics], {
      fromY: 14, stagger: 24, duration: 280,
    });

    this.buildItems();
    this.bindKeys();
  }

  items() {
    return this.activeTab === 'powers' ? POWERUPS : HATS;
  }

  switchTab(tab) {
    if (this.confirming || tab === this.activeTab) return;
    this.activeTab = tab;
    this.selected = 0;
    audioBridge.toggle();
    this.buildItems();
  }

  buildItems() {
    this.itemButtons.forEach((button) => button.destroy());
    this.itemButtons = [];
    const save = loadSave() || createSave();
    this.items().forEach((item, index) => {
      const owned = this.activeTab === 'powers'
        ? (save && save.inventory[item.id] > 0)
        : (save && save.ownedHats.includes(item.id));
      const badge = this.activeTab === 'powers'
        ? (save && save.inventory[item.id] ? `x${save.inventory[item.id]}` : `${item.price}c`)
        : (save && save.ownedHats.includes(item.id) ? (save.equippedHat === item.id ? 'EQUIPPED' : 'OWNED') : `${item.price}c`);
      const button = createButton(this, {
        x: 250,
        y: 190 + index * 37,
        w: 340,
        h: 32,
        label: `${item.name.toUpperCase()}  ·  ${badge}`,
        fontSize: 14,
        accent: owned ? COLORS.grass : (this.activeTab === 'powers' ? COLORS.blue : COLORS.purple),
        onClick: () => this.selectItem(index),
        onHover: () => this.selectItem(index, false),
      });
      this.itemButtons.push(button);
    });
    this.selectItem(Math.min(this.selected, this.items().length - 1));
  }

  selectItem(index, playSound = true) {
    const changed = this.selected !== index;
    this.selected = Phaser.Math.Clamp(index, 0, this.items().length - 1);
    this.itemButtons.forEach((button, i) => button.setSelected(i === this.selected));
    if (changed && playSound) audioBridge.hover();
    this.refreshDetail();
  }

  refreshDetail(message = '', isError = false) {
    const save = loadSave() || createSave();
    const item = this.items()[this.selected];
    if (!item) return;
    const owned = this.activeTab === 'powers' ? save.inventory[item.id] > 0 : save.ownedHats.includes(item.id);
    this.detailTitle.setText(item.name.toUpperCase());
    this.detailBody.setText(`${item.description}\n\n${this.activeTab === 'powers' ? 'Consumable in gameplay (keys 1-6).' : 'Cosmetic only — no gameplay advantage.'}`);
    this.detailPrice.setText(this.activeTab === 'powers'
      ? `${item.price} coins · In stock: ${save.inventory[item.id] || 0}`
      : `${item.price} coins · ${owned ? 'OWNED' : 'NOT OWNED'}`);
    this.balanceText.setText(`YOUR BALANCE: ${save.wallet} COINS`);
    this.buyButton.setLabel(this.activeTab === 'powers' ? 'BUY 1' : 'BUY HAT');
    this.equipButton.setLabel(this.activeTab === 'powers' ? 'USE IN GAME' : (save.equippedHat === item.id ? 'UNEQUIP' : 'EQUIP'));
    this.feedback.setText(message);
    this.feedback.setColor(isError ? '#ff8fa8' : '#a8f06b');
    this.tabs.forEach((button, index) => button.setSelected((index === 0) === (this.activeTab === 'powers')));
  }

  buySelected() {
    if (this.confirming) return;
    const item = this.items()[this.selected];
    const save = loadSave() || createSave();
    if (!item) return;
    const owned = this.activeTab === 'powers' ? save.inventory[item.id] > 0 : save.ownedHats.includes(item.id);
    if (this.activeTab === 'hats' && owned) {
      this.refreshDetail('Already owned — equip it instead.', true);
      audioBridge.back();
      return;
    }
    if (save.wallet < item.price) {
      this.refreshDetail(`Not enough coins. You need ${item.price - save.wallet} more.`, true);
      audioBridge.back();
      return;
    }

    audioBridge.unlock();
    this.confirming = true;
    this.confirmDialog = showConfirmDialog(this, {
      title: `BUY ${item.name.toUpperCase()}?`,
      message: `Cost: ${item.price} coins\nBalance after purchase: ${save.wallet - item.price}`,
      onConfirm: () => {
        const result = this.activeTab === 'powers' ? buyPower(item.id) : buyHat(item.id);
        if (this.confirmDialog) { this.confirmDialog.destroy(); this.confirmDialog = null; }
        this.confirming = false;
        this.buildItems();
        if (result.ok) {
          this.refreshDetail('Purchase complete!');
          audioBridge.checkpoint();
        } else {
          this.refreshDetail(`Purchase failed: ${result.reason}`, true);
          audioBridge.back();
        }
      },
      onCancel: () => {
        if (this.confirmDialog) { this.confirmDialog.destroy(); this.confirmDialog = null; }
        this.confirming = false;
        this.refreshDetail('Purchase cancelled.');
        audioBridge.back();
      },
    });
  }

  equipSelected() {
    if (this.confirming) return;
    if (this.activeTab === 'powers') {
      const item = POWERUPS[this.selected];
      this.refreshDetail(`Owned ${item.name} are used with keys 1-6 in gameplay.`);
      return;
    }
    const item = HATS[this.selected];
    const save = loadSave() || createSave();
    if (!item || !save.ownedHats.includes(item.id)) {
      this.refreshDetail('Buy this hat before equipping it.', true);
      audioBridge.back();
      return;
    }
    const next = save.equippedHat === item.id ? null : item.id;
    const result = equipHat(next);
    // Rebuild first: buildItems() reselects the item and refreshes its detail
    // panel, so the feedback message must be applied after that refresh.
    this.buildItems();
    if (result.ok) {
      this.refreshDetail(next ? `${item.name} equipped!` : 'Hat removed.');
      audioBridge.checkpoint();
    } else {
      this.refreshDetail('Could not change equipment.', true);
    }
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
          else this.confirmDialog.buttons[1].onClick();
        } else if (event.keyCode === K.ESC) {
          this.confirmDialog.buttons[1].onClick();
        }
        return;
      }
      if ([K.UP, K.W].includes(event.keyCode)) {
        this.selectItem(this.selected - 1);
      } else if ([K.DOWN, K.S].includes(event.keyCode)) {
        this.selectItem(this.selected + 1);
      } else if ([K.LEFT, K.RIGHT, K.A, K.D].includes(event.keyCode)) {
        this.switchTab(this.activeTab === 'powers' ? 'hats' : 'powers');
      } else if (event.keyCode === K.ENTER || event.keyCode === K.SPACE) {
        event.preventDefault();
        this.buySelected();
      } else if (event.keyCode === K.ESC) {
        transitionTo(this, 'MainMenu');
      }
    };
    this.input.keyboard.on('keydown', this.keyHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard.off('keydown', this.keyHandler));
  }
}
