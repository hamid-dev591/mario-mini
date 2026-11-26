import { LEVELS, LEVEL_IDS, levelIndex } from '../level/levels.js';
import { loadSave, saveProgress, updateSave, nextLevelId } from './save.js';
import { deathCoinLoss, REWARDS } from './rules.js';

export function recordCheckpoint(levelId, index) {
  let changed = false;
  updateSave((save) => {
    const record = save.records[levelId];
    if (!record) return false;
    if (record.checkpoint !== null && record.checkpoint >= index) return false;
    record.checkpoint = index;
    save.currentLevel = levelId;
    changed = true;
    return true;
  });
  return changed;
}

export function recordCoins(levelId, ids) {
  return updateSave((save) => {
    const record = save.records[levelId];
    if (!record) return false;
    const before = record.coins.length;
    const merged = new Set([...record.coins, ...ids]);
    record.coins = [...merged].sort((a, b) => a - b);
    record.bestCoins = Math.max(record.bestCoins, record.coins.length);
    save.currentLevel = levelId;
    return record.coins.length !== before;
  });
}

export function recordEnemyDefeat(levelId, enemyKey) {
  let rewarded = false;
  let reward = 0;
  const save = updateSave((draft) => {
    const record = draft.records[levelId];
    if (!record || record.defeated.includes(enemyKey)) return false;
    record.defeated.push(enemyKey);
    reward = REWARDS.enemy;
    draft.wallet += reward;
    draft.stats.totalCoinsEarned += reward;
    draft.stats.enemiesDefeated += 1;
    rewarded = true;
    return true;
  });
  return { rewarded, reward, save };
}

export function recordSecret(levelId, secretId, rewardCoins) {
  let rewarded = false;
  const save = updateSave((draft) => {
    const record = draft.records[levelId];
    if (!record || record.secrets.includes(secretId)) return false;
    record.secrets.push(secretId);
    const value = Math.max(0, Math.floor(Number(rewardCoins) || 0));
    draft.wallet += value;
    draft.stats.totalCoinsEarned += value;
    draft.stats.secretsFound += 1;
    rewarded = true;
    return true;
  });
  return { rewarded, save };
}

// Rewards are claimable exactly once per save. Repeated goal overlaps cannot
// duplicate coins, unlocks or scores.
export function completeLevel({ levelId, coins, totalCoins, elapsedMs, secrets, enemies, heartsLeft, tookDamage, reward }) {
  let granted = false;
  let unlockedNext = false;
  const save = updateSave((draft) => {
    const record = draft.records[levelId];
    if (!record) return false;

    const bestTime = Math.max(1000, Math.round(Number(elapsedMs) || 0));
    if (record.bestTimeMs === null || bestTime < record.bestTimeMs) record.bestTimeMs = bestTime;
    record.bestScore = Math.max(record.bestScore, Math.max(0, Math.round(Number(reward.score) || 0)));
    record.bestCoins = Math.max(record.bestCoins, Math.max(0, Math.round(Number(coins) || 0)));
    record.completed = true;
    record.clears += 1;

    if (!record.rewardClaimed) {
      record.rewardClaimed = true;
      const value = Math.max(0, Math.floor(Number(reward.coins) || 0));
      draft.wallet += value;
      draft.stats.totalCoinsEarned += value;
      granted = true;
    }

    const index = levelIndex(levelId);
    const next = nextLevelId(levelId);
    if (next) {
      const needed = index + 2;
      if (draft.unlocked < needed) {
        draft.unlocked = needed;
        unlockedNext = true;
      }
    }
    draft.currentLevel = levelId;
    draft.stats.runs += 1;
    return true;
  });
  return { granted, unlockedNext, save };
}

export function applyDeath(levelId, runCoins) {
  const lost = deathCoinLoss(runCoins);
  const save = updateSave((draft) => {
    draft.stats.deaths += 1;
    if (lost > 0) {
      draft.wallet = Math.max(0, draft.wallet - lost);
    }
    return true;
  });
  return { lost, save };
}

export function highestPlayableSave() {
  const save = loadSave();
  if (!save) return null;
  const level = LEVELS[Math.min(LEVELS.length, save.unlocked) - 1] || LEVELS[0];
  return { save, level };
}

export function markRunStart(levelId) {
  return saveProgress({ currentLevel: levelId });
}

export function levelProgress(save, levelId) {
  const record = save && save.records ? save.records[levelId] : null;
  const index = levelIndex(levelId);
  return {
    level: LEVELS[index] || null,
    unlocked: !!save && index + 1 <= save.unlocked,
    completed: !!(record && record.completed),
    record: record || null,
  };
}

export function totalCollectibleCoins(save) {
  if (!save || !save.records) return 0;
  return LEVEL_IDS.reduce((sum, id) => sum + save.records[id].coins.length, 0);
}
