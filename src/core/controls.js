// Phaser's JustDown helper reads and clears `_justDown`. This adapter lets the
// existing Player.update work with keyboard and touch input at the same time.
function combineKey(keyboardKey, virtualKey) {
  return {
    get isDown() {
      return !!(keyboardKey && keyboardKey.isDown) || !!(virtualKey && virtualKey.isDown);
    },
    get isUp() {
      return !this.isDown;
    },
    get _justDown() {
      const fromKeyboard = !!(keyboardKey && keyboardKey._justDown);
      const fromTouch = !!(virtualKey && virtualKey._justDown);
      if (keyboardKey) keyboardKey._justDown = false;
      if (virtualKey) virtualKey._justDown = false;
      return fromKeyboard || fromTouch;
    },
    set _justDown(value) {
      if (keyboardKey) keyboardKey._justDown = value;
      if (virtualKey) virtualKey._justDown = value;
    },
  };
}

export function createGameControls(keys, virtualKeys) {
  return {
    left: combineKey(keys.left, virtualKeys.left),
    right: combineKey(keys.right, virtualKeys.right),
    jump: combineKey(keys.jump, virtualKeys.jump),
  };
}
