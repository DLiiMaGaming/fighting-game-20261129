// audio.js — all sound is synthesized with WebAudio oscillators, no audio
// files. A thump for a jab, a deeper crunch for a heavy, a rising sweep for
// an uppercut, a metallic tick for a block. Created lazily on the first user
// gesture so headless playtests and autoplay policies never break the game.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  resume() {
    this.ensure();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /** A short oscillator blip with a pitch slide and a fast decay. */
  blip(freqFrom, freqTo, duration, type, volume) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqFrom, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t + duration);
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    } catch {
      // Sound never blocks the game.
    }
  }

  play(name) {
    this.resume();
    switch (name) {
      case 'jab': this.blip(210, 90, 0.09, 'square', 0.5); break;
      case 'heavy': this.blip(150, 45, 0.16, 'sawtooth', 0.7); this.blip(90, 40, 0.18, 'sine', 0.6); break;
      case 'upper': this.blip(180, 520, 0.18, 'sawtooth', 0.55); break;
      case 'sweep': this.blip(260, 70, 0.14, 'triangle', 0.55); break;
      case 'block': this.blip(900, 700, 0.05, 'square', 0.3); break;
      case 'ko': this.blip(320, 40, 0.6, 'sawtooth', 0.8); this.blip(160, 30, 0.7, 'sine', 0.7); break;
      case 'round': this.blip(440, 660, 0.12, 'square', 0.4); break;
      case 'select': this.blip(520, 780, 0.08, 'triangle', 0.4); break;
      default: break;
    }
  }
}
