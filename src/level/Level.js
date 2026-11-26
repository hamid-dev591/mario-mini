import { animation } from '../core/animation.js';
import { createScenery } from './Scenery.js';
import { TILE_SIZE } from './levels.js';
import { findEnemyPlatform as findPlatformForSpec } from '../entities/enemies/spawn.js';

const SOLID_TILES = new Set(['#', 's', 'i']);

function pointFor(col, row) {
  return { x: col * TILE_SIZE + TILE_SIZE / 2, y: row * TILE_SIZE - 16 };
}

export class Level {
  constructor(scene, def, progress = {}) {
    this.scene = scene;
    this.def = def;
    this.palette = def.palette;
    const record = progress.record || {};

    this.collected = new Set(Array.isArray(record.coins) ? record.coins : []);
    this.activeCheckpoint = Number.isInteger(record.checkpoint) ? record.checkpoint : -1;

    const mapSpawns = this.findTiles('s');
    this.spawn = def.spawn
      ? pointFor(def.spawn.col, def.spawn.row)
      : mapSpawns.length ? pointFor(mapSpawns[0].col, mapSpawns[0].row) : pointFor(3, def.rows - 2);

    const mapFlags = this.findTiles('f');
    this.checkpointPoints = (def.checkpoints || mapFlags).map((marker, index) => ({
      id: `checkpoint-${index}`,
      index,
      ...pointFor(marker.col, marker.row + 1),
    }));
    if (this.activeCheckpoint >= this.checkpointPoints.length) this.activeCheckpoint = -1;

    const mapGoal = this.findTiles('g')[0];
    const goal = def.goal || mapGoal || { col: def.cols - 2, row: def.rows - 2 };
    this.goalPoint = pointFor(goal.col, goal.row + 1);

    this.solids = scene.physics.add.staticGroup();
    this.platforms = scene.physics.add.staticGroup();
    this.movingPlatforms = scene.physics.add.group({ allowGravity: false, immovable: true });
    this.fallingPlatforms = scene.physics.add.group({ allowGravity: false, immovable: true });
    this.bouncePads = scene.physics.add.staticGroup();
    this.breakables = scene.physics.add.staticGroup();
    this.coins = scene.physics.add.group({ allowGravity: false, immovable: true });
    this.hazards = scene.physics.add.staticGroup();
    this.iceZones = scene.physics.add.staticGroup();
    this.checkpointZones = scene.physics.add.staticGroup();
    this.secretZones = scene.physics.add.staticGroup();
    this.gateGroup = scene.physics.add.staticGroup();
    this.rocks = scene.physics.add.group({ allowGravity: true });
    this.enemySpecs = (def.enemies || []).map((spec, index) => ({ ...spec, key: `${def.id}-enemy-${index}` }));
    this.fallingSpecs = def.falling || [];
    this.rockSpecs = (def.rocks || []).map((spec) => ({ ...spec, nextAt: 0 }));
    this.secrets = def.secrets || [];
    this.bossSpec = def.boss || null;
    this.gateSpec = def.gate || null;
    this.checkpointFlags = [];
    this.gateVisual = null;
    this.gateRemoved = !this.gateSpec;
    this.supportSurfaces = [];
  }

  findEnemyPlatform(spec) {
    return findPlatformForSpec(this.supportSurfaces, spec, TILE_SIZE);
  }

  findTiles(tile) {
    const found = [];
    this.def.map.forEach((row, rowIndex) => {
      for (let col = 0; col < row.length; col += 1) {
        if (row[col] === tile) found.push({ col, row: rowIndex });
      }
    });
    return found;
  }

  create() {
    createScenery(this.scene, this.def);
    this.createTiles();
    this.createCoins();
    this.createMarkers();
    this.createMechanics();
    this.createSecrets();
    this.createGate();

    this.scene.physics.add.collider(this.rocks, this.solids, (rock) => rock.destroy());
    this.scene.physics.add.collider(this.rocks, this.platforms, (rock) => rock.destroy());
  }

  addBody(x, y, width, height, group, oneWay = false) {
    const zone = this.scene.add.zone(x, y, width, height);
    this.scene.physics.add.existing(zone, true);
    zone.body.setSize(width, height);
    zone.body.updateFromGameObject();
    if (oneWay) {
      zone.body.checkCollision.down = false;
      zone.body.checkCollision.left = false;
      zone.body.checkCollision.right = false;
    }
    group.add(zone);
    return zone;
  }

