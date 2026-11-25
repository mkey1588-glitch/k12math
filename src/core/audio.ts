/**
 * Procedural audio: every sound effect and the ambient score are synthesized
 * with the Web Audio API, so the game ships with zero audio assets.
 */
import { save } from './state';

type Mood = 'calm' | 'quest' | 'boss' | 'off';

class AudioEngine {
  ctx?: AudioContext;
  master!: GainNode;
  sfxBus!: GainNode;
  musicBus!: GainNode;
  reverb!: ConvolverNode;
  private mood: Mood = 'off';
  private timer = 0;
  private step = 0;
  private lastHover = 0;

  /** Must be called from a user gesture (browser autoplay policy). */
  wake() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const c = this.ctx;
      this.master = c.createGain();
      this.master.gain.value = 0.9;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 3;
      this.master.connect(comp).connect(c.destination);
      this.sfxBus = c.createGain();
      this.sfxBus.gain.value = 0.55;
      this.musicBus = c.createGain();
      this.musicBus.gain.value = 0;
      this.reverb = c.createConvolver();
      this.reverb.buffer = this.impulse(3.2, 2.4);
      const wet = c.createGain();
      wet.gain.value = 0.55;
      this.reverb.connect(wet).connect(this.master);
      this.sfxBus.connect(this.master);
      this.musicBus.connect(this.master);
      this.musicBus.connect(this.reverb);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  private impulse(seconds: number, decay: number): AudioBuffer {
    const c = this.ctx!;
    const len = Math.floor(c.sampleRate * seconds);
    const buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  private get on() {
    return !!this.ctx && save().settings.sfx;
  }

  tone(
    freq: number,
    dur: number,
    o: { type?: OscillatorType; vol?: number; attack?: number; when?: number; glide?: number; dest?: AudioNode; wet?: number } = {},
  ) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime + (o.when ?? 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (o.glide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.glide), t + dur);
    const vol = o.vol ?? 0.3;
    const a = o.attack ?? 0.005;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(o.dest ?? this.sfxBus);
    if (o.wet) {
      const w = c.createGain();
      w.gain.value = o.wet;
      g.connect(w).connect(this.reverb);
    }
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  noise(dur: number, o: { vol?: number; freq?: number; q?: number; type?: BiquadFilterType; when?: number; sweep?: number } = {}) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime + (o.when ?? 0);
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = o.type ?? 'bandpass';
    f.frequency.setValueAtTime(o.freq ?? 1200, t);
    if (o.sweep) f.frequency.exponentialRampToValueAtTime(o.sweep, t + dur);
    f.Q.value = o.q ?? 1;
    const g = c.createGain();
    g.gain.setValueAtTime(o.vol ?? 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.sfxBus);
    src.start(t);
  }

  /* ------------------------- sound effects ------------------------- */
  click() {
    if (!this.on) return;
    this.tone(880, 0.07, { type: 'triangle', vol: 0.18 });
    this.tone(1320, 0.05, { type: 'sine', vol: 0.08, when: 0.01 });
  }
  hover() {
    if (!this.on) return;
    const now = performance.now();
    if (now - this.lastHover < 60) return;
    this.lastHover = now;
    this.tone(1760, 0.04, { type: 'sine', vol: 0.04 });
  }
  select() {
    if (!this.on) return;
    this.tone(523, 0.12, { type: 'triangle', vol: 0.2, wet: 0.3 });
    this.tone(784, 0.18, { type: 'sine', vol: 0.15, when: 0.06, wet: 0.4 });
  }
  correct(streak = 0) {
    if (!this.on) return;
    const base = 523.25 * Math.pow(2, Math.min(streak, 12) / 12);
    [1, 1.25, 1.5, 2].forEach((m, i) => this.tone(base * m, 0.22, { type: 'triangle', vol: 0.2, when: i * 0.055, wet: 0.35 }));
  }
  wrong() {
    if (!this.on) return;
    this.tone(220, 0.28, { type: 'sawtooth', vol: 0.12, glide: 140 });
    this.tone(233, 0.28, { type: 'square', vol: 0.05, glide: 150 });
  }
  whoosh() {
    if (!this.on) return;
    this.noise(0.6, { vol: 0.18, freq: 300, sweep: 3000, q: 0.8 });
  }
  unlock() {
    if (!this.on) return;
    [784, 988, 1175, 1568, 1976].forEach((f, i) => this.tone(f, 0.5, { type: 'sine', vol: 0.12, when: i * 0.07, wet: 0.7 }));
  }
  star(i: number) {
    if (!this.on) return;
    const f = [659, 784, 1047][i] ?? 1047;
    this.tone(f, 0.4, { type: 'triangle', vol: 0.22, wet: 0.5 });
    this.tone(f * 2, 0.3, { type: 'sine', vol: 0.08, when: 0.03, wet: 0.6 });
  }
  levelup() {
    if (!this.on) return;
    const seq = [523, 659, 784, 1047, 784, 1047, 1319];
    seq.forEach((f, i) => this.tone(f, 0.25, { type: 'square', vol: 0.07, when: i * 0.09, wet: 0.3 }));
    seq.forEach((f, i) => this.tone(f / 2, 0.3, { type: 'triangle', vol: 0.12, when: i * 0.09 }));
  }
  bossHit() {
    if (!this.on) return;
    this.noise(0.25, { vol: 0.35, freq: 900, sweep: 120, q: 2 });
    this.tone(160, 0.3, { type: 'sawtooth', vol: 0.2, glide: 60 });
  }
  bossAttack() {
    if (!this.on) return;
    this.tone(90, 0.6, { type: 'sawtooth', vol: 0.22, glide: 45 });
    this.noise(0.5, { vol: 0.2, freq: 400, sweep: 80, q: 0.7 });
  }
  victory() {
    if (!this.on) return;
    const chords = [
      [523, 659, 784],
      [587, 740, 880],
      [659, 831, 988],
      [784, 988, 1175, 1568],
    ];
    chords.forEach((ch, i) => ch.forEach((f) => this.tone(f, 0.7, { type: 'triangle', vol: 0.1, when: i * 0.22, wet: 0.6 })));
  }
  tick() {
    if (!this.on) return;
    this.tone(2000, 0.02, { type: 'square', vol: 0.03 });
  }
  pop() {
    if (!this.on) return;
    this.tone(600, 0.08, { type: 'sine', vol: 0.18, glide: 1200 });
  }

