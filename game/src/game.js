// game.js — the match itself: title screen, round intros, the fight loop,
// round ends (K.O. / time up), best-of-3 match end, and rematch.
// Hitstop freezes the whole update for a few frames so hits land (criterion 3).

import { CANVAS_W, CANVAS_H, GROUND_Y, ROUND_TIME, ROUNDS_TO_WIN, FIGHTERS, CONTROLS, MENU_KEYS } from './config.js';
import { Fighter } from './fighter.js';
import { readPlayerIntent } from './input.js';
import { resolveAttacks, applyHitFeel } from './combat.js';
import { AiController } from './ai.js';
import { Effects } from './effects.js';
import { AudioEngine } from './audio.js';
import { Renderer } from './render.js';

export const PHASES = ['title', 'intro', 'fight', 'roundEnd', 'matchEnd'];

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.renderer = new Renderer(this.ctx);
    this.audio = new AudioEngine();
    this.fx = new Effects();
    this.ai = new AiController();
    this.phase = 'title';
    this.phaseFrame = 0;
    this.frame = 0;
    this.round = 1;
    this.timer = ROUND_TIME;
    this.timerFrame = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.mode = '2p'; // '2p' or 'cpu'
    this.roundWinner = null;
    this.matchWinner = null;
    this.announce = null;
    this.announceSub = null;
    this.p1 = new Fighter(FIGHTERS.ember, 420, 1);
    this.p2 = new Fighter(FIGHTERS.tide, 860, -1);
    this.paused = false;
  }

  startMatch(mode) {
    this.mode = mode;
    this.round = 1;
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.startRound();
  }

  startRound() {
    this.p1.reset(420, 1);
    this.p2.reset(860, -1);
    this.timer = ROUND_TIME;
    this.timerFrame = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.roundWinner = null;
    this.phase = 'intro';
    this.phaseFrame = 0;
    this.announce = `ROUND ${this.round}`;
    this.announceSub = this.round === 1 ? 'FIGHT!' : 'FIGHT!';
    this.audio.play('round');
  }

  endRound(winner, reason) {
    this.roundWinner = winner;
    winner.roundsWon += 1;
    this.phase = 'roundEnd';
    this.phaseFrame = 0;
    this.announce = reason === 'ko' ? 'K.O.!' : 'TIME UP!';
    this.announceSub = `${winner.name} takes round ${this.round}`;
    this.audio.play('ko');
    if (winner.roundsWon >= ROUNDS_TO_WIN) {
      this.matchWinner = winner;
    }
  }

  endMatch() {
    this.phase = 'matchEnd';
    this.phaseFrame = 0;
  }

  /** One tick: input -> update -> draw. `input` is the shared Input instance. */
  tick(input) {
    this.frame++;
    this.phaseFrame++;
    if (input.wasPressed(MENU_KEYS.mute)) this.audio.toggleMute();
    if (this.phase === 'fight' && input.wasPressed(MENU_KEYS.pause)) this.paused = !this.paused;

    if (this.phase === 'title') this.tickTitle(input);
    else if (this.phase === 'intro') { if (this.phaseFrame > 70) { this.phase = 'fight'; this.phaseFrame = 0; this.announce = null; } }
    else if (this.phase === 'fight') { if (!this.paused) this.tickFight(input); }
    else if (this.phase === 'roundEnd') {
      if (this.phaseFrame > 130) {
        if (this.matchWinner) this.endMatch();
        else { this.round += 1; this.startRound(); }
      }
    } else if (this.phase === 'matchEnd') {
      if (input.wasPressed(MENU_KEYS.rematch) || this.clickedRematch(input)) this.startMatch(this.mode);
    }
    this.draw(input);
    input.endFrame();
  }

  clickedRematch(input) {
    if (!input.takeClick()) return false;
    const m = input.mouse;
    return m.x >= 490 && m.x <= 790 && m.y >= 430 && m.y <= 490;
  }

  tickTitle(input) {
    const start2p = input.wasPressed(MENU_KEYS.twoPlayer);
    const startCpu = input.wasPressed(MENU_KEYS.vsCpu);
    if (input.takeClick()) {
      const m = input.mouse;
      if (m.x >= 340 && m.x <= 620 && m.y >= 380 && m.y <= 444) this.startMatch('2p');
      else if (m.x >= 660 && m.x <= 940 && m.y >= 380 && m.y <= 444) this.startMatch('cpu');
    } else if (start2p) this.startMatch('2p');
    else if (startCpu) this.startMatch('cpu');
  }

  tickFight(input) {
    // Hitstop: freeze everything for a few frames after a clean hit.
    if (this.hitstop > 0) { this.hitstop--; return; }
    // Screen shake decays.
    this.shake *= 0.86;
    if (this.shake < 0.4) this.shake = 0;

    // Timer ticks once per 60 frames.
    this.timerFrame++;
    if (this.timerFrame >= 60) {
      this.timerFrame = 0;
      this.timer -= 1;
    }

    const intent1 = readPlayerIntent(input, CONTROLS.p1);
    const intent2 = this.mode === 'cpu'
      ? this.ai.intent(this.p2, this.p1, this.frame)
      : readPlayerIntent(input, CONTROLS.p2);
    this.p1.update(intent1, this.p2);
    this.p2.update(intent2, this.p1);

    // Push fighters apart when their bodies overlap.
    this.separateBodies();

    // Resolve hits both ways (a trade is possible).
    const r1 = resolveAttacks(this.p1, this.p2, this.fx);
    const r2 = resolveAttacks(this.p2, this.p1, this.fx);
    if (r1) applyHitFeel(r1, this, this.fx, this.audio);
    if (r2) applyHitFeel(r2, this, this.fx, this.audio);

    this.fx.update();

    // Round end by K.O.
    if (this.p1.health <= 0 || this.p2.health <= 0) {
      const winner = this.p1.health <= 0 ? this.p2 : this.p1;
      this.endRound(winner, 'ko');
      return;
    }
    // Round end by time.
    if (this.timer <= 0) {
      let winner;
      if (this.p1.health === this.p2.health) winner = this.p1.health >= this.p2.health ? this.p1 : this.p2;
      else winner = this.p1.health > this.p2.health ? this.p1 : this.p2;
      this.endRound(winner, 'time');
    }
  }

  separateBodies() {
    const a = this.p1.bodyBox();
    const b = this.p2.bodyBox();
    const overlap = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    if (overlap > 0 && this.p1.onGround && this.p2.onGround) {
      const push = overlap / 2 + 0.5;
      const dir = this.p1.x < this.p2.x ? -1 : 1;
      this.p1.x = Math.max(70, this.p1.x + dir * push);
      this.p2.x = Math.min(1210, this.p2.x - dir * push);
    }
  }

  draw(input) {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0.4) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    if (this.phase === 'title') {
      this.renderer.drawTitle(this.frame, input.mouse, this.p1, this.p2);
      ctx.restore();
      return;
    }
    this.renderer.drawStage(this.frame);
    // Fighters: draw the one behind first (lower y first is enough here).
    this.renderer.drawFighter(this.p1, this.frame);
    this.renderer.drawFighter(this.p2, this.frame);
    this.fx.draw(ctx);
    this.renderer.drawHud(this.p1, this.p2, this.timer, this.round, this.phase);
    if (this.phase === 'intro' && this.announce) {
      this.renderer.drawCenterText(this.announce, this.phaseFrame > 40 ? 'FIGHT!' : null, '#ffd23e');
    }
    if (this.phase === 'roundEnd' && this.announce) {
      this.renderer.drawCenterText(this.announce, this.announceSub, '#ff5a3c');
    }
    if (this.phase === 'matchEnd' && this.matchWinner) {
      this.renderer.drawMatchEnd(this.matchWinner.name, this.matchWinner.def.accent, input.mouse);
    }
    if (this.paused && this.phase === 'fight') {
      ctx.fillStyle = 'rgba(8, 4, 12, 0.5)';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      this.renderer.drawCenterText('PAUSED', 'press P to resume', '#ffffff');
    }
    if (this.audio.muted) {
      ctx.textAlign = 'right';
      ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillText('MUTED (M)', CANVAS_W - 16, CANVAS_H - 16);
    }
    ctx.restore();
  }
}
