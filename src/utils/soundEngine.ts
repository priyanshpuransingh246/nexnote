/**
 * Synthesized Web Audio API paper-flip and hardcover sound engine.
 * Requires zero external audio assets and degrades gracefully when muted or unsupported.
 */
class PaperSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer && this.ctx) {
      // Pre-generate 0.5s of gentle pink-ish paper noise
      const length = Math.floor(this.ctx.sampleRate * 0.5);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.18) * 0.5;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  public playPageFlip(isHardCover = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const pitchJitter = 0.92 + Math.random() * 0.16;

    // 1. Paper brush / air swish
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.Q.value = isHardCover ? 0.9 : 1.35;
    bandpass.frequency.setValueAtTime((isHardCover ? 420 : 880) * pitchJitter, now);
    bandpass.frequency.exponentialRampToValueAtTime(
      (isHardCover ? 1150 : 2350) * pitchJitter,
      now + 0.09,
    );
    bandpass.frequency.exponentialRampToValueAtTime(
      (isHardCover ? 340 : 720) * pitchJitter,
      now + (isHardCover ? 0.28 : 0.22),
    );

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = isHardCover ? 180 : 380;

    const gain = ctx.createGain();
    const peakGain = isHardCover ? 0.22 : 0.15;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (isHardCover ? 0.32 : 0.24));

    source.connect(bandpass);
    bandpass.connect(highpass);
    highpass.connect(gain);
    gain.connect(ctx.destination);

    source.start(now);
    source.stop(now + (isHardCover ? 0.34 : 0.26));

    // 2. Soft paper-settle tap at the end of the turn
    const settleOsc = ctx.createOscillator();
    const settleGain = ctx.createGain();
    const settleStart = now + (isHardCover ? 0.16 : 0.12);

    settleOsc.type = 'sine';
    settleOsc.frequency.setValueAtTime(isHardCover ? 125 : 175, settleStart);
    settleOsc.frequency.exponentialRampToValueAtTime(isHardCover ? 52 : 76, settleStart + 0.09);

    settleGain.gain.setValueAtTime(0.0001, settleStart);
    settleGain.gain.linearRampToValueAtTime(isHardCover ? 0.08 : 0.032, settleStart + 0.012);
    settleGain.gain.exponentialRampToValueAtTime(0.0001, settleStart + 0.1);

    settleOsc.connect(settleGain);
    settleGain.connect(ctx.destination);

    settleOsc.start(settleStart);
    settleOsc.stop(settleStart + 0.12);
  }

  private alarmIntervalId: number | null = null;

  public playAlarmChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [880, 1174.66, 1318.51];
    notes.forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.24, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + 0.45);
    });

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([260, 120, 260]);
      } catch {
        // Ignore vibrate restrictions
      }
    }
  }

  public startAlarmLoop(): void {
    if (this.alarmIntervalId !== null) return;
    this.playAlarmChime();
    if (typeof window !== 'undefined') {
      this.alarmIntervalId = window.setInterval(() => {
        this.playAlarmChime();
      }, 1500);
    }
  }

  public stopAlarmLoop(): void {
    if (this.alarmIntervalId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.alarmIntervalId);
      this.alarmIntervalId = null;
    }
  }
}

export const soundEngine = new PaperSoundEngine();
