// Original pixel art generated in code. No external or copyrighted assets.
import { HATS } from '../core/catalog.js';

const FRAME_W = 24;
const FRAME_H = 32;

export const HERO_FRAMES = [
  'idle-0',
  'idle-1',
  'walk-0',
  'walk-1',
  'walk-2',
  'walk-3',
  'run-0',
  'run-1',
  'run-2',
  'run-3',
  'jump',
  'fall',
  'land',
  'coin-0',
  'coin-1',
];

const P = {
  outline: '#15223f',
  cap: '#2ec4b6',
  capDark: '#1f9e92',
  skin: '#ffd3a4',
  skinShade: '#e8b987',
  scarf: '#ef476f',
  scarfDark: '#c93a5d',
  shirt: '#ffe066',
  overall: '#24304a',
  overallLight: '#34456b',
  boot: '#6b4220',
  bootLight: '#8b5a2b',
  eye: '#15223f',
  white: '#ffffff',
  gold: '#fff3a0',
};

function drawHero(ctx, options = {}) {
  const {
    lean = 0,
    bodyY = 0,
    armBackY = 0,
    armFrontY = 0,
    armBackX = 0,
    armFrontX = 0,
    legLeftX = 0,
    legRightX = 0,
    legLift = 0,
    blink = false,
    sparkle = false,
  } = options;

  const r = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  ctx.save();
  ctx.translate(lean, bodyY);

  // Cap and hair.
  r(5, 2, 14, 6, P.outline);
  r(4, 7, 16, 3, P.outline);
  r(6, 3, 12, 4, P.cap);
  r(5, 8, 14, 1, P.capDark);
  r(7, 3, 5, 1, '#6ee7d8');
  r(6, 10, 12, 2, P.outline);

  // Face.
  r(6, 10, 12, 9, P.outline);
  r(7, 11, 10, 7, P.skin);
  if (blink) r(14, 14, 2, 1, P.eye);
  else {
    r(14, 12, 2, 2, P.eye);
    r(14, 12, 1, 1, P.white);
  }
  r(16, 14, 1, 1, P.skinShade);
  r(11, 16, 3, 1, P.skinShade);

  // Scarf.
  r(6, 17, 12, 3, P.outline);
  r(7, 17, 10, 2, P.scarf);
  r(4, 18, 3, 4, P.outline);
  r(5, 19, 2, 2, P.scarfDark);

  // Shirt and overalls.
  r(7, 19, 10, 5, P.outline);
  r(8, 20, 8, 3, P.shirt);
  r(6, 22, 12, 7, P.outline);
  r(7, 23, 10, 5, P.overall);
  r(8, 20, 2, 3, P.overallLight);
  r(14, 20, 2, 3, P.overallLight);
  r(8, 23, 1, 1, P.gold);
  r(15, 23, 1, 1, P.gold);

  // Arms.
  const backX = 4 + armBackX;
  const backY = 19 + armBackY;
  r(backX, backY, 3, 5, P.outline);
  r(backX, backY + 1, 2, 3, P.skinShade);

  const frontX = 17 + armFrontX;
  const frontY = 19 + armFrontY;
  r(frontX, frontY, 3, 5, P.outline);
  r(frontX + 1, frontY + 1, 2, 3, P.skin);

  // Legs and boots.
  const leftLegX = 8 + legLeftX;
  const rightLegX = 14 + legRightX;
  r(leftLegX - 1, 27 + legLift, 5, 5, P.outline);
  r(leftLegX, 27 + legLift, 3, 4, P.overall);
  r(leftLegX - 1, 30 + legLift, 5, 2, P.outline);
  r(leftLegX, 30 + legLift, 4, 1, P.boot);

  r(rightLegX - 1, 27 + legLift, 5, 5, P.outline);
  r(rightLegX, 27 + legLift, 3, 4, P.overall);
  r(rightLegX - 1, 30 + legLift, 5, 2, P.outline);
  r(rightLegX, 30 + legLift, 4, 1, P.bootLight);

  if (sparkle) {
    r(20, 10, 2, 2, P.gold);
    r(21, 8, 1, 1, P.white);
    r(19, 13, 1, 1, P.white);
  }

  ctx.restore();
}

