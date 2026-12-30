// Musica di sottofondo, tranquilla. Le note sono due campioni preparati una volta sola e suonati a velocità diverse: pesa pochissimo.
const KEY = 'zampette-musica', _ = 0;
const read = () => { try { return localStorage.getItem(KEY) !== 'no'; } catch { return true; } };
export const music = { on: read(), mood: '' };

// Ogni battuta: basso, accordo, otto crome di melodia (0 = pausa)
const F = [41, [57, 60, 65]], DM = [38, [57, 60, 65]], BB = [46, [58, 62, 65]], C7 = [36, [58, 60, 64]], AM = [45, [55, 60, 64]], GM = [43, [58, 62, 65]];
const A = [[...F, [69, _, 72, _, 77, _, 76, _]], [...DM, [74, _, _, 72, _, _, 69, _]], [...BB, [70, _, 74, _, 77, _, 74, _]], [...C7, [72, _, _, _, _, _, 67, _]],
  [...AM, [76, _, _, 72, _, 69, _, _]], [...DM, [74, _, 77, _, _, 76, 74, _]]];
const HOME = [...A, [...GM, [70, _, 74, _, _, 72, 70, _]], [...C7, [72, _, _, _, 70, _, 67, _]],
  ...A, [...GM, [70, _, 74, _, 72, _, 67, _]], [...F, [69, _, _, _, 65, _, _, _]],
  [...BB, [77, _, _, 74, _, _, 70, _]], [...C7, [79, _, _, 76, _, _, 72, _]], [...AM, [76, _, _, 72, _, _, 76, _]], [...DM, [77, _, 74, _, 69, _, _, _]],
  [...GM, [74, _, _, 70, _, _, 74, _]], [...C7, [76, _, 74, _, 72, _, 70, _]], [...F, [69, _, 72, _, 77, _, _, _]], [...F, [_, _, _, _, 72, _, _, _]],
  ...A, [...GM, [70, _, 74, _, 72, _, 67, _]], [...F, [69, _, _, _, 65, _, _, _]]];
const G = [43, [59, 62, 67]], EM = [40, [59, 64, 67]], C = [36, [60, 64, 67]], D7 = [38, [60, 62, 66]], BM = [47, [59, 62, 66]];
const W = [[...G, [74, _, 71, 74, _, 79, _, _]], [...EM, [76, _, 74, 71, _, 67, _, _]], [...C, [72, _, 76, _, 79, _, 76, _]], [...D7, [74, _, _, 72, _, 69, _, _]]];
const OUT = [...W, [...G, [74, _, 71, 74, _, 79, _, _]], [...EM, [83, _, 79, 76, _, 79, _, _]], [...C, [76, _, 72, _, 74, _, 69, _]], [...G, [71, _, _, _, 67, _, _, _]],
  [...C, [79, _, _, 76, _, 72, 76, _]], [...BM, [78, _, _, 74, _, 71, 74, _]], [...C, [76, _, 79, _, 76, _, 72, _]], [...D7, [74, _, 78, _, 81, _, _, _]],
  ...W, [...C, [76, _, 72, _, 74, _, 69, _]], [...G, [71, _, _, _, 67, _, _, _]]];
export const SONGS = { casa: { bars: HOME, bpm: 78, up: 0, vol: 1 }, notte: { bars: HOME, bpm: 58, up: 0, vol: 0.62, night: true }, fuori: { bars: OUT, bpm: 98, up: 0, vol: 0.95 } };

/** Un campione: somma di armonici che si spengono, i più acuti per primi. Nota di base: la3 (57). */
function sample(ctx, len, parts, soft) {
  const r = ctx.sampleRate, n = Math.ceil(r * len), b = ctx.createBuffer(1, n, r), d = b.getChannelData(0);
  for (const [h, v, k] of parts) { const w = 2 * Math.PI * 220 * h / r; for (let i = 0; i < n; i++) d[i] += Math.sin(i * w) * v * Math.exp(-i / r * k); }
  const a = r * soft, z = r * 0.08; for (let i = 0; i < n; i++) d[i] *= Math.min(1, i / a, (n - i) / z);
  return b;
}
const kits = new WeakMap();
function kit(ctx) {
  let k = kits.get(ctx);
  if (!k) kits.set(ctx, k = { bell: sample(ctx, 2.6, [[1, 0.8, 2], [2, 0.16, 3.4], [3.99, 0.1, 7]], 0.006), warm: sample(ctx, 2.6, [[1, 0.8, 1.2], [2, 0.2, 2.2], [3, 0.06, 4]], 0.03) });
  return k;
}
function note(ctx, to, kind, n, vol, at) {
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = kit(ctx)[kind]; s.playbackRate.value = 2 ** ((n - 57) / 12); g.gain.value = vol; s.connect(g).connect(to); s.start(at);
}
/** Una battuta intera, a partire dall'istante `at`. Ritorna quanto dura. */
export function bar(ctx, to, song, i, at) {
  const { bars, bpm, vol, night } = song, [bass, chord, tune] = bars[i], e = 30 / bpm, human = () => Math.random() * 0.012;
  note(ctx, to, 'warm', bass, 0.17 * vol, at); if (!night) note(ctx, to, 'warm', bass + (i % 2 ? 12 : 7), 0.09 * vol, at + e * 4);
  if (night) chord.forEach((n, k) => note(ctx, to, 'warm', n, 0.045 * vol, at + e * k * 2 + human()));
  else [2, 3, 6, 7].forEach((s, k) => note(ctx, to, 'warm', chord[[0, 2, 1, 2][k]], 0.05 * vol, at + e * s + human()));
  tune.forEach((n, s) => { if (n && (!night || s % 4 === 0)) note(ctx, to, 'bell', n, (s ? 0.1 : 0.125) * vol, at + e * s + human()); });
  return e * 8;
}

let ctx = null, bus = null, timer = 0, song = null, i = 0, next = 0;
const fade = (v, t) => { const g = bus.gain, n = ctx.currentTime; g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(v, n + t); };
/** Ferma sfumando; le note già in coda si spengono con il loro volume. */
function hush() { if (!song) return; song = null; fade(0, 0.7); const old = bus; setTimeout(() => old.disconnect(), 900); bus = null; }
function step() {
  if (!ctx || ctx.state !== 'running') return;
  const want = music.on ? SONGS[music.mood] || null : null;
  if (want !== song) { hush(); if (want) { song = want; i = 0; next = ctx.currentTime + 1; bus = ctx.createGain(); bus.gain.value = 1; bus.connect(ctx.destination); } }
  if (!song) return; if (next < ctx.currentTime) next = ctx.currentTime + 0.1;
  // Finito il giro, un po' di silenzio prima di ricominciare: così non stanca
  while (next < ctx.currentTime + 0.7) { next += bar(ctx, bus, song, i, next); if (++i >= song.bars.length) { i = 0; next += 9 + Math.random() * 8; } }
}
export function startMusic(c) { ctx = c; if (!timer) timer = setInterval(step, 200); }
export function setMusic(on) { music.on = on; try { localStorage.setItem(KEY, on ? 'si' : 'no'); } catch { /* vale finché il gioco è aperto */ } step(); }
