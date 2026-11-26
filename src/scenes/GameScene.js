import Phaser from 'phaser';
import { createSpriteTextures } from '../ui/sprites.js';
import { Player, registerHeroAnimations } from '../entities/Player.js';
import { CosmeticHat } from '../entities/CosmeticHat.js';
import { EnemyManager } from '../entities/enemies/EnemyManager.js';
import { addClouds } from '../ui/Backdrop.js';
import { coinBurst } from '../ui/effects.js';
import { loadSettings } from '../core/settings.js';
import { addWallet, clearSave, loadSave, saveProgress } from '../core/save.js';
import {
  applyDeath,
  completeLevel,
  markRunStart,
  recordCheckpoint,
  recordCoins,
  recordEnemyDefeat,
  recordSecret,
} from '../core/progression.js';
import { audioBridge } from '../core/audio.js';
import { animation } from '../core/animation.js';
import { vibrate } from '../core/device.js';
import { HealthSystem } from '../core/health.js';
import { createGameControls } from '../core/controls.js';
import { PowerupManager } from '../core/powerups.js';
import { DAMAGE_INVULNERABILITY_MS, MAX_HEARTS, REWARDS, computeRewards, DEATH_PENALTY } from '../core/rules.js';
import { transitionTo } from '../ui/transitions.js';
import { GameHud } from '../ui/Hud.js';
import { FpsMonitor } from '../ui/FpsMonitor.js';
import { TouchControls } from '../ui/touchControls.js';
import { createGameOverOverlay, createLevelCompleteOverlay, createPauseOverlay } from '../ui/overlays.js';
import { Level } from '../level/Level.js';
import { getLevel, LEVELS, levelIndex } from '../level/levels.js';

