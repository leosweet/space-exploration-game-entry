// Astral Drift — sound.
// One file, one job: every sound is synthesized with WebAudio, so the
// game ships no audio files and plays with no network request.

export function createAudio() {
  return {
    ctx: null,
    muted: false,
    thrustNodes: null,
  };
}

function ensureContext(audio) {
  if (!audio.ctx) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audio.ctx = new Ctx();
    } catch (err) {
      audio.ctx = null;
    }
  }
  if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
  return audio.ctx;
}

// A short synthesized blip: frequency slides from `from` to `to`.
export function playTone(audio, { from = 440, to = 440, dur = 0.12, type = 'sine', gain = 0.12 }) {
  if (audio.muted) return;
  const ctx = ensureContext(audio);
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), ctx.currentTime + dur);
  amp.gain.setValueAtTime(gain, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur + 0.02);
}

export function playScanPing(audio) {
  playTone(audio, { from: 880, to: 1320, dur: 0.25, type: 'sine', gain: 0.1 });
}

export function playDiscovery(audio) {
  playTone(audio, { from: 523, to: 523, dur: 0.12, type: 'triangle', gain: 0.12 });
  setTimeout(() => playTone(audio, { from: 659, to: 659, dur: 0.12, type: 'triangle', gain: 0.12 }), 110);
  setTimeout(() => playTone(audio, { from: 784, to: 1046, dur: 0.3, type: 'triangle', gain: 0.14 }), 220);
}

export function playHarvest(audio) {
  playTone(audio, { from: 300, to: 420, dur: 0.15, type: 'square', gain: 0.05 });
}

export function playAlarm(audio) {
  playTone(audio, { from: 220, to: 180, dur: 0.3, type: 'sawtooth', gain: 0.08 });
}

export function playClick(audio) {
  playTone(audio, { from: 700, to: 500, dur: 0.06, type: 'sine', gain: 0.07 });
}

// A low engine hum while thrusting; call every frame with the state.
export function setThrustHum(audio, on) {
  if (audio.muted) on = false;
  const ctx = ensureContext(audio);
  if (!ctx) return;
  if (on && !audio.thrustNodes) {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 55;
    amp.gain.value = 0.045;
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start();
    audio.thrustNodes = { osc, amp };
  } else if (!on && audio.thrustNodes) {
    try {
      audio.thrustNodes.amp.gain.setValueAtTime(0.0001, ctx.currentTime);
      audio.thrustNodes.osc.stop(ctx.currentTime + 0.1);
    } catch (err) {
      /* already stopped */
    }
    audio.thrustNodes = null;
  }
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.muted) setThrustHum(audio, false);
  return audio.muted;
}
