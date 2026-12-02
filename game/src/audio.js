// Sound effects, synthesised with WebAudio — no audio files, no network.
// Every effect is a short oscillator/noise burst. The context is created on
// the first user gesture (browsers block audio before that); in headless
// screenshot runs everything is a silent no-op.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastShoot = 0;
  }

  /** Call from a key/click handler: unlocks audio for the session. */
  unlock() {
    if (!this.ctx) {
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new Ctx();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(now);
  }

  shoot() {
    // Throttled: holding fire at 0.09s would otherwise stack into a buzz.
    const now = performance.now();
    if (now - this.lastShoot < 70) return;
    this.lastShoot = now;
    this.tone(880, 0.07, 'square', 0.05, 440);
  }

  enemyShoot() { this.tone(220, 0.12, 'sawtooth', 0.04, 110); }
  explode(big) { this.noise(big ? 0.5 : 0.25, big ? 0.35 : 0.2, big ? 900 : 1600); this.tone(big ? 160 : 220, 0.3, 'sine', 0.18, 40); }
  hit() { this.tone(140, 0.25, 'sawtooth', 0.22, 50); this.noise(0.2, 0.2, 700); }
  powerup() { this.tone(523, 0.09, 'sine', 0.14); setTimeout(() => this.tone(659, 0.09, 'sine', 0.14), 70); setTimeout(() => this.tone(784, 0.14, 'sine', 0.14), 140); }
  graze() { this.tone(1560, 0.05, 'sine', 0.05, 1900); }
  waveClear() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.12, 'triangle', 0.12), i * 80)); }
  gameOver() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.16), i * 180)); }
}
