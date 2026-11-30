// fighter.js — one fighter: position, physics, state machine and the
// attack timeline (startup -> active -> recovery). A fighter is idle, walking,
// jumping, blocking, attacking, stunned, launched or down. The attack timeline
// is the heart of the game's feel: nothing hits before its startup ends.

import { GROUND_Y, GRAVITY } from './config.js';
import { moveForButton } from './moves.js';

export const FIGHTER_STATES = ['idle', 'walk', 'jump', 'block', 'attack', 'hitstun', 'blockstun', 'launched', 'down', 'ko'];

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.name = def.name;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.health = 100;
    this.state = 'idle';
    this.stateFrame = 0;
    this.move = null; // active MOVES entry while attacking
    this.moveFrame = 0;
    this.moveHasHit = false;
    this.roundsWon = 0;
    this.walkFrame = 0;
    this.blocking = false;
    this.onGround = true;
    this.koPose = false;
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }
  get airborne() { return !this.onGround; }
  get busy() { return ['attack', 'hitstun', 'blockstun', 'launched', 'down', 'ko'].includes(this.state); }

  /** Front edge of the body, in the direction the fighter faces. */
  get frontX() { return this.x + (this.facing * this.width) / 2; }

  reset(x, facing) {
    this.x = x; this.y = GROUND_Y; this.vx = 0; this.vy = 0;
    this.facing = facing; this.health = 100;
    this.state = 'idle'; this.stateFrame = 0;
    this.move = null; this.moveFrame = 0; this.moveHasHit = false;
    this.blocking = false; this.onGround = true; this.koPose = false;
  }

  startAttack(button) {
    this.move = moveForButton(button, this.airborne);
    this.moveFrame = 0;
    this.moveHasHit = false;
    this.state = 'attack';
    this.stateFrame = 0;
    this.vx = 0;
  }

  takeHit(move, blocked) {
    if (blocked) {
      this.health = Math.max(0, this.health - move.chip);
      this.state = 'blockstun';
      this.stateFrame = 0;
      this.vx = this.facing * -move.pushback * 0.5;
    } else {
      this.health = Math.max(0, this.health - move.damage);
      if (move.launch !== 0 && this.onGround) {
        this.state = 'launched';
        this.vy = move.launch;
        this.onGround = false;
      } else if (move.knockdown) {
        this.state = 'down';
      } else {
        this.state = 'hitstun';
      }
      this.stateFrame = 0;
      this.vx = this.facing * -move.pushback;
    }
    if (this.health <= 0) {
      this.state = 'ko';
      this.koPose = true;
      this.stateFrame = 0;
    }
  }

  /** Advance one frame from the player's intent. Called only while fighting. */
  update(intent, opponent) {
    this.stateFrame++;
    // Face the opponent whenever free to act.
    if (!this.busy) this.facing = opponent.x >= this.x ? 1 : -1;

    switch (this.state) {
      case 'idle':
      case 'walk': {
        this.blocking = intent.block && this.onGround;
        if (this.blocking) {
          this.state = 'block';
          this.stateFrame = 0;
          this.vx = 0;
        } else if (intent.attack) {
          this.startAttack(intent.attack);
        } else if (intent.jump && this.onGround) {
          this.vy = this.def.jumpVelocity;
          this.onGround = false;
          this.state = 'jump';
          this.stateFrame = 0;
          this.vx = intent.move * this.def.walkSpeed;
        } else if (intent.move !== 0) {
          this.state = 'walk';
          this.vx = intent.move * this.def.walkSpeed;
          this.walkFrame++;
        } else {
          this.state = 'idle';
          this.vx = 0;
        }
        break;
      }
      case 'block': {
        this.blocking = intent.block && this.onGround;
        if (!this.blocking) {
          this.state = 'idle';
          this.stateFrame = 0;
        } else if (intent.jump && this.onGround) {
          this.vy = this.def.jumpVelocity;
          this.onGround = false;
          this.state = 'jump';
          this.stateFrame = 0;
          this.blocking = false;
        }
        this.vx = 0;
        break;
      }
      case 'jump': {
        // Air control is light; an air attack is a diving knee.
        this.vx = intent.move * this.def.walkSpeed * 0.7 + (this.vx * 0.3);
        if (intent.attack && !this.move) this.startAttack(intent.attack);
        break;
      }
      case 'attack': {
        // Defensive: the move can only be null here if a landing cleared it;
        // never let a null move kill the game loop (v1 crashed exactly here
        // when a diving knee landed mid-attack: this.move.startup of null).
        if (!this.move) { this.state = this.onGround ? 'idle' : 'jump'; this.stateFrame = 0; break; }
        this.moveFrame++;
        const total = this.move.startup + this.move.active + this.move.recovery;
        // Small forward drift on heavy and sweep, none on jab.
        if (this.move.id === 'heavy' && this.moveFrame < this.move.startup) this.vx = this.facing * 1.1;
        else if (this.move.id === 'sweep' && this.moveFrame < this.move.startup) this.vx = this.facing * 1.4;
        else if (this.onGround) this.vx = 0;
        if (this.moveFrame >= total) {
          this.move = null;
          this.state = this.onGround ? 'idle' : 'jump';
          this.stateFrame = 0;
        }
        break;
      }
      case 'hitstun': {
        this.vx *= 0.8;
        if (this.stateFrame >= this.lastHitstun) {
          this.state = 'idle';
          this.stateFrame = 0;
        }
        break;
      }
      case 'blockstun': {
        this.vx *= 0.8;
        if (this.stateFrame >= this.lastBlockstun) {
          this.state = 'idle';
          this.stateFrame = 0;
        }
        break;
      }
      case 'launched': {
        if (this.onGround) {
          this.state = 'down';
          this.stateFrame = 0;
        }
        break;
      }
      case 'down': {
        this.vx = 0;
        if (this.stateFrame >= 34) {
          this.state = 'idle';
          this.stateFrame = 0;
        }
        break;
      }
      case 'ko': {
        this.vx = 0;
        break;
      }
    }

    // Physics: gravity, ground, arena walls.
    if (!this.onGround) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === 'jump') { this.state = 'idle'; this.stateFrame = 0; }
        if (this.state === 'launched') { this.state = 'down'; this.stateFrame = 0; }
        // An air attack that lands keeps its timeline: the attack case ends
        // it on the ground once its frames elapse. (v1 nulled the move
        // here, so the next tick read this.move.startup of null and the
        // whole game loop died — the game froze mid-match.)
        if (this.state !== 'attack') this.move = null;
      }
    }
    this.x += this.vx;
    this.x = Math.max(70, Math.min(1210, this.x));
  }

  /** Is the attack currently in its active (hitting) frames? */
  attackIsActive() {
    if (this.state !== 'attack' || !this.move) return false;
    return this.moveFrame >= this.move.startup && this.moveFrame < this.move.startup + this.move.active;
  }

  /** World-space hit box of the active attack, or null. */
  attackHitBox() {
    if (!this.attackIsActive()) return null;
    const reach = this.move.reach;
    const top = this.move.crouching ? this.y - 46 : this.y - this.height + 18;
    const bottom = this.y - 8;
    const x0 = this.facing === 1 ? this.frontX : this.frontX - reach;
    return { x: x0, y: top, w: reach, h: bottom - top };
  }

  /** Body box used for receiving hits. */
  bodyBox() {
    const crouch = this.state === 'block' || (this.move && this.move.crouching);
    const h = crouch ? this.height * 0.72 : this.height;
    return { x: this.x - this.width / 2, y: this.y - h, w: this.width, h };
  }
}
