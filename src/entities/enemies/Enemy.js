import Phaser from 'phaser';
import { animation } from '../../core/animation.js';
import { TILE_SIZE } from '../../level/levels.js';
import {
  ENEMY_STATES,
  edgeProbeRect,
  hasGroundAhead,
  patrolDirection,
  shouldRecover,
} from './navigation.js';
import { enemyBodySpec } from './spawn.js';

const SPEEDS = { walker: 56, jumper: 52, chaser: 96, flyer: 84, heavy: 38, boss: 66 };
const TURN_MS = 120;
const TURN_COOLDOWN_MS = 190;
const GROUND_PROBE_MS = 90;

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, spec, key, placement = null, options = {}) {
    const isFlyer = spec.type === 'flyer';
    const bodySpec = (placement && placement.body) || enemyBodySpec(spec.type);
    const x = placement && Number.isFinite(placement.x)
      ? placement.x
      : spec.col * TILE_SIZE + TILE_SIZE / 2;
    const y = placement && Number.isFinite(placement.y)
      ? placement.y
      : (spec.row + 1) * TILE_SIZE + 10;
    super(scene, x, y, `enemy-${spec.type}-0`);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.spec = spec;
    this.enemyKey = key;
    this.type = spec.type;
    this.textureSize = bodySpec.textureSize;
    this.bodySpec = bodySpec;
    this.spawnPlacement = placement ? { ...placement } : null;
    this.homeX = x;
    this.homeY = y;
    this.homeFeetY = placement && Number.isFinite(placement.feetY)
      ? placement.feetY
      : y + (bodySpec.textureSize / 2 - bodySpec.offsetY);
    this.minX = placement && Number.isFinite(placement.minX)
      ? placement.minX
      : (spec.minCol ?? spec.col - 2) * TILE_SIZE + TILE_SIZE / 2;
    this.maxX = placement && Number.isFinite(placement.maxX)
      ? placement.maxX
      : (spec.maxCol ?? spec.col + 2) * TILE_SIZE + TILE_SIZE / 2;
    this.direction = spec.direction || 1;
    this.speed = SPEEDS[spec.type] || 60;
    this.hp = spec.type === 'boss' ? (spec.hp || 5) : spec.type === 'heavy' ? 2 : 1;
    this.maxHp = this.hp;
    this.dead = false;
    this.stunnedUntil = 0;
    this.invulnerableUntil = 0;
    this.contactSafeUntil = 0;
    this.nextJumpAt = 0;
    this.nextActionAt = 0;
    this.phase = (spec.col % 5) * 0.6;
    this.groundSources = options.groundSources || [];
    this.fallY = Number.isFinite(options.fallY) ? options.fallY : Infinity;

    // WALK / TURN / FALL_RECOVERY / STUNNED. Flyers use WALK for their simple
    // hover patrol; there is no separate airborne state to manage for them.
    this.state = isFlyer ? ENEMY_STATES.WALK : ENEMY_STATES.WALK;
    this.stateUntil = 0;
    this.turnCooldownUntil = 0;
    this.nextGroundProbeAt = 0;
    this.groundAhead = true;
    this.intendedJumpUntil = 0;
    this.airborneSince = 0;
    this.stuckSince = 0;
    this.platformVelocityX = 0;
    this.lastPlatformTouchAt = -Infinity;

    this.setDepth(6);
    this.setSize(bodySpec.width, bodySpec.height);
    this.setOffset(bodySpec.offsetX, bodySpec.offsetY);
    if (placement) this.body.reset(x, y);
    if (isFlyer) this.body.setAllowGravity(false);
    if (spec.type === 'boss') this.setScale(1.2);
    this.setFlipX(this.direction < 0);
  }

  get isFlying() {
    return this.type === 'flyer';
  }

  // Physics groups reset some body flags when a child is added, so finalise
  // those settings after EnemyManager has added the sprite to the group.
  finalizeSpawn() {
    if (!this.body) return;
    if (this.spawnPlacement && Number.isFinite(this.spawnPlacement.x) && Number.isFinite(this.spawnPlacement.y)) {
      this.body.reset(this.spawnPlacement.x, this.spawnPlacement.y);
    }
    if (this.isFlying) this.body.setAllowGravity(false);
    if (this.type === 'boss') this.setScale(1.2);
    this.setVelocity(0, 0);
  }

  takeHit(now) {
    if (this.dead || now < this.invulnerableUntil) return { hit: false, defeated: false };
    this.hp -= 1;
    this.invulnerableUntil = now + (this.type === 'boss' ? 850 : 500);
    if (this.type === 'heavy' && this.hp > 0) {
      this.stunnedUntil = now + 700;
      this.state = ENEMY_STATES.STUNNED;
      this.stateUntil = this.stunnedUntil;
    }
    if (this.hp > 0) {
      this.setTint(0xffffff);
      if (animation.shouldAnimate('effect')) this.scene.tweens.add({ targets: this, alpha: 0.4, duration: 90, yoyo: true, repeat: 2 });
      return { hit: true, defeated: false };
    }
    this.dead = true;
    this.state = ENEMY_STATES.STUNNED;
    this.body.enable = false;
    this.setVelocity(0, 0);
    if (animation.shouldAnimate('effect')) {
      this.scene.tweens.add({
        targets: this,
        scaleX: 1.35,
        scaleY: 0.35,
        alpha: 0,
        duration: 240,
        onComplete: () => this.destroy(),
      });
    } else {
      this.destroy();
    }
    return { hit: true, defeated: true };
  }

  isStunned(now) {
    return now < this.stunnedUntil;
  }

  isContactSafe(now) {
    return now < this.contactSafeUntil;
  }

  // Called by the moving-platform collider instead of overwriting movement.
  setCarriedBy(platform, now) {
    if (!platform || !platform.body) return;
    this.platformVelocityX = platform.body.velocity ? platform.body.velocity.x : 0;
    this.lastPlatformTouchAt = now;
  }

  collectSupportBodies(probe) {
    if (!this.groundSources.length) return null;
    const supports = [];
    const probeRight = probe.x + probe.width;
    const probeBottom = probe.y + probe.height;
    // The probe runs at ~10 Hz, so a direct bounds check over the small set of
    // support groups is cheaper than allocating a temporary physics body.
    this.groundSources.forEach((group) => {
      if (!group || !group.children) return;
      group.children.iterate((child) => {
        const body = child && child.body;
        if (!body || body.enable === false || child.active === false) return;
        if (body.right <= probe.x || body.left >= probeRight) return;
        if (body.bottom <= probe.y || body.top >= probeBottom) return;
        supports.push({ left: body.left, right: body.right, top: body.top, bottom: body.bottom });
      });
    });
    return supports;
  }

  probeGroundAhead(now) {
    const probe = edgeProbeRect({
      x: this.x,
      feetY: this.body ? this.body.bottom : this.y + (this.textureSize / 2 - this.bodySpec.offsetY),
      direction: this.direction,
      bodyWidth: this.bodySpec.width,
      speed: this.speed,
    });
    const supports = this.collectSupportBodies(probe);
    // With no explicit support groups (e.g. a unit test stub) keep moving.
    this.groundAhead = supports === null ? true : hasGroundAhead(probe, supports);
    this.nextGroundProbeAt = now + GROUND_PROBE_MS;
    return this.groundAhead;
  }

  beginTurn(now, nextDirection = -this.direction) {
    if (now < this.turnCooldownUntil) return;
    this.direction = nextDirection >= 0 ? 1 : -1;
    this.state = ENEMY_STATES.TURN;
    this.stateUntil = now + TURN_MS;
    this.turnCooldownUntil = now + TURN_COOLDOWN_MS;
    this.setVelocityX(0);
    this.nextGroundProbeAt = now + GROUND_PROBE_MS;
  }

  recover(now) {
    const point = this.spawnPlacement;
    if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) {
      this.body.reset(point.x, point.y);
      this.setVelocity(0, 0);
    } else {
      this.body.reset(this.homeX, this.homeY);
      this.setVelocity(0, 0);
    }
    this.state = ENEMY_STATES.WALK;
    this.stateUntil = 0;
    this.intendedJumpUntil = 0;
    this.airborneSince = 0;
    this.stuckSince = 0;
    this.platformVelocityX = 0;
    this.groundAhead = true;
    this.contactSafeUntil = now + 400;
    this.turnCooldownUntil = now + TURN_COOLDOWN_MS;
    this.nextGroundProbeAt = now + GROUND_PROBE_MS;
  }

  updateFlyer(now) {
    if (this.x <= this.minX && this.direction < 0) this.direction = 1;
    if (this.x >= this.maxX && this.direction > 0) this.direction = -1;
    const targetY = this.homeY + Math.sin(now / 620 + this.phase) * 26;
    this.setVelocity(this.direction * this.speed, Phaser.Math.Clamp((targetY - this.y) * 3, -120, 120));
  }

  desiredDirection(player) {
    let direction = this.direction;
    if (this.type === 'chaser' && player && player.body && player.body.enable) {
      const dx = player.x - this.x;
      const dy = Math.abs(player.y - this.y);
      if (Math.abs(dx) < 285 && dy < 130) direction = Math.sign(dx) || direction;
    }
    if (this.type === 'boss' && player && player.body && player.body.enable) {
      const dx = player.x - this.x;
      direction = Math.abs(dx) > 40 ? Math.sign(dx) : 0;
    }
    return patrolDirection(this.x, this.minX, this.maxX, direction || this.direction);
  }

  updateGroundEnemy(now, player) {
    const onGround = this.body.blocked.down || this.body.touching.down;
    const carrying = now - this.lastPlatformTouchAt < 90;
    if (!carrying) this.platformVelocityX = 0;

    if (onGround) {
      this.airborneSince = 0;
      if (this.state === ENEMY_STATES.FALL_RECOVERY || this.state === ENEMY_STATES.AIR) {
        this.state = ENEMY_STATES.WALK;
      }

      if (now >= this.nextGroundProbeAt) this.probeGroundAhead(now);
      const blockedWall = (this.body.blocked.left && this.direction < 0) || (this.body.blocked.right && this.direction > 0);
      if (blockedWall || !this.groundAhead) {
        this.beginTurn(now, blockedWall ? -this.direction : -this.direction);
      }

      if (this.state === ENEMY_STATES.TURN && now < this.stateUntil) {
        this.setVelocityX(this.platformVelocityX);
      } else {
        if (this.state === ENEMY_STATES.TURN) this.state = ENEMY_STATES.WALK;
        const desired = this.desiredDirection(player);
        if (desired !== this.direction && now >= this.turnCooldownUntil) this.beginTurn(now, desired);
        else this.setVelocityX(this.direction * this.speed + this.platformVelocityX);
      }

      if (this.type === 'jumper' && this.state === ENEMY_STATES.WALK && now >= this.nextJumpAt) {
        this.nextJumpAt = now + 1700 + (this.spec.col % 3) * 250;
        this.intendedJumpUntil = now + 900;
        this.setVelocityY(-410);
      }
      if (this.type === 'boss' && this.state === ENEMY_STATES.WALK && now >= this.nextActionAt) {
        this.nextActionAt = now + 1500;
        this.intendedJumpUntil = now + 750;
        this.setVelocityY(-330);
      }

      const stalled = Math.abs(this.body.velocity.x) < 2 && this.state === ENEMY_STATES.WALK;
      this.stuckSince = stalled ? (this.stuckSince || now) : 0;
      if (this.stuckSince && now - this.stuckSince > 900) this.recover(now);
    } else {
      this.state = now < this.intendedJumpUntil ? ENEMY_STATES.AIR : ENEMY_STATES.FALL_RECOVERY;
      if (!this.airborneSince) this.airborneSince = now;
      this.setVelocityX(this.direction * this.speed * 0.6 + this.platformVelocityX);
      if (shouldRecover({
        y: this.y,
        homeY: this.homeY,
        fallY: this.fallY,
        airborneMs: now - this.airborneSince,
      })) this.recover(now);
    }
  }

  updateAnimation(now) {
    if (animation.enabled && this.texture && this.texture.key.startsWith('enemy-')) {
      const frame = Math.floor(now / (this.type === 'flyer' ? 110 : 260)) % 2;
      const key = `enemy-${this.type}-${frame}`;
      if (this.texture.key !== key) this.setTexture(key);
    }
    this.setFlipX(this.direction < 0);
    if (this.isStunned(now)) this.setAlpha(0.65);
    else if (this.alpha < 1) this.setAlpha(1);
  }

  update(now, _delta, player) {
    if (this.dead || !this.body || !this.body.enable) return;
    if (this.isStunned(now)) {
      this.state = ENEMY_STATES.STUNNED;
      this.setVelocityX(0);
      this.updateAnimation(now);
      return;
    }
    if (this.isFlying) this.updateFlyer(now);
    else this.updateGroundEnemy(now, player);
    this.updateAnimation(now);
  }
}
