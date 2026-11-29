// Procedural 4-Preset + 3-Channel Rain, Wind & Thunderstorm Synthesizer (100% Offline Web Audio API)

export type RainPreset = 'drizzle' | 'window' | 'forest' | 'storm';

interface PresetProfile {
  hpFreq: number;
  lpFreq: number;
  dropMinMs: number;
  dropMaxMs: number;
  dropFreqMin: number;
  dropFreqMax: number;
  dropGain: number;
  washGain: number;
}

const PRESET_PROFILES: Record<RainPreset, PresetProfile> = {
  drizzle: {
    hpFreq: 650,
    lpFreq: 3800,
    dropMinMs: 90,
    dropMaxMs: 220,
    dropFreqMin: 2600,
    dropFreqMax: 6000,
    dropGain: 0.05,
    washGain: 0.38,
  },
  window: {
    hpFreq: 340,
    lpFreq: 3000,
    dropMinMs: 35,
    dropMaxMs: 110,
    dropFreqMin: 1800,
    dropFreqMax: 5200,
    dropGain: 0.14,
    washGain: 0.62,
  },
  forest: {
    hpFreq: 240,
    lpFreq: 2200,
    dropMinMs: 25,
    dropMaxMs: 85,
    dropFreqMin: 1100,
    dropFreqMax: 3400,
    dropGain: 0.11,
    washGain: 0.72,
  },
  storm: {
    hpFreq: 180,
    lpFreq: 4200,
    dropMinMs: 16,
    dropMaxMs: 55,
    dropFreqMin: 1400,
    dropFreqMax: 5600,
    dropGain: 0.16,
    washGain: 0.95,
  },
};

