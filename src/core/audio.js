// Tiny original WebAudio sound engine. No audio files are bundled.
// A context is created only after a user gesture to respect browser autoplay rules.

let context = null;
let masterGain = null;
let sfxGain = null;
let musicGain = null;
let installed = false;
let lastHoverAt = 0;

const state = {
  masterVolume: 90,
  musicVolume: 60,
  sfxVolume: 80,
  muted: false,
};

function applyGains() {
  if (!context) return;
  const now = context.currentTime;
  masterGain.gain.setTargetAtTime(state.muted ? 0 : state.masterVolume / 100, now, 0.01);
  sfxGain.gain.setTargetAtTime(state.sfxVolume / 100, now, 0.01);
  musicGain.gain.setTargetAtTime(state.musicVolume / 100, now, 0.01);
}

function ensureContext() {
  if (context) return context;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;

  context = new AudioContextClass();
  masterGain = context.createGain();
  sfxGain = context.createGain();
  musicGain = context.createGain();

  sfxGain.connect(masterGain);
  musicGain.connect(masterGain);
  masterGain.connect(context.destination);
  applyGains();
  return context;
}

function tone(frequency, duration, options = {}) {
  const ctx = ensureContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});

  const {
    type = 'square',
    gain = 0.05,
    delay = 0,
    slideTo = null,
    bus = sfxGain,
  } = options;

  const start = ctx.currentTime + delay;
  const end = start + duration;
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, end);

  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.linearRampToValueAtTime(gain, start + Math.min(0.008, duration / 3));
  envelope.gain.exponentialRampToValueAtTime(0.0001, end);

  oscillator.connect(envelope);
  envelope.connect(bus);
  oscillator.start(start);
  oscillator.stop(end + 0.02);
}

export const audioBridge = {
  apply(settings) {
    state.masterVolume = settings.masterVolume;
    state.musicVolume = settings.musicVolume;
    state.sfxVolume = settings.sfxVolume;
    state.muted = settings.muted;
    applyGains();
  },

  install() {
    if (installed || typeof window === 'undefined') return;
    installed = true;
    const unlock = () => this.unlock();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  },

  unlock() {
    const ctx = ensureContext();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  },

  hover() {
    const now = performance.now();
    if (now - lastHoverAt < 90) return;
    lastHoverAt = now;
    tone(660, 0.035, { gain: 0.022, type: 'square' });
  },

  click() {
    tone(880, 0.04, { gain: 0.045 });
    tone(1320, 0.045, { gain: 0.032, delay: 0.035 });
  },

  back() {
    tone(520, 0.09, { gain: 0.042, type: 'triangle', slideTo: 300 });
  },

  transition() {
    tone(300, 0.14, { gain: 0.03, type: 'triangle', slideTo: 720 });
  },

  toggle() {
    tone(1040, 0.03, { gain: 0.038 });
  },

  coin() {
    tone(988, 0.055, { gain: 0.05 });
    tone(1319, 0.055, { gain: 0.05, delay: 0.055 });
    tone(1568, 0.09, { gain: 0.045, delay: 0.11, type: 'triangle' });
  },

  checkpoint() {
    tone(659, 0.07, { gain: 0.04, type: 'triangle' });
    tone(880, 0.07, { gain: 0.04, type: 'triangle', delay: 0.07 });
    tone(1175, 0.12, { gain: 0.04, type: 'triangle', delay: 0.14 });
  },

  hurt() {
    tone(196, 0.14, { gain: 0.05, type: 'sawtooth', slideTo: 82 });
  },

  // Music bus is ready for future tracks. No music is bundled or implied.
  playMusic(_key) {},
  playSfx(_key) {},
};
