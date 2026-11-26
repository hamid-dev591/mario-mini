import { createButton, createPanel } from './Widgets.js';
import { COLORS, textStyle } from './theme.js';

export function showConfirmDialog(scene, options = {}) {
  const objects = [];
  const shade = scene.add.graphics().setDepth(50);
  shade.fillStyle(0x050a18, 0.84);
  shade.fillRect(0, 0, 960, 540);
  objects.push(shade);

  // Block clicks on the menu buttons behind the dialog.
  objects.push(scene.add.zone(480, 270, 960, 540).setInteractive().setDepth(50));

  const panel = createPanel(scene, 480, 280, 500, 250).setDepth(51);
  objects.push(panel);

  const title = scene.add
    .text(480, 202, options.title || 'ARE YOU SURE?', textStyle(26, '#ffe066', {
      fontStyle: 'bold',
      stroke: '#1b2340',
      strokeThickness: 5,
    }))
    .setOrigin(0.5)
    .setDepth(52);
  objects.push(title);

  const message = scene.add
    .text(480, 248, options.message || 'This cannot be undone.', textStyle(15, '#e8f4ff', {
      align: 'center',
    }))
    .setOrigin(0.5)
    .setDepth(52);
  objects.push(message);

  const buttons = [
    createButton(scene, {
      x: 385,
      y: 326,
      w: 170,
      h: 48,
      label: 'YES',
      fontSize: 20,
      accent: COLORS.accent,
      onClick: options.onConfirm || (() => {}),
    }),
    createButton(scene, {
      x: 585,
      y: 326,
      w: 170,
      h: 48,
      label: 'CANCEL',
      fontSize: 20,
      accent: COLORS.teal,
      sound: 'back',
      onClick: options.onCancel || (() => {}),
    }),
  ];
  buttons.forEach((button) => {
    button.objects.forEach((object) => {
      if (object.setDepth) object.setDepth(53);
    });
  });

  const dialog = {
    buttons,
    index: 1,
    setIndex(index) {
      dialog.index = index;
      buttons.forEach((button, i) => button.setSelected(i === index));
    },
    destroy() {
      buttons.forEach((button) => button.destroy());
      objects.forEach((object) => object.destroy());
    },
  };
  dialog.setIndex(1);
  return dialog;
}
