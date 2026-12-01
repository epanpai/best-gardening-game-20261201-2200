// audio.js — synth suara WebAudio, tanpa file eksternal.
// Setiap aksi kebun punya bunyinya sendiri: tanam, siram, panen, koin,
// ganti hari, hujan, dan kesalahan. Diam sampai interaksi pertama
// (aturan autoplay browser), tombol M mematikan.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
  } catch { ctx = null; }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, gain, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, gain, freq, when = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  plant()   { tone(220, 0.12, 'sine', 0.16, 0, 140); noise(0.08, 0.05, 900); },
  water()   { noise(0.35, 0.10, 2400); tone(520, 0.3, 'sine', 0.05, 0.05, 780); },
  harvest() { tone(523, 0.1, 'triangle', 0.16); tone(659, 0.1, 'triangle', 0.16, 0.08); tone(784, 0.16, 'triangle', 0.16, 0.16); },
  coin()    { tone(988, 0.09, 'square', 0.07); tone(1319, 0.14, 'square', 0.07, 0.07); },
  buy()     { tone(440, 0.08, 'triangle', 0.12); tone(587, 0.12, 'triangle', 0.12, 0.06); },
  day()     { tone(392, 0.14, 'sine', 0.12); tone(523, 0.2, 'sine', 0.12, 0.12); },
  rain()    { noise(0.6, 0.06, 1600); },
  weed()    { tone(180, 0.15, 'sawtooth', 0.08, 0, 120); },
  error()   { tone(160, 0.15, 'square', 0.08, 0, 110); },
  click()   { tone(660, 0.05, 'sine', 0.08); },
  win()     { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.15, i * 0.13)); },
};
