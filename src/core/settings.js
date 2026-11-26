import Phaser from 'phaser';

const STORAGE_KEY = 'mini-mario:settings:v1';
const K = Phaser.Input.Keyboard.KeyCodes;

// Placeholder only. Replace with the public repository URL when it exists.
export const GITHUB_URL = '';

export const ACTIONS = ['left', 'right', 'jump', 'pause'];
export const ANIMATION_SPEEDS = ['slow', 'normal', 'fast'];
export const TOUCH_MODES = ['auto', 'on', 'off'];
export const TOUCH_SIZES = [80, 100, 120, 140];
export const TOUCH_OPACITIES = [60, 75, 85, 100];
export const TOUCH_LAYOUTS = ['corners', 'low', 'compact'];
export const FPS_POSITIONS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

// New fields are additive, so existing v1 saves are migrated safely on load.
export const DEFAULT_SETTINGS = {
  masterVolume: 90,
  musicVolume: 60,
  sfxVolume: 80,
  muted: false,
  fullscreen: false,
  pixelPerfect: true,
  animationsEnabled: true,
  backgroundAnimations: true,
  menuAnimations: true,
  animationSpeed: 'normal',
  performanceMode: false,
  touchControls: 'auto',
  touchSize: 100,
  touchOpacity: 85,
  touchLayout: 'corners',
  vibration: true,
  fpsVisible: false,
  fpsPosition: 'top-left',
  fpsDebug: false,
  bindings: {
    left: K.A,
    right: K.D,
    jump: K.SPACE,
    pause: K.P,
  },
};

function clampNumber(value, min, max, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
}

function readBool(value, fallback) {
  return typeof value === 'boolean' ? value : fallback;
}

export function loadSettings() {
  let stored = {};
  try {
    stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
  } catch {
    stored = {};
  }

  const bindings = {};
  for (const action of ACTIONS) {
    const code = Number(stored.bindings && stored.bindings[action]);
    bindings[action] = Number.isInteger(code) && code > 0 ? code : DEFAULT_SETTINGS.bindings[action];
  }

  const touchSize = clampNumber(stored.touchSize, TOUCH_SIZES[0], TOUCH_SIZES[TOUCH_SIZES.length - 1], DEFAULT_SETTINGS.touchSize);
  const touchOpacity = clampNumber(
    stored.touchOpacity,
    TOUCH_OPACITIES[0],
    TOUCH_OPACITIES[TOUCH_OPACITIES.length - 1],
    DEFAULT_SETTINGS.touchOpacity,
  );

  return {
    masterVolume: clampNumber(stored.masterVolume, 0, 100, DEFAULT_SETTINGS.masterVolume),
    musicVolume: clampNumber(stored.musicVolume, 0, 100, DEFAULT_SETTINGS.musicVolume),
    sfxVolume: clampNumber(stored.sfxVolume, 0, 100, DEFAULT_SETTINGS.sfxVolume),
    muted: readBool(stored.muted, DEFAULT_SETTINGS.muted),
    fullscreen: readBool(stored.fullscreen, DEFAULT_SETTINGS.fullscreen),
    pixelPerfect: readBool(stored.pixelPerfect, DEFAULT_SETTINGS.pixelPerfect),
    animationsEnabled: readBool(stored.animationsEnabled, DEFAULT_SETTINGS.animationsEnabled),
    backgroundAnimations: readBool(stored.backgroundAnimations, DEFAULT_SETTINGS.backgroundAnimations),
    menuAnimations: readBool(stored.menuAnimations, DEFAULT_SETTINGS.menuAnimations),
    animationSpeed: ANIMATION_SPEEDS.includes(stored.animationSpeed) ? stored.animationSpeed : DEFAULT_SETTINGS.animationSpeed,
    performanceMode: readBool(stored.performanceMode, DEFAULT_SETTINGS.performanceMode),
    touchControls: TOUCH_MODES.includes(stored.touchControls) ? stored.touchControls : DEFAULT_SETTINGS.touchControls,
    touchSize: TOUCH_SIZES.includes(touchSize) ? touchSize : DEFAULT_SETTINGS.touchSize,
    touchOpacity: TOUCH_OPACITIES.includes(touchOpacity) ? touchOpacity : DEFAULT_SETTINGS.touchOpacity,
    touchLayout: TOUCH_LAYOUTS.includes(stored.touchLayout) ? stored.touchLayout : DEFAULT_SETTINGS.touchLayout,
    vibration: readBool(stored.vibration, DEFAULT_SETTINGS.vibration),
    fpsVisible: readBool(stored.fpsVisible, DEFAULT_SETTINGS.fpsVisible),
    fpsPosition: FPS_POSITIONS.includes(stored.fpsPosition) ? stored.fpsPosition : DEFAULT_SETTINGS.fpsPosition,
    fpsDebug: readBool(stored.fpsDebug, DEFAULT_SETTINGS.fpsDebug),
    bindings,
  };
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage can be disabled by the browser; settings still work for this session.
  }
}

export function resetSettings() {
  return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
}

// Resets only the touch/FPS display options, leaving key bindings and audio intact.
export function resetTouchSettings(settings) {
  return {
    ...settings,
    touchControls: DEFAULT_SETTINGS.touchControls,
    touchSize: DEFAULT_SETTINGS.touchSize,
    touchOpacity: DEFAULT_SETTINGS.touchOpacity,
    touchLayout: DEFAULT_SETTINGS.touchLayout,
    vibration: DEFAULT_SETTINGS.vibration,
  };
}

export function isBindable(code) {
  return Number.isInteger(code) && code > 0 && code !== K.ESC;
}

// If a key is already used, swap the two actions so duplicates are avoided.
export function setBinding(settings, action, code) {
  if (!ACTIONS.includes(action) || !isBindable(code)) return settings;

  const next = { ...settings, bindings: { ...settings.bindings } };
  const conflict = ACTIONS.find((other) => other !== action && next.bindings[other] === code);
  if (conflict) next.bindings[conflict] = settings.bindings[action];
  next.bindings[action] = code;
  return next;
}

const CODE_NAMES = {};
for (const [name, value] of Object.entries(K)) {
  if (typeof value === 'number' && CODE_NAMES[value] === undefined) CODE_NAMES[value] = name;
}

const PRETTY_NAMES = {
  SPACE: 'SPACE',
  ESC: 'ESC',
  ESCAPE: 'ESC',
  ENTER: 'ENTER',
  LEFT: '←',
  RIGHT: '→',
  UP: '↑',
  DOWN: '↓',
  SHIFT: 'SHIFT',
  CTRL: 'CTRL',
  ALT: 'ALT',
  TAB: 'TAB',
  BACKSPACE: 'BACKSPACE',
};

export function keyLabel(code) {
  const name = CODE_NAMES[code];
  if (!name) return `KEY ${code}`;
  if (PRETTY_NAMES[name]) return PRETTY_NAMES[name];
  if (name.startsWith('KEY_')) return name.slice(4);
  return name.replace(/_/g, ' ');
}
