import Phaser from 'phaser';
import { FPS_POSITIONS } from '../core/settings.js';

const label = (name, value) => `${name.padEnd(22, ' ')} ${value}`;

export function buildFpsTab(scene) {
  scene.addLabel('FPS values come from Phaser\'s real frame-loop measurement.', 480, 180, 13, '#a9cdea', 0.5);

  const rows = {};
  scene.fpsRows = rows;

  rows.visible = scene.makeRow(
    'SHOW FPS',
    scene.settings.fpsVisible ? 'ON' : 'OFF',
    226,
    () => {
      scene.settings.fpsVisible = !scene.settings.fpsVisible;
      scene.persist();
      refresh();
    },
    0x24345c,
    true,
    'toggle',
  );

  rows.position = scene.makeRow(
    'FPS POSITION',
    scene.settings.fpsPosition.replace('-', ' ').toUpperCase(),
    276,
    () => changePosition(1),
    0x24345c,
    false,
    'toggle',
  );
  rows.position.adjust = (direction) => changePosition(direction);

  rows.debug = scene.makeRow(
    'DEBUG INFO',
    scene.settings.fpsDebug ? 'ON' : 'OFF',
    326,
    () => {
      scene.settings.fpsDebug = !scene.settings.fpsDebug;
      scene.persist();
      refresh();
    },
    0x24345c,
    true,
    'toggle',
  );

  rows.performance = scene.makeRow(
    'PERFORMANCE MODE',
    scene.settings.performanceMode ? 'ON' : 'OFF',
    376,
    () => {
      scene.settings.performanceMode = !scene.settings.performanceMode;
      scene.persist();
      refresh();
      scene.showNotice(scene.settings.performanceMode ? 'Performance mode enabled' : 'Performance mode disabled');
    },
    0x24345c,
    true,
    'toggle',
  );

  scene.addLabel('Hidden by default. Extra debug info is skipped in performance mode.', 480, 426, 13, '#a9cdea', 0.5);

  function changePosition(direction) {
    const index = FPS_POSITIONS.indexOf(scene.settings.fpsPosition);
    const next = Phaser.Math.Wrap((index < 0 ? 0 : index) + direction, 0, FPS_POSITIONS.length);
    scene.settings.fpsPosition = FPS_POSITIONS[next];
    scene.persist();
    refresh();
  }

  function refresh() {
    rows.visible.setLabel(label('SHOW FPS', scene.settings.fpsVisible ? 'ON' : 'OFF'));
    rows.position.setLabel(label('FPS POSITION', scene.settings.fpsPosition.replace('-', ' ').toUpperCase()));
    rows.debug.setLabel(label('DEBUG INFO', scene.settings.fpsDebug ? 'ON' : 'OFF'));
    rows.performance.setLabel(label('PERFORMANCE MODE', scene.settings.performanceMode ? 'ON' : 'OFF'));
  }
}
