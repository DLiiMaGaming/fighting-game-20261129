// ai.js — a readable CPU opponent for vs-AI mode. It is a small state
// machine, not a frame-perfect bot: it walks into range, picks the move whose
// reach fits the gap, sometimes blocks, sometimes jumps in. It reacts to what
// the player is doing, so rounds reward reading it — and it can be beaten.

export class AiController {
  constructor() {
    this.thinkFrame = 0;
    this.plan = 'approach';
    this.planUntil = 0;
    this.blockUntil = 0;
    this.rng = Math.random;
  }

  /** Fill the same intent shape readPlayerIntent returns. */
  intent(self, foe, frame) {
    const dist = Math.abs(foe.x - self.x);
    const dirToFoe = foe.x > self.x ? 1 : -1;
    const out = { move: 0, jump: false, block: false, attack: null };
    if (self.busy || self.state === 'ko') return out;

    // Re-plan every ~24 frames, or when the current plan expires.
    if (frame >= this.planUntil) {
      this.planUntil = frame + 18 + Math.floor(this.rng() * 22);
      const roll = this.rng();
      if (foe.state === 'attack' && foe.move && foe.moveFrame < foe.move.startup && dist < 170 && roll < 0.55) {
        this.plan = 'block';
        this.blockUntil = frame + 14 + Math.floor(this.rng() * 14);
      } else if (dist > 240) {
        this.plan = roll < 0.14 ? 'jumpIn' : 'approach';
      } else if (dist > 110) {
        this.plan = roll < 0.45 ? 'approach' : (roll < 0.6 ? 'jumpIn' : 'poke');
      } else {
        this.plan = roll < 0.42 ? 'heavy' : (roll < 0.72 ? 'jab' : (roll < 0.86 ? 'upper' : 'sweep'));
      }
    }

    switch (this.plan) {
      case 'approach':
        out.move = dirToFoe;
        break;
      case 'jumpIn':
        out.move = dirToFoe;
        if (self.onGround && dist > 120 && this.rng() < 0.2) out.jump = true;
        if (!self.onGround && dist < 130 && this.rng() < 0.5) out.attack = 'jab';
        break;
      case 'block':
        out.block = frame < this.blockUntil;
        break;
      case 'poke':
        // Walk into jab range, then jab once.
        if (dist > 84) out.move = dirToFoe;
        else if (this.rng() < 0.25) out.attack = 'jab';
        break;
      case 'jab':
        if (dist <= 84) out.attack = 'jab';
        else out.move = dirToFoe;
        break;
      case 'heavy':
        if (dist <= 108) out.attack = 'heavy';
        else out.move = dirToFoe;
        break;
      case 'upper':
        if (dist <= 70 && foe.airborne) out.attack = 'upper';
        else if (dist <= 70 && this.rng() < 0.3) out.attack = 'upper';
        else out.move = dirToFoe;
        break;
      case 'sweep':
        if (dist <= 98) out.attack = 'sweep';
        else out.move = dirToFoe;
        break;
      default:
        out.move = dirToFoe;
    }
    return out;
  }
}
