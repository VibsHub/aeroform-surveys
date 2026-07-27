export type SoundName = 'blip' | 'evidence' | 'correct' | 'incorrect' | 'tension' | 'ambient-office' | 'ambient-campus' | 'pedal';

/**
 * All audio is procedurally synthesized via the Web Audio API — no external
 * audio assets, so there is nothing to license or attribute. Fully mutable
 * and mute-able; safe to call before user gesture (AudioContext resumes
 * lazily on first interaction, per browser autoplay policy).
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private muted = false;
  private ambientGain: GainNode | null = null;
  private ambientOsc: OscillatorNode | null = null;

  private getCtx(): AudioContext {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.ambientGain) this.ambientGain.gain.value = muted ? 0 : 0.02;
  }

  isMuted() {
    return this.muted;
  }

  play(name: SoundName) {
    if (this.muted) return;
    const ctx = this.getCtx();
    const now = ctx.currentTime;

    switch (name) {
      case 'blip': {
        this.tone(ctx, now, 620, 0.05, 'square', 0.05);
        break;
      }
      case 'evidence': {
        this.tone(ctx, now, 440, 0.09, 'triangle', 0.08);
        this.tone(ctx, now + 0.09, 660, 0.12, 'triangle', 0.08);
        break;
      }
      case 'correct': {
        this.tone(ctx, now, 523, 0.08, 'sine', 0.09);
        this.tone(ctx, now + 0.08, 784, 0.14, 'sine', 0.09);
        break;
      }
      case 'incorrect': {
        this.tone(ctx, now, 220, 0.18, 'sawtooth', 0.07);
        break;
      }
      case 'tension': {
        this.tone(ctx, now, 110, 0.4, 'sawtooth', 0.04);
        this.tone(ctx, now + 0.1, 130, 0.4, 'sawtooth', 0.04);
        break;
      }
      case 'pedal': {
        this.tone(ctx, now, 180, 0.03, 'triangle', 0.02);
        break;
      }
    }
  }

  private tone(ctx: AudioContext, start: number, freq: number, duration: number, type: OscillatorType, gain: number) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(gain, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(g).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  startAmbient(kind: 'campus' | 'office') {
    this.stopAmbient();
    if (this.muted) return;
    const ctx = this.getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = kind === 'campus' ? 90 : 140;
    gain.gain.value = this.muted ? 0 : 0.02;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    this.ambientOsc = osc;
    this.ambientGain = gain;
  }

  stopAmbient() {
    this.ambientOsc?.stop();
    this.ambientOsc = null;
    this.ambientGain = null;
  }
}
