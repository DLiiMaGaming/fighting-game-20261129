// input.js — keyboard state for two fighters on one keyboard, plus mouse
// clicks for the menu. Tracks held keys and fresh presses (edge-triggered),
// so an attack comes out exactly when the player means it (criterion 3).

export class Input {
  constructor() {
    this.held = new Set();
    this.pressed = new Set(); // keys pressed since the last consume
    this.mouse = { x: 0, y: 0, clicked: false };
    this.onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
    };
    this.onKeyUp = (e) => this.held.delete(e.code);
    this.onMouseMove = (e) => {
      const r = e.target.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (e.target.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (e.target.height / r.height);
    };
    this.onMouseDown = (e) => {
      this.onMouseMove(e);
      this.mouse.clicked = true;
    };
  }

  attach(canvas) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
  }

  /** True once for the frame the key went down. */
  wasPressed(code) {
    return this.pressed.has(code);
  }

  /** True while the key is held down. */
  isHeld(code) {
    return this.held.has(code);
  }

  /** Consume the click (menu buttons read it once). */
  takeClick() {
    const c = this.mouse.clicked;
    this.mouse.clicked = false;
    return c;
  }

  /** Call at the end of every frame: fresh presses live exactly one frame. */
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}

/** Read one player's intent from the keyboard for this frame. */
export function readPlayerIntent(input, map) {
  const left = input.isHeld(map.left);
  const right = input.isHeld(map.right);
  let attack = null;
  if (input.wasPressed(map.jab)) attack = 'jab';
  else if (input.wasPressed(map.heavy)) attack = 'heavy';
  else if (input.wasPressed(map.upper)) attack = 'upper';
  else if (input.wasPressed(map.sweep)) attack = 'sweep';
  return {
    move: (right ? 1 : 0) - (left ? 1 : 0),
    jump: input.wasPressed(map.jump),
    block: input.isHeld(map.block),
    attack,
  };
}
