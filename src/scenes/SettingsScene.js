import Phaser from 'phaser';
import { drawBackdrop, addClouds, addForegroundDetails } from '../ui/Backdrop.js';
import { createButton, createPanel, createSlider } from '../ui/Widgets.js';
import { entrance } from '../ui/motion.js';
import { textStyle, COLORS } from '../ui/theme.js';
import { transitionTo } from '../ui/transitions.js';
import {
  ACTIONS,
  ANIMATION_SPEEDS,
  isBindable,
  keyLabel,
  loadSettings,
  resetSettings,
  resetTouchSettings,
  saveSettings,
  setBinding,
} from '../core/settings.js';
import { audioBridge } from '../core/audio.js';
import { animation } from '../core/animation.js';
import { syncSettings } from '../core/save.js';
import { applyPixelPerfect, displayModeLabel, isFullscreen } from '../core/display.js';
import { buildTouchTab } from '../ui/touchSettings.js';
import { buildFpsTab } from '../ui/fpsSettings.js';

const K = Phaser.Input.Keyboard.KeyCodes;
const TABS = [
  { id: 'audio', label: 'AUDIO' },
  { id: 'display', label: 'DISPLAY' },
  { id: 'animation', label: 'ANIMATION' },
  { id: 'controls', label: 'CONTROLS' },
  { id: 'touch', label: 'TOUCH' },
  { id: 'fps', label: 'FPS' },
];
const CONTROL_LABELS = {
  left: 'MOVE LEFT',
  right: 'MOVE RIGHT',
  jump: 'JUMP',
  pause: 'PAUSE',
};

function rowLabel(label, value) {
  return `${label.padEnd(22, ' ')} ${value}`;
}

export class SettingsScene extends Phaser.Scene {
  constructor() {
    super('Settings');
  }

  init(data = {}) {
    this.returnData = data || {};
  }

  create() {
    if (animation.shouldAnimate('menu')) this.cameras.main.fadeIn(180, 8, 14, 30);
    this.transitioning = false;

    this.settings = loadSettings();
    audioBridge.apply(this.settings);
    animation.apply(this.settings);

    this.activeTab = 'audio';
    this.capturing = null;
    this.confirming = false;
    this.tabObjects = [];
    this.tabFocusables = [];
    this.footerFocusables = [];
    this.tabButtons = [];
    this.keyRows = {};

    drawBackdrop(this);
    addClouds(this, 0.7);
    addForegroundDetails(this);
    const panel = createPanel(this, 480, 280, 820, 400);
    const title = this.add
      .text(480, 104, 'SETTINGS', textStyle(40, '#ffe066', { fontStyle: 'bold', stroke: '#1b2340', strokeThickness: 7 }))
      .setOrigin(0.5);

    this.createTabs();
    this.buildTab();
    this.createFooterButtons();
    entrance(this, [
      panel,
      title,
      ...this.tabButtons.map((item) => item.button.graphics),
      ...this.tabButtons.map((item) => item.button.text),
    ], { fromY: 14, stagger: 30, duration: 300 });
    this.bindKeys();
    this.bindFullscreenEvents();
    this.setFocus(0);
  }

  createTabs() {
    TABS.forEach((tab, index) => {
      const button = createButton(this, {
        x: 110 + index * 150,
        y: 148,
        w: 130,
        h: 40,
        label: tab.label,
        fontSize: 16,
        accent: COLORS.teal,
        sound: 'none',
        onClick: () => this.switchTab(tab.id),
        onHover: () => audioBridge.hover(),
      });
      this.tabButtons.push({ id: tab.id, button });
    });
    this.updateTabButtons();
  }

  updateTabButtons() {
    this.tabButtons.forEach(({ id, button }) => button.setSelected(id === this.activeTab));
  }

  switchTab(id) {
    if (this.capturing || this.confirming || id === this.activeTab) return;
    audioBridge.hover();
    this.activeTab = id;
    this.updateTabButtons();
    this.buildTab();
    this.setFocus(0);
  }

