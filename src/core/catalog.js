// Pure data catalogues. No Phaser imports so they can be unit-tested in Node.

export const POWERUPS = [
  {
    id: 'shield',
    name: 'Shield',
    short: 'SHIELD',
    price: 20,
    duration: 0,
    color: 0x5b8def,
    description: 'Absorbs the next damage event. Lasts until used.',
  },
  {
    id: 'speed',
    name: 'Speed Boost',
    short: 'SPEED',
    price: 25,
    duration: 12000,
    color: 0x6cc24a,
    description: 'Run 45% faster for 12 seconds.',
  },
  {
    id: 'doubleJump',
    name: 'Double Jump',
    short: '2x JUMP',
    price: 35,
    duration: 18000,
    color: 0x8b5cf6,
    description: 'Allows one extra mid-air jump for 18 seconds.',
  },
  {
    id: 'heart',
    name: 'Heart Recovery',
    short: 'HEART',
    price: 15,
    duration: 0,
    color: 0xef476f,
    description: 'Instantly restores 2 hearts, up to your maximum.',
  },
  {
    id: 'magnet',
    name: 'Coin Magnet',
    short: 'MAGNET',
    price: 30,
    duration: 14000,
    color: 0xffe066,
    description: 'Pulls nearby coins toward you for 14 seconds.',
  },
  {
    id: 'invulnerability',
    name: 'Invulnerability',
    short: 'STAR',
    price: 45,
    duration: 7000,
    color: 0x2ec4b6,
    description: 'Ignore all damage for 7 seconds.',
  },
];

export const POWERUP_IDS = POWERUPS.map((item) => item.id);
export const POWERUP_BY_ID = Object.fromEntries(POWERUPS.map((item) => [item.id, item]));
export const POWER_KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX'];

// Eight original hats, drawn from simple pixel shapes in ui/sprites.js.
export const HATS = [
  { id: 'cap', name: 'Classic Cap', price: 0, color: 0x2ec4b6, shape: 'cap', description: 'The trusty teal cap.' },
  { id: 'explorer', name: 'Explorer Hat', price: 40, color: 0xb1803f, shape: 'explorer', description: 'For brave adventurers.' },
  { id: 'crown', name: 'Crown', price: 120, color: 0xffd54a, shape: 'crown', description: 'Wear your victory.' },
  { id: 'wizard', name: 'Wizard Hat', price: 90, color: 0x8b5cf6, shape: 'wizard', description: 'Pointy and mysterious.' },
  { id: 'pirate', name: 'Pirate Hat', price: 75, color: 0x2b2f45, shape: 'pirate', description: 'A treasure-hunter classic.' },
  { id: 'winter', name: 'Winter Hat', price: 55, color: 0xef476f, shape: 'winter', description: 'Warm even on Frozen Peaks.' },
  { id: 'shadow', name: 'Shadow Hood', price: 110, color: 0x39405e, shape: 'hood', description: 'Move unseen through the fortress.' },
  { id: 'golden', name: 'Golden Hat', price: 200, color: 0xffe066, shape: 'golden', description: 'The rarest accessory in the game.' },
];

export const HAT_IDS = HATS.map((hat) => hat.id);
export const HAT_BY_ID = Object.fromEntries(HATS.map((hat) => [hat.id, hat]));
