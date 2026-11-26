import { HAT_BY_ID, POWERUP_BY_ID } from './catalog.js';
import { createSave, loadSave, spendWallet, updateSave } from './save.js';

// All purchases are validated here, never in the UI. Even if a scene is
// manipulated, the price comes from the catalogue and the balance from the
// validated save.
function purchase(cost, apply) {
  if (!Number.isFinite(cost) || cost < 0) return { ok: false, reason: 'invalid-item' };
  const save = loadSave() || createSave();
  if (save.wallet < cost) return { ok: false, reason: 'funds', save };
  const spent = spendWallet(cost);
  if (!spent.success) return { ok: false, reason: 'funds', save: spent.save };
  const finalSave = apply();
  return { ok: true, save: finalSave };
}

export function buyPower(id) {
  const power = POWERUP_BY_ID[id];
  if (!power) return { ok: false, reason: 'invalid-item' };
  const save = loadSave() || createSave();
  if (save.inventory[id] >= 99) return { ok: false, reason: 'limit', save };
  return purchase(power.price, () =>
    updateSave((draft) => {
      draft.inventory[id] = Math.min(99, (draft.inventory[id] || 0) + 1);
      return true;
    }),
  );
}

export function buyHat(id) {
  const hat = HAT_BY_ID[id];
  if (!hat) return { ok: false, reason: 'invalid-item' };
  const save = loadSave() || createSave();
  if (save.ownedHats.includes(id)) return { ok: false, reason: 'owned', save };
  if (id === 'cap') {
    const finalSave = updateSave((draft) => {
      if (!draft.ownedHats.includes('cap')) draft.ownedHats.push('cap');
      return true;
    });
    return { ok: true, save: finalSave };
  }
  return purchase(hat.price, () =>
    updateSave((draft) => {
      if (!draft.ownedHats.includes(id)) draft.ownedHats.push(id);
      return true;
    }),
  );
}

export function equipHat(id) {
  const save = loadSave() || createSave();
  if (id !== null && (!HAT_BY_ID[id] || !save.ownedHats.includes(id))) return { ok: false, reason: 'locked', save };
  const finalSave = updateSave((draft) => {
    draft.equippedHat = id;
    return true;
  });
  return { ok: true, save: finalSave };
}

export function usePower(id) {
  const power = POWERUP_BY_ID[id];
  if (!power) return { ok: false, reason: 'invalid-item' };
  const save = loadSave() || createSave();
  if (!save.inventory[id]) return { ok: false, reason: 'empty', save };
  let success = false;
  const finalSave = updateSave((draft) => {
    if (!draft.inventory[id]) return false;
    draft.inventory[id] -= 1;
    success = true;
    return true;
  });
  return { ok: success, save: finalSave };
}

export function shopStatus(save = loadSave() || createSave()) {
  return {
    wallet: save.wallet,
    inventory: save.inventory,
    ownedHats: save.ownedHats,
    equippedHat: save.equippedHat,
  };
}
