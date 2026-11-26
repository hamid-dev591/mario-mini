// Lightweight, pure navigation helpers used by Enemy.update(). Keeping the
// geometry here makes edge detection testable without a browser.

export const ENEMY_STATES = Object.freeze({
  WALK: 'WALK',
  TURN: 'TURN',
  AIR: 'AIR',
  FALL_RECOVERY: 'FALL_RECOVERY',
  STUNNED: 'STUNNED',
});

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// The probe sits just ahead of the leading foot. Faster or wider enemies look
// further ahead, but the distance is capped so distant platforms are ignored.
export function edgeProbeRect({ x, feetY, direction = 1, bodyWidth = 22, speed = 60, toleranceY = 8 }) {
  const lookAhead = Math.round(clamp(bodyWidth * 0.35 + speed * 0.06, 6, 18));
  const probeWidth = 8;
  const probeHeight = 12;
  const centreX = x + (direction >= 0 ? 1 : -1) * (bodyWidth / 2 + lookAhead);
  return {
    x: centreX - probeWidth / 2,
    y: feetY - toleranceY,
    width: probeWidth,
    height: probeHeight + toleranceY,
    feetY,
    toleranceY,
    lookAhead,
  };
}

function intersects(a, b) {
  return a.x < b.right && a.x + a.width > b.left && a.y < b.bottom && a.y + a.height > b.top;
}

// A support only counts if its top is at (or very near) the enemy's feet. This
// prevents a platform one jump below from being mistaken for ground ahead.
export function hasGroundAhead(probe, supports, maxDrop = 10) {
  if (!probe || !Array.isArray(supports)) return false;
  return supports.some((body) => {
    if (!body || body.enabled === false || body.solid === false) return false;
    if (!intersects(probe, body)) return false;
    return body.top >= probe.feetY - probe.toleranceY && body.top <= probe.feetY + maxDrop;
  });
}

export function shouldRecover({ y, homeY, fallY, airborneMs = 0 }) {
  if (!Number.isFinite(y)) return true;
  if (Number.isFinite(fallY) && y > fallY) return true;
  if (Number.isFinite(homeY) && y > homeY + 260) return true;
  return airborneMs > 1800;
}

export function patrolDirection(x, minX, maxX, direction) {
  if (x <= minX) return 1;
  if (x >= maxX) return -1;
  return direction >= 0 ? 1 : -1;
}
