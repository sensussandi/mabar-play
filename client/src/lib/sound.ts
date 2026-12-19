import type { SfxType } from '../../../shared/types';

let audioCtx: AudioContext | null = null;
let muted = false;
let lastTapPlayedMs = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;

  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSfxMuted(value: boolean): void {
  muted = value;
}

export function isSfxMuted(): boolean {
  return muted;
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.16,
  delay = 0,
): void {
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSfx(type: SfxType): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  switch (type) {
    case 'join':
      playTone(ctx, 440, 660, 0.12, 'triangle', 0.14, 0);
      playTone(ctx, 660, 880, 0.14, 'triangle', 0.14, 0.09);
      break;
    case 'start':
      playTone(ctx, 392, 392, 0.09, 'square', 0.1, 0);
      playTone(ctx, 523.25, 523.25, 0.09, 'square', 0.1, 0.1);
      playTone(ctx, 783.99, 783.99, 0.22, 'triangle', 0.16, 0.2);
      break;
    case 'bump':
      playTone(ctx, 180, 65, 0.14, 'sawtooth', 0.18, 0);
      break;
    case 'fall':
      playTone(ctx, 520, 95, 0.38, 'sawtooth', 0.14, 0);
      break;
    case 'tap': {
      const now = performance.now();
      if (now - lastTapPlayedMs < 80) return;
      lastTapPlayedMs = now;
      playTone(ctx, 520, 720, 0.05, 'sine', 0.07, 0);
      break;
    }
    case 'boost':
      playTone(ctx, 320, 980, 0.24, 'sawtooth', 0.14, 0);
      playTone(ctx, 640, 1280, 0.22, 'triangle', 0.12, 0.06);
      break;
    case 'correct':
      playTone(ctx, 523.25, 523.25, 0.1, 'triangle', 0.15, 0);
      playTone(ctx, 659.25, 659.25, 0.1, 'triangle', 0.15, 0.08);
      playTone(ctx, 783.99, 1046.5, 0.22, 'triangle', 0.16, 0.16);
      break;
    case 'wrong':
      playTone(ctx, 260, 180, 0.18, 'sawtooth', 0.13, 0);
      playTone(ctx, 180, 120, 0.24, 'sawtooth', 0.13, 0.16);
      break;
    case 'reveal':
      playTone(ctx, 587.33, 880, 0.16, 'sine', 0.11, 0);
      break;
    case 'counter':
      // Crisp metallic parry chime: bright strike + bell harmonic
      playTone(ctx, 880, 1480, 0.1, 'triangle', 0.18, 0);
      playTone(ctx, 1760, 2349, 0.18, 'sine', 0.09, 0.02);
      break;
    case 'clash':
      // Heavy thunderous double impact: low punch + metallic ring
      playTone(ctx, 140, 50, 0.28, 'sawtooth', 0.22, 0);
      playTone(ctx, 620, 420, 0.2, 'square', 0.1, 0.03);
      break;
    case 'shiko':
      // Deep earth-shaking taiko drum stomp
      playTone(ctx, 95, 35, 0.48, 'sine', 0.28, 0);
      playTone(ctx, 90, 40, 0.52, 'triangle', 0.16, 0.02);
      break;
    case 'powerup':
      // Ascending heroic 3-note fanfare
      playTone(ctx, 523.25, 523.25, 0.09, 'triangle', 0.16, 0);
      playTone(ctx, 659.25, 659.25, 0.09, 'triangle', 0.16, 0.1);
      playTone(ctx, 987.77, 987.77, 0.24, 'triangle', 0.18, 0.2);
      break;
    case 'win':
      playTone(ctx, 523.25, 523.25, 0.11, 'triangle', 0.16, 0);
      playTone(ctx, 659.25, 659.25, 0.11, 'triangle', 0.16, 0.11);
      playTone(ctx, 783.99, 783.99, 0.11, 'triangle', 0.16, 0.22);
      playTone(ctx, 1046.5, 1046.5, 0.36, 'triangle', 0.18, 0.33);
      break;
  }
}
