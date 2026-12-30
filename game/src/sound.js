// Suoni sintetizzati: niente file da caricare.
let ctx, out;
export const sound = { on: true };
export function unlock() {
  if (!ctx) try { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 0.5; out.connect(ctx.destination); } catch { return; }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
}
function tone(type, f, len, vol, at = 0, cut = 4000) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createBiquadFilter();
  o.type = type; l.type = 'lowpass'; l.frequency.value = cut;
  f.forEach(([u, v], i) => (i ? o.frequency.exponentialRampToValueAtTime(v, t + u * len) : o.frequency.setValueAtTime(v, t)));
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, len / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(l).connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
function noise(len, vol, freq, at = 0, q = 1) {
  const t = ctx.currentTime + at, b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol; s.connect(f).connect(g).connect(out); s.start(t);
}
/** `pitch`: i cuccioli hanno la voce più acuta. */
export function play(name, pitch = 1) {
  if (!sound.on || !ctx || ctx.state !== 'running') return;
  if (name === 'bark') for (const at of [0, 0.22]) { tone('sawtooth', [[0, 330 * pitch], [0.25, 620 * pitch], [1, 210 * pitch]], 0.14, 0.35, at, 1900); noise(0.09, 0.3, 1100 * pitch, at); }
  else if (name === 'whine') tone('triangle', [[0, 700 * pitch], [0.4, 980 * pitch], [1, 620 * pitch]], 0.55, 0.16);
  else if (name === 'munch') noise(0.07, 0.35, 900 + Math.random() * 700, 0, 2);
  else if (name === 'pour') for (let i = 0; i < 12; i++) noise(0.04, 0.3, 1800 + Math.random() * 1600, i * 0.04, 4);
  else if (name === 'bounce') tone('sine', [[0, 260], [1, 110]], 0.1, 0.4);
  else if (name === 'heart') tone('sine', [[0, 620], [1, 1050]], 0.16, 0.12);
  else if (name === 'brush') noise(0.12, 0.12, 3200, 0, 0.8);
  else if (name === 'tap') tone('sine', [[0, 520], [1, 380]], 0.07, 0.18);
  else if (name === 'grow') [523, 659, 784, 1047, 1319].forEach((f, i) => tone('triangle', [[0, f], [1, f]], 0.4, 0.2, i * 0.12));
}
