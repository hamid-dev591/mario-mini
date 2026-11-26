import { Enemy } from './Enemy.js';
import { TILE_SIZE } from '../../level/levels.js';
import { spawnEnemyOnPlatform, validateSpawnPosition } from './spawn.js';

function devWarn(message, detail) {
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.DEV) {
    console.warn(`[enemy-spawn] ${message}`, detail);
  }
}

export class EnemyManager {
  constructor(scene, level, callbacks = {}) {
    this.scene = scene;
    this.level = level;
    this.callbacks = callbacks;
    this.group = scene.physics.add.group();
    this.groundSources = [
      level.solids,
      level.platforms,
      level.movingPlatforms,
      level.fallingPlatforms,
      level.breakables,
    ];
    this.boss = null;
    this.bossDefeated = false;
    this.defeatedCount = 0;
  }

  create() {
    // Flyers steer around scenery; separating them from tiles would let
    // moving platforms push them far outside their intended hover lane.
    const groundOnly = (enemy) => !enemy || enemy.type !== 'flyer';
    this.scene.physics.add.collider(this.group, this.level.solids, null, groundOnly);
    this.scene.physics.add.collider(this.group, this.level.platforms, null, groundOnly);
    this.scene.physics.add.collider(this.group, this.level.movingPlatforms, (enemy, platform) => {
      if (enemy && enemy.setCarriedBy) enemy.setCarriedBy(platform, this.scene.time.now);
    }, groundOnly);
    this.scene.physics.add.collider(this.group, this.level.fallingPlatforms, (enemy, platform) => {
      if (enemy && enemy.setCarriedBy) enemy.setCarriedBy(platform, this.scene.time.now);
    }, groundOnly);
    this.scene.physics.add.collider(this.group, this.level.breakables, null, groundOnly);
    this.spawnAll();
  }

  flyerPlacement(spec) {
    const x = spec.col * TILE_SIZE + TILE_SIZE / 2;
    const y = spec.row * TILE_SIZE + TILE_SIZE / 2;
    const minX = (spec.minCol ?? spec.col - 2) * TILE_SIZE + TILE_SIZE / 2;
    const maxX = (spec.maxCol ?? spec.col + 2) * TILE_SIZE + TILE_SIZE / 2;
    const withinWorld = x > 0 && x < this.level.width && y > 0 && y < this.level.height && minX < maxX;
    const feetOffset = 28 / 2 - 2;
    return {
      x,
      y,
      feetY: y + feetOffset,
      surfaceY: y + feetOffset,
      minX,
      maxX,
      margin: 12,
      body: { textureSize: 28, width: 22, height: 24, offsetX: 3, offsetY: 2 },
      platformId: 'air',
      platformKind: 'air',
      valid: withinWorld,
      issues: withinWorld ? [] : ['invalid-air-spawn'],
    };
  }

  spawn(spec, type, key) {
    const placement = type === 'flyer'
      ? this.flyerPlacement(spec)
      : spawnEnemyOnPlatform(
        this.level.findEnemyPlatform(spec),
        type,
        {
          x: spec.col * TILE_SIZE + TILE_SIZE / 2,
          margin: type === 'boss' ? 18 : 12,
        },
      );

    if (!placement || !placement.valid) {
      devWarn(`invalid placement for ${key}`, {
        type,
        spec,
        issues: placement ? placement.issues : ['no-placement'],
      });
      return null;
    }

    const validation = validateSpawnPosition(placement, {
      width: this.level.width,
      height: this.level.height,
    });
    if (!validation.valid) {
      devWarn(`unsafe spawn rejected for ${key}`, { type, spec, issues: validation.issues, placement });
      return null;
    }

    return new Enemy(this.scene, spec, key, placement, {
      groundSources: this.groundSources,
      fallY: this.level.def.fallY,
    });
  }

  spawnAll() {
    this.group.clear(true, true);
    this.boss = null;
    this.level.enemySpecs.forEach((spec) => {
      const enemy = this.spawn(spec, spec.type, spec.key);
      if (enemy) {
        this.group.add(enemy);
        enemy.finalizeSpawn();
      }
    });
    if (this.level.bossSpec && !this.bossDefeated) {
      const spec = { ...this.level.bossSpec, type: 'boss' };
      this.boss = this.spawn(spec, 'boss', `${this.level.def.id}-boss`);
      if (this.boss) {
        this.group.add(this.boss);
        this.boss.finalizeSpawn();
      }
    }
    this.defeatedCount = 0;
  }

  update(now, delta, player) {
    this.group.children.iterate((enemy) => {
      if (enemy && enemy.update) enemy.update(now, delta, player);
    });
  }

  // Returns 'stomp', 'stunned' or 'damage'. The scene decides what to do next.
  handleContact(player, enemy, now) {
    if (!enemy || enemy.dead || enemy.isContactSafe(now)) return 'none';
    const fallingOnto = player.body.velocity.y > 110 && player.body.bottom <= enemy.body.top + 18;
    if (fallingOnto) {
      const result = enemy.takeHit(now);
      if (result.defeated) {
        this.defeatedCount += 1;
        if (enemy === this.boss) {
          this.bossDefeated = true;
          this.boss = null;
          this.callbacks.onBossDefeated?.();
        }
        this.callbacks.onDefeated?.(enemy);
      } else if (result.hit) {
        this.callbacks.onStunned?.(enemy);
      }
      return result.hit ? 'stomp' : 'stunned';
    }
    if (enemy.isStunned(now)) return 'none';
    return 'damage';
  }

  reset() {
    this.group.clear(true, true);
    this.spawnAll();
  }

  destroy() {
    this.group.clear(true, true);
    this.group.destroy();
  }
}
