import { MAP as MAP_1, COLS as COLS_1, TILE_SIZE, FALL_Y } from './level1.js';
import { THEMES } from './themes.js';

export { TILE_SIZE, FALL_Y };

// Rows are padded to the level width so hand-authored maps cannot create
// ragged collision grids.
function rows(lines, cols) {
  return lines.map((line) => line.padEnd(cols, '.').slice(0, cols));
}

const COLS = 48;

const MAP_2 = rows(
  [
    '................................................',
    '................................................',
    '.....................cc.........................',
    '..................=======.......................',
    '..........c..................c..................',
    '.......====..............=======................',
    '...............c.....c..............c...........',
    '....====.....=======.......====....=======......',
    '..c........c.........c...........c..............',
    '========........====....========.......====.....',
    '................................................',
    '................................................',
    '#####....##########..#############..############',
    '#####....##########..#############..############',
  ],
  COLS,
);

const MAP_3 = rows(
  [
    '................................................',
    '................................................',
    '..~~~~..................cc...........~~~~.......',
    '..====.....c.........========.........====......',
    '................................c...............',
    '.......========......c.......========............',
    '................................................',
    '..c...........^...........c............^........',
    '========....========....======......========.....',
    '................................................',
    '....c..........========.........c...............',
    '==========................==============.........',
    '#####..#############..############...############',
    '#####..#############..############...############',
  ],
  COLS,
);

const MAP_4 = rows(
  [
    '................................................',
    '................................................',
    '.....................cc.........................',
    '...............===========......................',
    '..........c...................c.................',
    '.......========..........===========............',
    '.................c.....c..............c.........',
    '....====....========........====....========.....',
    '..c........c..........c...........c.............',
    '========.......====......========.......====....',
    '................................................',
    '................................................',
    '#####...###########..##############..############',
    '#####...###########..##############..############',
  ],
  COLS,
);

const MAP_5 = rows(
  [
    '................................................',
    '................................................',
    '..x.......c.........cc..........c.......x.......',
    '..====.......===============.......====.........',
    '.........c..........................c...........',
    '....========......~~~~~~......========...........',
    '................................................',
    '..c......^......c.........^......c......^.......',
    '======....========....========....========.......',
    '................................................',
    '...c..........============............c..........',
    '========......................========...........',
    '####..#############..###############..###########',
    '####..#############..###############..###########',
  ],
  COLS,
);

function base(id, name, theme, map, extra = {}) {
  const cols = map[0].length;
  const rowsCount = map.length;
  return {
    id,
    number: Number(id.slice(-1)),
    name,
    theme,
    palette: THEMES[theme],
    cols,
    rows: rowsCount,
    tileSize: TILE_SIZE,
    width: cols * TILE_SIZE,
    height: rowsCount * TILE_SIZE,
    fallY: rowsCount * TILE_SIZE + 96,
    map,
    spawn: { col: 3, row: rowsCount - 2 },
    checkpoints: null,
    goal: null,
    enemies: [],
    moving: [],
    falling: [],
    bounce: [],
    breakables: [],
    secrets: [],
    rocks: [],
    ice: [],
    boss: null,
    gate: null,
    intro: '',
    ...extra,
  };
}