const POSES = {
  'idle-0': {},
  'idle-1': { blink: true, armBackY: 1, armFrontY: 1 },
  'walk-0': { legLeftX: -2, legRightX: 2, armBackX: 1, armFrontX: -1 },
  'walk-1': { legLift: -1 },
  'walk-2': { legLeftX: 2, legRightX: -2, armBackX: -1, armFrontX: 1 },
  'walk-3': {},
  'run-0': { lean: 1, legLeftX: -3, legRightX: 3, armBackX: 2, armFrontX: -2 },
  'run-1': { lean: 1, legLift: -1 },
  'run-2': { lean: 1, legLeftX: 3, legRightX: -3, armBackX: -2, armFrontX: 2 },
  'run-3': { lean: 1, legLift: -1, bodyY: -1 },
  jump: { bodyY: -1, legLeftX: -1, legRightX: 1, legLift: -2, armBackY: -3, armFrontY: -3 },
  fall: { legLeftX: -2, legRightX: 2, armBackX: -1, armFrontX: 1, armBackY: -1, armFrontY: -1 },
  land: { legLeftX: -1, legRightX: 1, legLift: -1, armBackY: 1, armFrontY: 1 },
  'coin-0': { armBackY: -3, armFrontY: -3, sparkle: true },
  'coin-1': { armBackY: -4, armFrontY: -4, sparkle: true, bodyY: -1 },
};

function drawCoin(ctx) {
  const r = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  r(4, 0, 6, 2, '#c77a00');
  r(2, 2, 10, 2, '#c77a00');
  r(1, 4, 12, 6, '#c77a00');
  r(2, 10, 10, 2, '#c77a00');
  r(4, 12, 6, 2, '#c77a00');
  r(4, 2, 6, 2, '#ffd54a');
  r(3, 4, 8, 6, '#ffd54a');
  r(4, 10, 6, 2, '#ffd54a');
  r(5, 3, 3, 7, '#fff3a0');
}

function drawHeart(ctx, filled) {
  const r = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };

  r(0, 2, 4, 2, '#15223f');
  r(10, 2, 4, 2, '#15223f');
  r(0, 4, 14, 4, '#15223f');
  r(2, 8, 10, 2, '#15223f');
  r(4, 10, 6, 2, '#15223f');

  const body = filled ? '#ef476f' : '#53627d';
  const shade = filled ? '#c93a5d' : '#3b4963';
  r(2, 4, 3, 2, body);
  r(9, 4, 3, 2, body);
  r(2, 6, 10, 2, body);
  r(4, 8, 6, 2, shade);
  if (filled) r(3, 4, 2, 1, '#ffd3e2');
}

function createCanvas(scene, key, width, height, draw) {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx, (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  });
  texture.refresh();
}

