// Kampung Kickoff — sound: WebAudio synth only (whistle, kick, cheer).
// One job: make noise without ever breaking the game when audio is missing.
export function makeAudio() {
  return {
    ctx: null,
    muted: false,
    murmur: null,
  };
}

function ensureCtx(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audio.ctx = new AC();
    return audio.ctx;
  } catch {
    return null;
  }
}

export function unlockAudio(audio) {
  const ctx = ensureCtx(audio);
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

// A referee's whistle: two sharp blasts.
export function playWhistle(audio, blasts) {
  if (audio.muted) return;
  const ctx = ensureCtx(audio);
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    for (let i = 0; i < blasts; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 2350;
      gain.gain.setValueAtTime(0.0001, now + i * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.12, now + i * 0.22 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.22 + 0.19);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.22);
      osc.stop(now + i * 0.22 + 0.2);
    }
  } catch { /* sound must never break the game */ }
}

// A kicked ball: a low thump.
export function playKick(audio) {
  if (audio.muted) return;
  const ctx = ensureCtx(audio);
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.22, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.11);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch { /* sound must never break the game */ }
}

// A goal cheer: filtered noise swelling up, then fading.
export function playCheer(audio) {
  if (audio.muted) return;
  const ctx = ensureCtx(audio);
  if (!ctx) return;
  try {
    const dur = 1.8;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.28, ctx.currentTime + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
  } catch { /* sound must never break the game */ }
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
