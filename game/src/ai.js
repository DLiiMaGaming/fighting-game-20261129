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
    this.crossDir = 0; // jump direction locked in when a cross-up starts
    this.crossed = false; // true once the cross-up has passed over the foe
    this.baitUntil = 0;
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
        // v2: vary the long-range approach — dash-in, cross-up, or walk in.
        this.plan = roll < 0.12 ? 'dashIn' : (roll < 0.24 ? 'crossUp' : (roll < 0.34 ? 'jumpIn' : 'approach'));
        if (this.plan === 'crossUp') { this.crossDir = dirToFoe; this.crossed = false; }
      } else if (dist > 110) {
        // v2: sometimes bait — step back, then jump in — or cross over a
        // blocking foe instead of poking into the guard.
        if (foe.state === 'block' && roll < 0.18) {
          this.plan = 'crossUp'; this.crossDir = dirToFoe; this.crossed = false;
        } else if (roll < 0.12) {
          this.plan = 'bait'; this.baitUntil = frame + 14 + Math.floor(this.rng() * 10);
        } else {
          this.plan = roll < 0.45 ? 'approach' : (roll < 0.6 ? 'jumpIn' : 'poke');
        }
      } else {
        this.plan = roll < 0.42 ? 'heavy' : (roll < 0.72 ? 'jab' : (roll < 0.86 ? 'upper' : 'sweep'));
      }
    }

    switch (this.plan) {
      case 'approach':
        out.move = dirToFoe;
        break;
      case 'dashIn':
        // v2: close the gap fast — jump in early, knee on the way down,
        // heavy the moment boots touch the ground.
        out.move = dirToFoe;
        if (self.onGround && dist > 130 && this.rng() < 0.35) out.jump = true;
        if (!self.onGround && dist < 140 && this.rng() < 0.6) out.attack = 'jab';
        if (self.onGround && dist <= 108 && this.rng() < 0.5) out.attack = 'heavy';
        break;
      case 'crossUp': {
        // v2: jump OVER the foe and sweep from behind. The jump direction
        // is locked at plan start so the AI commits to crossing over
        // instead of drifting back; the sweep fires once it has landed
        // on the far side.
        if (!this.crossed && ((this.crossDir === 1 && self.x > foe.x) || (this.crossDir === -1 && self.x < foe.x))) {
          this.crossed = true;
        }
        out.move = this.crossDir;
        if (self.onGround && !this.crossed && this.rng() < 0.3) out.jump = true;
        if (!self.onGround && dist < 120 && this.rng() < 0.4) out.attack = 'jab';
        if (self.onGround && this.crossed) {
          out.attack = 'sweep';
          this.planUntil = frame; // re-plan right after the sweep
        }
        break;
      }
      case 'bait':
        // v2: step back out of range, then jump in while the foe chases.
        if (frame < this.baitUntil) out.move = -dirToFoe;
        else {
          out.move = dirToFoe;
          if (self.onGround && dist > 120 && this.rng() < 0.3) out.jump = true;
          if (!self.onGround && dist < 130 && this.rng() < 0.5) out.attack = 'jab';
        }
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
