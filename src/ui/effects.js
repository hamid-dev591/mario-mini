import { animation } from '../core/animation.js';
import { COLORS } from './theme.js';

export function coinBurst(scene, x, y) {
  if (!animation.shouldAnimate('effect')) return;

  const pieces = [
    scene.add.rectangle(-2, -13, 4, 10, COLORS.gold),
    scene.add.rectangle(-2, 3, 4, 10, COLORS.gold),
    scene.add.rectangle(-13, -2, 10, 4, COLORS.gold),
    scene.add.rectangle(3, -2, 10, 4, COLORS.gold),
  ];
  const burst = scene.add.container(x, y, pieces).setDepth(12);

  animation.addTween(
    scene,
    {
      targets: burst,
      alpha: 0,
      scale: 1.5,
      y: y - 14,
      duration: 280,
      ease: 'Quad.easeOut',
      onComplete: () => burst.destroy(),
    },
    'effect',
    () => burst.destroy(),
  );
}
