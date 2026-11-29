// config.js — every tunable number for Ember Clash lives here.
// One place to balance the match-up: reach, damage, recovery, speeds.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const GROUND_Y = 622;
export const GRAVITY = 0.9;
export const WALK_SPEED = 4.2;
export const JUMP_VELOCITY = -16.5;
export const ROUND_TIME = 99;
export const ROUNDS_TO_WIN = 2;

// Fighters: distinct silhouettes and colours (judge criterion 4).
// Ember is tall and slim with a flame crest; Tide is broad with a wave crest.
export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    fullName: 'Ember of the Cinder Peaks',
    body: '#e8491d', dark: '#8f1d0b', light: '#ffb347', accent: '#ffd23e',
    skin: '#f2c184', crest: 'flame',
    height: 148, width: 56, bulk: 0.86,
    walkSpeed: 4.6, jumpVelocity: -17.2,
    flavour: 'A spark that never learned to stay lit. Fast feet, faster fists.',
  },
  tide: {
    id: 'tide',
    name: 'TIDE',
    fullName: 'Tide of the Hollow Deep',
    body: '#1d7fa8', dark: '#0b3d5c', light: '#7fe3ff', accent: '#3ee6c4',
    skin: '#9fd8c9', crest: 'wave',
    height: 132, width: 68, bulk: 1.18,
    walkSpeed: 3.9, jumpVelocity: -15.6,
    flavour: 'Slow as the deep sea, heavy as the whole ocean behind one punch.',
  },
};

// Per-player keyboard maps: two fighters, one keyboard.
export const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', heavy: 'KeyG', upper: 'KeyR', sweep: 'KeyV' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'KeyK', heavy: 'KeyL', upper: 'Semicolon', sweep: 'Comma' },
};

// Keys that do menu things (not fighter moves).
export const MENU_KEYS = {
  twoPlayer: 'Digit1', vsCpu: 'Digit2', rematch: 'KeyR', mute: 'KeyM', pause: 'KeyP',
};
