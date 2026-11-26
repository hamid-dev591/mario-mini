// Level 1 is a small, hand-authored tile map. Keeping the layout as data makes
// collisions, pickups and spawn points deterministic without extra assets.
export const LEVEL_ID = 'level-1';
export const TILE_SIZE = 48;
export const COLS = 48;
export const ROWS = 12;
export const LEVEL_WIDTH = COLS * TILE_SIZE;
export const LEVEL_HEIGHT = ROWS * TILE_SIZE;
export const FALL_Y = LEVEL_HEIGHT + 96;

// . empty   # solid   = one-way platform   c coin   ^ spikes
// f checkpoint   g goal   s player spawn (also solid ground)
export const MAP = [
  '................................................',
  '................................................',
  '................................................',
  '................................................',
  '................................................',
  '..........................c..........c..........',
  '.....................c...====..c....====...c....',
  '......cc.......c....====......====.......=====..',
  '.....====....======.............................',
  '...c......^...........f............^^.........g.',
  '##s############..#############..################',
  '###############..#############..################',
];

export const COIN_TOTAL = MAP.join('').split('c').length - 1;

export function tileCenter(col, row) {
  return {
    x: col * TILE_SIZE + TILE_SIZE / 2,
    y: row * TILE_SIZE + TILE_SIZE / 2,
  };
}

export function findMarker(tile) {
  for (let row = 0; row < MAP.length; row += 1) {
    const col = MAP[row].indexOf(tile);
    if (col >= 0) return { ...tileCenter(col, row), col, row, tile };
  }
  return null;
}

// Markers on the ground row sit inside solid tiles; flag markers sit one row
// above it. Either way the player's centre rests just above the ground surface.
export function groundSpawn(marker, id = 'spawn') {
  const groundRow = marker.tile === 's' ? marker.row : marker.row + 1;
  return {
    id,
    x: marker.x,
    y: groundRow * TILE_SIZE - 16,
  };
}