  buildTab() {
    this.tabObjects.forEach((object) => {
      if (object && object.destroy) object.destroy();
    });
    this.tabObjects = [];
    this.tabFocusables = [];
    this.keyRows = {};
    this.muteRow = null;
    this.fullscreenRow = null;
    this.pixelRow = null;
    this.animationsRow = null;
    this.backgroundRow = null;
    this.menuAnimationsRow = null;
    this.speedRow = null;
    this.performanceRow = null;
    this.touchRows = null;
    this.fpsRows = null;
    this.capturing = null;

    if (this.activeTab === 'audio') this.buildAudioTab();
    else if (this.activeTab === 'display') this.buildDisplayTab();
    else if (this.activeTab === 'animation') this.buildAnimationTab();
    else if (this.activeTab === 'controls') this.buildControlsTab();
    else if (this.activeTab === 'touch') buildTouchTab(this);
    else buildFpsTab(this);
  }

  track(object) {
    if (object && object.destroy) this.tabObjects.push(object);
    return object;
  }

  addLabel(content, x, y, size = 18, color = '#e8f4ff', originX = 0) {
    const text = this.add
      .text(x, y, content, textStyle(size, color, { fontStyle: 'bold', stroke: '#1b2340', strokeThickness: 3 }))
      .setOrigin(originX, 0.5);
    return this.track(text);
  }

  makeRow(label, value, y, onClick, accent = 0x24345c, adjustable = true, sound = 'toggle') {
    const row = createButton(this, {
      x: 480,
      y,
      w: 700,
      h: 44,
      label: rowLabel(label, value),
      fontSize: 18,
      accent,
      sound,
      onClick,
      onHover: () => this.focusRow(row),
    });
    if (adjustable) row.adjust = () => {
      if (onClick) onClick();
    };
    this.track(row);
    this.tabFocusables.push(row);
    return row;
  }

  buildAudioTab() {
    this.addLabel('Music bus is ready for future tracks; no audio files are bundled.', 480, 180, 13, '#a9cdea', 0.5);

    const specs = [
      { key: 'masterVolume', label: 'MASTER', y: 226 },
      { key: 'musicVolume', label: 'MUSIC', y: 282 },
      { key: 'sfxVolume', label: 'SOUND FX', y: 338 },
    ];
    specs.forEach((spec) => {
      const slider = createSlider(this, {
        x: 520,
        y: spec.y,
        w: 300,
        value: this.settings[spec.key],
        onChange: (value) => {
          this.settings[spec.key] = value;
          this.persist();
        },
        onHover: () => this.focusRow(slider),
      });
      this.track(slider);
      this.addLabel(spec.label, 140, spec.y);
      this.tabFocusables.push(slider);
    });

    this.muteRow = this.makeRow('MUTE', this.settings.muted ? 'ON' : 'OFF', 394, () => {
      this.settings.muted = !this.settings.muted;
      this.persist();
      this.refreshMuteRow();
    });
  }

  buildDisplayTab() {
    this.addLabel('The canvas scales to fit any window size.', 480, 180, 13, '#a9cdea', 0.5);
    this.modeText = this.addLabel(displayModeLabel(this), 480, 212, 15, '#ffe066', 0.5);

    this.fullscreenRow = this.makeRow('FULLSCREEN', isFullscreen() ? 'ON' : 'OFF', 266, () => this.toggleFullscreen());
    this.pixelRow = this.makeRow('PIXEL-PERFECT', this.settings.pixelPerfect ? 'ON' : 'OFF', 332, () => {
      this.settings.pixelPerfect = !this.settings.pixelPerfect;
      this.persist();
      this.refreshDisplayRows();
    });
    this.addLabel('Changes are saved automatically.', 480, 400, 13, '#a9cdea', 0.5);
  }