  /* --------------------------- music --------------------------- */
  setMood(m: Mood) {
    if (!this.ctx) {
      this.mood = m;
      return;
    }
    const want = save().settings.music ? m : 'off';
    if (want === this.mood && this.timer) return;
    this.mood = want;
    const c = this.ctx;
    this.musicBus.gain.cancelScheduledValues(c.currentTime);
    this.musicBus.gain.setTargetAtTime(want === 'off' ? 0 : want === 'boss' ? 0.22 : 0.16, c.currentTime, 0.8);
    clearInterval(this.timer);
    this.timer = 0;
    if (want !== 'off') {
      this.step = 0;
      this.timer = window.setInterval(() => this.beat(), want === 'boss' ? 250 : 500);
      this.beat();
    }
  }
  refreshMusic() {
    const m = this.mood === 'off' ? 'calm' : this.mood;
    this.mood = 'off';
    clearInterval(this.timer);
    this.timer = 0;
    this.setMood(m);
  }

  private beat() {
    const c = this.ctx;
    if (!c || this.mood === 'off') return;
    const dest = this.musicBus;
    const s = this.step++;
    if (this.mood === 'boss') {
      // Driving minor pulse: Am – F – C – G with eighth-note bass.
      const roots = [110, 87.31, 130.81, 98];
      const root = roots[Math.floor(s / 16) % 4];
      this.tone(root, 0.22, { type: 'sawtooth', vol: 0.12, dest });
      if (s % 4 === 0) this.tone(root * 2, 0.4, { type: 'square', vol: 0.04, dest });
      if (s % 8 === 4) this.noiseTo(dest, 0.12);
      if (s % 16 === 0) [1, 1.19, 1.5].forEach((m) => this.tone(root * 4 * m, 3.6, { type: 'triangle', vol: 0.03, attack: 0.4, dest }));
      return;
    }
    // Calm / quest: slow pads with sparkling pentatonic notes.
    const prog = [
      [261.63, 329.63, 392, 493.88], // Cmaj7
      [220, 261.63, 329.63, 392], // Am7
      [174.61, 220, 261.63, 329.63], // Fmaj7
      [196, 246.94, 293.66, 392], // G
    ];
    const bar = Math.floor(s / 8) % 4;
    if (s % 8 === 0) {
      for (const f of prog[bar]) {
        this.tone(f / 2, 4.4, { type: 'triangle', vol: 0.035, attack: 1.4, dest });
        this.tone((f / 2) * 1.003, 4.4, { type: 'sine', vol: 0.03, attack: 1.6, dest });
      }
      this.tone(prog[bar][0] / 4, 4, { type: 'sine', vol: 0.05, attack: 0.8, dest });
    }
    const penta = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
    const density = this.mood === 'quest' ? 0.55 : 0.32;
    if (Math.random() < density) {
      const f = penta[Math.floor(Math.random() * penta.length)];
      this.tone(f, 1.2, { type: 'sine', vol: 0.03 + Math.random() * 0.025, dest });
    }
  }
  private noiseTo(dest: AudioNode, vol: number) {
    const c = this.ctx!;
    const len = Math.floor(c.sampleRate * 0.08);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.value = vol;
    const f = c.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 3000;
    src.connect(f).connect(g).connect(dest);
    src.start();
  }
}

export const sfx = new AudioEngine();
