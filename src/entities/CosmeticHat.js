import { HAT_BY_ID } from '../core/catalog.js';
import { animation } from '../core/animation.js';

// A hat is a separate sprite that tracks the player every frame, including
// direction, jumping, falling and walk bob. Cosmetics never change gameplay.
export class CosmeticHat {
  constructor(scene, player, hatId) {
    this.scene = scene;
    this.player = player;
    this.sprite = null;
    this.setHat(hatId);
  }

  setHat(hatId) {
    if (this.sprite) {
      this.sprite.destroy();
      this.sprite = null;
    }
    if (!hatId || !HAT_BY_ID[hatId]) return;
    this.hatId = hatId;
    this.sprite = this.scene.add.image(this.player.x, this.player.y, `hat-${hatId}`)
      .setOrigin(0.5, 1)
      .setDepth(7)
      .setFlipX(this.player.flipX);
  }

  update(now) {
    if (!this.sprite || !this.player.active) return;
    let offset = 0;
    if (animation.enabled) {
      if (!this.player.body.blocked.down && !this.player.body.touching.down) {
        offset = this.player.body.velocity.y < 0 ? -2 : 1;
      } else if (Math.abs(this.player.body.velocity.x) > 20) {
        offset = Math.sin(now / 70) * 0.8;
      }
    }
    this.sprite.setPosition(this.player.x, this.player.y - 8 + offset);
    this.sprite.setFlipX(this.player.flipX);
    this.sprite.setVisible(this.player.visible);
    this.sprite.setAlpha(this.player.alpha);
  }

  destroy() {
    if (this.sprite) this.sprite.destroy();
    this.sprite = null;
  }
}
