import type { SonificationSample } from "@/lib/mathematics/graphEngine";

let sharedAudioCtx: AudioContext | null = null;
let activeSonificationTimers: number[] = [];
let activeOscillators: OscillatorNode[] = [];

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(
  frequency: number,
  durationMs: number,
  type: OscillatorType = "sine",
  gainPeak = 0.08,
  delayMs = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delayMs / 1000;
    const stop = start + durationMs / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, stop);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(stop + 0.02);
  } catch {
    // Ignore audio context errors in restricted environments
  }
}

/**
 * Browsers only allow audio to start from a user gesture. Sonification plays
 * later (after the spoken intro finishes), so the AudioContext must already be
 * created and resumed during the click/keypress that led to it — otherwise the
 * graph is silent whenever audio cues are switched off.
 */
export function unlockAudio(): void {
  getAudioContext();
}

export function playReadyCue(enabled: boolean): void {
  if (!enabled) return;
  playTone(440, 90, "sine", 0.06, 0);
  playTone(554.37, 110, "sine", 0.06, 95);
}

export function playListeningStartCue(enabled: boolean): void {
  if (!enabled) return;
  playTone(587.33, 100, "sine", 0.08, 0);
}

export function playListeningEndCue(enabled: boolean): void {
  if (!enabled) return;
  playTone(440, 90, "sine", 0.06, 0);
}

export function playProcessingCue(enabled: boolean): void {
  if (!enabled) return;
  playTone(392, 80, "triangle", 0.05, 0);
}

export function playErrorCue(enabled: boolean): void {
  if (!enabled) return;
  playTone(260, 140, "triangle", 0.08, 0);
  playTone(210, 180, "triangle", 0.08, 150);
}

export function stopSonification(): void {
  for (const id of activeSonificationTimers) {
    window.clearTimeout(id);
  }
  activeSonificationTimers = [];
  for (const osc of activeOscillators) {
    try {
      osc.stop();
    } catch {
      // Already stopped
    }
  }
  activeOscillators = [];
}

export function playGraphSonification(
  samples: SonificationSample[],
  onComplete?: () => void
): void {
  stopSonification();
  const ctx = getAudioContext();
  if (!ctx || samples.length === 0) {
    onComplete?.();
    return;
  }

  const stepDurationMs = 190;
  samples.forEach((sample, index) => {
    const timer = window.setTimeout(() => {
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = sample.clipped ? "triangle" : "sine";
        osc.frequency.setValueAtTime(sample.frequency, ctx.currentTime);

        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.1, ctx.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          ctx.currentTime + stepDurationMs / 1000
        );

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + stepDurationMs / 1000 + 0.02);
        activeOscillators.push(osc);
      } catch {
        // Ignore playback error
      }
    }, index * stepDurationMs);
    activeSonificationTimers.push(timer);
  });

  const endTimer = window.setTimeout(() => {
    activeSonificationTimers = [];
    activeOscillators = [];
    onComplete?.();
  }, samples.length * stepDurationMs + 80);
  activeSonificationTimers.push(endTimer);
}
