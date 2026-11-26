import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, LEVEL_IDS, coinCount } from '../src/level/levels.js';
import {
  createSave,
  loadSave,
  saveProgress,
  clearSave,
  isLevelUnlocked,
  SAVE_VERSION,
} from '../src/core/save.js';
import {
  completeLevel,
  applyDeath,
  recordEnemyDefeat,
  recordSecret,
  recordCheckpoint,
} from '../src/core/progression.js';
import { buyHat, buyPower, equipHat, usePower } from '../src/core/shop.js';
import { computeRewards, deathCoinLoss } from '../src/core/rules.js';

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
    clear: () => values.clear(),
  };
}

test.beforeEach(() => {
  globalThis.localStorage = memoryStorage();
  clearSave();
});

test('all five levels have valid, distinct rectangular maps and goals', () => {
  assert.equal(LEVELS.length, 5);
  const names = new Set();
  const signatures = new Set();
  LEVELS.forEach((level) => {
    assert.ok(level.name);
    names.add(level.name);
    const width = level.map[0].length;
    assert.equal(level.cols, width);
    level.map.forEach((row) => assert.equal(row.length, width));
    assert.ok(level.spawn || level.map.join('').includes('s'), `${level.id} needs a spawn`);
    assert.ok(level.goal || level.map.join('').includes('g'), `${level.id} needs a goal`);
    assert.ok(coinCount(level) > 0, `${level.id} needs coins`);
    signatures.add(level.map.join('|'));
  });
  assert.equal(names.size, 5);
  assert.equal(signatures.size, 5);
});

test('difficulty grows across levels', () => {
  const scores = LEVELS.map((level) =>
    level.enemies.length * 2 + level.enemies.filter((e) => ['chaser', 'heavy'].includes(e.type)).length * 3 +
    level.moving.length + level.falling.length + level.rocks.length + (level.checkpoints || []).length,
  );
  for (let i = 1; i < scores.length; i += 1) {
    assert.ok(scores[i] > scores[i - 1], `level ${i + 1} should be harder than level ${i}`);
  }
});

test('save starts with safe defaults and validates hostile values', () => {
  const save = saveProgress({
    wallet: -500,
    unlocked: 99,
    inventory: { shield: -4, fake: 999 },
    equippedHat: 'not-a-hat',
    ownedHats: ['fake-hat'],
  });
  assert.equal(save.version, SAVE_VERSION);
  assert.equal(save.wallet, 0);
  assert.equal(save.unlocked, LEVELS.length);
  assert.equal(save.inventory.shield, 0);
  assert.equal(save.inventory.fake, undefined);
  assert.deepEqual(save.ownedHats, ['cap']);
  assert.equal(save.equippedHat, 'cap');
});

test('level completion is rewarded once and unlocks the next level', () => {
  const reward = computeRewards({
    coins: 2, totalCoins: 9, secrets: 0, enemies: 0,
    elapsedMs: 30000, heartsLeft: 3, tookDamage: false,
  });
  const first = completeLevel({
    levelId: LEVEL_IDS[0], coins: 2, totalCoins: 9, elapsedMs: 30000,
    secrets: 0, enemies: 0, heartsLeft: 3, tookDamage: false, reward,
  });
  assert.equal(first.granted, true);
  assert.equal(first.unlockedNext, true);
  assert.equal(first.save.wallet, reward.coins);
  assert.equal(isLevelUnlocked(first.save, LEVEL_IDS[1]), true);

  const second = completeLevel({
    levelId: LEVEL_IDS[0], coins: 9, totalCoins: 9, elapsedMs: 20000,
    secrets: 1, enemies: 3, heartsLeft: 3, tookDamage: true, reward,
  });
  assert.equal(second.granted, false);
  assert.equal(second.save.wallet, reward.coins);
  assert.equal(second.save.records[LEVEL_IDS[0]].clears, 2);
  assert.equal(second.save.records[LEVEL_IDS[0]].bestTimeMs, 20000);
});

test('final level cannot unlock a sixth level', () => {
  const save = saveProgress({ unlocked: 5 });
  const result = completeLevel({
    levelId: LEVEL_IDS[4], coins: 1, totalCoins: 5, elapsedMs: 60000,
    secrets: 0, enemies: 0, heartsLeft: 2, tookDamage: true,
    reward: { coins: 10, score: 100 },
  });
  assert.equal(result.save.unlocked, 5);
  assert.equal(result.save.records[LEVEL_IDS[4]].completed, true);
  assert.ok(save);
});