  createTiles() {
    const visuals = this.scene.add.graphics().setDepth(-5);
    const p = this.palette;

    for (let row = 0; row < this.def.map.length; row += 1) {
      const line = this.def.map[row];
      let col = 0;
      while (col < line.length) {
        const tile = line[col];
        if (['#', 's', 'i', '='].includes(tile)) {
          let end = col;
          while (end + 1 < line.length && line[end + 1] === tile) end += 1;
          this.createRun(col, end, row, tile, visuals);
          col = end + 1;
          continue;
        }

        const x = col * TILE_SIZE + TILE_SIZE / 2;
        const y = row * TILE_SIZE + TILE_SIZE / 2;
        if (tile === '^') {
          const base = y + TILE_SIZE / 2;
          visuals.fillStyle(p.hazard, 1);
          visuals.fillTriangle(x - 22, base, x - 14, base - 26, x - 6, base);
          visuals.fillTriangle(x - 9, base, x, base - 32, x + 9, base);
          visuals.fillTriangle(x + 6, base, x + 14, base - 26, x + 22, base);
          visuals.fillStyle(p.hazardLight, 1);
          visuals.fillTriangle(x - 2, base - 4, x, base - 30, x + 3, base - 4);
          const zone = this.addBody(x, y + 9, 42, 30, this.hazards);
          zone.hazardId = `spike-${col}-${row}`;
        } else if (tile === '~') {
          visuals.fillStyle(p.hazard, 1);
          visuals.fillRect(col * TILE_SIZE, y + 12, TILE_SIZE, TILE_SIZE - 12);
          visuals.fillStyle(p.hazardLight, 0.8);
          visuals.fillRect(col * TILE_SIZE + 4, y + 12, TILE_SIZE - 8, 4);
          const zone = this.addBody(x, y + 18, TILE_SIZE, 28, this.hazards);
          zone.hazardId = 'lava';
        } else if (tile === 'b') {
          const base = y + TILE_SIZE / 2;
          visuals.fillStyle(0x1d2942, 1);
          visuals.fillRect(col * TILE_SIZE + 2, base - 10, TILE_SIZE - 4, 10);
          visuals.fillStyle(p.accent, 1);
          visuals.fillRect(col * TILE_SIZE + 4, base - 12, TILE_SIZE - 8, 6);
          const zone = this.addBody(x, base - 7, TILE_SIZE - 4, 14, this.bouncePads);
          zone.bounceId = `bounce-${col}-${row}`;
        } else if (tile === 'd') {
          this.createFallingPlatform(x, y - 8);
        } else if (tile === 'x') {
          const block = this.scene.add.image(x, y, 'break-block').setDepth(2);
          this.scene.physics.add.existing(block, true);
          block.body.setSize(TILE_SIZE, TILE_SIZE);
          block.body.updateFromGameObject();
          block.breakableId = `break-${col}-${row}`;
          this.breakables.add(block);
        }
        col += 1;
      }
    }
  }

  createRun(startCol, endCol, row, tile, visuals) {
    const width = (endCol - startCol + 1) * TILE_SIZE;
    const left = startCol * TILE_SIZE;
    const top = row * TILE_SIZE;
    const x = left + width / 2;
    const y = top + TILE_SIZE / 2;
    const p = this.palette;

    if (tile === '=') {
      visuals.fillStyle(0x1b2642, 1);
      visuals.fillRect(left, top + 2, width, 14);
      visuals.fillStyle(p.platform, 1);
      visuals.fillRect(left + 2, top + 3, width - 4, 10);
      visuals.fillStyle(p.blockTop, 0.8);
      visuals.fillRect(left + 2, top + 3, width - 4, 3);
      const body = this.addBody(x, top + 9, width, 14, this.platforms, true);
      this.supportSurfaces.push({
        id: `platform-${startCol}-${row}`,
        kind: 'platform',
        row,
        left,
        right: left + width,
        top: top + 2,
        bottom: top + 16,
        surfaceY: top + 2,
        object: body,
        group: this.platforms,
      });
      return;
    }

    visuals.fillStyle(p.blockDark, 1);
    visuals.fillRect(left, top, width, TILE_SIZE);
    visuals.fillStyle(p.blockBody, 1);
    visuals.fillRect(left + 1, top + 2, width - 2, TILE_SIZE - 4);
    visuals.fillStyle(tile === 'i' ? 0xe8fbff : p.blockTopShade, 1);
    visuals.fillRect(left, top, width, 8);
    visuals.fillStyle(tile === 'i' ? p.accent : p.blockTop, 1);
    visuals.fillRect(left, top, width, 5);
    visuals.fillStyle(0x000000, p.dark);
    for (let px = left + TILE_SIZE; px < left + width; px += TILE_SIZE) visuals.fillRect(px, top + 8, 2, TILE_SIZE - 10);

    const body = this.addBody(x, y, width, TILE_SIZE, this.solids);
    this.supportSurfaces.push({
      id: `${tile}-${startCol}-${row}`,
      kind: 'solid',
      row,
      left,
      right: left + width,
      top,
      bottom: top + TILE_SIZE,
      surfaceY: top,
      object: body,
      group: this.solids,
    });
    if (tile === 'i') this.addBody(x, y, width, TILE_SIZE, this.iceZones);
  }