export class RainAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private thunderGain: GainNode | null = null;

  private rainHp: BiquadFilterNode | null = null;
  private rainLp: BiquadFilterNode | null = null;
  private washGainNode: GainNode | null = null;

  private isPlaying = false;
  private preset: RainPreset = 'window';
  private rainVol = 0.65;
  private windVol = 0.25;
  private thunderVol = 0.0;

  private dropTimer: number | null = null;
  private thunderTimer: number | null = null;
  private sources: AudioScheduledSourceNode[] = [];
  private onLightning: (() => void) | null = null;
  private unlockHandler: (() => void) | null = null;

  public setLightningCallback(cb: (() => void) | null) {
    this.onLightning = cb;
  }

  private detachUnlockListeners() {
    if (!this.unlockHandler) return;
    window.removeEventListener('touchstart', this.unlockHandler);
    window.removeEventListener('pointerdown', this.unlockHandler);
    window.removeEventListener('click', this.unlockHandler);
    this.unlockHandler = null;
  }

  /**
   * Must be called inside a user gesture (tap/click) on iOS Safari & mobile Chrome
   * to unlock AudioContext and bypass the iOS silent switch via audioSession.
   */
  public unlock() {
    try {
      const nav = navigator as Navigator & { audioSession?: { type: string } };
      if (nav.audioSession && nav.audioSession.type !== 'playback') {
        nav.audioSession.type = 'playback';
      }
    } catch {
      // ignore if audioSession is unsupported
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          if (this.ctx?.state === 'running') {
            this.detachUnlockListeners();
          }
        })
        .catch(() => {});
    } else if (this.ctx.state === 'running') {
      this.detachUnlockListeners();
    }

    // 1-sample silent buffer trick for iOS Safari Web Audio unlock
    try {
      const silentBuf = this.ctx.createBuffer(1, 1, 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = silentBuf;
      src.connect(this.ctx.destination);
      src.start(0);
    } catch {
      // ignore
    }
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds = 6): AudioBuffer {
    const bufferSize = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const output = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  private createBrownNoiseBuffer(ctx: AudioContext, seconds = 6): AudioBuffer {
    const bufferSize = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const output = buffer.getChannelData(ch);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 1.8;
      }
    }
    return buffer;
  }

  public start(rain = 0.65, wind = 0.25, thunder = 0.0, preset: RainPreset = 'window') {
    this.rainVol = rain;
    this.windVol = wind;
    this.thunderVol = thunder;
    this.preset = preset;

    if (this.isPlaying) {
      this.applyMix();
      return;
    }

    this.unlock();
    if (!this.ctx) return;

    if (this.ctx.state === 'suspended' && !this.unlockHandler) {
      this.unlockHandler = () => {
        this.unlock();
      };
      window.addEventListener('touchstart', this.unlockHandler, { passive: true });
      window.addEventListener('pointerdown', this.unlockHandler, { passive: true });
      window.addEventListener('click', this.unlockHandler, { passive: true });
    }

    const ctx = this.ctx;
    const prof = PRESET_PROFILES[preset];

    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
    this.masterGain.gain.exponentialRampToValueAtTime(0.95, ctx.currentTime + 0.6);
    this.masterGain.connect(ctx.destination);

    // Channel 1: Rain
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = rain;
    this.rainGain.connect(this.masterGain);

    const pinkBuf = this.createPinkNoiseBuffer(ctx, 6);
    const rainNoise = ctx.createBufferSource();
    rainNoise.buffer = pinkBuf;
    rainNoise.loop = true;

    this.rainHp = ctx.createBiquadFilter();
    this.rainHp.type = 'highpass';
    this.rainHp.frequency.value = prof.hpFreq;

    this.rainLp = ctx.createBiquadFilter();
    this.rainLp.type = 'lowpass';
    this.rainLp.frequency.value = prof.lpFreq;

    const rainLfo = ctx.createOscillator();
    rainLfo.frequency.value = 0.08;
    const rainLfoGain = ctx.createGain();
    rainLfoGain.gain.value = 500;
    rainLfo.connect(rainLfoGain);
    rainLfoGain.connect(this.rainLp.frequency);
    rainLfo.start();

    this.washGainNode = ctx.createGain();
    this.washGainNode.gain.value = prof.washGain;
    rainNoise.connect(this.rainHp);
    this.rainHp.connect(this.rainLp);
    this.rainLp.connect(this.washGainNode);
    this.washGainNode.connect(this.rainGain);
    rainNoise.start();

    // Low rumble base for rain body
    const brownBuf = this.createBrownNoiseBuffer(ctx, 6);
    const subNoise = ctx.createBufferSource();
    subNoise.buffer = brownBuf;
    subNoise.loop = true;
    const subLp = ctx.createBiquadFilter();
    subLp.type = 'lowpass';
    subLp.frequency.value = 310;
    const subGain = ctx.createGain();
    subGain.gain.value = 0.3;
    subNoise.connect(subLp);
    subLp.connect(subGain);
    subGain.connect(this.rainGain);
    subNoise.start();

    // Channel 2: Howling Wind (Bandpass swept pink noise)
    this.windGain = ctx.createGain();
    this.windGain.gain.value = wind * 0.85;
    this.windGain.connect(this.masterGain);

    const windNoise = ctx.createBufferSource();
    windNoise.buffer = pinkBuf;
    windNoise.loop = true;

    const windBp = ctx.createBiquadFilter();
    windBp.type = 'bandpass';
    windBp.frequency.value = 410;
    windBp.Q.value = 4.2;

    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.14; // Gentle eerie wind gusts
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 210;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windBp.frequency);
    windLfo.start();

    windNoise.connect(windBp);
    windBp.connect(this.windGain);
    windNoise.start();

    // Channel 3: Thunderstorm Gain
    this.thunderGain = ctx.createGain();
    this.thunderGain.gain.value = thunder;
    this.thunderGain.connect(this.masterGain);

    this.sources = [rainNoise, rainLfo, subNoise, windNoise, windLfo];
    this.isPlaying = true;
    this.scheduleNextDrop();
    if (thunder > 0.02) {
      this.scheduleNextThunder();
    }
  }

  public setPreset(preset: RainPreset) {
    this.preset = preset;
    if (!this.ctx || !this.isPlaying) return;
    const prof = PRESET_PROFILES[preset];
    const now = this.ctx.currentTime;
    this.rainHp?.frequency.setTargetAtTime(prof.hpFreq, now, 0.25);
    this.rainLp?.frequency.setTargetAtTime(prof.lpFreq, now, 0.25);
    this.washGainNode?.gain.setTargetAtTime(prof.washGain, now, 0.25);
  }

  public setMix(rain: number, wind: number, thunder: number) {
    const prevThunder = this.thunderVol;
    this.rainVol = rain;
    this.windVol = wind;
    this.thunderVol = thunder;
    this.applyMix();
    if (prevThunder <= 0.02 && thunder > 0.02 && this.isPlaying) {
      this.triggerThunder();
      this.scheduleNextThunder();
    } else if (thunder <= 0.02 && this.thunderTimer) {
      clearTimeout(this.thunderTimer);
      this.thunderTimer = null;
    }
  }

  private applyMix() {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    this.rainGain?.gain.setTargetAtTime(this.rainVol, now, 0.08);
    this.windGain?.gain.setTargetAtTime(this.windVol * 0.85, now, 0.08);
    this.thunderGain?.gain.setTargetAtTime(this.thunderVol, now, 0.08);
  }

  private scheduleNextDrop = () => {
    if (!this.isPlaying || !this.ctx || !this.rainGain) return;
    const prof = PRESET_PROFILES[this.preset];
    const delayMs = prof.dropMinMs + Math.random() * (prof.dropMaxMs - prof.dropMinMs);
    this.dropTimer = window.setTimeout(() => {
      this.triggerSingleDrop();
      this.scheduleNextDrop();
    }, delayMs);
  };

  private triggerSingleDrop() {
    if (!this.ctx || !this.rainGain || !this.isPlaying || this.rainVol < 0.02) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const prof = PRESET_PROFILES[this.preset];

    const dur = 0.02 + Math.random() * 0.032;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.24));
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = prof.dropFreqMin + Math.random() * (prof.dropFreqMax - prof.dropFreqMin);
    bp.Q.value = 3.2 + Math.random() * 3.5;

    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.random() * 1.7 - 0.85;

    const gain = ctx.createGain();
    const peak = prof.dropGain * (0.6 + Math.random() * 0.8);
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(panner);
    panner.connect(this.rainGain);
    src.start(now);
  }

  private scheduleNextThunder = () => {
    if (!this.isPlaying || this.thunderVol <= 0.02) return;
    const baseDelay = this.preset === 'storm' ? 6500 : 11000;
    const delayMs = baseDelay + Math.random() * 12000;
    this.thunderTimer = window.setTimeout(() => {
      this.triggerThunder();
      this.scheduleNextThunder();
    }, delayMs);
  };

  public triggerThunder() {
    if (!this.ctx || !this.thunderGain || !this.isPlaying || this.thunderVol <= 0.02) return;
    this.onLightning?.();
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = 4.6;
    const buf = this.createBrownNoiseBuffer(ctx, dur);

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(220, now);
    lp.frequency.exponentialRampToValueAtTime(55, now + dur);

    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.random() * 1.2 - 0.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.85, now + 0.25);
    gain.gain.linearRampToValueAtTime(0.35, now + 1.1);
    gain.gain.linearRampToValueAtTime(0.55, now + 1.65);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(lp);
    lp.connect(gain);
    gain.connect(panner);
    panner.connect(this.thunderGain);
    src.start(now);
  }

  public stop() {
    this.isPlaying = false;
    this.detachUnlockListeners();
    if (this.dropTimer) {
      clearTimeout(this.dropTimer);
      this.dropTimer = null;
    }
    if (this.thunderTimer) {
      clearTimeout(this.thunderTimer);
      this.thunderTimer = null;
    }
    this.sources.forEach((s) => {
      try {
        s.stop();
      } catch {
        // ignore
      }
    });
    this.sources = [];
  }
}