export const LEVELS = [
  base('level-1', 'Green Hills', 'hills', MAP_1, {
    cols: COLS_1,
    width: COLS_1 * TILE_SIZE,
    spawn: null,
    checkpoints: null,
    goal: null,
    enemies: [
      { type: 'walker', col: 20, row: 10, minCol: 18, maxCol: 24 },
      { type: 'jumper', col: 34, row: 10, minCol: 33, maxCol: 45 },
    ],
    secrets: [{ id: 'hill-ledge', col: 24, row: 4, w: 4, h: 2, coins: 3 }],
    intro: 'Learn to run, jump and collect coins.',
  }),
  base('level-2', 'Forgotten Forest', 'forest', MAP_2, {
    spawn: { col: 3, row: 12 },
    checkpoints: [{ col: 17, row: 11 }, { col: 37, row: 11 }],
    goal: { col: 46, row: 11 },
    enemies: [
      { type: 'walker', col: 11, row: 12, minCol: 10, maxCol: 17 },
      { type: 'jumper', col: 24, row: 9, minCol: 25, maxCol: 30 },
      { type: 'chaser', col: 38, row: 12, minCol: 36, maxCol: 46 },
      { type: 'walker', col: 43, row: 12, minCol: 40, maxCol: 46 },
    ],
    moving: [
      { col: 16, row: 7, width: 3, axis: 'y', distance: 2, speed: 65 },
      { col: 33, row: 6, width: 4, axis: 'x', distance: 3, speed: 75 },
    ],
    bounce: [{ col: 7, row: 11 }],
    secrets: [{ id: 'hidden-grove', col: 3, row: 4, w: 5, h: 3, coins: 5 }],
    intro: 'Watch the moving platforms and ambushers.',
  }),
  base('level-3', 'Crystal Caves', 'cave', MAP_3, {
    spawn: { col: 3, row: 12 },
    checkpoints: [{ col: 18, row: 11 }, { col: 37, row: 11 }],
    goal: { col: 46, row: 11 },
    enemies: [
      { type: 'walker', col: 10, row: 12, minCol: 8, maxCol: 17 },
      { type: 'flyer', col: 19, row: 6, minCol: 15, maxCol: 27 },
      { type: 'chaser', col: 30, row: 11, minCol: 27, maxCol: 38 },
      { type: 'jumper', col: 41, row: 12, minCol: 38, maxCol: 46 },
    ],
    moving: [{ col: 24, row: 5, width: 3, axis: 'x', distance: 4, speed: 90 }],
    falling: [{ col: 8, row: 3, width: 2 }, { col: 28, row: 3, width: 2 }],
    rocks: [
      { col: 12, row: 0, interval: 2600, speed: 240 },
      { col: 31, row: 0, interval: 2200, speed: 270 },
    ],
    secrets: [{ id: 'crystal-nook', col: 38, row: 2, w: 5, h: 2, coins: 6 }],
    intro: 'Duck falling stones and cross the dark gaps.',
  }),
  base('level-4', 'Frozen Peaks', 'ice', MAP_4, {
    spawn: { col: 3, row: 12 },
    checkpoints: [{ col: 19, row: 11 }, { col: 39, row: 11 }],
    goal: { col: 46, row: 11 },
    enemies: [
      { type: 'jumper', col: 10, row: 12, minCol: 9, maxCol: 17 },
      { type: 'flyer', col: 20, row: 6, minCol: 16, maxCol: 28 },
      { type: 'heavy', col: 30, row: 12, minCol: 22, maxCol: 33 },
      { type: 'chaser', col: 41, row: 12, minCol: 38, maxCol: 46 },
    ],
    moving: [
      { col: 15, row: 7, width: 3, axis: 'y', distance: 3, speed: 80 },
      { col: 34, row: 6, width: 3, axis: 'x', distance: 4, speed: 95 },
    ],
    falling: [{ col: 23, row: 4, width: 2 }],
    rocks: [{ col: 29, row: 0, interval: 1900, speed: 300 }],
    ice: [
      { col: 6, row: 11, w: 12, h: 1 },
      { col: 24, row: 11, w: 12, h: 1 },
    ],
    bounce: [{ col: 21, row: 11 }],
    secrets: [{ id: 'frozen-cache', col: 2, row: 2, w: 4, h: 2, coins: 5 }],
    intro: 'Ice is slippery. Time your jumps carefully.',
  }),
  base('level-5', 'Dark Fortress', 'fortress', MAP_5, {
    spawn: { col: 2, row: 12 },
    checkpoints: [{ col: 14, row: 11 }, { col: 29, row: 11 }, { col: 41, row: 11 }],
    goal: { col: 46, row: 11 },
    enemies: [
      { type: 'walker', col: 8, row: 12, minCol: 6, maxCol: 11 },
      { type: 'chaser', col: 15, row: 12, minCol: 12, maxCol: 17 },
      { type: 'flyer', col: 25, row: 6, minCol: 20, maxCol: 32 },
      { type: 'heavy', col: 33, row: 11, minCol: 31, maxCol: 36 },
      { type: 'jumper', col: 40, row: 12, minCol: 38, maxCol: 42 },
      { type: 'chaser', col: 45, row: 12, minCol: 43, maxCol: 46 },
    ],
    moving: [
      { col: 20, row: 6, width: 3, axis: 'y', distance: 3, speed: 95 },
      { col: 36, row: 5, width: 3, axis: 'x', distance: 3, speed: 105 },
    ],
    falling: [{ col: 17, row: 3, width: 2 }, { col: 39, row: 3, width: 2 }],
    rocks: [
      { col: 11, row: 0, interval: 2000, speed: 300 },
      { col: 27, row: 0, interval: 1700, speed: 320 },
      { col: 42, row: 0, interval: 1800, speed: 310 },
    ],
    breakables: [{ col: 2, row: 2 }, { col: 41, row: 2 }],
    secrets: [{ id: 'vault', col: 30, row: 2, w: 4, h: 2, coins: 7 }],
    boss: { col: 44, row: 12, hp: 5, minCol: 40, maxCol: 46 },
    gate: { col: 43, row: 9, height: 3 },
    intro: 'Defeat the fortress guardian to open the gate.',
  }),
];

export const LEVEL_IDS = LEVELS.map((level) => level.id);

export function getLevel(idOrNumber) {
  if (typeof idOrNumber === 'number') return LEVELS[idOrNumber - 1] || null;
  return LEVELS.find((level) => level.id === idOrNumber) || null;
}

export function coinCount(level) {
  return level.map.join('').split('c').length;
}

export function levelIndex(id) {
  return LEVELS.findIndex((level) => level.id === id);
}
