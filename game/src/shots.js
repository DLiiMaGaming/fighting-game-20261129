// shots.js — deterministic screenshot staging. A `?shot=` URL parameter puts
// the game into a chosen, fully-rendered moment so the screenshots are real
// renders of the game's own code: the cover shows both fighters mid-fight
// with health bars, one shows the K.O. round end, one a clash of heavies.
// Nothing here edits pixels after the fact; it only drives the real game.

import { FIGHTERS } from './config.js';

export function applyShot(game, name) {
  const fx = game.fx;
  if (name === 'title') {
    game.phase = 'title';
    return;
  }
  if (name === 'cover') {
    // Mid-round, both fighters close, Ember's heavy just connected: sparks fly.
    game.startMatch('cpu');
    game.phase = 'fight';
    game.phaseFrame = 30;
    game.p1.x = 560; game.p2.x = 700;
    game.p1.facing = 1; game.p2.facing = -1;
    game.p1.health = 82; game.p2.health = 64;
    game.timer = 71;
    game.p1.startAttack('heavy');
    game.p1.moveFrame = 11; // first active frame
    game.p2.blocking = false;
    fx.spawnHitSpark(690, 500, 'big', FIGHTERS.ember.accent);
    fx.spawnDamageNumber(690, 460, 11, FIGHTERS.ember.accent);
    game.hitstop = 0;
    return;
  }
  if (name === 'ko') {
    // Round over: Tide is down, Ember stands over the K.O. banner.
    game.startMatch('2p');
    game.phase = 'fight';
    game.p2.health = 0;
    game.p2.state = 'ko';
    game.p2.koPose = true;
    game.p2.x = 780;
    game.p1.x = 620; game.p1.facing = 1;
    game.p1.health = 58;
    game.timer = 43;
    game.endRound(game.p1, 'ko');
    game.phaseFrame = 40;
    return;
  }
  if (name === 'clash') {
    // Both heavies out at once, sparks between them, health bars chipped.
    game.startMatch('2p');
    game.phase = 'fight';
    game.p1.x = 540; game.p2.x = 720;
    game.p1.facing = 1; game.p2.facing = -1;
    game.p1.health = 74; game.p2.health = 71;
    game.p1.roundsWon = 1; game.p2.roundsWon = 0;
    game.timer = 58;
    game.round = 2;
    game.p1.startAttack('heavy');
    game.p1.moveFrame = 12;
    game.p2.startAttack('heavy');
    game.p2.moveFrame = 12;
    fx.spawnHitSpark(640, 500, 'burst', '#ffd23e');
    fx.spawnHitSpark(620, 520, 'big', FIGHTERS.tide.accent);
    return;
  }
}
