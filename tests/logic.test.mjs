import test from 'node:test';
import assert from 'node:assert/strict';
import { HealthSystem } from '../src/core/health.js';
import {
  COIN_TOTAL,
  COLS,
  LEVEL_HEIGHT,
  LEVEL_WIDTH,
  MAP,
  ROWS,
  TILE_SIZE,
  findMarker,
  groundSpawn,
} from '../src/level/level1.js';

test('Level 1 tile map is rectangular and complete', () => {
  assert.equal(MAP.length, ROWS);
  assert.equal(LEVEL_WIDTH, COLS * TILE_SIZE);
  assert.equal(LEVEL_HEIGHT, ROWS * TILE_SIZE);
  for (const row of MAP) assert.equal(row.length, COLS);
});

test('Level 1 has the expected markers and coin total', () => {
  assert.equal(COIN_TOTAL, 9);
  assert.ok(findMarker('s'), 'player spawn is missing');
  assert.ok(findMarker('f'), 'checkpoint flag is missing');
  assert.ok(findMarker('g'), 'goal flag is missing');

  const spawn = groundSpawn(findMarker('s'));
  const checkpoint = groundSpawn(findMarker('f'), 'checkpoint');
  assert.equal(spawn.y, 10 * TILE_SIZE - 16);
  assert.equal(checkpoint.y, 10 * TILE_SIZE - 16);
  assert.ok(checkpoint.x > spawn.x);
});

test('HealthSystem applies one damage per invulnerability window', () => {
  const events = [];
  const health = new HealthSystem({
    onDamage: (value) => events.push(`damage:${value}`),
    onDeath: () => events.push('death'),
  });

  assert.equal(health.damage(1, 'spike', 0), true);
  assert.equal(health.current, 2);
  assert.equal(health.damage(1, 'spike', 100), false);
  assert.equal(health.current, 2);
  assert.equal(health.damage(1, 'spike', 1000), true);
  assert.equal(health.current, 1);
  assert.deepEqual(events, ['damage:2', 'damage:1']);
});

test('HealthSystem fires death only once and never goes negative', () => {
  let deaths = 0;
  const health = new HealthSystem({ onDeath: () => { deaths += 1; } });

  assert.equal(health.damage(3, 'pit', 0), true);
  assert.equal(health.current, 0);
  assert.equal(health.damage(1, 'pit', 5000), false);
  assert.equal(deaths, 1);
  health.reset();
  assert.equal(health.current, health.max);
});
