import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, TILE_SIZE } from '../src/level/levels.js';
import {
  findEnemyPlatform,
  spawnEnemyOnPlatform,
  validateSpawnPosition,
  enemyBodySpec,
} from '../src/entities/enemies/spawn.js';
import {
  ENEMY_STATES,
  edgeProbeRect,
  hasGroundAhead,
  patrolDirection,
  shouldRecover,
} from '../src/entities/enemies/navigation.js';

function platform(overrides = {}) {
  return {
    id: 'test-platform',
    kind: 'solid',
    row: 10,
    left: 480,
    right: 960,
    top: 480,
    bottom: 528,
    surfaceY: 480,
    ...overrides,
  };
}

function surfacesFromMap(level) {
  const surfaces = [];
  level.map.forEach((line, row) => {
    let col = 0;
    while (col < line.length) {
      const tile = line[col];
      if (!['#', 's', 'i', '='].includes(tile)) { col += 1; continue; }
      let end = col;
      while (end + 1 < line.length && line[end + 1] === tile) end += 1;
      const left = col * TILE_SIZE;
      const right = (end + 1) * TILE_SIZE;
      const oneWay = tile === '=';
      surfaces.push({
        id: `${tile}-${col}-${row}`,
        kind: oneWay ? 'platform' : 'solid',
        row,
        left,
        right,
        top: oneWay ? row * TILE_SIZE + 2 : row * TILE_SIZE,
        bottom: oneWay ? row * TILE_SIZE + 16 : (row + 1) * TILE_SIZE,
        surfaceY: oneWay ? row * TILE_SIZE + 2 : row * TILE_SIZE,
      });
      col = end + 1;
    }
  });
  return surfaces;
}

test('spawnEnemyOnPlatform clamps inside the platform and aligns the feet', () => {
  const result = spawnEnemyOnPlatform(platform(), 'walker', { x: 450 });
  const body = enemyBodySpec('walker');
  assert.equal(result.valid, true);
  assert.deepEqual(result.issues, []);
  assert.equal(result.x, 497);
  assert.equal(result.minX, 497);
  assert.equal(result.maxX, 943);
  assert.equal(result.y + (body.textureSize / 2 - body.offsetY), result.feetY);
  assert.equal(result.feetY, 479);
});

test('boss spawn uses its larger body and safe margin', () => {
  const result = spawnEnemyOnPlatform(platform({ left: 960, right: 1440 }), 'boss', { x: 961 });
  assert.equal(result.valid, true);
  assert.equal(result.body.textureSize, 32);
  assert.equal(result.x, 979);
  assert.equal(result.minX, 979);
});

test('spawn validation rejects unsafe or floating placements', () => {
  const good = spawnEnemyOnPlatform(platform(), 'walker', { x: 700 });
  assert.equal(validateSpawnPosition(good, { width: 2304, height: 672 }).valid, true);

  const tooClose = validateSpawnPosition(good, {}, { avoidX: 700, minSeparation: 40 });
  assert.equal(tooClose.valid, false);
  assert.ok(tooClose.issues.includes('too-close-to-player'));

  const floating = { ...good, y: good.y - 30 };
  const misaligned = validateSpawnPosition(floating, { width: 2304, height: 672 });
  assert.equal(misaligned.valid, false);
  assert.ok(misaligned.issues.includes('feet-not-aligned'));

  const narrow = spawnEnemyOnPlatform(platform({ left: 480, right: 510 }), 'heavy');
  assert.equal(narrow.valid, false);
  assert.ok(narrow.issues.includes('platform-too-narrow'));
});

test('air spawn placement validates against its actual feet reference', () => {
  const body = enemyBodySpec('flyer');
  const placement = {
    x: 936,
    y: 312,
    feetY: 324,
    surfaceY: 324,
    minX: 720,
    maxX: 1320,
    margin: 12,
    body,
    platformKind: 'air',
    valid: true,
    issues: [],
  };
  assert.equal(validateSpawnPosition(placement, { width: 2304, height: 672 }).valid, true);
});

