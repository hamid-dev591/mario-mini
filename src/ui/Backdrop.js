import { animation } from '../core/animation.js';
import { COLORS } from './theme.js';

export function drawBackdrop(scene, groundY = 470) {
  const g = scene.add.graphics();

  const bands = [COLORS.skyTop, COLORS.skyMid, COLORS.skyLow, COLORS.skyGlow];
  const bandHeight = Math.ceil((groundY + 60) / bands.length);
  bands.forEach((color, index) => {
    g.fillStyle(color, 1);
    g.fillRect(0, index * bandHeight, 960, bandHeight + 1);
  });

  // Pixel sun with blocky rays.
  g.fillStyle(COLORS.sun, 1);
  g.fillRect(838, 92, 24, 8);
  g.fillRect(838, 48, 24, 8);
  g.fillRect(814, 66, 8, 24);
  g.fillRect(888, 66, 8, 24);
  g.fillCircle(850, 78, 30);
  g.fillStyle(COLORS.sunCore, 1);
  g.fillCircle(850, 78, 18);

  g.fillStyle(COLORS.mountainFar, 1);
  g.fillTriangle(-40, groundY, 150, 250, 340, groundY);
  g.fillTriangle(260, groundY, 470, 224, 680, groundY);
  g.fillTriangle(620, groundY, 810, 268, 1000, groundY);
  g.fillStyle(COLORS.snow, 1);
  g.fillTriangle(126, 276, 150, 250, 174, 276);
  g.fillTriangle(446, 252, 470, 224, 494, 252);

  g.fillStyle(COLORS.hillFar, 1);
  g.fillTriangle(40, groundY, 230, 330, 420, groundY);
  g.fillTriangle(520, groundY, 700, 342, 880, groundY);
  g.fillStyle(COLORS.hillMid, 1);
  g.fillTriangle(250, groundY, 410, 372, 570, groundY);
  g.fillTriangle(740, groundY, 910, 360, 1080, groundY);

  g.fillStyle(COLORS.dirtDark, 1);
  g.fillRect(0, groundY + 8, 960, 540 - groundY);
  g.fillStyle(COLORS.dirt, 1);
  g.fillRect(0, groundY + 2, 960, 540 - groundY - 2);
  g.fillStyle(COLORS.grassDark, 1);
  g.fillRect(0, groundY, 960, 8);
  g.fillStyle(COLORS.grass, 1);
  g.fillRect(0, groundY, 960, 5);
  g.fillStyle(COLORS.grassDark, 1);
  for (let x = 18; x < 960; x += 58) {
    g.fillRect(x, groundY + 14, 3, 8);
    g.fillRect(x + 6, groundY + 12, 3, 10);
    g.fillRect(x + 30, groundY + 18, 3, 7);
  }

  return g;
}

function makeCloud(scene, x, y, scale, alpha) {
  const s = scale;
  const parts = [
    scene.add.rectangle(2 * s, 5 * s, 66 * s, 11 * s, COLORS.cloudShade, alpha * 0.7),
    scene.add.rectangle(-30 * s, 4 * s, 58 * s, 12 * s, COLORS.cloud, alpha),
    scene.add.rectangle(-12 * s, -6 * s, 34 * s, 16 * s, COLORS.cloud, alpha),
    scene.add.rectangle(16 * s, -2 * s, 42 * s, 13 * s, COLORS.cloud, alpha),
    scene.add.rectangle(-4 * s, -12 * s, 20 * s, 10 * s, COLORS.cloud, alpha),
  ];
  return scene.add.container(x, y, parts);
}

export function addClouds(scene, speed = 1) {
  const specs = [
    { x: 100, y: 96, scale: 1.15, range: 16, duration: 9200, alpha: 0.7 },
    { x: 360, y: 142, scale: 0.8, range: 24, duration: 7600, alpha: 0.85 },
    { x: 730, y: 72, scale: 1.35, range: 34, duration: 6000, alpha: 0.95 },
    { x: 560, y: 205, scale: 0.7, range: 20, duration: 6800, alpha: 0.8 },
  ];

  const clouds = [];
  specs.forEach((spec) => {
    const cloud = makeCloud(scene, spec.x, spec.y, spec.scale, spec.alpha);
    clouds.push(cloud);
    const start = () =>
      animation.addTween(
        scene,
        {
          targets: cloud,
          x: spec.x + spec.range,
          duration: spec.duration / speed,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        },
        'background',
        () => {
          cloud.x = spec.x;
        },
        start,
      );
    start();
  });
  return clouds;
}

export function addForegroundDetails(scene) {
  const details = scene.add.container(0, 0, []);
  const g = scene.add.graphics();

  g.fillStyle(COLORS.hillNear, 1);
  g.fillTriangle(0, 500, 70, 448, 140, 500);
  g.fillTriangle(820, 500, 900, 440, 980, 500);
  g.fillStyle(COLORS.grassDark, 1);
  g.fillRect(0, 488, 90, 12);
  g.fillRect(860, 488, 100, 12);
  g.fillStyle(COLORS.flower, 1);
  g.fillRect(36, 482, 4, 4);
  g.fillRect(52, 486, 4, 4);
  g.fillRect(916, 482, 4, 4);

  details.add(g);
  const start = () =>
    animation.addTween(
      scene,
      { targets: details, x: 8, duration: 8600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' },
      'background',
      () => {
        details.x = 0;
      },
      start,
    );
  start();

  return details;
}

export function addTwinkles(scene) {
  const stars = [];
  for (let i = 0; i < 4; i += 1) {
    const star = scene.add.rectangle(250 + i * 140, 54 + (i % 2) * 26, 4, 4, COLORS.gold, 0.9);
    stars.push(star);
    const start = () =>
      animation.addTween(
        scene,
        { targets: star, alpha: 0.25, duration: 1100 + i * 180, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' },
        'decorative',
        () => {
          star.alpha = 0.9;
        },
        start,
      );
    start();
  }
  return stars;
}
