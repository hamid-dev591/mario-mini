import { LEVELS, LEVEL_IDS, levelIndex } from '../level/levels.js';
import { HAT_IDS, POWERUP_IDS } from './catalog.js';

const SAVE_KEY = 'mini-mario:save:v3';
const LEGACY_KEY = 'mini-mario:save:v1';
export const SAVE_VERSION = 3;
const SUPPORTED_VERSIONS = [1, 2, 3];

function storage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function number(value, fallback, min = 0, max = 1e9) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

function integer(value, fallback, min = 0, max = 1e9) {
  return Math.round(number(value, fallback, min, max));
}

function bool(value, fallback = false) {
  return typeof value === 'boolean' ? value : fallback;
}

function idList(value, allowed) {
  if (!Array.isArray(value)) return [];
  const unique = new Set();
  value.forEach((id) => {
    if (allowed.includes(id)) unique.add(id);
  });
  return [...unique];
}

function stringList(value, maxLength = 64) {
  if (!Array.isArray(value)) return [];
  const unique = new Set();
  value.forEach((id) => {
    if (typeof id === 'string' && id.length > 0 && id.length <= maxLength) unique.add(id);
  });
  return [...unique].slice(0, 500);
}

function coinIds(value, level) {
  if (!Array.isArray(value)) return [];
  const unique = new Set();
  const total = level.map.join('').split('c').length - 1;
  value.forEach((id) => {
    const n = Number(id);
    if (Number.isInteger(n) && n >= 0 && n < total) unique.add(n);
  });
  return [...unique].sort((a, b) => a - b);
}

function emptyRecord() {
  return {
    completed: false,
    coins: [],
    checkpoint: null,
    secrets: [],
    defeated: [],
    bestCoins: 0,
    bestTimeMs: null,
    bestScore: 0,
    rewardClaimed: false,
    clears: 0,
  };
}

function sanitizeRecord(value, level) {
  const source = value && typeof value === 'object' ? value : {};
  const bestTime = source.bestTimeMs === null || source.bestTimeMs === undefined
    ? null
    : integer(source.bestTimeMs, null, 1000, 3600000);
  return {
    completed: bool(source.completed),
    coins: coinIds(source.coins, level),
    checkpoint: source.checkpoint === null || source.checkpoint === undefined ? null : integer(source.checkpoint, 0, 0, 20),
    secrets: idList(source.secrets, level.secrets.map((secret) => secret.id)),
    defeated: stringList(source.defeated, 80),
    bestCoins: integer(source.bestCoins, 0, 0, 200),
    bestTimeMs: bestTime,
    bestScore: integer(source.bestScore, 0, 0, 10000000),
    rewardClaimed: bool(source.rewardClaimed),
    clears: integer(source.clears, 0, 0, 10000),
  };
}

function sanitizeRecords(value) {
  const records = {};
  LEVELS.forEach((level) => {
    records[level.id] = sanitizeRecord(value && value[level.id], level);
  });
  // A completed level always unlocks the next one, even in an older save.
  records[LEVEL_IDS[0]].completed = records[LEVEL_IDS[0]].completed || records[LEVEL_IDS[0]].clears > 0;
  return records;
}

function sanitizeInventory(value) {
  const inventory = {};
  POWERUP_IDS.forEach((id) => {
    inventory[id] = integer(value && value[id], 0, 0, 99);
  });
  return inventory;
}

export function createSave() {
  return {
    version: SAVE_VERSION,
    wallet: 0,
    unlocked: 1,
    currentLevel: LEVEL_IDS[0],
    records: sanitizeRecords({}),
    inventory: sanitizeInventory({}),
    ownedHats: ['cap'],
    equippedHat: 'cap',
    upgrades: {},
    stats: {
      deaths: 0,
      enemiesDefeated: 0,
      secretsFound: 0,
      totalCoinsEarned: 0,
      totalSpent: 0,
      runs: 0,
    },
    settings: null,
    updatedAt: new Date().toISOString(),
  };
}

function sanitizeSave(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const base = createSave();
  const records = sanitizeRecords(raw.records);
  const ownedHats = idList(raw.ownedHats, HAT_IDS);
  if (!ownedHats.includes('cap')) ownedHats.unshift('cap');

  let unlocked = integer(raw.unlocked, 1, 1, LEVELS.length);
  LEVELS.forEach((level, index) => {
    if (records[level.id].completed || records[level.id].clears > 0) unlocked = Math.max(unlocked, Math.min(LEVELS.length, index + 2));
  });

  const equippedHat = raw.equippedHat === null
    ? null
    : HAT_IDS.includes(raw.equippedHat) && ownedHats.includes(raw.equippedHat) ? raw.equippedHat : 'cap';
  const numericLevel = Number(raw.currentLevel);
  const currentLevel = LEVEL_IDS.includes(raw.currentLevel)
    ? raw.currentLevel
    : LEVEL_IDS[Number.isInteger(numericLevel) && numericLevel >= 1 && numericLevel <= LEVELS.length ? numericLevel - 1 : 0];

  return {
    ...base,
    version: SAVE_VERSION,
    wallet: integer(raw.wallet, 0, 0, 10000000),
    unlocked,
    currentLevel,
    records,
    inventory: sanitizeInventory(raw.inventory),
    ownedHats,
    equippedHat,
    upgrades: raw.upgrades && typeof raw.upgrades === 'object' ? { ...raw.upgrades } : {},
    stats: {
      deaths: integer(raw.stats && raw.stats.deaths, 0, 0, 1000000),
      enemiesDefeated: integer(raw.stats && raw.stats.enemiesDefeated, 0, 0, 10000000),
      secretsFound: integer(raw.stats && raw.stats.secretsFound, 0, 0, 1000000),
      totalCoinsEarned: integer(raw.stats && raw.stats.totalCoinsEarned, 0, 0, 10000000),
      totalSpent: integer(raw.stats && raw.stats.totalSpent, 0, 0, 10000000),
      runs: integer(raw.stats && raw.stats.runs, 0, 0, 1000000),
    },
    settings: raw.settings && typeof raw.settings === 'object' ? raw.settings : null,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : base.updatedAt,
  };
}