function drawEnemy(ctx, r, type, frame) {
  const outline = '#18213c';
  if (type === 'walker') {
    r(4, 4, 20, 20, outline);
    r(6, 6, 16, 14, frame ? '#f0a44c' : '#e88b36');
    r(8, 8, 5, 5, '#fff3d6');
    r(17, 8, 5, 5, '#fff3d6');
    r(10, 10, 2, 2, outline);
    r(18, 10, 2, 2, outline);
    r(7, 19, 6, 4, '#7a4a24');
    r(17, 19, 6, 4, '#7a4a24');
  } else if (type === 'jumper') {
    r(5, 7, 18, 16, outline);
    r(7, 9, 14, 12, frame ? '#8ddb6b' : '#6cc24a');
    r(8, 3, 4, 5, '#6cc24a');
    r(17, 3, 4, 5, '#6cc24a');
    r(9, 12, 4, 3, '#ffffff');
    r(16, 12, 4, 3, '#ffffff');
    r(11, 13, 2, 2, outline);
    r(17, 13, 2, 2, outline);
    r(9, 18, 10, 2, '#3d7c2d');
  } else if (type === 'chaser') {
    r(6, 5, 18, 18, outline);
    r(8, 7, 14, 14, frame ? '#ef6c8e' : '#d94e76');
    r(9, 9, 4, 4, '#ffe066');
    r(17, 9, 4, 4, '#ffe066');
    r(10, 10, 2, 2, outline);
    r(18, 10, 2, 2, outline);
    r(10, 17, 8, 2, '#9c294e');
    r(4, 14, 4, 4, frame ? '#ef6c8e' : '#d94e76');
  } else if (type === 'flyer') {
    r(3, 10, 22, 9, outline);
    r(5, 12, 18, 6, frame ? '#8bd8ff' : '#62b6e8');
    r(1, 8, 7, 3, '#e6f7ff');
    r(20, 8, 7, 3, '#e6f7ff');
    r(8, 14, 3, 3, '#ffffff');
    r(17, 14, 3, 3, '#ffffff');
    r(10, 15, 2, 2, outline);
    r(18, 15, 2, 2, outline);
  } else if (type === 'heavy') {
    r(3, 4, 22, 21, outline);
    r(5, 6, 18, 17, frame ? '#8b93ad' : '#6f7894');
    r(7, 8, 14, 4, '#b9c3d8');
    r(8, 14, 5, 4, '#ffe066');
    r(16, 14, 5, 4, '#ffe066');
    r(10, 15, 2, 2, outline);
    r(18, 15, 2, 2, outline);
    r(6, 21, 7, 3, '#3f4662');
    r(16, 21, 7, 3, '#3f4662');
  } else if (type === 'boss') {
    r(2, 2, 28, 28, outline);
    r(4, 4, 24, 22, frame ? '#9d3a5c' : '#7c2b4a');
    r(6, 7, 8, 7, '#ff6b8b');
    r(18, 7, 8, 7, '#ff6b8b');
    r(9, 9, 3, 3, '#ffffff');
    r(21, 9, 3, 3, '#ffffff');
    r(12, 18, 8, 4, '#ffe066');
    r(4, 24, 9, 4, '#412039');
    r(20, 24, 9, 4, '#412039');
  }
}

function drawHat(ctx, r, hat) {
  const outline = '#17203a';
  const c = `#${hat.color.toString(16).padStart(6, '0')}`;
  if (hat.shape === 'cap') {
    r(5, 7, 14, 6, outline);
    r(6, 4, 12, 7, c);
    r(4, 9, 18, 3, outline);
    r(5, 9, 16, 2, c);
    r(8, 4, 4, 2, '#ffffff');
  } else if (hat.shape === 'explorer') {
    r(4, 4, 16, 6, outline);
    r(5, 2, 14, 6, c);
    r(2, 8, 20, 3, outline);
    r(3, 8, 18, 2, '#d8a85c');
    r(6, 4, 12, 2, '#d8a85c');
  } else if (hat.shape === 'crown') {
    r(4, 4, 16, 9, outline);
    r(5, 8, 14, 5, c);
    r(5, 3, 3, 7, c);
    r(11, 1, 3, 9, c);
    r(17, 3, 3, 7, c);
    r(12, 4, 2, 2, '#ef476f');
  } else if (hat.shape === 'wizard') {
    r(10, 0, 4, 3, c);
    r(8, 3, 8, 4, c);
    r(6, 7, 12, 4, c);
    r(4, 10, 16, 3, outline);
    r(5, 10, 14, 2, c);
    r(11, 5, 2, 2, '#ffe066');
  } else if (hat.shape === 'pirate') {
    r(3, 4, 18, 4, outline);
    r(4, 5, 16, 3, c);
    r(2, 7, 20, 5, outline);
    r(3, 8, 18, 3, c);
    r(10, 4, 5, 6, '#ffffff');
    r(12, 6, 2, 2, '#ef476f');
  } else if (hat.shape === 'winter') {
    r(5, 3, 14, 9, outline);
    r(6, 4, 12, 8, c);
    r(5, 10, 14, 3, '#f4f7ff');
    r(17, 2, 4, 4, '#ffffff');
    r(18, 3, 2, 2, '#ffe066');
  } else if (hat.shape === 'hood') {
    r(4, 3, 16, 10, outline);
    r(5, 4, 14, 8, c);
    r(6, 9, 12, 4, '#222941');
    r(7, 10, 10, 2, '#101728');
  } else {
    r(4, 4, 16, 9, outline);
    r(5, 3, 14, 9, c);
    r(4, 10, 16, 3, '#e6b93c');
    r(8, 5, 3, 3, '#fff8c4');
    r(15, 6, 2, 2, '#fff8c4');
  }
}

