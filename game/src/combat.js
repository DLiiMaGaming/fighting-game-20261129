// combat.js — hit resolution: one function decides every exchange.
// Attacker active frames + defender body box overlap = a hit. A defender who
// is blocking AND facing the attacker takes chip damage and blockstun instead.
// A hit freezes both fighters briefly (hitstop) so the impact reads.

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function resolveAttacks(attacker, defender, fx) {
  if (attacker.moveHasHit) return null;
  const hitBox = attacker.attackHitBox();
  if (!hitBox) return null;
  const body = defender.bodyBox();
  if (!boxesOverlap(hitBox, body)) return null;
  // Blocking only works facing the attacker, on the ground, not while busy.
  const defenderFacingAttacker = (defender.facing === 1 && attacker.x > defender.x)
    || (defender.facing === -1 && attacker.x < defender.x);
  const blocked = defender.blocking && defender.onGround && defenderFacingAttacker
    && !['hitstun', 'blockstun', 'launched', 'down', 'ko'].includes(defender.state);
  const move = attacker.move;
  attacker.moveHasHit = true;
  defender.lastHitstun = move.hitstun;
  defender.lastBlockstun = move.blockstun;
  defender.takeHit(move, blocked);
  return { move, blocked, attacker, defender };
}

/** Apply the shared consequences of a landed hit: hitstop, sparks, shake, sound. */
export function applyHitFeel(result, game, fx, audio) {
  const { move, blocked, attacker, defender } = result;
  const cx = defender.x - defender.facing * defender.width * 0.3;
  const cy = defender.y - defender.height * 0.62;
  game.hitstop = blocked ? 2 : move.hitstop;
  if (blocked) {
    fx.spawnBlockSpark(cx, cy, defender.def.accent);
    audio.play('block');
  } else {
    fx.spawnHitSpark(cx, cy, move.spark, attacker.def.accent);
    fx.spawnDamageNumber(cx, cy - 26, move.damage, attacker.def.accent);
    if (move.spark !== 'small') game.shake = Math.max(game.shake, move.spark === 'burst' ? 9 : 6);
    audio.play(move.sound);
  }
  if (defender.health <= 0) game.shake = 12;
}
