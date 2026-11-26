import { animation } from '../core/animation.js';

export function entrance(scene, objects, options = {}) {
  const { fromY = 20, stagger = 45, duration = 360, category = 'menu' } = options;

  objects.forEach((object, index) => {
    if (!object || !object.setAlpha) return;
    const finalY = object.y;

    if (!animation.shouldAnimate(category)) {
      object.setAlpha(1);
      object.y = finalY;
      return;
    }

    object.setAlpha(0);
    object.y = finalY + fromY;
    animation.addTween(
      scene,
      { targets: object, y: finalY, alpha: 1, duration, delay: index * stagger, ease: 'Back.easeOut' },
      category,
      () => {
        object.setAlpha(1);
        object.y = finalY;
      },
    );
  });
}

export function hoverButton(scene, button, hovering = true) {
  const target = button.text;
  if (!target) return;

  scene.tweens.killTweensOf(target);
  animation.prune();

  if (!animation.shouldAnimate('menu')) {
    target.setScale(1);
    return;
  }

  animation.addTween(
    scene,
    { targets: target, scale: hovering ? 1.06 : 1, duration: 90, ease: 'Sine.easeOut' },
    'menu',
    () => target.setScale(1),
  );
}

export function pressButton(scene, button) {
  const target = button.text;
  if (!target || !animation.shouldAnimate('menu')) return;

  scene.tweens.killTweensOf(target);
  animation.prune();
  animation.addTween(
    scene,
    { targets: target, scale: 0.94, duration: 70, yoyo: true, ease: 'Sine.easeInOut' },
    'menu',
    () => target.setScale(1),
  );
}
