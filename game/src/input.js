// Keyboard and mouse: which keys are held, where the pointer is, and the clicks
// and key presses the game loop has not handled yet.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_GATHER = 4;
export const ACTION_EAT = 8;
export const ACTION_CRAFT_MENU = 16;

/** Track input on `canvas` and expose it to the loop. */
export function createInput(canvas) {
  const keys = new Set();
  const clicks = [];
  let mouseX = 0;
  let mouseY = 0;
  const pressed = new Set();

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  window.addEventListener('keydown', (event) => {
    const k = keyName(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (!event.repeat) pressed.add(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(keyName(event));
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = event.clientX - rect.left;
    mouseY = event.clientY - rect.top;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    clicks.push({ x: event.clientX - rect.left, y: event.clientY - rect.top, button: event.button });
  });
  window.addEventListener('blur', () => keys.clear());

  /** -1..1 movement pair from WASD or the arrow keys. */
  function direction() {
    const x = (keys.has('d') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('a') || keys.has('ArrowLeft') ? 1 : 0);
    const y = (keys.has('s') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('w') || keys.has('ArrowUp') ? 1 : 0);
    return { x, y };
  }

  /** One-shot actions pressed since the last call; clears them. */
  function takeActions() {
    let flags = 0;
    if (pressed.has(' ') || pressed.has('Enter')) flags |= ACTION_CONFIRM;
    if (pressed.has('p') || pressed.has('Escape')) flags |= ACTION_PAUSE;
    if (pressed.has('e')) flags |= ACTION_GATHER;
    if (pressed.has('q')) flags |= ACTION_EAT;
    if (pressed.has('c') || pressed.has('Tab')) flags |= ACTION_CRAFT_MENU;
    pressed.clear();
    return flags;
  }

  /** Craft keys 1-5 pressed since the last call, as recipe ids. */
  function takeCraftKeys() {
    const out = [];
    for (const k of ['1', '2', '3', '4', '5']) {
      if (pressed.has(k)) out.push(k);
    }
    return out;
  }

  /** 'r' pressed since the last call, for restarting after game over. */
  function takeRestart() {
    const hit = pressed.has('r');
    return hit;
  }

  /** Clicks since the last call, in canvas pixels. */
  function takeClicks() {
    return clicks.splice(0, clicks.length);
  }

  function mouse() {
    return { x: mouseX, y: mouseY };
  }

  return { direction, takeActions, takeCraftKeys, takeRestart, takeClicks, mouse, keys };
}