export function createAdditionalTextures(scene) {
  ['walker', 'jumper', 'chaser', 'flyer', 'heavy', 'boss'].forEach((type) => {
    [0, 1].forEach((frame) => {
      createCanvas(scene, `enemy-${type}-${frame}`, type === 'boss' ? 32 : 28, type === 'boss' ? 32 : 28, (ctx, r) =>
        drawEnemy(ctx, r, type, frame),
      );
    });
  });

  HATS.forEach((hat) => {
    createCanvas(scene, `hat-${hat.id}`, 24, 14, (ctx, r) => drawHat(ctx, r, hat));
  });

  createCanvas(scene, 'platform-tile', 48, 16, (ctx, r) => {
    r(0, 0, 48, 16, '#2b3a67');
    r(2, 2, 44, 10, '#9c6a36');
    r(2, 2, 44, 3, '#d2a05d');
    r(8, 6, 6, 6, '#7d5028');
    r(26, 6, 6, 6, '#7d5028');
  });

  createCanvas(scene, 'break-block', 48, 48, (ctx, r) => {
    r(0, 0, 48, 48, '#2a1d2f');
    r(2, 2, 44, 44, '#775063');
    r(4, 4, 19, 19, '#946a7d');
    r(25, 4, 19, 19, '#946a7d');
    r(4, 25, 19, 19, '#946a7d');
    r(25, 25, 19, 19, '#946a7d');
    r(23, 2, 2, 44, '#2a1d2f');
    r(2, 23, 44, 2, '#2a1d2f');
  });

  createCanvas(scene, 'fall-rock', 24, 24, (ctx, r) => {
    r(6, 2, 12, 3, '#3a3f55');
    r(3, 5, 18, 14, '#5a617a');
    r(5, 19, 14, 3, '#3a3f55');
    r(7, 7, 5, 4, '#8d95ad');
  });

  createCanvas(scene, 'spike-ball', 22, 22, (ctx, r) => {
    r(8, 0, 6, 22, '#39415c');
    r(0, 8, 22, 6, '#39415c');
    r(5, 5, 12, 12, '#7b87a6');
    r(8, 8, 6, 6, '#c9d4ea');
  });
}

export function createSpriteTextures(scene) {
  const sheet = scene.textures.createCanvas('hero-sheet', FRAME_W * HERO_FRAMES.length, FRAME_H);
  const ctx = sheet.getContext();
  ctx.imageSmoothingEnabled = false;

  HERO_FRAMES.forEach((name, index) => {
    ctx.save();
    ctx.translate(index * FRAME_W, 0);
    drawHero(ctx, POSES[name]);
    ctx.restore();
    sheet.add(name, 0, index * FRAME_W, 0, FRAME_W, FRAME_H);
  });
  sheet.refresh();

  // Single-frame alias keeps menus and credits visually identical to the player.
  const alias = scene.textures.createCanvas('hero', FRAME_W, FRAME_H);
  const aliasCtx = alias.getContext();
  aliasCtx.imageSmoothingEnabled = false;
  aliasCtx.drawImage(sheet.getCanvas(), 0, 0, FRAME_W, FRAME_H, 0, 0, FRAME_W, FRAME_H);
  alias.refresh();

  const coin = scene.textures.createCanvas('coin', 14, 14);
  const coinCtx = coin.getContext();
  coinCtx.imageSmoothingEnabled = false;
  drawCoin(coinCtx);
  coin.refresh();

  ['heart', 'heart-empty'].forEach((name, index) => {
    const texture = scene.textures.createCanvas(name, 14, 12);
    const ctx = texture.getContext();
    ctx.imageSmoothingEnabled = false;
    drawHeart(ctx, index === 0);
    texture.refresh();
  });

  createAdditionalTextures(scene);
}
