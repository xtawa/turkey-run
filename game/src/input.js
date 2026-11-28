// Keyboard and mouse input: one object the game polls each frame, with edge
// detection (pressed this frame) so a jump or a restart never double-fires.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // keys pressed since the last poll
  let jumpQueued = false; // a jump asked for (key, click or tap)
  let startQueued = false; // Enter / click asking to start or restart
  let dashQueued = false;

  function isJumpKey(code) {
    return code === 'Space' || code === 'ArrowUp' || code === 'KeyW';
  }
  function isDashKey(code) {
    return code === 'ShiftLeft' || code === 'ShiftRight' || code === 'ArrowRight' || code === 'KeyD';
  }
  function isLeftKey(code) {
    return code === 'ArrowLeft' || code === 'KeyA';
  }
  function isStartKey(code) {
    return code === 'Enter' || code === 'NumpadEnter';
  }

  function onKeyDown(event) {
    if (isJumpKey(event.code) || isDashKey(event.code) || isLeftKey(event.code) || isStartKey(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.code);
    pressed.add(event.code);
    if (isJumpKey(event.code)) jumpQueued = true;
    if (isDashKey(event.code)) dashQueued = true;
    if (isStartKey(event.code)) startQueued = true;
  }
  function onKeyUp(event) {
    keys.delete(event.code);
  }
  function onPointerDown(event) {
    // A click or tap anywhere jumps; on a menu screen it starts the run.
    event.preventDefault();
    jumpQueued = true;
    startQueued = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** Held: is the left shuffle key down? */
    get left() {
      return keys.has('ArrowLeft') || keys.has('KeyA');
    },
    /** Held: is the right shuffle / dash key down? */
    get right() {
      return keys.has('ArrowRight') || keys.has('KeyD');
    },
    /** Held: is a jump key down right now (for variable jump height)? */
    get jumpHeld() {
      return keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW');
    },
    /** Pressed since the last poll: did the player ask to jump? */
    takeJump() {
      const asked = jumpQueued;
      jumpQueued = false;
      return asked;
    },
    /** Pressed since the last poll: did the player ask to dash? */
    takeDash() {
      const asked = dashQueued;
      dashQueued = false;
      return asked;
    },
    /** Pressed since the last poll: did the player ask to start / restart? */
    takeStart() {
      const asked = startQueued;
      startQueued = false;
      return asked;
    },
    /** Was this key pressed since the last poll? (used for M to mute.) */
    wasPressed(code) {
      return pressed.has(code);
    },
    /** Clear the per-frame pressed set; called once per frame by the loop. */
    endFrame() {
      pressed.clear();
    },
  };
}
