import type { AmbientSoundId } from '../types';

/**
 * Pure Web Audio API ambient soundscape engine.
 * Synthesizes gentle rain, pine wind, calm stream, and warm hymn-inspired pad chords
 * with zero external audio URL dependencies.
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private timers: number[] = [];
  private currentSound: AmbientSoundId = 'off';
  private volume = 0.35;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Autoplay restriction — safely ignored until next user gesture
      });
    }
    return this.ctx;
  }

  public setVolume(nextVolume: number): void {
    this.volume = Math.max(0, Math.min(1, nextVolume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.12);
    }
  }

  public stop(): void {
    for (const id of this.timers) {
      window.clearInterval(id);
    }
    this.timers = [];

    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // Already stopped/disconnected
      }
    }
    this.activeNodes = [];
    this.currentSound = 'off';
  }

  public play(soundId: AmbientSoundId, volume?: number): void {
    if (typeof volume === 'number') {
      this.setVolume(volume);
    }
    if (soundId === 'off') {
      this.stop();
      return;
    }
    if (soundId === this.currentSound && this.activeNodes.length > 0) {
      return;
    }
    this.stop();

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.currentSound = soundId;
    this.masterGain.gain.setTargetAtTime(this.volume, ctx.currentTime, 0.25);

    if (soundId === 'rain') {
      this.startNoiseTexture(ctx, 'pink', 900, 0.65, 0.18, 0.08);
    } else if (soundId === 'wind') {
      this.startNoiseTexture(ctx, 'brown', 380, 1.35, 0.28, 0.055);
    } else if (soundId === 'stream') {
      this.startNoiseTexture(ctx, 'pink', 1150, 0.85, 0.22, 0.14);
      this.startNoiseTexture(ctx, 'brown', 420, 0.6, 0.18, 0.09);
    } else if (soundId === 'hymn') {
      this.startHymnPad(ctx);
    }
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown'): AudioBuffer {
    const length = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.0;
      }
    } else {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  private startNoiseTexture(
    ctx: AudioContext,
    type: 'pink' | 'brown',
    baseFreq: number,
    q: number,
    gainValue: number,
    lfoFreq: number,
  ): void {
    if (!this.masterGain) return;

    const source = ctx.createBufferSource();
    source.buffer = this.createNoiseBuffer(ctx, type);
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = type === 'brown' ? 'bandpass' : 'lowpass';
    filter.frequency.value = baseFreq;
    filter.Q.value = q;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = lfoFreq;

    const lfoGain = ctx.createGain();
    lfoGain.gain.value = baseFreq * 0.25;

    const layerGain = ctx.createGain();
    layerGain.gain.value = 0.001;
    layerGain.gain.setTargetAtTime(gainValue, ctx.currentTime, 0.8);

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    source.connect(filter);
    filter.connect(layerGain);
    layerGain.connect(this.masterGain);

    source.start();
    lfo.start();

    this.activeNodes.push(source, filter, lfo, lfoGain, layerGain);
  }

  private startHymnPad(ctx: AudioContext): void {
    if (!this.masterGain) return;

    // Gentle reverent progression in F Major: Fmaj7 -> Dm7 -> Bbmaj7 -> C6
    const chords = [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [146.83, 220.0, 261.63, 349.23], // Dm7
      [116.54, 174.61, 220.0, 293.66], // Bbmaj7
      [130.81, 196.0, 261.63, 329.63], // Cmaj
    ];

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    filter.Q.value = 0.7;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.16;

    filter.connect(padGain);
    padGain.connect(this.masterGain);

    this.activeNodes.push(filter, padGain);

    let step = 0;

    const triggerChord = () => {
      if (!this.ctx || this.currentSound !== 'hymn') return;
      const now = this.ctx.currentTime;
      const freqs = chords[step % chords.length];
      step += 1;

      for (const freq of freqs) {
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = freq;

        const sub = this.ctx.createOscillator();
        sub.type = 'sine';
        sub.frequency.value = freq * 0.5;

        const voiceGain = this.ctx.createGain();
        voiceGain.gain.setValueAtTime(0.0001, now);
        voiceGain.gain.exponentialRampToValueAtTime(0.11, now + 2.4);
        voiceGain.gain.exponentialRampToValueAtTime(0.08, now + 6.5);
        voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + 10.2);

        const subGain = this.ctx.createGain();
        subGain.gain.value = 0.35;

        osc.connect(voiceGain);
        sub.connect(subGain);
        subGain.connect(voiceGain);
        voiceGain.connect(filter);

        osc.start(now);
        sub.start(now);
        osc.stop(now + 10.5);
        sub.stop(now + 10.5);
      }
    };

    triggerChord();
    const timerId = window.setInterval(triggerChord, 8200);
    this.timers.push(timerId);
  }

  public playChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 gentle arpeggio
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;

      const gain = ctx.createGain();
      const start = now + idx * 0.24;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.04, this.volume * 0.25), start + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.8);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 2.9);
    });
  }
}

export const ambientAudio = new AmbientAudioEngine();