  buildAnimationTab() {
    this.addLabel('Performance mode disables decorative motion and effects.', 480, 180, 13, '#a9cdea', 0.5);

    this.animationsRow = this.makeRow('ANIMATIONS', this.settings.animationsEnabled ? 'ON' : 'OFF', 216, () => {
      this.settings.animationsEnabled = !this.settings.animationsEnabled;
      this.persist();
      this.refreshAnimationRows();
    });
    this.backgroundRow = this.makeRow('BACKGROUND', this.settings.backgroundAnimations ? 'ON' : 'OFF', 266, () => {
      this.settings.backgroundAnimations = !this.settings.backgroundAnimations;
      this.persist();
      this.refreshAnimationRows();
    });
    this.menuAnimationsRow = this.makeRow('MENU ANIMATIONS', this.settings.menuAnimations ? 'ON' : 'OFF', 316, () => {
      this.settings.menuAnimations = !this.settings.menuAnimations;
      this.persist();
      this.refreshAnimationRows();
    });
    this.speedRow = this.makeRow('ANIMATION SPEED', this.settings.animationSpeed.toUpperCase(), 366, () => this.cycleSpeed(1), 0x24345c, false, 'none');
    this.speedRow.adjust = (direction) => this.cycleSpeed(direction);
    this.performanceRow = this.makeRow('PERFORMANCE MODE', this.settings.performanceMode ? 'ON' : 'OFF', 416, () => {
      this.settings.performanceMode = !this.settings.performanceMode;
      this.persist();
      this.refreshAnimationRows();
      this.showNotice(this.settings.performanceMode ? 'Performance mode enabled' : 'Performance mode disabled');
    });
  }

  buildControlsTab() {
    this.addLabel('Select a control, then press a new key. ESC cancels.', 480, 180, 13, '#a9cdea', 0.5);

    const positions = { left: 226, right: 282, jump: 338, pause: 394 };
    for (const action of ACTIONS) {
      const value = `[ ${keyLabel(this.settings.bindings[action])} ]`;
      const row = this.makeRow(
        CONTROL_LABELS[action],
        value,
        positions[action],
        () => this.beginCapture(action, row),
        0x24345c,
        false,
        'click',
      );
      this.keyRows[action] = row;
    }

    this.addLabel('Duplicate keys are swapped automatically.', 480, 450, 13, '#a9cdea', 0.5);
  }

  createFooterButtons() {
    this.resetButton = createButton(this, {
      x: 230,
      y: 512,
      w: 250,
      h: 34,
      label: 'RESET SETTINGS',
      fontSize: 16,
      accent: COLORS.accent,
      sound: 'click',
      onClick: () => this.showResetConfirm(),
      onHover: () => this.focusRow(this.resetButton),
    });
    this.backButton = createButton(this, {
      x: 750,
      y: 512,
      w: 180,
      h: 34,
      label: 'BACK',
      fontSize: 16,
      accent: COLORS.teal,
      sound: 'back',
      onClick: () => this.goBack(),
      onHover: () => this.focusRow(this.backButton),
    });

    [this.resetButton, this.backButton].forEach((button) => {
      button.objects.forEach((object) => {
        if (object.setDepth) object.setDepth(5);
      });
      this.footerFocusables.push(button);
    });
  }

  goBack() {
    const target = this.returnData.returnTo === 'Game' ? 'Game' : 'MainMenu';
    const data = target === 'Game' ? { levelId: this.returnData.levelId || undefined, continue: true } : undefined;
    transitionTo(this, target, data);
  }

  allFocusables() {
    return [...this.tabFocusables, ...this.footerFocusables];
  }

  focusRow(row) {
    const index = this.allFocusables().indexOf(row);
    if (index >= 0) this.setFocus(index);
  }

  setFocus(index) {
    const items = this.allFocusables();
    if (!items.length) return;
    this.currentFocus = Phaser.Math.Wrap(index, 0, items.length);
    items.forEach((item, i) => {
      if (item.setFocus) item.setFocus(i === this.currentFocus);
    });
  }

  persist() {
    saveSettings(this.settings);
    syncSettings(this.settings);
    audioBridge.apply(this.settings);
    animation.apply(this.settings);
    applyPixelPerfect(this.settings.pixelPerfect);
  }

  refreshMuteRow() {
    if (this.muteRow) this.muteRow.setLabel(rowLabel('MUTE', this.settings.muted ? 'ON' : 'OFF'));
  }

  refreshDisplayRows() {
    if (this.fullscreenRow) this.fullscreenRow.setLabel(rowLabel('FULLSCREEN', isFullscreen() ? 'ON' : 'OFF'));
    if (this.pixelRow) this.pixelRow.setLabel(rowLabel('PIXEL-PERFECT', this.settings.pixelPerfect ? 'ON' : 'OFF'));
    if (this.modeText) this.modeText.setText(displayModeLabel(this));
  }

