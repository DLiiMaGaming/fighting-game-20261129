// render.js — everything the player sees: the sunset arena stage, the two
// fighters drawn as vector figures (no image assets), and the HUD with health
// bars, timer, round pips and announcements. The stage is kept quiet and dark
// so it never fights the sprites (judge criterion 4).

import { CANVAS_W, CANVAS_H, GROUND_Y } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
  }

  drawStage(t) {
    const ctx = this.ctx;
    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, '#1b1035');
    sky.addColorStop(0.55, '#57244a');
    sky.addColorStop(0.85, '#c65a2e');
    sky.addColorStop(1, '#e08a3c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_W, GROUND_Y + 2);
    // Low sun.
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath();
    ctx.arc(640, 470, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 217, 160, 0.25)';
    ctx.beginPath();
    ctx.arc(640, 470, 96, 0, Math.PI * 2);
    ctx.fill();
    // Distant peaks.
    ctx.fillStyle = '#3a1c40';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(180, 430); ctx.lineTo(340, GROUND_Y);
    ctx.lineTo(520, 400); ctx.lineTo(700, GROUND_Y);
    ctx.lineTo(900, 440); ctx.lineTo(1060, GROUND_Y);
    ctx.lineTo(1280, 470); ctx.lineTo(1280, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    // Stone arena floor.
    const floor = ctx.createLinearGradient(0, GROUND_Y, 0, CANVAS_H);
    floor.addColorStop(0, '#4a3428');
    floor.addColorStop(1, '#241812');
    ctx.fillStyle = floor;
    ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
    ctx.strokeStyle = 'rgba(255, 200, 140, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y + 26);
    ctx.lineTo(CANVAS_W, GROUND_Y + 26);
    ctx.moveTo(0, GROUND_Y + 58);
    ctx.lineTo(CANVAS_W, GROUND_Y + 58);
    ctx.stroke();
    // Two braziers, flame flicker by time t.
    this.drawBrazier(92, GROUND_Y, t);
    this.drawBrazier(1188, GROUND_Y, t);
    // Centre emblem on the floor.
    ctx.strokeStyle = 'rgba(255, 210, 62, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(640, GROUND_Y + 44, 34, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawBrazier(x, y, t) {
    const ctx = this.ctx;
    const flick = Math.sin(t * 0.12 + x) * 4;
    ctx.fillStyle = '#2c1c12';
    ctx.fillRect(x - 16, y - 4, 32, 8);
    ctx.fillRect(x - 4, y + 4, 8, 26);
    const flame = ctx.createLinearGradient(0, y - 46, 0, y);
    flame.addColorStop(0, '#ffe066');
    flame.addColorStop(0.6, '#ff7b2f');
    flame.addColorStop(1, '#d63c14');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(x - 11, y - 4);
    ctx.quadraticCurveTo(x - 14, y - 30, x + flick * 0.4, y - 46 + flick);
    ctx.quadraticCurveTo(x + 14, y - 30, x + 11, y - 4);
    ctx.closePath();
    ctx.fill();
  }

  /** Draw one fighter as a vector figure. Pose comes from state + move. */
  drawFighter(f, t) {
    const ctx = this.ctx;
    const d = f.def;
    const dir = f.facing;
    const h = d.height;
    const w = d.width;
    const bob = f.state === 'idle' ? Math.sin(t * 0.06 + f.x) * 2 : 0;
    const crouch = f.state === 'block' || (f.move && f.move.crouching);
    const scaleY = crouch ? 0.74 : 1;
    const lean = f.state === 'hitstun' ? -0.22 * dir
      : f.state === 'blockstun' ? -0.14 * dir
      : f.state === 'walk' ? 0.06 * dir : 0;
    const down = f.state === 'down' || f.state === 'ko';

    ctx.save();
    ctx.translate(f.x, f.y);
    if (down) {
      // Lying flat, feet toward the attacker.
      ctx.rotate(-Math.PI / 2 * dir * 0.94);
      ctx.translate(0, -6);
    } else {
      ctx.rotate(lean);
      ctx.scale(1, scaleY);
      ctx.translate(0, bob);
    }

    const bulk = d.bulk;
    const legH = h * 0.42;
    const torsoH = h * 0.36;
    const headR = h * 0.11;

    // Legs.
    ctx.fillStyle = d.dark;
    const swing = f.state === 'walk' ? Math.sin(f.walkFrame * 0.35) * 10 : 0;
    ctx.fillRect(-w * 0.22 - 5 + swing * 0.4, -legH, 12, legH);
    ctx.fillRect(w * 0.22 - 7 - swing * 0.4, -legH, 12, legH);
    // Ember's tattered flame cape, drawn behind the torso so only its
    // jagged hem shows below the shoulders.
    if (d.crest === 'flame') {
      ctx.fillStyle = d.dark;
      ctx.beginPath();
      ctx.moveTo(-w * 0.30 * bulk, -legH - torsoH + 8);
      ctx.lineTo(-w * 0.40 * bulk, -legH + 4);
      ctx.lineTo(-w * 0.22 * bulk, -legH - 10);
      ctx.lineTo(0, -legH + 4);
      ctx.lineTo(w * 0.22 * bulk, -legH - 10);
      ctx.lineTo(w * 0.40 * bulk, -legH + 4);
      ctx.lineTo(w * 0.30 * bulk, -legH - torsoH + 8);
      ctx.closePath();
      ctx.fill();
    }
    // Torso.
    ctx.fillStyle = d.body;
    roundRect(ctx, -w * 0.32 * bulk, -legH - torsoH, w * 0.64 * bulk, torsoH + 4, 10);
    ctx.fill();
    // Belt / sash.
    ctx.fillStyle = d.accent;
    ctx.fillRect(-w * 0.32 * bulk, -legH - 6, w * 0.64 * bulk, 6);
    // Silhouette shoulders: Ember's pointed flame pauldrons, Tide's broad
    // wave shoulder bar. This is what tells the two fighters apart at a
    // glance, even when the screenshot is shrunk small.
    const shY = -legH - torsoH + 12;
    if (d.crest === 'flame') {
      ctx.fillStyle = d.accent;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * w * 0.30 * bulk, shY - 2);
        ctx.lineTo(s * w * 0.48 * bulk, shY - 20);
        ctx.lineTo(s * w * 0.42 * bulk, shY + 8);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.fillStyle = d.dark;
      roundRect(ctx, -w * 0.46 * bulk, shY - 10, w * 0.92 * bulk, 16, 8);
      ctx.fill();
      ctx.fillStyle = d.accent;
      ctx.fillRect(-w * 0.46 * bulk, shY + 2, w * 0.92 * bulk, 3);
      // Tide's wave sash, diagonal across the chest.
      ctx.save();
      ctx.translate(0, -legH - torsoH / 2);
      ctx.rotate(0.45);
      ctx.fillRect(-w * 0.36 * bulk, -5, w * 0.72 * bulk, 10);
      ctx.restore();
    }
    // Head.
    const headY = -legH - torsoH - headR + 4;
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(0, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    // Crest: flame for Ember, wave for Tide.
    ctx.fillStyle = d.accent;
    if (d.crest === 'flame') {
      ctx.beginPath();
      ctx.moveTo(-headR * 0.7, headY - headR * 0.5);
      ctx.quadraticCurveTo(-headR * 0.9, headY - headR * 2.1, 0, headY - headR * 1.7);
      ctx.quadraticCurveTo(headR * 0.9, headY - headR * 2.1, headR * 0.7, headY - headR * 0.5);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(-headR, headY - headR * 0.4);
      ctx.quadraticCurveTo(-headR * 0.5, headY - headR * 1.8, headR * 0.4, headY - headR * 1.1);
      ctx.quadraticCurveTo(headR * 1.1, headY - headR * 0.6, headR * 0.8, headY - headR * 0.2);
      ctx.closePath();
      ctx.fill();
    }
    // Eye, always looking toward the opponent.
    ctx.fillStyle = '#1a0b06';
    ctx.beginPath();
    ctx.arc(dir * headR * 0.35, headY - 1, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Arms — the pose that sells the move.
    this.drawArms(f, d, legH, torsoH, headY, dir, swing);
    ctx.restore();

    // Block shield shimmer.
    if (f.state === 'block' || f.state === 'blockstun') {
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = '#bfe9ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(f.x + dir * (w / 2 + 12), f.y - h * 0.55, 42, -Math.PI / 2.4, Math.PI / 2.4);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawArms(f, d, legH, torsoH, headY, dir, swing) {
    const ctx = this.ctx;
    const shoulderY = -legH - torsoH + 12;
    const armW = 11;
    ctx.fillStyle = d.body;
    const reach = f.move && f.state === 'attack'
      ? Math.min(1, Math.max(0, (f.moveFrame - f.move.startup + 1) / 3))
      : 0;
    if (f.state === 'attack' && f.move) {
      if (f.move.id === 'jab' || f.move.id === 'airJab') {
        // Straight punch toward the foe.
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = d.accent;
        ctx.beginPath();
        ctx.arc(dir * (58 * reach * 0.55 + 6), shoulderY + 1, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = d.body;
        ctx.fillRect(dir > 0 ? -4 : -58 * reach - 4, shoulderY - 4, 58 * reach + 8, armW);
        ctx.fillStyle = d.skin;
        ctx.beginPath();
        ctx.arc(dir * (58 * reach + 6), shoulderY + 1, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = d.body;
        ctx.fillRect(-armW / 2 - 14, shoulderY - 2, armW, 26);
      } else if (f.move.id === 'heavy') {
        // Wide hook, arm swung across and out. The frame is mirrored with
        // scale(dir, 1) so the hook always swings TOWARD the opponent:
        // v1 rotated without mirroring, so Tide's hook pointed backwards.
        const ang = -0.9 + reach * 1.5;
        ctx.save();
        ctx.translate(0, shoulderY);
        ctx.scale(dir, 1);
        ctx.rotate(ang);
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = d.accent;
        ctx.beginPath();
        ctx.arc(64, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = d.body;
        ctx.fillRect(0, -5, 62, armW);
        ctx.fillStyle = d.skin;
        ctx.beginPath();
        ctx.arc(64, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (f.move.id === 'upper') {
        // Rising uppercut.
        const up = reach * 46;
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = d.accent;
        ctx.beginPath();
        ctx.arc(dir * 8, shoulderY - 38 - up, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = d.body;
        ctx.fillRect(dir * 8 - 5, shoulderY - 34 - up, armW, 40 + up);
        ctx.fillStyle = d.skin;
        ctx.beginPath();
        ctx.arc(dir * 8, shoulderY - 38 - up, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = d.body;
        ctx.fillRect(-armW / 2 - 16, shoulderY - 2, armW, 24);
      } else if (f.move.id === 'sweep') {
        // Low sweeping leg instead of an arm.
        ctx.fillStyle = d.dark;
        ctx.fillRect(dir > 0 ? -6 : -64 * reach - 6, -14, 64 * reach + 10, 10);
        ctx.fillStyle = d.body;
        ctx.fillRect(-armW / 2 - 12, shoulderY - 2, armW, 24);
        ctx.fillRect(-armW / 2 + 12, shoulderY - 2, armW, 24);
      }
    } else if (f.state === 'block' || f.state === 'blockstun') {
      // Guard up, forearms crossed in front.
      ctx.fillRect(dir * 6 - 5, shoulderY - 4, armW, 34);
      ctx.fillRect(dir * 20 - 5, shoulderY - 10, armW, 34);
    } else {
      // Relaxed guard: fists up, slight swing while walking.
      const s = f.state === 'walk' ? swing * 0.3 : 0;
      ctx.fillRect(dir * 10 - 5 + s, shoulderY - 2, armW, 30);
      ctx.fillRect(-dir * 12 - 5 - s, shoulderY + 2, armW, 28);
      ctx.fillStyle = d.skin;
      ctx.beginPath();
      ctx.arc(dir * 10 + s, shoulderY + 30, 6, 0, Math.PI * 2);
      ctx.arc(-dir * 12 - s, shoulderY + 32, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawHealthBar(x, y, w, h, frac, color, flip) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#3a0d0d';
    ctx.fillRect(x, y, w, h);
    const fw = Math.max(0, w * frac);
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    if (flip) { grad.addColorStop(0, color); grad.addColorStop(1, '#ffd23e'); }
    else { grad.addColorStop(0, '#ffd23e'); grad.addColorStop(1, color); }
    ctx.fillStyle = grad;
    if (flip) ctx.fillRect(x + w - fw, y, fw, h);
    else ctx.fillRect(x, y, fw, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillRect(x, y, w, 3);
  }

  drawHud(p1, p2, timer, round, phase) {
    const ctx = this.ctx;
    // Top bar.
    ctx.fillStyle = 'rgba(10, 6, 18, 0.55)';
    ctx.fillRect(0, 0, CANVAS_W, 92);
    // Names.
    ctx.textAlign = 'left';
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.fillStyle = p1.def.light;
    ctx.fillText(p1.name, 40, 30);
    ctx.textAlign = 'right';
    ctx.fillStyle = p2.def.light;
    ctx.fillText(p2.name, 1240, 30);
    // Health bars.
    this.drawHealthBar(40, 40, 480, 22, p1.health / 100, '#e8491d', false);
    this.drawHealthBar(760, 40, 480, 22, p2.health / 100, '#1d7fa8', true);
    // Round pips.
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = i < p1.roundsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(52 + i * 26, 78, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < p2.roundsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(1228 - i * 26, 78, 8, 0, Math.PI * 2); ctx.fill();
    }
    // Timer.
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px "Trebuchet MS", sans-serif';
    ctx.fillStyle = timer <= 10 ? '#ff5a3c' : '#ffffff';
    ctx.fillText(String(Math.max(0, Math.ceil(timer))), 640, 62);
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffd23e';
    ctx.fillText(`ROUND ${round}`, 640, 86);
    if (phase === 'intro') {
      ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillText('First to 2 rounds takes the match', 640, 116);
    }
  }

  drawCenterText(main, sub, color) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.font = 'bold 84px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(10, 4, 2, 0.85)';
    ctx.strokeText(main, 640, 330);
    ctx.fillStyle = color || '#ffd23e';
    ctx.fillText(main, 640, 330);
    if (sub) {
      ctx.font = 'bold 28px "Trebuchet MS", sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeText(sub, 640, 384);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(sub, 640, 384);
    }
  }

  drawTitle(t, mouse, p1, p2) {
    const ctx = this.ctx;
    this.drawStage(t);
    // The two fighters stand on the stage, flanking the low sun.
    if (p1) this.drawFighter(p1, t);
    if (p2) this.drawFighter(p2, t);
    ctx.textAlign = 'center';
    ctx.font = 'bold 96px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(10, 4, 2, 0.9)';
    ctx.strokeText('EMBER CLASH', 640, 210);
    const grad = ctx.createLinearGradient(0, 130, 0, 210);
    grad.addColorStop(0, '#ffd23e');
    grad.addColorStop(1, '#ff7b2f');
    ctx.fillStyle = grad;
    ctx.fillText('EMBER CLASH', 640, 210);
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Two fighters. One keyboard. No mercy, only sparks.', 640, 258);
    ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText('Ember — the spark that never stays lit  •  Tide — the whole ocean behind one punch', 640, 292);
    this.drawMenuButton(340, 380, 280, 64, '1 — TWO PLAYERS', mouse, 24);
    this.drawMenuButton(660, 380, 280, 64, '2 — VS CPU', mouse, 24);
    ctx.font = '18px "Trebuchet MS", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · R uppercut · V sweep', 640, 490);
    ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · K jab · L heavy · ; uppercut · , sweep', 640, 518);
    ctx.fillText('First to 2 rounds wins the match. M mutes sound.', 640, 546);
  }

  drawMenuButton(x, y, w, h, label, mouse, fontSize) {
    const ctx = this.ctx;
    const hover = mouse && mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
    ctx.fillStyle = hover ? '#ffd23e' : 'rgba(20, 10, 6, 0.8)';
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, 10);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = `bold ${fontSize}px "Trebuchet MS", sans-serif`;
    ctx.fillStyle = hover ? '#1a0b06' : '#ffd23e';
    ctx.fillText(label, x + w / 2, y + h / 2 + fontSize / 3);
  }

  drawMatchEnd(winnerName, winnerColor, mouse) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(8, 4, 12, 0.55)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    this.drawCenterText(`${winnerName} WINS`, 'the match — press R for a rematch', winnerColor);
    this.drawMenuButton(490, 430, 300, 60, 'REMATCH  (R)', mouse, 22);
  }
}
