export function applyPixelPerfect(enabled) {
  const canvas = document.querySelector('#game canvas');
  if (canvas) canvas.style.imageRendering = enabled ? 'pixelated' : 'auto';
}

export function isFullscreen() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}

export function displayModeLabel(scene) {
  const mode = isFullscreen() ? 'Fullscreen' : 'Windowed';
  return `${mode} · Fit ${scene.scale.width}×${scene.scale.height}`;
}
