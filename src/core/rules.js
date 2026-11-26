// Central gameplay rules. Keeping these values in one place makes balancing and
// testing straightforward and prevents UI code from inventing rewards.

export const MAX_HEARTS = 3;
export const DAMAGE_INVULNERABILITY_MS = 1000;

export const DEATH_PENALTY = Object.freeze({
  // Only coins earned in the current run can be lost. Permanent wallet coins,
  // unlocks, cosmetics and collected-coin records are preserved.
  coinLossPercent: 10,
  maxCoinLoss: 8,
  respawnAtCheckpoint: true,
  loseTemporaryPowers: true,
  resetEnemies: true,
  description:
    'Respawn at your latest checkpoint. Lose 10% of this run\'s coins (max 8) and all temporary powers. Unlocks, hats and saved coins are kept.',
});

export const REWARDS = Object.freeze({
  levelClear: 30,
  allCoins: 25,
  secret: 15,
  enemy: 1,
  noDamage: 15,
  timeBonusPerSecondUnder: 1,
  timeBonusTargetSeconds: 120,
  scorePerCoin: 100,
  scorePerEnemy: 50,
  scorePerSecret: 250,
  scorePerRemainingHeart: 150,
  scoreClear: 500,
  scoreTimeBonusPerSecondUnder: 10,
});

function safeCount(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.floor(number)) : 0;
}

export function computeRewards({ coins, totalCoins, secrets, enemies, elapsedMs, heartsLeft, tookDamage }) {
  const collected = safeCount(coins);
  const available = safeCount(totalCoins);
  const foundSecrets = safeCount(secrets);
  const beatenEnemies = safeCount(enemies);
  const remainingHearts = safeCount(heartsLeft);
  const elapsed = Number(elapsedMs);
  const seconds = Math.max(1, Math.round((Number.isFinite(elapsed) ? elapsed : 0) / 1000));
  const fastSeconds = Math.max(0, REWARDS.timeBonusTargetSeconds - seconds);
  const allCoins = available > 0 && collected >= available;
  const coinReward = Math.round((collected / Math.max(1, available)) * REWARDS.levelClear);
  const rewardCoins =
    coinReward +
    (allCoins ? REWARDS.allCoins : 0) +
    foundSecrets * REWARDS.secret +
    (!tookDamage ? REWARDS.noDamage : 0) +
    Math.round(fastSeconds * REWARDS.timeBonusPerSecondUnder);
  const score =
    REWARDS.scoreClear +
    collected * REWARDS.scorePerCoin +
    beatenEnemies * REWARDS.scorePerEnemy +
    foundSecrets * REWARDS.scorePerSecret +
    remainingHearts * REWARDS.scorePerRemainingHeart +
    fastSeconds * REWARDS.scoreTimeBonusPerSecondUnder;

  return {
    coins: rewardCoins,
    score,
    seconds,
    allCoins,
    breakdown: {
      clear: coinReward,
      allCoins: allCoins ? REWARDS.allCoins : 0,
      secrets: foundSecrets * REWARDS.secret,
      flawless: !tookDamage ? REWARDS.noDamage : 0,
      time: Math.round(fastSeconds * REWARDS.timeBonusPerSecondUnder),
    },
  };
}

export function deathCoinLoss(runCoins) {
  if (!Number.isFinite(runCoins) || runCoins <= 0) return 0;
  return Math.min(DEATH_PENALTY.maxCoinLoss, Math.floor((runCoins * DEATH_PENALTY.coinLossPercent) / 100));
}