const WIDTH = 960;
const HEIGHT = 540;
const POWER_CODES = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX'];

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  init(data = {}) {
    this.sceneData = data || {};
  }

  create() {
    this.physics.resume();
    if (!this.textures.exists('hero-sheet')) createSpriteTextures(this);
    registerHeroAnimations(this);

    this.settings = loadSettings();
    audioBridge.apply(this.settings);
    animation.apply(this.settings);

    if (this.sceneData.newGame) clearSave();
    let save = loadSave() || saveProgress({});
    this.levelDef = this.resolveLevel(save, this.sceneData);
    markRunStart(this.levelDef.id);
    save = loadSave();

    this.record = save.records[this.levelDef.id];
    this.isComplete = false;
    this.isGameOver = false;
    this.isPaused = false;
    this.transitioning = false;
    this.overlay = null;
    this.elapsedMs = 0;
    this.runCoins = 0;
    this.runEnemies = 0;
    this.runSecrets = 0;
    this.tookDamage = false;
    this.iceTouchAt = -Infinity;

    this.physics.world.setBounds(0, 0, this.levelDef.width, this.levelDef.fallY + 80);
    this.level = new Level(this, this.levelDef, { record: this.record });
    this.level.create();

    this.createClouds();
    this.createPlayer();
    this.createCollisions();
    this.createHud();
    this.createControls();
    this.createFpsMonitor();
    this.createHealth();
    this.createPowers();
    this.createCamera();

    this.enemies = new EnemyManager(this, this.level, {
      onDefeated: (enemy) => this.onEnemyDefeated(enemy),
      onBossDefeated: () => {
        this.level.removeGate();
        this.showToast('THE GATE IS OPEN!', this.level.goalPoint.x - 80, this.level.goalPoint.y - 90);
      },
    });
    this.enemies.create();
    this.createEnemyCollisions();
    if (this.level.gateRemoved && this.level.bossSpec && !this.enemies.bossDefeated) {
      // Legacy saves may have reached the boss area without a gate; keep it fair.
      this.level.gateRemoved = false;
    }

    this.hat = new CosmeticHat(this, this.player, save.equippedHat);
    this.hud.setLevel(this.levelDef.name, this.levelDef.number);
    this.hud.setCoins(this.level.collectedCount, this.countCoins());
    this.hud.refreshPowers(save, this.powers, this.time.now);
    this.showToast(this.levelDef.intro, this.player.x + 60, this.player.y - 90, 2600);
  }

  resolveLevel(save, data) {
    let level = null;
    if (data.levelId) level = getLevel(data.levelId);
    if (!level && data.continue && save) level = getLevel(Math.min(LEVELS.length, save.unlocked));
    if (!level && save && save.currentLevel && !data.newGame) level = getLevel(save.currentLevel);
    return level || LEVELS[0];
  }

  countCoins() {
    return this.levelDef.map.join('').split('c').length - 1;
  }

  createClouds() {
    const clouds = addClouds(this, 0.6);
    clouds.forEach((cloud) => cloud.setScrollFactor(0.15));
  }

  createPlayer() {
    const point = this.level.currentCheckpoint || this.level.spawn;
    this.player = new Player(this, point.x, point.y);
    this.player.setCollideWorldBounds(true);
    this.player.setDepth(5);
  }

  createCollisions() {
    const p = this.physics;
    p.add.collider(this.player, this.level.solids);
    p.add.collider(this.player, this.level.platforms);
    p.add.collider(this.player, this.level.movingPlatforms, (player, platform) => {
      if (player.body.touching.down && platform.body) player.x += platform.body.velocity.x * (this.game.loop.delta || 16) / 1000;
    });
    p.add.collider(this.player, this.level.fallingPlatforms, (player, platform) => {
      if (player.body.touching.down) this.level.triggerFallingPlatform(platform, this.time.now);
    });
    p.add.collider(this.player, this.level.breakables, (player, block) => {
      if (player.body.touching.up && this.level.breakBlock(block)) {
        addWallet(1, 'break');
        coinBurst(this, block.x, block.y);
      }
    });
    p.add.collider(this.player, this.level.bouncePads, (player, pad) => {
      const now = this.time.now;
      if (!player.body.touching.down || now - (pad.lastBounceAt || -Infinity) < 300) return;
      pad.lastBounceAt = now;
      player.setVelocityY(-560);
      audioBridge.checkpoint();
      coinBurst(this, pad.x, pad.y - 12);
    });
    p.add.overlap(this.player, this.level.coins, (player, coin) => this.collectCoin(player, coin));
    p.add.overlap(this.player, this.level.hazards, (_player, hazard) => this.takeDamage(hazard.hazardId || 'spike', hazard));
    p.add.overlap(this.player, this.level.rocks, (_player, rock) => {
      this.takeDamage('rock', rock);
      rock.destroy();
    });
    p.add.overlap(this.player, this.level.iceZones, () => { this.iceTouchAt = this.time.now; });
    p.add.overlap(this.player, this.level.checkpointZones, (_player, zone) => this.activateCheckpoint(zone.checkpointIndex));
    p.add.overlap(this.player, this.level.goalZone, () => this.reachGoal());
    p.add.overlap(this.player, this.level.secretZones, (_player, zone) => this.discoverSecret(zone.secretId));
    p.add.overlap(this.player, this.level.gateGroup, () => {
      if (this.time.now - (this.gateToastAt || -9999) > 1400) {
        this.gateToastAt = this.time.now;
        this.showToast('DEFEAT THE GUARDIAN!', this.player.x, this.player.y - 60);
      }
    });
  }

  createEnemyCollisions() {
    this.physics.add.overlap(this.player, this.enemies.group, (player, enemy) => {
      const result = this.enemies.handleContact(player, enemy, this.time.now);
      if (result === 'stomp' || result === 'stunned') {
        player.setVelocityY(result === 'stomp' ? -350 : -260);
        audioBridge.toggle();
      } else if (result === 'damage') {
        this.takeDamage(enemy.type || 'enemy', enemy);
      }
    });
  }

  createHud() {
    this.hud = new GameHud(this, {
      maxHearts: MAX_HEARTS,
      coinTotal: this.countCoins(),
      levelName: this.levelDef.name,
      onPause: () => this.togglePause(),
      onPower: (id) => this.activatePower(id),
    });
    this.hud.setHearts(MAX_HEARTS);
  }

  createControls() {
    const bindings = this.settings.bindings;
    this.keys = this.input.keyboard.addKeys({
      left: bindings.left,
      right: bindings.right,
      jump: bindings.jump,
      pause: bindings.pause,
      menu: Phaser.Input.Keyboard.KeyCodes.ESC,
    });
    this.powerKeys = POWER_CODES.map((code) => this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes[code]));

    this.touchControls = new TouchControls(this, this.settings, {
      onPause: () => this.togglePause(),
    });
    this.controls = createGameControls(this.keys, this.touchControls.keys);
  }

  createFpsMonitor() {
    this.fpsMonitor = new FpsMonitor(this, this.settings);
  }

  createHealth() {
    this.health = new HealthSystem({
      max: MAX_HEARTS,
      invulnerabilityMs: DAMAGE_INVULNERABILITY_MS,
      onDamage: (value) => this.hud.setHearts(value),
      onDeath: () => this.showGameOver(),
    });
  }

  createPowers() {
    this.powers = new PowerupManager({
      health: this.health,
      onFeedback: (power, message) => {
        audioBridge.checkpoint();
        this.showToast(message, this.player.x, this.player.y - 70);
        this.hud.refreshPowers(loadSave(), this.powers, this.time.now);
      },
    });
    this.player.onExtraJump = () => coinBurst(this, this.player.x, this.player.y + 10);
    this.shieldAura = this.add.circle(this.player.x, this.player.y, 24)
      .setStrokeStyle(2, 0x5b8def, 0.8).setDepth(7).setVisible(false);
  }

  createCamera() {
    this.cameras.main.setBounds(0, 0, this.levelDef.width, this.levelDef.height);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.setDeadzone(120, 80);
  }

  collectCoin(_player, coin) {
    const id = this.level.collectCoin(coin);
    if (id === null) return;
    audioBridge.unlock();
    audioBridge.coin();
    this.player.reactToCoin();
    coinBurst(this, coin.x, coin.y);
    this.runCoins += 1;
    addWallet(1, 'pickup');
    recordCoins(this.levelDef.id, this.level.collectedIds());
    this.hud.setCoins(this.level.collectedCount, this.countCoins());

    const targetY = coin.y - 22;
    if (animation.shouldAnimate('effect')) {
      animation.addTween(this, {
        targets: coin,
        y: targetY,
        scale: 1.6,
        alpha: 0,
        duration: 260,
        ease: 'Quad.easeOut',
        onComplete: () => coin.destroy(),
      }, 'effect', () => coin.destroy());
    } else {
      coin.destroy();
    }
  }

  activateCheckpoint(index) {
    if (!Number.isInteger(index)) return;
    const point = this.level.activateCheckpoint(index);
    if (!point) return;
    recordCheckpoint(this.levelDef.id, index);
    audioBridge.unlock();
    audioBridge.checkpoint();
    vibrate(this.settings, 22);
    this.showToast(`CHECKPOINT ${index + 1}`, point.x, point.y - 70);
  }

  discoverSecret(secretId) {
    if (!secretId) return;
    const secret = this.levelDef.secrets.find((item) => item.id === secretId);
    const result = recordSecret(this.levelDef.id, secretId, secret ? secret.coins : 5);
    if (!result.rewarded) return;
    this.runSecrets += 1;
    audioBridge.checkpoint();
    coinBurst(this, this.player.x, this.player.y);
    this.showToast(`SECRET FOUND! +${secret ? secret.coins : 5}`, this.player.x, this.player.y - 70);
  }

  onEnemyDefeated(enemy) {
    this.runEnemies += 1;
    // recordEnemyDefeat already credits the wallet and guards duplicates.
    recordEnemyDefeat(this.levelDef.id, enemy.enemyKey);
    audioBridge.toggle();
    coinBurst(this, enemy.x, enemy.y);
  }

  takeDamage(source, origin = null) {
    if (this.isPaused || this.isComplete || this.isGameOver) return;
    const now = this.time.now;

    if (this.powers.isStarActive(now)) return;
    if (this.powers.absorbDamage()) {
      this.health.invulnerableUntil = now + 700;
      this.showToast('SHIELD BLOCKED!', this.player.x, this.player.y - 60);
      audioBridge.toggle();
      return;
    }

    const applied = this.health.damage(1, source, now);
    if (this.isGameOver) return;
    this.tookDamage = true;
    if (applied) this.applyDamageFeedback(origin);
    if (source === 'pit') this.respawnPlayer({ fullHeal: false });
  }

  applyDamageFeedback(origin) {
    audioBridge.unlock();
    audioBridge.hurt();
    vibrate(this.settings, [20, 40, 20]);
    if (origin && origin.x !== undefined) {
      const direction = this.player.x < origin.x ? -1 : 1;
      this.player.setVelocity(direction * 190, -260);
    }
    this.tweens.killTweensOf(this.player);
    if (animation.shouldAnimate('effect')) {
      this.cameras.main.shake(120, 0.005);
      animation.addTween(this, {
        targets: this.player, alpha: 0.35, duration: 85, yoyo: true, repeat: 4,
        onComplete: () => this.player.setAlpha(1),
      }, 'effect', () => this.player.setAlpha(1));
    } else {
      this.player.setAlpha(1);
    }
  }

  respawnPlayer({ fullHeal = true } = {}) {
    const point = this.level.currentCheckpoint || this.level.spawn;
    this.tweens.killTweensOf(this.player);
    this.player.setPosition(point.x, point.y);
    this.player.setVelocity(0, 0);
    this.player.setAlpha(1);
    this.player.body.enable = true;
    this.player.wasOnGround = false;
    this.player.jumpConsumed = false;
    this.player.airJumpConsumed = false;
    this.player.lastGroundedAt = -Infinity;
    this.player.jumpPressedAt = -Infinity;
    if (fullHeal) {
      this.health.reset();
      this.hud.setHearts(this.health.current);
    }
    if (DEATH_PENALTY.resetEnemies) this.enemies.reset();
    this.cameras.main.centerOn(point.x, point.y);
  }

  showGameOver() {
    if (this.isGameOver || this.isComplete) return;
    this.isGameOver = true;
    this.player.setVelocity(0, 0);
    this.player.body.enable = false;
    this.physics.pause();
    this.touchControls.setActive(false);
    audioBridge.unlock();
    audioBridge.back();

    const result = applyDeath(this.levelDef.id, this.runCoins);
    this.deathLoss = result.lost;
    saveProgress({ currentLevel: this.levelDef.id });

    this.overlay = createGameOverOverlay(this, {
      levelName: this.levelDef.name,
      elapsedMs: this.elapsedMs,
      deaths: (loadSave() || result.save).stats.deaths,
      runCoins: this.runCoins,
      enemies: this.runEnemies,
      penaltyText: result.lost > 0 ? `Lost ${result.lost} unbanked coins.` : 'No coins lost.',
    }, {
      onRetry: () => this.retry(),
      onLevels: () => this.goToLevelSelect(),
      onMenu: () => this.goToMenu(),
    });
  }

  retry() {
    if (!this.isGameOver) return;
    this.closeOverlay();
    this.isGameOver = false;
    this.powers.clearTemporary();
    this.physics.resume();
    this.respawnPlayer({ fullHeal: true });
    this.touchControls.setActive(true);
    this.shieldAura.setVisible(false);
    this.player.clearTint();
    this.hud.refreshPowers(loadSave(), this.powers, this.time.now);
    audioBridge.click();
  }

  reachGoal() {
    if (this.isComplete || this.isGameOver || this.isPaused) return;
    if (!this.level.gateRemoved) return;

    this.isComplete = true;
    audioBridge.unlock();
    audioBridge.click();
    this.player.setVelocity(0, 0);
    if (this.player.anims.isPlaying) this.player.anims.stop();
    this.player.setFrame('idle-0');
    this.physics.pause();
    this.touchControls.setActive(false);

    const reward = computeRewards({
      coins: this.level.collectedCount,
      totalCoins: this.countCoins(),
      secrets: this.runSecrets,
      enemies: this.runEnemies,
      elapsedMs: this.elapsedMs,
      heartsLeft: this.health.current,
      tookDamage: this.tookDamage,
    });
    const result = completeLevel({
      levelId: this.levelDef.id,
      coins: this.level.collectedCount,
      totalCoins: this.countCoins(),
      elapsedMs: this.elapsedMs,
      secrets: this.runSecrets,
      enemies: this.runEnemies,
      heartsLeft: this.health.current,
      tookDamage: this.tookDamage,
      reward,
    });
    const save = result.save;
    const record = save.records[this.levelDef.id];
    const nextId = levelIndex(this.levelDef.id) + 1 < LEVELS.length ? LEVELS[levelIndex(this.levelDef.id) + 1].id : null;

    if (animation.shouldAnimate('effect')) this.cameras.main.flash(260, 255, 240, 160);

    this.overlay = createLevelCompleteOverlay(this, {
      levelName: this.levelDef.name,
      coins: this.level.collectedCount,
      total: this.countCoins(),
      elapsedMs: this.elapsedMs,
      secrets: this.runSecrets,
      enemies: this.runEnemies,
      reward,
      rewardGranted: result.granted,
      bestTime: record.bestTimeMs,
      wallet: save.wallet,
      isFinal: !nextId,
    }, {
      onNext: nextId ? () => this.playLevel(nextId) : null,
      onReplay: () => this.playLevel(this.levelDef.id),
      onLevels: () => this.goToLevelSelect(),
      onMenu: () => this.goToMenu(),
    });
  }

  activatePower(id) {
    if (this.isPaused || this.isGameOver || this.isComplete) return;
    const result = this.powers.activate(id, this.time.now);
    if (!result.ok) {
      if (result.reason === 'empty') this.showToast(`NO ${id.toUpperCase()} — BUY IN THE SHOP`, this.player.x, this.player.y - 65);
      return;
    }
    if (id === 'invulnerability') {
      this.health.invulnerableUntil = Math.max(this.health.invulnerableUntil, this.powers.starUntil);
    }
    if (id === 'heart') this.hud.setHearts(this.health.current);
    this.hud.refreshPowers(loadSave(), this.powers, this.time.now);
  }

  playLevel(levelId) {
    if (this.transitioning) return;
    this.physics.resume();
    this.touchControls.setActive(false);
    this.closeOverlay();
    transitionTo(this, 'Game', { levelId });
  }

  closeOverlay() {
    if (!this.overlay) return;
    this.overlay.destroy();
    this.overlay = null;
  }

  togglePause() {
    if (this.isComplete || this.isGameOver) return;
    if (this.isPaused) this.resumeGame();
    else this.pauseGame();
  }

  pauseGame() {
    if (this.isPaused) return;
    this.isPaused = true;
    this.player.setVelocityX(0);
    this.physics.pause();
    this.touchControls.setActive(false);
    audioBridge.unlock();
    audioBridge.toggle();
    this.overlay = createPauseOverlay(this, {
      onResume: () => this.resumeGame(),
      onSettings: () => {
        this.physics.resume();
        transitionTo(this, 'Settings', { returnTo: 'Game', levelId: this.levelDef.id });
      },
      onMenu: () => this.goToMenu(),
    });
  }

  resumeGame() {
    if (!this.isPaused) return;
    this.isPaused = false;
    this.closeOverlay();
    this.physics.resume();
    this.touchControls.setActive(true);
    audioBridge.toggle();
  }

  goToMenu() {
    if (this.transitioning) return;
    this.physics.resume();
    this.touchControls.setActive(false);
    this.closeOverlay();
    transitionTo(this, 'MainMenu');
  }

  goToLevelSelect() {
    if (this.transitioning) return;
    this.physics.resume();
    this.touchControls.setActive(false);
    this.closeOverlay();
    transitionTo(this, 'LevelSelect');
  }

  showToast(message, x, y, duration = 1100) {
    if (!message) return;
    const label = this.add.text(x, y, message, {
      fontFamily: 'monospace', fontSize: '16px', fontStyle: 'bold',
      color: '#ffe066', stroke: '#1b2340', strokeThickness: 5, align: 'center',
    }).setOrigin(0.5).setDepth(70);

    if (animation.shouldAnimate('effect')) {
      animation.addTween(this, {
        targets: label, y: y - 18, alpha: 0, duration, ease: 'Quad.easeOut', onComplete: () => label.destroy(),
      }, 'effect', () => label.destroy());
    } else {
      this.time.delayedCall(duration, () => label.destroy());
    }
  }

  updatePowerKeys() {
    this.powerKeys.forEach((key, index) => {
      if (Phaser.Input.Keyboard.JustDown(key)) this.activatePower(['shield', 'speed', 'doubleJump', 'heart', 'magnet', 'invulnerability'][index]);
    });
  }

  handleMagnet(now) {
    const radius = this.powers.magnetRadius(now);
    if (!radius) return;
    this.level.coins.children.iterate((coin) => {
      if (!coin || !coin.body || coin.collected) return;
      const distance = Phaser.Math.Distance.Between(coin.x, coin.y, this.player.x, this.player.y);
      if (distance > radius) return;
      if (coin.bobTween) { coin.bobTween.stop(); coin.bobTween = null; }
      const angle = Phaser.Math.Angle.Between(coin.x, coin.y, this.player.x, this.player.y);
      coin.body.setVelocity(Math.cos(angle) * 220, Math.sin(angle) * 220);
    });
  }

  update(_time, delta) {
    if (Phaser.Input.Keyboard.JustDown(this.keys.menu)) {
      if (this.isPaused) this.resumeGame();
      this.goToMenu();
      return;
    }

    if (this.isComplete || this.isGameOver) return;

    if (Phaser.Input.Keyboard.JustDown(this.keys.pause)) {
      this.togglePause();
      return;
    }
    if (this.isPaused) return;

    const now = this.time.now;
    this.elapsedMs += Math.min(delta, 50);
    this.health.update(now);
    this.powers.update(now);
    this.updatePowerKeys();
    this.updateMagnetVisual(now);

    this.player.speedMultiplier = this.powers.speedMultiplier(now);
    this.player.doubleJumpEnabled = this.powers.canDoubleJump(now);
    this.player.onIce = now - this.iceTouchAt < 60;

    this.level.update(now, delta);
    this.enemies.update(now, delta, this.player);
    this.handleMagnet(now);
    this.player.update(this.controls, delta);
    this.hat.update(now);

    this.hud.setTime(this.elapsedMs);
    this.hud.setScore(Math.round(this.elapsedMs / 100) + this.runCoins * REWARDS.scorePerCoin);

    if (this.player.y > this.level.fallY) this.takeDamage('pit');
  }

  updateMagnetVisual(now) {
    if (!this.shieldAura) return;
    const shielded = this.powers.shieldCharges > 0;
    this.shieldAura.setVisible(shielded);
    if (shielded) this.shieldAura.setPosition(this.player.x, this.player.y);
    if (this.powers.isStarActive(now)) this.player.setTint(0xfff3a0);
    else this.player.clearTint();
  }
}
