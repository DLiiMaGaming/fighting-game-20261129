// main.js — boot the game: wire the canvas, the input and the 60 fps loop.
// Also exposes a small debug handle (window.EMBER_CLASH) so the playtest can
// read the real state — phase, health, positions — without touching the game.

import { Game } from './game.js';
import { Input } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const game = new Game(canvas);
const input = new Input();
input.attach(canvas);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) applyShot(game, shot);

// Debug handle for the headless playtest: read-only state, no cheats.
window.EMBER_CLASH = {
  game,
  state() {
    return {
      phase: game.phase,
      round: game.round,
      timer: game.timer,
      mode: game.mode,
      paused: game.paused,
      hitstop: game.hitstop,
      p1: { x: Math.round(game.p1.x), y: Math.round(game.p1.y), health: game.p1.health, state: game.p1.state, roundsWon: game.p1.roundsWon },
      p2: { x: Math.round(game.p2.x), y: Math.round(game.p2.y), health: game.p2.health, state: game.p2.state, roundsWon: game.p2.roundsWon },
    };
  },
};

let last = performance.now();
function loop(now) {
  const dt = now - last;
  last = now;
  // Fixed 60 fps steps, so the game plays the same on any display.
  game._acc = (game._acc || 0) + dt;
  let steps = 0;
  while (game._acc >= 1000 / 60 && steps < 4) {
    game.tick(input);
    game._acc -= 1000 / 60;
    steps++;
  }
  if (steps === 4) game._acc = 0;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
