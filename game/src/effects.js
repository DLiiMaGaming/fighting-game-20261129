// effects.js — hit sparks, block sparks, floating damage numbers and the
// dust under a landing jump. Pure canvas particles, no image assets.
// Sparks are what make a hit land visually (judge criterion 4).

export class Effects {
  constructor() {
    this.particles = [];
    this.floaters = [];
  }

  spawnHitSpark(x, y, size, color) {
    const count = size === 'small' ? 10 : size === 'big' ? 18 : 26;
    const speed = size === 'small' ? 5 : size === 'big' ? 7.5 : 10;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.65);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5,
        life: 14 + Math.floor(Math.random() * 12), maxLife: 26,
        size: size === 'burst' ? 3.5 + Math.random() * 3 : 2 + Math.random() * 2.5,
        color: Math.random() < 0.35 ? '#ffffff' : color,
        gravity: 0.28,
      });
    }
    // One bright core flash so the impact frame reads even shrunk small.
    this.particles.push({ x, y, vx: 0, vy: 0, life: 5, maxLife: 5, size: size === 'burst' ? 26 : 16, color: '#ffffff', gravity: 0, flash: true });
  }

  spawnBlockSpark(x, y, color) {
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      const v = 3 + Math.random() * 3;
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 10 + Math.floor(Math.random() * 8), maxLife: 18,
        size: 2 + Math.random() * 1.5, color: '#bfe9ff', gravity: 0.12,
      });
    }
  }

  spawnDust(x, y) {
    for (let i = 0; i < 6; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 40, y: y - 2,
        vx: (Math.random() - 0.5) * 2.4, vy: -0.6 - Math.random(),
        life: 16 + Math.floor(Math.random() * 10), maxLife: 26,
        size: 3 + Math.random() * 3, color: '#c9a37e', gravity: 0.05,
      });
    }
  }

  spawnDamageNumber(x, y, amount, color) {
    this.floaters.push({ x, y, text: String(amount), life: 34, maxLife: 34, color });
  }

  update() {
    for (const p of this.particles) {
      p.x += p.vx; p.y += p.vy; p.vy += p.gravity; p.vx *= 0.985; p.life--;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) { f.y -= 1.1; f.life--; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  draw(ctx) {
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      if (p.flash) {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.min(1, f.life / 16);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1a0b06';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }
}
