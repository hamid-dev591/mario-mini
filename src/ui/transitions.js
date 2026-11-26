import { animation } from '../core/animation.js';
import { audioBridge } from '../core/audio.js';

export function transitionTo(scene, key, data) {
  if (scene.transitioning) return;
  scene.transitioning = true;

  audioBridge.unlock();
  audioBridge.transition();

  if (!animation.shouldAnimate('menu')) {
    scene.scene.start(key, data);
    return;
  }

  scene.cameras.main.fadeOut(animation.duration(160, 'menu'), 8, 14, 30);
  scene.cameras.main.once('camerafadeoutcomplete', () => {
    scene.scene.start(key, data);
  });
}
