import Phaser from 'phaser';
import {
  TOUCH_LAYOUTS,
  TOUCH_MODES,
  TOUCH_OPACITIES,
  TOUCH_SIZES,
  resetTouchSettings,
} from '../core/settings.js';
import { isVibrationSupported, vibrate } from '../core/device.js';
import { COLORS } from './theme.js';

const label = (name, value) => `${name.padEnd(22, ' ')} ${value}`;

function cycle(values, current, direction) {
  const index = values.indexOf(current);
  const next = Phaser.Math.Wrap((index < 0 ? 0 : index) + direction, 0, values.length);
  return values[next];
}

export function buildTouchTab(scene) {
  scene.addLabel('Touch controls appear automatically on touch devices.', 480, 180, 13, '#a9cdea', 0.5);
  scene.addLabel('Use ON to test them on desktop.', 480, 200, 13, '#a9cdea', 0.5);

  const rows = {};
  scene.touchRows = rows;

  const modeRow = scene.makeRow(
    'TOUCH CONTROLS',
    scene.settings.touchControls.toUpperCase(),
    232,
    () => change('touchControls', TOUCH_MODES, 1),
    0x24345c,
    false,
    'toggle',
  );
  modeRow.adjust = (direction) => change('touchControls', TOUCH_MODES, direction);
  rows.mode = modeRow;

  const sizeRow = scene.makeRow(
    'BUTTON SIZE',
    `${scene.settings.touchSize}px`,
    268,
    () => change('touchSize', TOUCH_SIZES, 1),
    0x24345c,
    false,
    'toggle',
  );
  sizeRow.adjust = (direction) => change('touchSize', TOUCH_SIZES, direction);
  rows.size = sizeRow;

  const opacityRow = scene.makeRow(
    'BUTTON OPACITY',
    `${scene.settings.touchOpacity}%`,
    304,
    () => change('touchOpacity', TOUCH_OPACITIES, 1),
    0x24345c,
    false,
    'toggle',
  );
  opacityRow.adjust = (direction) => change('touchOpacity', TOUCH_OPACITIES, direction);
  rows.opacity = opacityRow;

  const layoutRow = scene.makeRow(
    'BUTTON LAYOUT',
    scene.settings.touchLayout.toUpperCase(),
    340,
    () => change('touchLayout', TOUCH_LAYOUTS, 1),
    0x24345c,
    false,
    'toggle',
  );
  layoutRow.adjust = (direction) => change('touchLayout', TOUCH_LAYOUTS, direction);
  rows.layout = layoutRow;

  const supported = isVibrationSupported();
  rows.vibration = scene.makeRow(
    'VIBRATION',
    supported ? (scene.settings.vibration ? 'ON' : 'OFF') : 'NOT SUPPORTED',
    376,
    () => {
      if (!supported) {
        scene.showNotice('Vibration is not supported here');
        return;
      }
      scene.settings.vibration = !scene.settings.vibration;
      scene.persist();
      refresh();
      vibrate(scene.settings, 25);
    },
    supported ? COLORS.teal : 0x24345c,
    supported,
    'toggle',
  );

  rows.reset = scene.makeRow(
    'RESET TOUCH SETTINGS',
    'DEFAULTS',
    420,
    () => {
      scene.settings = resetTouchSettings(scene.settings);
      scene.persist();
      refresh();
      scene.showNotice('Touch settings reset');
    },
    COLORS.accent,
    false,
    'click',
  );

  scene.addLabel('Layout presets: CORNERS / LOW / COMPACT', 480, 452, 13, '#a9cdea', 0.5);

  function change(key, values, direction) {
    scene.settings[key] = cycle(values, scene.settings[key], direction);
    scene.persist();
    refresh();
  }

  function refresh() {
    rows.mode.setLabel(label('TOUCH CONTROLS', scene.settings.touchControls.toUpperCase()));
    rows.size.setLabel(label('BUTTON SIZE', `${scene.settings.touchSize}px`));
    rows.opacity.setLabel(label('BUTTON OPACITY', `${scene.settings.touchOpacity}%`));
    rows.layout.setLabel(label('BUTTON LAYOUT', scene.settings.touchLayout.toUpperCase()));
    rows.vibration.setLabel(label('VIBRATION', supported ? (scene.settings.vibration ? 'ON' : 'OFF') : 'NOT SUPPORTED'));
  }
}
