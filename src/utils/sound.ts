let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  delay = 0,
  gainPeak = 0.12
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const soundFx = {
  correct(enabled: boolean) {
    if (!enabled) return;
    playTone(587.33, 0.14, 'triangle', 0, 0.13); // D5
    playTone(880.0, 0.22, 'triangle', 0.09, 0.13); // A5
  },
  wrong(enabled: boolean) {
    if (!enabled) return;
    playTone(230, 0.16, 'sawtooth', 0, 0.08);
    playTone(175, 0.22, 'sawtooth', 0.11, 0.08);
  },
  medal(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 0.15, 'triangle', 0, 0.12); // C5
    playTone(659.25, 0.15, 'triangle', 0.11, 0.12); // E5
    playTone(783.99, 0.28, 'triangle', 0.22, 0.14); // G5
  },
  fanfare(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 0.16, 'triangle', 0, 0.12);
    playTone(659.25, 0.16, 'triangle', 0.12, 0.12);
    playTone(783.99, 0.16, 'triangle', 0.24, 0.12);
    playTone(1046.5, 0.42, 'triangle', 0.36, 0.15);
  },
  tick(enabled: boolean) {
    if (!enabled) return;
    playTone(680, 0.05, 'sine', 0, 0.05);
  },
};
