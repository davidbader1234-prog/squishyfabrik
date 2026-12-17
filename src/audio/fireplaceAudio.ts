import { FireIntensity } from '../types';

class FireplaceAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private fireGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private crackleTimer: number | null = null;
  private isRunning = false;
  private currentIntensity: FireIntensity = 'cozy';
  private currentVolume = 0.24;
  private soundEnabled = true;
  private windEnabled = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  public async unlockAndStart(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }

    if (!this.isRunning) {
      this.setupNodes(ctx);
      this.isRunning = true;
      this.scheduleNextCrackle();
    }

    this.applyGains();
    return ctx.state === 'running';
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 4, type: 'pink' | 'brown' = 'brown'): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 2.4;
      }
    } else {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  private setupNodes(ctx: AudioContext): void {
    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.masterGain.connect(ctx.destination);

    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.setValueAtTime(0.4, ctx.currentTime);
    this.sfxGain.connect(ctx.destination);

    // 1. Soft, soothing warm hearth rumble
    this.fireGain = ctx.createGain();
    this.fireGain.gain.setValueAtTime(0.4, ctx.currentTime);
    this.fireGain.connect(this.masterGain);

    const rumbleSource = ctx.createBufferSource();
    rumbleSource.buffer = this.createNoiseBuffer(ctx, 5, 'brown');
    rumbleSource.loop = true;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(135, ctx.currentTime);

    const rumbleSubGain = ctx.createGain();
    rumbleSubGain.gain.setValueAtTime(0.45, ctx.currentTime);

    rumbleSource.connect(lowpass);
    lowpass.connect(rumbleSubGain);
    rumbleSubGain.connect(this.fireGain);
    rumbleSource.start();

    // 2. Whisper-soft continuous flame shimmer
    const flameSource = ctx.createBufferSource();
    flameSource.buffer = this.createNoiseBuffer(ctx, 4, 'pink');
    flameSource.loop = true;

    const flameBand = ctx.createBiquadFilter();
    flameBand.type = 'bandpass';
    flameBand.frequency.setValueAtTime(460, ctx.currentTime);
    flameBand.Q.setValueAtTime(0.9, ctx.currentTime);

    const flameSubGain = ctx.createGain();
    flameSubGain.gain.setValueAtTime(0.09, ctx.currentTime);

    flameSource.connect(flameBand);
    flameBand.connect(flameSubGain);
    flameSubGain.connect(this.fireGain);
    flameSource.start();

    // 3. Optional subtle winter wind outside the frosted window
    this.windGain = ctx.createGain();
    this.windGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.windGain.connect(this.masterGain);

    const windSource = ctx.createBufferSource();
    windSource.buffer = this.createNoiseBuffer(ctx, 6, 'pink');
    windSource.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(310, ctx.currentTime);
    windFilter.Q.setValueAtTime(3.4, ctx.currentTime);

    const lfo = ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.11, ctx.currentTime);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(120, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(windFilter.frequency);
    lfo.start();

    windSource.connect(windFilter);
    windFilter.connect(this.windGain);
    windSource.start();
  }

  private triggerCrackleBurst(strong = false): void {
    const ctx = this.ctx;
    if (!ctx || !this.fireGain || !this.soundEnabled || ctx.state !== 'running') {
      return;
    }

    const intensityScale =
      this.currentIntensity === 'gentle' ? 0.38 : this.currentIntensity === 'cozy' ? 0.68 : 0.98;

    const now = ctx.currentTime;
    const duration = strong ? 0.036 + Math.random() * 0.03 : 0.01 + Math.random() * 0.02;
    const sampleCount = Math.max(96, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const channel = buffer.getChannelData(0);

    for (let i = 0; i < sampleCount; i++) {
      const decay = Math.pow(1 - i / sampleCount, strong ? 2.6 : 3.8);
      channel[i] = (Math.random() * 2 - 1) * decay;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(
      strong ? 1500 + Math.random() * 1700 : 2300 + Math.random() * 3000,
      now
    );
    filter.Q.setValueAtTime(strong ? 1.6 : 2.4, now);

    const crackleGain = ctx.createGain();
    const peak = (strong ? 0.16 : 0.06 + Math.random() * 0.07) * intensityScale;
    crackleGain.gain.setValueAtTime(0.0001, now);
    crackleGain.gain.exponentialRampToValueAtTime(Math.max(0.005, peak), now + 0.002);
    crackleGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(crackleGain);
    crackleGain.connect(this.fireGain);
    src.start(now);
  }

  private scheduleNextCrackle(): void {
    if (!this.isRunning) return;

    const baseDelay =
      this.currentIntensity === 'gentle'
        ? 540
        : this.currentIntensity === 'cozy'
        ? 290
        : 150;

    const jitter = Math.random() * baseDelay * 1.5;

    this.crackleTimer = window.setTimeout(() => {
      if (this.soundEnabled && this.ctx?.state === 'running') {
        const strong = Math.random() < 0.18;
        this.triggerCrackleBurst(strong);
      }
      this.scheduleNextCrackle();
    }, 65 + jitter);
  }

  public stokeFire(): void {
    void this.unlockAndStart().then((ok) => {
      if (!ok) return;
      for (let i = 0; i < 4; i++) {
        window.setTimeout(() => {
          this.triggerCrackleBurst(i % 2 === 0);
        }, i * 65 + Math.random() * 35);
      }
    });
  }

  public playGlassTick(): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain || !this.soundEnabled || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(860, now);
    osc.frequency.exponentialRampToValueAtTime(1120, now + 0.04);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.024, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playSleepEndChime(): void {
    void this.unlockAndStart().then((ok) => {
      const ctx = this.ctx;
      if (!ok || !ctx || !this.sfxGain) return;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const start = now + idx * 0.22;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.09, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.8);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(start);
        osc.stop(start + 1.85);
      });
    });
  }

  public playTreeWobbleChime(): void {
    void this.unlockAndStart().then((ok) => {
      const ctx = this.ctx;
      if (!ok || !ctx || !this.sfxGain || !this.soundEnabled) return;
      const now = ctx.currentTime;
      const notes = [1046.5, 1318.5, 1567.98];
      notes.forEach((freq, idx) => {
        const start = now + idx * 0.055;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.045, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(start);
        osc.stop(start + 0.48);
      });
    });
  }

  public updateSettings(opts: {
    soundEnabled: boolean;
    volume: number;
    intensity: FireIntensity;
    winterWind: boolean;
  }): void {
    this.soundEnabled = opts.soundEnabled;
    this.currentVolume = opts.volume;
    this.currentIntensity = opts.intensity;
    this.windEnabled = opts.winterWind;
    this.applyGains();
  }

  private applyGains(): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.fireGain || !this.windGain) return;

    const now = ctx.currentTime;
    const targetMaster = this.soundEnabled
      ? Math.max(0.0001, this.currentVolume * 0.42)
      : 0.0001;
    const intensityGain =
      this.currentIntensity === 'gentle' ? 0.34 : this.currentIntensity === 'cozy' ? 0.56 : 0.85;

    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.14);
    this.fireGain.gain.setTargetAtTime(intensityGain, now, 0.2);
    this.windGain.gain.setTargetAtTime(this.windEnabled ? 0.15 : 0.0001, now, 0.25);
  }

  public dispose(): void {
    if (this.crackleTimer !== null) {
      clearTimeout(this.crackleTimer);
      this.crackleTimer = null;
    }
    this.isRunning = false;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const fireplaceAudio = new FireplaceAudioEngine();
