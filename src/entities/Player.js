import Phaser from 'phaser';
import { animation } from '../core/animation.js';

const WALK_SPEED = 190;
const RUN_SPEED = 265;
const GROUND_ACCEL = 1500;
const AIR_ACCEL = 900;
const GROUND_DECEL = 2100;
const AIR_DECEL = 500;
const JUMP_SPEED = 500;
const MIN_JUMP_SPEED = 235;
const COYOTE_MS = 110;
const JUMP_BUFFER_MS = 130;
const RUN_DELAY_MS = 180;
const LAND_LOCK_MS = 120;
const COIN_LOCK_MS = 340;

function approach(current, target, amount) {
  if (current < target) return Math.min(current + amount, target);
  if (current > target) return Math.max(current - amount, target);
  return target;
}

const ANIMS = [
  { key: 'idle', frames: ['idle-0', 'idle-1'], frameRate: 4, loop: true },
  { key: 'walk', frames: ['walk-0', 'walk-1', 'walk-2', 'walk-3'], frameRate: 10, loop: true },
  { key: 'run', frames: ['run-0', 'run-1', 'run-2', 'run-3'], frameRate: 14, loop: true },
  { key: 'jump', frames: ['jump'], frameRate: 1, loop: false },
  { key: 'fall', frames: ['fall'], frameRate: 1, loop: false },
  { key: 'land', frames: ['land'], frameRate: 1, loop: false },
  { key: 'coin', frames: ['coin-0', 'coin-1'], frameRate: 8, loop: false },
];

export function registerHeroAnimations(scene) {
  const ids = ANIMS.map((config) => `hero-${config.key}`);
  ids.forEach((id) => {
    if (scene.anims.exists(id)) scene.anims.remove(id);
  });

  ANIMS.forEach((config) => {
    scene.anims.create({
      key: `hero-${config.key}`,
      frames: config.frames.map((frame) => ({ key: 'hero-sheet', frame })),
      frameRate: animation.frameRate(config.frameRate),
      repeat: config.loop ? -1 : 0,
    });
  });
}

export class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'hero-sheet', 'idle-0');

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setSize(18, 28);
    this.setOffset(3, 2);
    this.setCollideWorldBounds(true);
    this.setDepth(5);

    this.state = 'idle';
    this.facing = 1;
    this.moveDirection = 0;
    this.runStartedAt = 0;
    this.lastGroundedAt = 0;
    this.jumpPressedAt = -Infinity;
    this.jumpConsumed = false;
    this.wasOnGround = true;
    this.landUntil = 0;
    this.coinUntil = 0;
    this.speedMultiplier = 1;
    this.onIce = false;
    this.doubleJumpEnabled = false;
    this.airJumpConsumed = false;
    this.onExtraJump = null;
  }

  update(controls, delta) {
    const now = this.scene.time.now;
    const dt = Math.min(delta, 40);
    const onGround = this.body.blocked.down || this.body.touching.down;

    if (onGround) {
      if (!this.wasOnGround) this.handleLanding(now);
      this.lastGroundedAt = now;
      this.jumpConsumed = false;
      this.airJumpConsumed = false;
    }

    const direction = Number(controls.right.isDown) - Number(controls.left.isDown);
    if (direction !== 0) {
      if (direction !== this.moveDirection) this.runStartedAt = now;
      this.moveDirection = direction;
      this.facing = direction;
      this.setFlipX(direction < 0);
    } else {
      this.moveDirection = 0;
      this.runStartedAt = 0;
    }

    const running = direction !== 0 && onGround && now - this.runStartedAt >= RUN_DELAY_MS;
    const multiplier = this.speedMultiplier || 1;
    const topSpeed = direction === 0 ? 0 : (running ? RUN_SPEED : WALK_SPEED) * multiplier;
    const iceFactor = this.onIce && onGround ? 0.28 : 1;
    const rate = direction === 0
      ? onGround ? GROUND_DECEL * iceFactor : AIR_DECEL
      : onGround ? GROUND_ACCEL * iceFactor : AIR_ACCEL;
    this.setVelocityX(approach(this.body.velocity.x, direction * topSpeed, rate * dt));

    if (Phaser.Input.Keyboard.JustDown(controls.jump)) this.jumpPressedAt = now;

    const jumpBuffered = now - this.jumpPressedAt <= JUMP_BUFFER_MS;
    if (jumpBuffered && !this.jumpConsumed && now - this.lastGroundedAt <= COYOTE_MS) {
      this.setVelocityY(-JUMP_SPEED);
      this.jumpConsumed = true;
      this.jumpPressedAt = -Infinity;
      this.lastGroundedAt = -Infinity;
    } else if (
      jumpBuffered && this.doubleJumpEnabled && !this.airJumpConsumed && !onGround &&
      now - this.lastGroundedAt > COYOTE_MS
    ) {
      this.setVelocityY(-JUMP_SPEED * 0.9);
      this.airJumpConsumed = true;
      this.jumpPressedAt = -Infinity;
      if (this.onExtraJump) this.onExtraJump();
    }

    if (!controls.jump.isDown && this.body.velocity.y < -MIN_JUMP_SPEED) {
      this.setVelocityY(-MIN_JUMP_SPEED);
    }

    this.updateAnimation(now, direction, onGround, running);
    this.wasOnGround = onGround;
  }

  updateAnimation(now, direction, onGround, running) {
    if (now < this.coinUntil) {
      this.playAnim('coin', false);
      return;
    }
    if (now < this.landUntil) {
      this.playAnim('land', false);
      return;
    }

    let state = 'idle';
    if (!onGround) state = this.body.velocity.y < -20 ? 'jump' : 'fall';
    else if (direction !== 0) state = running ? 'run' : 'walk';

    this.playAnim(state, state === 'idle' || state === 'walk' || state === 'run');
  }

  playAnim(state, loop) {
    if (!animation.enabled) {
      if (this.anims.isPlaying) this.anims.stop();
      if (this.frame.name !== 'idle-0') this.setFrame('idle-0');
      this.state = 'idle';
      return;
    }

    const id = `hero-${state}`;
    if (this.anims.currentAnim && this.anims.currentAnim.key === id) return;
    this.anims.play(id, loop);
    this.state = state;
  }

  handleLanding(now) {
    this.landUntil = now + LAND_LOCK_MS;
    this.playAnim('land', false);
    this.createLandingDust();
  }

  reactToCoin() {
    this.coinUntil = this.scene.time.now + COIN_LOCK_MS;
    this.playAnim('coin', false);
  }

  createLandingDust() {
    if (!animation.shouldAnimate('effect')) return;

    const dust = this.scene.add.container(this.x, this.body.bottom, [
      this.scene.add.rectangle(-7, 0, 4, 3, 0xd9e8f2, 0.9),
      this.scene.add.rectangle(7, 0, 4, 3, 0xcfe4f5, 0.9),
    ]).setDepth(4);

    animation.addTween(
      this.scene,
      {
        targets: dust,
        y: dust.y - 7,
        alpha: 0,
        duration: 220,
        ease: 'Quad.easeOut',
        onComplete: () => dust.destroy(),
      },
      'effect',
      () => dust.destroy(),
    );
  }
}
