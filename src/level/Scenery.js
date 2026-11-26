import { animation } from '../core/animation.js';

// Original, code-drawn parallax backgrounds. Each environment has its own
// silhouettes and palette; nothing is loaded from external assets.
export function createScenery(scene, level) {
  const palette = level.palette;
  const width = level.width;
  const floor = level.height;

  const sky = scene.add.graphics().setScrollFactor(0).setDepth(-40);
  const bandHeight = Math.ceil(floor / palette.sky.length);
  palette.sky.forEach((color, index) => {
    sky.fillStyle(color, 1);
    sky.fillRect(0, index * bandHeight, 960, bandHeight + 1);
  });

  if (level.theme === 'hills' || level.theme === 'ice') {
    sky.fillStyle(level.theme === 'ice' ? 0xe8f6ff : palette.accent, 1);
    sky.fillCircle(842, 92, level.theme === 'ice' ? 26 : 32);
    sky.fillStyle(level.theme === 'ice' ? 0xffffff : 0xfff4b8, 1);
    sky.fillCircle(842, 92, 16);
  } else if (level.theme === 'cave') {
    for (let x = 40; x < 960; x += 90) {
      sky.fillStyle(palette.accent, 0.22);
      sky.fillTriangle(x, 80, x + 8, 20, x + 16, 80);
    }
  } else if (level.theme === 'fortress') {
    sky.fillStyle(0xd8c5ff, 0.85);
    sky.fillCircle(824, 84, 26);
    sky.fillStyle(palette.sky[0], 1);
    sky.fillCircle(812, 76, 24);
  }

  const far = scene.add.graphics().setScrollFactor(0.25).setDepth(-35);
  const near = scene.add.graphics().setScrollFactor(0.45).setDepth(-30);

  if (level.theme === 'forest') {
    for (let x = -100; x < width + 400; x += 130) {
      far.fillStyle(palette.far[0], 1);
      far.fillTriangle(x, floor, x + 70, floor - 260, x + 140, floor);
      near.fillStyle(palette.far[2], 1);
      near.fillRect(x + 34, floor - 250, 18, 250);
      near.fillTriangle(x - 20, floor - 180, x + 43, floor - 340, x + 106, floor - 180);
      near.fillTriangle(x - 8, floor - 120, x + 43, floor - 270, x + 94, floor - 120);
    }
  } else if (level.theme === 'cave') {
    for (let x = -80; x < width + 400; x += 96) {
      far.fillStyle(palette.far[0], 1);
      far.fillTriangle(x, 0, x + 48, 200 + ((x / 96) % 3) * 40, x + 96, 0);
      near.fillStyle(palette.far[2], 0.7);
      near.fillTriangle(x + 20, floor, x + 56, floor - 150, x + 92, floor);
    }
  } else if (level.theme === 'fortress') {
    for (let x = -60; x < width + 400; x += 170) {
      far.fillStyle(palette.far[0], 1);
      far.fillRect(x, floor - 330, 110, 330);
      far.fillTriangle(x - 8, floor - 330, x + 55, floor - 420, x + 118, floor - 330);
      near.fillStyle(palette.far[2], 1);
      near.fillRect(x + 36, floor - 470, 40, 470);
      near.fillTriangle(x + 30, floor - 470, x + 56, floor - 530, x + 82, floor - 470);
    }
  } else {
    for (let x = -160; x < width + 500; x += 460) {
      far.fillStyle(palette.far[0], 1);
      far.fillTriangle(x, floor, x + 190, floor - 270, x + 440, floor);
    }
    for (let x = -80; x < width + 500; x += 380) {
      near.fillStyle(palette.far[2], 1);
      near.fillTriangle(x, floor, x + 170, floor - 150, x + 350, floor);
    }
  }

  if (animation.shouldAnimate('background')) {
    for (let i = 0; i < 14; i += 1) {
      const x = (i * 173 + 60) % Math.max(width, 960);
      const y = 70 + ((i * 97) % 240);
      const dot = scene.add
        .circle(x, y, i % 3 === 0 ? 2 : 1, palette.particle, level.theme === 'cave' ? 0.7 : 0.35)
        .setScrollFactor(0.12)
        .setDepth(-28);
      scene.tweens.add({
        targets: dot,
        y: y - 18,
        alpha: 0,
        duration: 2600 + (i % 4) * 400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }
}
