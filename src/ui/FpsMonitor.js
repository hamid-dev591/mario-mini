import { textStyle } from './theme.js';

const WIDTH = 960;
const HEIGHT = 540;
const MARGIN = 12;

// Uses Phaser's measured loop values; no simulated or cached FPS numbers.
export class FpsMonitor {
  constructor(scene, settings) {
    this.scene = scene;
    this.settings = { ...settings };

    this.text = scene.add
      .text(6, 5, 'FPS --', textStyle(14, '#b9f6ca', { fontStyle: 'bold', stroke: '#050a18', strokeThickness: 3 }))
      .setScrollFactor(0)
      .setDepth(70);
    this.background = scene.add
      .rectangle(0, 0, 100, 26, 0x050a18, 0.78)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(69);
    this.container = scene.add.container(0, 0, [this.background, this.text]).setScrollFactor(0).setDepth(68);
    this.text.setScrollFactor(0);
    this.background.setScrollFactor(0);

    this.timer = scene.time.addEvent({ delay: 250, loop: true, callback: () => this.refresh() });
    this.applySettings(settings);
    this.refresh();
  }

  applySettings(settings) {
    this.settings = { ...settings };
    const visible = !!settings.fpsVisible;
    this.container.setVisible(visible);
    this.refresh();
    this.reposition();
  }

  reposition() {
    const position = this.settings.fpsPosition || 'top-left';
    const width = Math.max(92, Math.ceil(this.text.width) + 12);
    const height = Math.max(24, Math.ceil(this.text.height) + 10);
    const x = position.endsWith('right') ? WIDTH - MARGIN - width : MARGIN;
    const y = position.startsWith('bottom') ? HEIGHT - MARGIN - height : MARGIN;

    this.container.setPosition(x, y);
    this.background.setPosition(0, 0);
    this.background.setSize(width, height);
  }

  refresh() {
    if (!this.settings.fpsVisible) return;
    const loop = this.scene.game.loop;
    const fps = Math.round(loop.actualFps);
    const lines = [`FPS ${Number.isFinite(fps) ? fps : '--'}`];

    if (this.settings.fpsDebug && !this.settings.performanceMode) {
      lines.push(`MS ${Math.round(loop.delta)}`);
      lines.push(`OBJ ${this.scene.children.list.length}`);
    }

    this.text.setText(lines.join('\n'));
    this.reposition();
  }

  destroy() {
    if (this.timer) this.timer.remove();
    this.container.destroy(true);
  }
}
