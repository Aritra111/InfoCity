'use client';

import { loadMutedPref, saveMutedPref } from '../engine/storage';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientStarted = false;
  private rainSource: AudioBufferSourceNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private muted: boolean = loadMutedPref();
  private listeners: Set<(muted: boolean) => void> = new Set();

  public isMuted(): boolean {
    return this.muted;
  }

  public subscribe(fn: (muted: boolean) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.7;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlockAndStartAmbience(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.ambientStarted) return;
    this.ambientStarted = true;

    // 3-second looped filtered pink noise for steady rain
    const bufferSize = ctx.sampleRate * 3;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.03;
      b6 = white * 0.115926;
    }

    const rain = ctx.createBufferSource();
    rain.buffer = noiseBuffer;
    rain.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 1100;
    bandpass.Q.value = 0.6;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.16;

    rain.connect(bandpass);
    bandpass.connect(rainGain);
    rainGain.connect(this.masterGain);
    rain.start();
    this.rainSource = rain;

    // Subtle neon-noir warm synth pad (D2 & A2)
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 210;

    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.045;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 73.42; // D2

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 110.0; // A2

    osc1.connect(droneFilter);
    osc2.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(this.masterGain);

    osc1.start();
    osc2.start();
    this.droneOsc1 = osc1;
    this.droneOsc2 = osc2;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    saveMutedPref(this.muted);
    const ctx = this.ensureContext();
    if (ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.7, ctx.currentTime, 0.04);
    }
    if (!this.muted) {
      this.unlockAndStartAmbience();
    }
    this.listeners.forEach((fn) => fn(this.muted));
    return this.muted;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    slideTo?: number,
    delay = 0
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  public playClick(): void {
    this.tone(540, 0.06, 'triangle', 0.08, 320);
  }

  public playMessageChime(): void {
    this.tone(659.25, 0.14, 'sine', 0.11);
    this.tone(880, 0.22, 'sine', 0.1, undefined, 0.09);
  }

  public playPhoneRing(): void {
    this.tone(440, 0.12, 'triangle', 0.13);
    this.tone(554.37, 0.12, 'triangle', 0.13, undefined, 0.13);
    this.tone(440, 0.12, 'triangle', 0.13, undefined, 0.34);
    this.tone(554.37, 0.14, 'triangle', 0.13, undefined, 0.47);
  }

  public playIgnitionFail(): void {
    this.tone(95, 0.22, 'sawtooth', 0.12, 55);
    this.tone(82, 0.2, 'sawtooth', 0.1, 45, 0.24);
  }

  public playIgnitionSuccess(): void {
    this.tone(72, 0.18, 'sawtooth', 0.11, 128);
    this.tone(110, 0.45, 'triangle', 0.14, 146.8, 0.16);
  }

  public playSuccess(): void {
    this.tone(440, 0.14, 'sine', 0.12);
    this.tone(554.37, 0.16, 'sine', 0.12, undefined, 0.09);
    this.tone(659.25, 0.26, 'sine', 0.13, undefined, 0.18);
  }

  public playWarn(): void {
    this.tone(240, 0.18, 'sawtooth', 0.11, 140);
  }

  public playThud(): void {
    this.tone(130, 0.14, 'sine', 0.18, 42);
  }

  public playCipherBeep(pitchIndex = 0): void {
    const scale = [392, 440, 523.25, 587.33, 659.25, 783.99];
    this.tone(scale[pitchIndex % scale.length], 0.09, 'square', 0.06);
  }

  public playJump(): void {
    this.tone(240, 0.14, 'triangle', 0.1, 480);
  }

  public playShutter(): void {
    this.tone(1200, 0.04, 'square', 0.05, 400);
  }

  public dispose(): void {
    try {
      this.rainSource?.stop();
      this.droneOsc1?.stop();
      this.droneOsc2?.stop();
    } catch {
      // Ignore
    }
  }
}

export const soundEngine = new SoundEngine();

