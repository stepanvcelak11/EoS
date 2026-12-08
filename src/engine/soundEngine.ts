// Procedurální syntezátor zvuků (Web Audio API)
export type SfxName =
  | 'click'
  | 'drop'
  | 'fusion'
  | 'coin'
  | 'reroll'
  | 'error'
  | 'potion'
  | 'sell'
  | 'levelup'
  | 'arrow'
  | 'thunder'
  | 'hit'
  | 'fire'
  | 'death'
  | 'spawn'
  | 'blast'
  | 'multicast'
  | 'heal'
  | 'siege'
  | 'victory'
  | 'defeat'
  | 'fanfare';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  muted = false;
  private last: Partial<Record<SfxName, number>> = {};

  private ensure(): AudioContext | null {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.6 * this.volume;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return this.ctx;
    } catch {
      return null;
    }
  }

  unlock(): void {
    this.ensure();
  }

  setMuted(m: boolean): void {
    this.muted = m;
  }

  private volume = 0.8;
  setVolume(v: number): void {
    this.volume = v;
    if (this.master) this.master.gain.value = 0.6 * v;
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, when = 0, slideTo?: number): void {
    const ctx = this.ctx!;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private noise(dur: number, vol: number, filterFreq: number, type: BiquadFilterType = 'lowpass', when = 0, q = 1): void {
    const ctx = this.ctx!;
    const t = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = filterFreq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master!);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
  }

  play(name: SfxName): void {
    if (this.muted || this.volume <= 0) return;
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const now = performance.now();
    const minGap: Partial<Record<SfxName, number>> = { hit: 60, arrow: 70, death: 90, fire: 120, thunder: 140, spawn: 200, multicast: 120, heal: 150, siege: 150, blast: 100 };
    const gap = minGap[name] ?? 0;
    if (gap && now - (this.last[name] ?? 0) < gap) return;
    this.last[name] = now;
    switch (name) {
      case 'click':
        this.tone(880, 0.06, 'triangle', 0.12);
        break;
      case 'drop': // dřevo/kámen – tupé bouchnutí
        this.tone(140, 0.18, 'sine', 0.5, 0, 60);
        this.noise(0.12, 0.25, 600);
        this.tone(320, 0.05, 'square', 0.05, 0.01);
        break;
      case 'fusion': // magická zvonkohra
        [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.5, 'sine', 0.16, i * 0.07));
        this.tone(2093, 0.8, 'triangle', 0.05, 0.35);
        break;
      case 'coin':
        this.tone(1320, 0.08, 'square', 0.08);
        this.tone(1760, 0.18, 'square', 0.07, 0.06);
        break;
      case 'reroll':
        this.noise(0.15, 0.15, 3000, 'bandpass', 0, 2);
        this.tone(990, 0.08, 'triangle', 0.08, 0.05);
        break;
      case 'error':
        this.tone(180, 0.18, 'sawtooth', 0.12, 0, 120);
        break;
      case 'potion':
        [400, 600, 500, 800].forEach((f, i) => this.tone(f, 0.12, 'sine', 0.12, i * 0.05, f * 1.4));
        break;
      case 'sell':
        this.tone(1200, 0.07, 'square', 0.06);
        this.tone(900, 0.07, 'square', 0.06, 0.06);
        this.tone(1500, 0.15, 'square', 0.06, 0.12);
        break;
      case 'levelup':
        [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.14, i * 0.09));
        break;
      case 'arrow': // svist
        this.noise(0.14, 0.12, 2500, 'bandpass', 0, 3);
        break;
      case 'thunder':
        this.noise(0.08, 0.35, 5000, 'highpass');
        this.noise(0.7, 0.3, 300, 'lowpass', 0.03);
        this.tone(70, 0.5, 'sawtooth', 0.08, 0, 40);
        break;
      case 'hit':
        this.noise(0.05, 0.12, 1800, 'bandpass', 0, 1.5);
        this.tone(220 + Math.random() * 80, 0.05, 'square', 0.03);
        break;
      case 'fire':
        this.noise(0.35, 0.18, 900, 'lowpass');
        break;
      case 'death':
        this.tone(300, 0.15, 'sawtooth', 0.04, 0, 120);
        break;
      case 'spawn':
        this.tone(330, 0.08, 'triangle', 0.06);
        this.tone(440, 0.1, 'triangle', 0.06, 0.07);
        break;
      case 'blast':
        this.noise(0.5, 0.4, 500, 'lowpass');
        this.tone(90, 0.4, 'sine', 0.3, 0, 40);
        break;
      case 'multicast':
        this.tone(1200, 0.1, 'sine', 0.06);
        this.tone(1800, 0.14, 'sine', 0.05, 0.05);
        break;
      case 'heal':
        this.tone(660, 0.2, 'sine', 0.06, 0, 990);
        break;
      case 'siege':
        this.noise(0.2, 0.2, 400, 'lowpass');
        this.tone(110, 0.2, 'triangle', 0.1, 0, 70);
        break;
      case 'victory':
      case 'fanfare': {
        const seq = name === 'fanfare' ? [523, 659, 784, 1047, 784, 1047, 1319] : [392, 523, 659, 784, 1047];
        seq.forEach((f, i) => {
          this.tone(f, 0.35, 'square', 0.07, i * 0.14);
          this.tone(f / 2, 0.35, 'triangle', 0.08, i * 0.14);
        });
        this.tone(seq[seq.length - 1], 1.2, 'triangle', 0.1, seq.length * 0.14);
        break;
      }
      case 'defeat':
        [392, 349, 311, 262].forEach((f, i) => this.tone(f, 0.45, 'triangle', 0.1, i * 0.22));
        break;
    }
  }
}

export const sound = new SoundEngine();