  refreshAnimationRows() {
    if (this.animationsRow) this.animationsRow.setLabel(rowLabel('ANIMATIONS', this.settings.animationsEnabled ? 'ON' : 'OFF'));
    if (this.backgroundRow) this.backgroundRow.setLabel(rowLabel('BACKGROUND', this.settings.backgroundAnimations ? 'ON' : 'OFF'));
    if (this.menuAnimationsRow) this.menuAnimationsRow.setLabel(rowLabel('MENU ANIMATIONS', this.settings.menuAnimations ? 'ON' : 'OFF'));
    if (this.speedRow) this.speedRow.setLabel(rowLabel('ANIMATION SPEED', this.settings.animationSpeed.toUpperCase()));
    if (this.performanceRow) this.performanceRow.setLabel(rowLabel('PERFORMANCE MODE', this.settings.performanceMode ? 'ON' : 'OFF'));
  }

  cycleSpeed(direction) {
    const current = ANIMATION_SPEEDS.indexOf(this.settings.animationSpeed);
    const next = Phaser.Math.Wrap(current + (direction > 0 ? 1 : -1), 0, ANIMATION_SPEEDS.length);
    this.settings.animationSpeed = ANIMATION_SPEEDS[next];
    this.persist();
    audioBridge.toggle();
    this.refreshAnimationRows();
  }

  toggleFullscreen() {
    if (isFullscreen()) this.scale.stopFullscreen();
    else this.scale.startFullscreen();
  }

  beginCapture(action, row) {
    this.capturing = { action, row };
    row.setLabel(rowLabel(CONTROL_LABELS[action], 'PRESS A KEY...'));
  }

  finishCapture(code) {
    const capture = this.capturing;
    this.capturing = null;

    if (isBindable(code)) {
      this.settings = setBinding(this.settings, capture.action, code);
      this.persist();
      audioBridge.toggle();
    }

    this.refreshKeyRows();
    if (capture) this.focusRow(capture.row);
  }

  refreshKeyRows() {
    for (const action of ACTIONS) {
      const row = this.keyRows[action];
      if (row) row.setLabel(rowLabel(CONTROL_LABELS[action], `[ ${keyLabel(this.settings.bindings[action])} ]`));
    }
  }

  showResetConfirm() {
    this.confirming = true;
    this.confirmIndex = 1;
    this.confirmObjects = [];

    const shade = this.add.graphics().setDepth(50);
    shade.fillStyle(0x050a18, 0.82);
    shade.fillRect(0, 0, 960, 540);
    this.confirmObjects.push(shade);
    this.confirmObjects.push(this.add.zone(480, 270, 960, 540).setInteractive().setDepth(50));
    this.confirmObjects.push(createPanel(this, 480, 282, 480, 240).setDepth(51));
    this.confirmObjects.push(
      this.add
        .text(480, 196, 'RESET ALL SETTINGS?', textStyle(26, '#ffe066', { fontStyle: 'bold', stroke: '#1b2340', strokeThickness: 5 }))
        .setOrigin(0.5)
        .setDepth(52),
    );
    this.confirmObjects.push(
      this.add.text(480, 234, 'This cannot be undone.', textStyle(15, '#e8f4ff')).setOrigin(0.5).setDepth(52),
    );

    this.confirmButtons = [
      createButton(this, {
        x: 390,
        y: 312,
        w: 170,
        h: 48,
        label: 'YES',
        fontSize: 20,
        accent: COLORS.accent,
        sound: 'click',
        onClick: () => this.applyReset(),
        onHover: () => this.setConfirmIndex(0),
      }),
      createButton(this, {
        x: 590,
        y: 312,
        w: 170,
        h: 48,
        label: 'CANCEL',
        fontSize: 20,
        accent: COLORS.teal,
        sound: 'back',
        onClick: () => this.closeConfirm(),
        onHover: () => this.setConfirmIndex(1),
      }),
    ];
    this.confirmButtons.forEach((button) => {
      button.objects.forEach((object) => {
        if (object.setDepth) object.setDepth(52);
      });
    });

    this.setConfirmIndex(1);
  }

  setConfirmIndex(index) {
    this.confirmIndex = index;
    this.confirmButtons.forEach((button, i) => button.setSelected(i === index));
  }