test('shop validates funds, ownership and equipping server-side', () => {
  saveProgress({ wallet: 10 });
  const poor = buyPower('shield');
  assert.equal(poor.ok, false);
  assert.equal(poor.reason, 'funds');
  assert.equal(loadSave().wallet, 10);
  assert.equal(loadSave().inventory.shield, 0);

  saveProgress({ wallet: 100 });
  const bought = buyPower('shield');
  assert.equal(bought.ok, true);
  assert.equal(loadSave().wallet, 80);
  assert.equal(loadSave().inventory.shield, 1);

  const used = usePower('shield');
  assert.equal(used.ok, true);
  assert.equal(loadSave().inventory.shield, 0);
  assert.equal(usePower('shield').ok, false);

  const hatLocked = equipHat('crown');
  assert.equal(hatLocked.ok, false);
  saveProgress({ wallet: 200 });
  const hatBought = buyHat('crown');
  assert.equal(hatBought.ok, true);
  assert.equal(buyHat('crown').reason, 'owned');
  assert.equal(equipHat('crown').ok, true);
  assert.equal(loadSave().equippedHat, 'crown');
  assert.equal(equipHat(null).ok, true);
  assert.equal(loadSave().equippedHat, null);
});

test('death penalty is capped, fair, and only applies to run coins', () => {
  assert.equal(deathCoinLoss(0), 0);
  assert.equal(deathCoinLoss(5), 0);
  assert.equal(deathCoinLoss(100), 8);
  saveProgress({ wallet: 50 });
  const result = applyDeath(LEVEL_IDS[0], 100);
  assert.equal(result.lost, 8);
  assert.equal(result.save.wallet, 42);
  assert.equal(result.save.stats.deaths, 1);
});

test('enemy, secret and checkpoint rewards cannot be duplicated', () => {
  const first = recordEnemyDefeat(LEVEL_IDS[0], 'enemy-0');
  const second = recordEnemyDefeat(LEVEL_IDS[0], 'enemy-0');
  assert.equal(first.rewarded, true);
  assert.equal(second.rewarded, false);
  assert.equal(loadSave().wallet, 1);

  const secret = recordSecret(LEVEL_IDS[0], 'hill-ledge', 3);
  assert.equal(secret.rewarded, true);
  assert.equal(recordSecret(LEVEL_IDS[0], 'hill-ledge', 3).rewarded, false);
  assert.equal(loadSave().wallet, 4);

  assert.ok(recordCheckpoint(LEVEL_IDS[0], 0));
  assert.equal(recordCheckpoint(LEVEL_IDS[0], 0), false);
  assert.equal(loadSave().records[LEVEL_IDS[0]].checkpoint, 0);
});

test('legacy v2 saves migrate without wiping progress', () => {
  globalThis.localStorage.setItem('mini-mario:save:v1', JSON.stringify({
    version: 2,
    currentLevel: 'level-1',
    coins: [0, 1, 2],
    checkpoint: { x: 123, y: 456 },
    bestCoins: 3,
    completed: true,
    deaths: 4,
  }));
  const save = loadSave();
  assert.equal(save.version, SAVE_VERSION);
  assert.equal(save.records['level-1'].coins.length, 3);
  assert.equal(save.records['level-1'].completed, true);
  assert.equal(save.unlocked, 2);
  assert.equal(save.stats.deaths, 4);
});

test('corrupted saves fall back to defaults instead of breaking the game', () => {
  globalThis.localStorage.setItem('mini-mario:save:v3', '{not-json');
  assert.equal(loadSave(), null);
  globalThis.localStorage.setItem('mini-mario:save:v3', JSON.stringify({ version: 99, wallet: 5000 }));
  assert.equal(loadSave(), null);
});

test('reward calculation is deterministic and bounded', () => {
  const a = computeRewards({
    coins: 9, totalCoins: 9, secrets: 1, enemies: 2,
    elapsedMs: 90000, heartsLeft: 3, tookDamage: false,
  });
  const b = computeRewards({
    coins: 9, totalCoins: 9, secrets: 1, enemies: 2,
    elapsedMs: 90000, heartsLeft: 3, tookDamage: false,
  });
  assert.deepEqual(a, b);
  assert.ok(a.coins > 0);
  assert.ok(a.score > 0);
  assert.equal(a.allCoins, true);
});

test('reward calculation never emits NaN for malformed inputs', () => {
  const reward = computeRewards({
    coins: undefined,
    totalCoins: null,
    secrets: 'oops',
    enemies: NaN,
    elapsedMs: undefined,
    heartsLeft: undefined,
    tookDamage: false,
  });
  assert.equal(reward.coins, 134);
  assert.equal(reward.score, 1690);
  assert.deepEqual(reward.breakdown, { clear: 0, allCoins: 0, secrets: 0, flawless: 15, time: 119 });
});

test('save defaults are a fresh object every time', () => {
  const a = createSave();
  const b = createSave();
  a.records['level-1'].coins.push(1);
  assert.equal(b.records['level-1'].coins.length, 0);
});