test('findEnemyPlatform prefers the exact support row over a lower platform', () => {
  const surfaces = [
    platform({ id: 'upper', row: 9, left: 480, right: 720, surfaceY: 9 * TILE_SIZE }),
    platform({ id: 'ground', row: 10, left: 480, right: 960, surfaceY: 10 * TILE_SIZE }),
  ];
  const found = findEnemyPlatform(surfaces, { col: 11, row: 10 }, TILE_SIZE);
  assert.equal(found.id, 'ground');
});

test('findEnemyPlatform still accepts legacy row-above data via nearest fallback', () => {
  const surfaces = [platform({ id: 'lower', row: 9, surfaceY: 9 * TILE_SIZE })];
  const found = findEnemyPlatform(surfaces, { col: 11, row: 8 }, TILE_SIZE);
  assert.equal(found.id, 'lower');
});

test('every non-flying enemy in all five levels resolves to a real platform', () => {
  LEVELS.forEach((level) => {
    const surfaces = surfacesFromMap(level);
    const specs = [
      ...level.enemies.map((spec, index) => ({ ...spec, key: `${level.id}-enemy-${index}` })),
      ...(level.boss ? [{ ...level.boss, type: 'boss', key: `${level.id}-boss` }] : []),
    ];
    specs.filter((spec) => spec.type !== 'flyer').forEach((spec) => {
      const foundPlatform = findEnemyPlatform(surfaces, spec, TILE_SIZE);
      assert.ok(foundPlatform, `${level.id} ${spec.type} has no support platform`);
      const placement = spawnEnemyOnPlatform(foundPlatform, spec.type, {
        x: spec.col * TILE_SIZE + TILE_SIZE / 2,
        margin: spec.type === 'boss' ? 18 : 12,
      });
      const validation = validateSpawnPosition(placement, { width: level.width, height: level.height });
      assert.equal(placement.valid, true, `${level.id} ${spec.type}: ${placement.issues.join(', ')}`);
      assert.equal(validation.valid, true, `${level.id} ${spec.type}: ${validation.issues.join(', ')}`);
      assert.ok(placement.x >= foundPlatform.left + placement.margin - 0.001);
      assert.ok(placement.x <= foundPlatform.right - placement.margin + 0.001);
    });
  });
});

test('edge probe scales with body width and speed without looking too far', () => {
  const slow = edgeProbeRect({ x: 500, feetY: 480, direction: 1, bodyWidth: 22, speed: 40 });
  const fast = edgeProbeRect({ x: 500, feetY: 480, direction: 1, bodyWidth: 22, speed: 120 });
  assert.ok(fast.lookAhead > slow.lookAhead);
  assert.ok(fast.lookAhead <= 18);
  assert.ok(fast.x > slow.x);
  assert.equal(ENEMY_STATES.WALK, 'WALK');
});

test('ground-ahead detection ignores distant or disabled platforms', () => {
  const probe = edgeProbeRect({ x: 500, feetY: 480, direction: 1, bodyWidth: 22, speed: 60 });
  const nearby = { left: probe.x, right: probe.x + 8, top: 480, bottom: 540 };
  const distant = { left: probe.x, right: probe.x + 8, top: 560, bottom: 620 };
  assert.equal(hasGroundAhead(probe, [nearby]), true);
  assert.equal(hasGroundAhead(probe, [distant]), false);
  assert.equal(hasGroundAhead(probe, [{ ...nearby, enabled: false }]), false);
  assert.equal(hasGroundAhead(probe, []), false);
});

test('fall recovery triggers below the level, far below home, or after a long fall', () => {
  assert.equal(shouldRecover({ y: 700, homeY: 400, fallY: 650, airborneMs: 10 }), true);
  assert.equal(shouldRecover({ y: 500, homeY: 400, fallY: 900, airborneMs: 10 }), false);
  assert.equal(shouldRecover({ y: 700, homeY: 400, fallY: 900, airborneMs: 10 }), true);
  assert.equal(shouldRecover({ y: 420, homeY: 400, fallY: 900, airborneMs: 1900 }), true);
});

test('patrol direction reverses at safe bounds', () => {
  assert.equal(patrolDirection(480, 500, 900, 1), 1);
  assert.equal(patrolDirection(920, 500, 900, 1), -1);
  assert.equal(patrolDirection(700, 500, 900, 1), 1);
  assert.equal(patrolDirection(700, 500, 900, -1), -1);
});