  createCoins() {
    let id = 0;
    this.def.map.forEach((line, row) => {
      for (let col = 0; col < line.length; col += 1) {
        if (line[col] !== 'c') continue;
        const coinId = id;
        id += 1;
        if (this.collected.has(coinId)) continue;
        const x = col * TILE_SIZE + TILE_SIZE / 2;
        const y = row * TILE_SIZE + TILE_SIZE / 2;
        const coin = this.coins.create(x, y, 'coin');
        coin.body.setAllowGravity(false);
        coin.setImmovable(true);
        coin.setDepth(4);
        coin.coinId = coinId;
        coin.baseY = y;
        const startBob = () =>
          animation.addTween(
            this.scene,
            { targets: coin, y: y - 5, duration: 760, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' },
            'decorative',
            () => { coin.y = y; },
            startBob,
          );
        coin.bobTween = startBob();
      }
    });
  }

  createMarkers() {
    const palette = this.palette;
    this.checkpointPoints.forEach((point, index) => {
      this.scene.add.rectangle(point.x, point.y - 20, 4, 60, 0xdce8f2).setDepth(3);
      this.scene.add.rectangle(point.x, point.y + 9, 30, 5, 0x2b3a67).setDepth(3);
      const flag = this.scene.add.graphics().setDepth(4);
      this.checkpointFlags.push(flag);
      this.drawCheckpoint(index);
      const zone = this.addBody(point.x, point.y - 22, 46, 76, this.checkpointZones);
      zone.checkpointIndex = index;
    });

    const goal = this.goalPoint;
    this.scene.add.rectangle(goal.x, goal.y - 60, 6, 120, 0xf2f2f2).setDepth(3);
    this.scene.add.rectangle(goal.x, goal.y - 3, 34, 6, 0x2b3a67).setDepth(3);
    const goalFlag = this.scene.add.graphics().setDepth(4);
    goalFlag.fillStyle(palette.accent, 1);
    goalFlag.fillTriangle(goal.x + 3, goal.y - 110, goal.x + 57, goal.y - 94, goal.x + 3, goal.y - 78);
    this.goalZone = this.addBody(goal.x, goal.y - 45, 48, 100, this.scene.physics.add.staticGroup());
  }

  drawCheckpoint(index) {
    const point = this.checkpointPoints[index];
    if (!point) return;
    const active = index <= this.activeCheckpoint;
    const flag = this.checkpointFlags[index];
    flag.clear();
    flag.fillStyle(active ? this.palette.accent : 0x95a6c0, 1);
    flag.fillTriangle(point.x + 3, point.y - 52, point.x + 38, point.y - 44, point.x + 3, point.y - 34);
    flag.fillStyle(active ? 0xfff3a0 : 0x6f819c, 1);
    flag.fillRect(point.x + 3, point.y - 52, 4, 18);
  }

  createMechanics() {
    (this.def.moving || []).forEach((spec) => {
      const width = spec.width * TILE_SIZE;
      const x = spec.col * TILE_SIZE + width / 2;
      const y = spec.row * TILE_SIZE + 8;
      const platform = this.scene.add.image(x, y, 'platform-tile').setDisplaySize(width, 16).setDepth(2);
      this.scene.physics.add.existing(platform);
      platform.body.setAllowGravity(false);
      platform.body.setImmovable(true);
      platform.body.setSize(width, 16);
      const axis = spec.axis === 'y' ? 'y' : 'x';
      const distance = (spec.distance || 2) * TILE_SIZE;
      platform.platformMotion = {
        axis,
        min: (axis === 'x' ? x : y) - distance,
        max: (axis === 'x' ? x : y) + distance,
        speed: Math.abs(spec.speed || 70),
        direction: 1,
      };
      this.movingPlatforms.add(platform);
      this.supportSurfaces.push({
        id: `moving-${spec.col}-${spec.row}`,
        kind: 'moving',
        row: spec.row,
        left: x - width / 2,
        right: x + width / 2,
        top: y - 8,
        bottom: y + 8,
        surfaceY: y - 8,
        object: platform,
        group: this.movingPlatforms,
      });
      // Group.add can reset a body's velocity, so launch it after joining.
      if (axis === 'x') platform.body.setVelocityX(platform.platformMotion.speed);
      else platform.body.setVelocityY(platform.platformMotion.speed);
    });

    this.fallingSpecs.forEach((spec) => this.createFallingPlatform(spec.col * TILE_SIZE + TILE_SIZE / 2, spec.row * TILE_SIZE + 8));
    (this.def.bounce || []).forEach((spec) => this.createBouncePad(spec.col, spec.row));
    (this.def.ice || []).forEach((spec) => this.createIcePatch(spec));
  }

  createIcePatch(spec) {
    const width = (spec.w || 1) * TILE_SIZE;
    const x = (spec.col + (spec.w || 1) / 2) * TILE_SIZE;
    const base = (spec.row + 1) * TILE_SIZE;
    const visuals = this.scene.add.graphics().setDepth(1);
    visuals.fillStyle(0xe8fbff, 0.75);
    visuals.fillRect(x - width / 2, base - 9, width, 9);
    visuals.fillStyle(this.palette.accent, 0.85);
    visuals.fillRect(x - width / 2, base - 10, width, 3);
    const zone = this.addBody(x, base - 8, width, 16, this.iceZones);
    zone.iceId = `ice-${spec.col}-${spec.row}`;
  }

  createBouncePad(col, row) {
    const x = col * TILE_SIZE + TILE_SIZE / 2;
    const base = row * TILE_SIZE + TILE_SIZE;
    const art = this.scene.add.graphics().setDepth(2);
    art.fillStyle(0x1d2942, 1);
    art.fillRect(x - 22, base - 10, 44, 10);
    art.fillStyle(this.palette.accent, 1);
    art.fillRect(x - 20, base - 12, 40, 6);
    art.fillStyle(0xffffff, 0.55);
    art.fillRect(x - 20, base - 12, 40, 2);
    const zone = this.addBody(x, base - 7, TILE_SIZE - 4, 14, this.bouncePads);
    zone.bounceId = `bounce-${col}-${row}`;
  }

  createFallingPlatform(x, y) {
    const platform = this.scene.add.image(x, y, 'platform-tile').setDisplaySize(TILE_SIZE * 2, 16).setDepth(2);
    this.scene.physics.add.existing(platform);
    platform.body.setAllowGravity(false);
    platform.body.setImmovable(true);
    platform.body.setSize(TILE_SIZE * 2, 16);
    platform.baseX = x;
    platform.baseY = y;
    platform.crumbleAt = 0;
    platform.respawnAt = 0;
    this.fallingPlatforms.add(platform);
    this.supportSurfaces.push({
      id: `falling-${Math.round(x / TILE_SIZE)}-${Math.round((y - 8) / TILE_SIZE)}`,
      kind: 'falling',
      row: Math.round((y - 8) / TILE_SIZE),
      left: x - TILE_SIZE,
      right: x + TILE_SIZE,
      top: y - 8,
      bottom: y + 8,
      surfaceY: y - 8,
      object: platform,
      group: this.fallingPlatforms,
    });
  }

  triggerFallingPlatform(platform, now) {
    if (!platform || platform.crumbleAt || platform.respawnAt) return;
    platform.crumbleAt = now + 240;
  }

  createSecrets() {
    this.secrets.forEach((secret) => {
      const x = secret.col * TILE_SIZE + (secret.w * TILE_SIZE) / 2;
      const y = secret.row * TILE_SIZE + (secret.h * TILE_SIZE) / 2;
      const zone = this.addBody(x, y, secret.w * TILE_SIZE, secret.h * TILE_SIZE, this.secretZones);
      zone.secretId = secret.id;
      if (animation.shouldAnimate('background')) {
        const sparkle = this.scene.add.text(x, y - 8, '✦', { fontFamily: 'monospace', fontSize: '22px', color: '#ffe066' })
          .setOrigin(0.5).setAlpha(0.45).setDepth(2);
        this.scene.tweens.add({ targets: sparkle, alpha: 0.9, y: y - 18, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    });
  }

  createGate() {
    if (!this.gateSpec) return;
    const { col, row, height } = this.gateSpec;
    const x = col * TILE_SIZE + TILE_SIZE / 2;
    const y = row * TILE_SIZE + ((height || 3) * TILE_SIZE) / 2;
    const body = this.addBody(x, y, 22, (height || 3) * TILE_SIZE, this.gateGroup);
    body.gateId = 'boss-gate';
    this.gateVisual = this.scene.add.graphics().setDepth(4);
    this.gateVisual.fillStyle(0xd05252, 0.9);
    this.gateVisual.fillRect(x - 11, y - ((height || 3) * TILE_SIZE) / 2, 22, (height || 3) * TILE_SIZE);
    this.gateVisual.fillStyle(0xffb0c0, 0.9);
    for (let gy = y - ((height || 3) * TILE_SIZE) / 2 + 6; gy < y + ((height || 3) * TILE_SIZE) / 2; gy += 16) {
      this.gateVisual.fillRect(x - 7, gy, 14, 4);
    }
  }

  removeGate() {
    if (this.gateRemoved) return;
    this.gateRemoved = true;
    this.gateGroup.clear(true, true);
    if (this.gateVisual) {
      const visual = this.gateVisual;
      this.gateVisual = null;
      animation.addTween(
        this.scene,
        { targets: visual, alpha: 0, duration: 380, onComplete: () => visual.destroy() },
        'effect',
        () => visual.destroy(),
      );
    }
  }

  breakBlock(block) {
    if (!block || block.broken) return false;
    block.broken = true;
    block.body.enable = false;
    animation.addTween(
      this.scene,
      { targets: block, alpha: 0, scale: 0.6, duration: 200, onComplete: () => block.destroy() },
      'effect',
      () => block.destroy(),
    );
    return true;
  }

  collectCoin(coin) {
    if (!coin || coin.collected) return null;
    coin.collected = true;
    coin.body.enable = false;
    if (coin.bobTween) coin.bobTween.stop();
    this.scene.tweens.killTweensOf(coin);
    animation.prune();
    this.collected.add(coin.coinId);
    return coin.coinId;
  }

  activateCheckpoint(index) {
    if (!Number.isInteger(index) || index < 0 || index <= this.activeCheckpoint || index >= this.checkpointPoints.length) return null;
    this.activeCheckpoint = index;
    this.drawCheckpoint(index);
    return this.checkpointPoint(index);
  }

  checkpointPoint(index = this.activeCheckpoint) {
    return this.checkpointPoints[index] ? { ...this.checkpointPoints[index] } : null;
  }

  get currentCheckpoint() {
    return this.activeCheckpoint >= 0 ? this.checkpointPoint(this.activeCheckpoint) : null;
  }

  get collectedCount() {
    return this.collected.size;
  }

  collectedIds() {
    return [...this.collected].sort((a, b) => a - b);
  }

  spawnRock(spec) {
    const x = spec.col * TILE_SIZE + TILE_SIZE / 2;
    const y = spec.row * TILE_SIZE + 12;
    const rock = this.rocks.create(x, y, 'spike-ball');
    rock.body.setAllowGravity(true);
    rock.setVelocityY(spec.speed || 250);
    rock.hazardId = 'rock';
    rock.setDepth(6);
    return rock;
  }

  update(now, delta) {
    this.movingPlatforms.children.iterate((platform) => {
      if (!platform || !platform.body || !platform.platformMotion) return;
      const motion = platform.platformMotion;
      const axis = motion.axis;
      const position = axis === 'x' ? platform.x : platform.y;
      if (position <= motion.min && motion.direction < 0) {
        motion.direction = 1;
        if (axis === 'x') platform.body.setVelocityX(motion.speed);
        else platform.body.setVelocityY(motion.speed);
      } else if (position >= motion.max && motion.direction > 0) {
        motion.direction = -1;
        if (axis === 'x') platform.body.setVelocityX(-motion.speed);
        else platform.body.setVelocityY(-motion.speed);
      }
    });

    this.fallingPlatforms.children.iterate((platform) => {
      if (!platform || !platform.body) return;
      if (platform.crumbleAt && now >= platform.crumbleAt && !platform.respawnAt) {
        platform.crumbleAt = 0;
        platform.respawnAt = now + 1400;
        platform.body.enable = false;
        platform.setVisible(false);
      } else if (platform.respawnAt && now >= platform.respawnAt) {
        platform.respawnAt = 0;
        platform.body.reset(platform.baseX, platform.baseY);
        platform.body.enable = true;
        platform.setVisible(true).setAlpha(1);
      }
    });

    this.rockSpecs.forEach((spec) => {
      if (!spec.nextAt) spec.nextAt = now + 900;
      if (now < spec.nextAt) return;
      spec.nextAt = now + (spec.interval || 2400);
      this.spawnRock(spec);
    });

    this.rocks.children.iterate((rock) => {
      if (rock && rock.y > this.def.fallY) rock.destroy();
    });
  }

  get fallY() {
    return this.def.fallY;
  }

  get width() {
    return this.def.width;
  }

  get height() {
    return this.def.height;
  }
}
