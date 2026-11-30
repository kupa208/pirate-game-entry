// Blacktide — keyboard and mouse state, read once per frame by the
// game loop. The canvas owns the listeners; the game reads this object.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressedSet: new Set(), // keydown taps: keyup never clears these
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicked: false, // set on mousedown, cleared by the loop after use
    wheel: 0,
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    input.keys.add(event.code);
    input.pressedSet.add(event.code);
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.code));
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    input.mouseDown = true;
    input.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  input.held = (code) => input.keys.has(code);
  input.pressed = (code) => {
    if (!input.pressedSet.has(code)) return false;
    input.pressedSet.delete(code);
    return true;
  };
  return input;
}