function migrateLegacy(raw) {
  if (!raw || typeof raw !== 'object' || !SUPPORTED_VERSIONS.includes(raw.version)) return null;
  const save = createSave();
  const record = save.records[LEVEL_IDS[0]];
  record.completed = raw.completed === true;
  record.coins = coinIds(raw.coins, LEVELS[0]);
  record.bestCoins = integer(raw.bestCoins, record.coins.length, 0, 200);
  record.rewardClaimed = record.completed;
  record.clears = record.completed ? 1 : 0;
  record.checkpoint = raw.checkpoint ? 0 : null;
  save.unlocked = record.completed ? 2 : 1;
  save.stats.deaths = integer(raw.deaths, 0, 0, 1000000);
  save.updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : save.updatedAt;
  return save;
}

function readRaw() {
  const store = storage();
  if (!store) return null;
  try {
    const current = store.getItem(SAVE_KEY);
    if (current) return JSON.parse(current);
  } catch {
    // Fall through to legacy data.
  }
  try {
    const legacy = store.getItem(LEGACY_KEY);
    if (legacy) return migrateLegacy(JSON.parse(legacy));
  } catch {
    // Ignore corrupted legacy saves.
  }
  return null;
}

export function loadSave() {
  const raw = readRaw();
  if (!raw) return null;
  if (raw.version === 1 || raw.version === 2) return migrateLegacy(raw);
  if (raw.version !== SAVE_VERSION) return null;
  return sanitizeSave(raw);
}

export function hasSave() {
  return loadSave() !== null;
}

function writeSave(save) {
  const store = storage();
  if (!store) return save;
  try {
    store.setItem(SAVE_KEY, JSON.stringify({ ...save, version: SAVE_VERSION, updatedAt: new Date().toISOString() }));
    // Legacy data is left untouched until the player explicitly resets.
  } catch {
    // Storage can be disabled; the current session still works.
  }
  return save;
}

// Whitelisted patch application. Callers cannot inject arbitrary save fields.
export function saveProgress(patch = {}) {
  const current = loadSave() || createSave();
  const next = sanitizeSave({ ...current, ...patch, version: SAVE_VERSION });
  if (!next) return current;
  return writeSave(next);
}

// Transactional mutation helper used by shop, progression and reward code.
export function updateSave(mutator) {
  const current = loadSave() || createSave();
  const draft = JSON.parse(JSON.stringify(current));
  const result = mutator(draft);
  if (result === false) return current;
  const next = sanitizeSave({ ...draft, version: SAVE_VERSION });
  if (!next) return current;
  return writeSave(next);
}

export function addWallet(amount, reason = 'reward') {
  const value = Math.max(0, Math.floor(number(amount, 0, 0, 10000000)));
  if (!value) return loadSave() || createSave();
  return updateSave((save) => {
    save.wallet += value;
    save.stats.totalCoinsEarned += value;
    if (reason === 'purchase' || reason === 'penalty') save.stats.totalCoinsEarned -= value;
    return true;
  });
}

export function spendWallet(amount) {
  const cost = Math.max(0, Math.floor(number(amount, 0, 0, 10000000)));
  let success = false;
  const save = updateSave((draft) => {
    if (draft.wallet < cost) return false;
    draft.wallet -= cost;
    draft.stats.totalSpent += cost;
    success = true;
    return true;
  });
  return { success, save };
}

export function syncSettings(settings) {
  if (!settings || typeof settings !== 'object' || !loadSave()) return;
  updateSave((save) => {
    save.settings = settings;
    return true;
  });
}

export function clearSave() {
  const store = storage();
  if (!store) return;
  try {
    store.removeItem(SAVE_KEY);
    store.removeItem(LEGACY_KEY);
  } catch {
    // Ignore storage failures.
  }
}

export const resetProgress = clearSave;

export function isLevelUnlocked(save, levelId) {
  const index = levelIndex(levelId);
  if (index < 0) return false;
  return index + 1 <= Math.min(LEVELS.length, Math.max(1, save ? save.unlocked : 1));
}

export function nextLevelId(levelId) {
  const index = levelIndex(levelId);
  return index >= 0 && index + 1 < LEVEL_IDS.length ? LEVEL_IDS[index + 1] : null;
}
