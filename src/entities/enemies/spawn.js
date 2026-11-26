// Pure enemy placement helpers. These functions contain no Phaser imports so
// the geometry can be unit-tested in Node and reused by the runtime manager.

export const ENEMY_BODY_SPECS = Object.freeze({
  normal: Object.freeze({ textureSize: 28, width: 22, height: 24, offsetX: 3, offsetY: 2 }),
  boss: Object.freeze({ textureSize: 32, width: 26, height: 28, offsetX: 3, offsetY: 2 }),
});

export function enemyBodySpec(type) {
  return type === 'boss' ? ENEMY_BODY_SPECS.boss : ENEMY_BODY_SPECS.normal;
}

function finite(value, fallback = NaN) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// The enemy sprite centre is derived from the platform surface and the body's
// real feet offset, not from a hardcoded tile row.
export function spawnEnemyOnPlatform(platform, enemyType, options = {}) {
  const body = enemyBodySpec(enemyType);
  const issues = [];
  if (!platform || typeof platform !== 'object') {
    return { valid: false, issues: ['missing-platform'], body };
  }

  const left = finite(platform.left);
  const right = finite(platform.right);
  const surfaceY = finite(platform.surfaceY);
  if (!Number.isFinite(left) || !Number.isFinite(right) || right <= left) issues.push('invalid-platform-bounds');
  if (!Number.isFinite(surfaceY)) issues.push('invalid-platform-surface');

  const margin = Math.max(finite(options.margin, 12), body.width / 2 + 6);
  const width = right - left;
  if (width < body.width + margin * 2) issues.push('platform-too-narrow');

  const minX = Number.isFinite(left) && Number.isFinite(right) ? left + margin : NaN;
  const maxX = Number.isFinite(left) && Number.isFinite(right) ? right - margin : NaN;
  const desiredX = finite(options.x, Number.isFinite(left) && Number.isFinite(right) ? (left + right) / 2 : NaN);
  const x = Number.isFinite(minX) && Number.isFinite(maxX) && minX <= maxX
    ? clamp(desiredX, minX, maxX)
    : desiredX;

  const feetOffset = body.textureSize / 2 - body.offsetY;
  const clearance = Math.max(0, finite(options.clearance, 1));
  const y = Number.isFinite(surfaceY) ? surfaceY - feetOffset - clearance : NaN;

  const placement = {
    x,
    y,
    feetY: surfaceY - clearance,
    surfaceY,
    minX,
    maxX,
    margin,
    body,
    platformId: platform.id || null,
    platformKind: platform.kind || null,
  };
  return { ...placement, valid: issues.length === 0, issues };
}

export function validateSpawnPosition(placement, bounds = {}, options = {}) {
  const issues = [];
  if (!placement || !Number.isFinite(placement.x) || !Number.isFinite(placement.y)) {
    return { valid: false, issues: ['invalid-position'] };
  }
  if (!Number.isFinite(placement.minX) || !Number.isFinite(placement.maxX) || placement.minX > placement.maxX) {
    issues.push('invalid-safe-bounds');
  }
  if (placement.x < placement.minX || placement.x > placement.maxX) issues.push('outside-platform');

  const body = placement.body || ENEMY_BODY_SPECS.normal;
  const feetOffset = body.textureSize / 2 - body.offsetY;
  const expectedFeet = Number.isFinite(placement.feetY)
    ? placement.feetY
    : placement.surfaceY - Math.max(0, Number(options.clearance ?? 1));
  if (Math.abs(placement.y + feetOffset - expectedFeet) > 2) issues.push('feet-not-aligned');

  const worldWidth = Number(bounds.width);
  const worldHeight = Number(bounds.height);
  if (Number.isFinite(worldWidth) && (placement.x < body.width || placement.x > worldWidth - body.width)) {
    issues.push('outside-level-width');
  }
  if (Number.isFinite(worldHeight) && (placement.y < 0 || placement.y > worldHeight)) {
    issues.push('outside-level-height');
  }
  if (Number.isFinite(options.avoidX) && Math.abs(placement.x - options.avoidX) < (options.minSeparation || 0)) {
    issues.push('too-close-to-player');
  }
  return { valid: issues.length === 0, issues };
}

// Selects a real platform from level geometry. `spec.row` is the tile row of
// the supporting surface; older data that used the row above is still handled
// by the nearest-surface fallback below.
export function findEnemyPlatform(surfaces, spec, tileSize = 48) {
  if (!Array.isArray(surfaces) || !spec || typeof spec !== 'object') return null;
  const row = finite(spec.platform && spec.platform.row, finite(spec.row, NaN));
  if (!Number.isFinite(row)) return null;
  const desiredY = row * tileSize;
  const x = finite(spec.col, 0) * tileSize + tileSize / 2;
  const candidates = surfaces.filter((surface) =>
    surface &&
    surface.enabled !== false &&
    Number.isFinite(surface.left) &&
    Number.isFinite(surface.right) &&
    Number.isFinite(surface.surfaceY) &&
    x >= surface.left - tileSize / 2 &&
    x <= surface.right + tileSize / 2,
  );
  if (!candidates.length) return null;

  const exact = candidates.filter((surface) =>
    surface.row === row || Math.abs(surface.surfaceY - desiredY) <= 4,
  );
  if (exact.length) return exact.sort((a, b) => (b.right - b.left) - (a.right - a.left))[0];

  const below = candidates
    .filter((surface) => surface.surfaceY >= desiredY - 4 && surface.surfaceY <= desiredY + tileSize * 1.5)
    .sort((a, b) => Math.abs(a.surfaceY - desiredY) - Math.abs(b.surfaceY - desiredY));
  return below[0] || null;
}