  closeConfirm() {
    this.confirmObjects.forEach((object) => object.destroy());
    this.confirmButtons.forEach((button) => button.destroy());
    this.confirmObjects = [];
    this.confirmButtons = [];
    this.confirming = false;
  }

  applyReset() {
    this.settings = resetSettings();
    this.persist();
    if (isFullscreen()) this.scale.stopFullscreen();
    this.closeConfirm();
    this.updateTabButtons();
    this.buildTab();
    this.setFocus(0);
  }

  showNotice(content) {
    const notice = this.add
      .text(480, 452, content, textStyle(14, '#ffe066', { stroke: '#1b2340', strokeThickness: 3 }))
      .setOrigin(0.5)
      .setDepth(60);
    if (animation.shouldAnimate('menu')) {
      this.tweens.add({ targets: notice, alpha: 0, delay: 1400, duration: 400, onComplete: () => notice.destroy() });
    } else {
      this.time.delayedCall(1800, () => notice.destroy());
    }
  }

  bindFullscreenEvents() {
    this.onEnterFullscreen = () => {
      this.settings.fullscreen = true;
      this.persist();
      this.refreshDisplayRows();
    };
    this.onLeaveFullscreen = () => {
      this.settings.fullscreen = false;
      this.persist();
      this.refreshDisplayRows();
    };
    this.onFullscreenUnsupported = () => {
      this.settings.fullscreen = false;
      this.persist();
      this.refreshDisplayRows();
      this.showNotice('Fullscreen is not available here');
    };

    this.scale.on(Phaser.Scale.Events.ENTER_FULLSCREEN, this.onEnterFullscreen, this);
    this.scale.on(Phaser.Scale.Events.LEAVE_FULLSCREEN, this.onLeaveFullscreen, this);
    this.scale.on(Phaser.Scale.Events.FULLSCREEN_UNSUPPORTED, this.onFullscreenUnsupported, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.ENTER_FULLSCREEN, this.onEnterFullscreen, this);
      this.scale.off(Phaser.Scale.Events.LEAVE_FULLSCREEN, this.onLeaveFullscreen, this);
      this.scale.off(Phaser.Scale.Events.FULLSCREEN_UNSUPPORTED, this.onFullscreenUnsupported, this);
    });
  }

  bindKeys() {
    this.keyHandler = (event) => {
      const code = event.keyCode;
      const up = code === K.UP || code === K.W;
      const down = code === K.DOWN || code === K.S;
      const left = code === K.LEFT || code === K.A;
      const right = code === K.RIGHT || code === K.D;
      const activate = code === K.ENTER || code === K.SPACE;

      if (this.capturing) {
        event.preventDefault();
        if (code === K.ESC) {
          this.capturing = null;
          this.refreshKeyRows();
          audioBridge.back();
        } else {
          this.finishCapture(code);
        }
        return;
      }

      if (this.confirming) {
        event.preventDefault();
        if (up || down) {
          this.setConfirmIndex(1 - this.confirmIndex);
          audioBridge.hover();
        } else if (activate) {
          if (this.confirmIndex === 0) this.applyReset();
          else this.closeConfirm();
        } else if (code === K.ESC) {
          audioBridge.back();
          this.closeConfirm();
        }
        return;
      }

      if (up || down) {
        event.preventDefault();
        this.setFocus(this.currentFocus + (up ? -1 : 1));
        audioBridge.hover();
      } else if (left || right) {
        event.preventDefault();
        const item = this.allFocusables()[this.currentFocus];
        if (item && item.adjust) item.adjust(left ? -1 : 1);
      } else if (activate) {
        event.preventDefault();
        const item = this.allFocusables()[this.currentFocus];
        if (item && item.onClick) item.onClick();
      } else if (code === K.TAB) {
        event.preventDefault();
        const index = TABS.findIndex((tab) => tab.id === this.activeTab);
        this.switchTab(TABS[(index + (event.shiftKey ? -1 : 1) + TABS.length) % TABS.length].id);
      } else if (code === K.ESC) {
        event.preventDefault();
        audioBridge.back();
        this.goBack();
      }
    };

    this.input.keyboard.on('keydown', this.keyHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard.off('keydown', this.keyHandler);
    });
  }
}
