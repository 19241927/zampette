// Suoni sintetizzati: niente file da caricare.
import { startMusic } from './music.js';
let ctx, out;
export const sound = { on: true };
export function unlock() {
  if (!ctx) try { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 0.5; out.connect(ctx.destination); startMusic(ctx); } catch { return; }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
}
/** Con l'app in secondo piano tace tutto. */
export function rest(away) { if (ctx) (away ? ctx.suspend() : ctx.resume()).catch(() => {}); }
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
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
// Due accordi per quattro battute ciascuno, con basso, accordi in levare e una melodia che si alterna tra lui e noi
const CHORDS = [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 56, 59, 62]], BASS = [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 2];
const TUNE = { lui: [69, 0, 0, 72, 0, 0, 69, 0, 67, 0, 69, 0, 64, 0, 0, 0], sua: [69, 0, 67, 0, 69, 0, 72, 0, 71, 0, 69, 0, 72, 0, 76, 0], noi: [76, 0, 0, 74, 0, 0, 72, 0, 74, 0, 76, 0, 79, 0, 76, 0], super: [81, 0, 79, 0, 81, 0, 84, 0, 83, 0, 81, 0, 84, 0, 88, 0] };
/** Un sedicesimo di musica; `at`: tra quanti secondi deve suonare, così resta sempre a tempo. */
export function beat(n, turn, at = 0) {
  if (!sound.on || !ctx || ctx.state !== 'running') return; const s = n % 16, ch = CHORDS[Math.floor(n / 16) % 4], soft = turn === 'fine' ? 0.6 : 1;
  if (s === 0 || s === 8 || s === 10) { tone('sine', [[0, 135], [0.3, 60], [1, 45]], 0.2, 0.62, at, 900); noise(0.012, 0.1, 2500, at); }
  if (s === 4 || s === 12) { noise(0.15, 0.32, 1700, at, 0.5); noise(0.09, 0.16, 5200, at, 0.7); tone('triangle', [[0, 210], [1, 150]], 0.08, 0.16, at, 1200); }
  if (s % 2 === 0) noise(s % 4 === 2 ? 0.07 : 0.028, s % 4 === 2 ? 0.085 : 0.05, 9000, at, 0.9);
  if (BASS[s]) { const f = hz(ch[0] - 24 + (BASS[s] === 2 ? 12 : 0)); tone('sawtooth', [[0, f], [1, f]], 0.2, 0.3 * soft, at, 420); tone('sine', [[0, f], [1, f]], 0.22, 0.28 * soft, at); }
  if (s === 3 || s === 6 || s === 11 || s === 14) for (const k of ch.slice(1)) tone('sawtooth', [[0, hz(k)], [1, hz(k)]], 0.13, 0.05 * soft, at, 1700);
  if (s === 0) for (const k of ch) tone('triangle', [[0, hz(k)], [1, hz(k)]], 1.5, 0.028, at, 1200);
  const m = TUNE[turn] && TUNE[turn][s]; if (m) { const f = hz(m); tone(turn === 'lui' ? 'square' : 'triangle', [[0, f], [1, f]], 0.2, turn === 'lui' ? 0.045 : 0.13, at, 2300); if (turn !== 'lui') tone('sine', [[0, f * 2], [1, f * 2]], 0.12, 0.035, at); }
}
/** `pitch`: i cuccioli hanno la voce più acuta. */
export function play(name, pitch = 1) {
  if (!sound.on || !ctx || ctx.state !== 'running') return;
  if (name === 'bark') for (const at of [0, 0.22]) { tone('sawtooth', [[0, 330 * pitch], [0.25, 620 * pitch], [1, 210 * pitch]], 0.14, 0.35, at, 1900); noise(0.09, 0.3, 1100 * pitch, at); }
  else if (name === 'yip') { tone('sawtooth', [[0, 420 * pitch], [0.3, 700 * pitch], [1, 340 * pitch]], 0.09, 0.2, 0, 2200); noise(0.06, 0.12, 1400 * pitch); }
  else if (name === 'wuf') { tone('triangle', [[0, 240 * pitch], [0.3, 330 * pitch], [1, 180 * pitch]], 0.13, 0.26, 0, 900); noise(0.08, 0.14, 600 * pitch); }
  else if (name === 'shake') for (let i = 0; i < 4; i++) noise(0.035, 0.35, 1700 + Math.random() * 1500, i * 0.025, 4);
  else if (name === 'pee') for (let i = 0; i < 16; i++) noise(0.14, 0.05, 2600 + Math.random() * 500, i * 0.11, 2);
  else if (name === 'door') { noise(0.12, 0.16, 500); tone('sine', [[0, 180], [1, 90]], 0.12, 0.25, 0.05); }
  else if (name === 'growl') { for (let i = 0; i < 9; i++) tone('sawtooth', [[0, 96 * pitch], [1, 78 * pitch]], 0.07, 0.2, i * 0.062, 620); noise(0.55, 0.07, 420 * pitch, 0, 1.5); }
  else if (name === 'lap') { noise(0.045, 0.16, 1300 + Math.random() * 500, 0, 2.5); tone('sine', [[0, 420], [1, 760]], 0.05, 0.07, 0.02); }
  else if (name === 'water') { noise(1.7, 0.1, 1500, 0, 0.7); for (let i = 0; i < 12; i++) { const f = 380 + i * 34; tone('sine', [[0, f], [1, f * 1.5]], 0.08, 0.075, 0.1 + i * 0.13); } }
  else if (name === 'whine') tone('triangle', [[0, 700 * pitch], [0.4, 980 * pitch], [1, 620 * pitch]], 0.55, 0.16);
  else if (name === 'whistle') { tone('sine', [[0, 1750], [0.5, 2350], [1, 2300]], 0.22, 0.16); tone('sine', [[0, 1900], [0.35, 2750], [1, 1500]], 0.42, 0.18, 0.27); noise(0.6, 0.03, 2600, 0, 3); }
  else if (name === 'squeak') { tone('triangle', [[0, 900], [0.3, 1700], [1, 1250]], 0.16, 0.12); tone('triangle', [[0, 1300], [1, 800]], 0.1, 0.09, 0.17); }
  else if (name === 'mouse') for (let i = 0; i < 4; i++) tone('sine', [[0, 2500], [0.4, 3300], [1, 2700]], 0.07, 0.06, i * 0.11);
  else if (name === 'croak') for (const at of [0, 0.24]) tone('sawtooth', [[0, 190], [0.5, 260], [1, 170]], 0.17, 0.16, at, 900);
  else if (name === 'tweet') for (let i = 0; i < 5; i++) tone('sine', [[0, 2300 + i * 130], [0.5, 3200], [1, 2500]], 0.08, 0.06, i * 0.1);
  else if (name === 'flutter') for (let i = 0; i < 6; i++) noise(0.04, 0.05, 1800, i * 0.07, 1.5);
  else if (name === 'pling') { const f = 1319 * [1, 1.122, 1.26, 1.498][pitch % 4 | 0]; tone('sine', [[0, f], [1, f]], 0.3, 0.075); tone('sine', [[0, f * 2], [1, f * 2]], 0.18, 0.025, 0.02); }
  else if (name === 'cloth') { noise(0.16, 0.16, 900 + Math.random() * 300, 0, 0.6); noise(0.2, 0.1, 2300, 0.07, 0.7); }
  else if (name === 'clunk') { tone('sine', [[0, 300], [1, 150]], 0.09, 0.3); noise(0.05, 0.22, 1300, 0, 1.4); tone('sine', [[0, 230], [1, 130]], 0.07, 0.14, 0.09); }
  else if (name === 'switch') { noise(0.018, 0.3, 3200, 0, 2.5); noise(0.02, 0.2, 1700, 0.035, 2.5); }
  else if (name === 'trickle') { noise(1.25, 0.07, 3100, 0, 0.9); for (let i = 0; i < 9; i++) { const f = 640 + Math.random() * 520; tone('sine', [[0, f], [1, f * 1.45]], 0.06, 0.05, 0.12 + i * 0.13); } for (const at of [1.75, 2.17, 2.59]) tone('sine', [[0, 700], [1, 1250]], 0.07, 0.11, at); }
  else if (name === 'drain') { noise(1.9, 0.2, 520, 0, 0.6); noise(1.6, 0.1, 1500, 0.1, 0.8); for (let i = 0; i < 15; i++) { const f = 330 - i * 13 + Math.random() * 60; tone('sine', [[0, f], [0.5, f * 0.7], [1, f * 1.35]], 0.12, 0.09 + i * 0.006, 0.5 + i * 0.11); } noise(0.3, 0.28, 420, 1.95, 1.8); tone('sine', [[0, 190], [0.5, 90], [1, 240]], 0.32, 0.25, 1.95); }
  else if (name === 'splash') { noise(0.35, 0.3, 900, 0, 0.8); noise(0.25, 0.2, 2200, 0.05, 1); }
  else if (name === 'drops') for (let i = 0; i < 3; i++) noise(0.05, 0.13, 2400 + Math.random() * 1500, i * 0.05, 3);
  else if (name === 'rip') { noise(0.16, 0.22, 1500, 0, 1.2); noise(0.08, 0.16, 2600, 0.1, 2); }
  else if (name === 'alarm') { tone('square', [[0, 880], [1, 880]], 0.09, 0.1, 0, 2400); tone('square', [[0, 1180], [1, 1180]], 0.16, 0.1, 0.11, 2600); }
  else if (name === 'talk') { const f = 290 + Math.random() * 130; tone('triangle', [[0, f], [0.4, f * 1.25], [1, f * 0.9]], 0.075, 0.13, 0, 1500); }
  else if (name === 'coin') { tone('sine', [[0, 990], [1, 990]], 0.09, 0.2); tone('sine', [[0, 1320], [1, 1320]], 0.28, 0.2, 0.08); }
  else if (name === 'plop') { const f = 260 + Math.random() * 160; tone('sine', [[0, f], [0.4, f * 0.55], [1, f * 1.5]], 0.13, 0.22); noise(0.08, 0.1, 1300, 0.02, 1.2); }
  else if (name === 'photo') { noise(0.03, 0.35, 3200, 0, 2); noise(0.06, 0.28, 1900, 0.09, 2); }
  else if (name === 'clang') { [820, 1370, 2210].forEach((f, i) => tone('triangle', [[0, f * 1.02], [1, f]], 0.45 - i * 0.1, 0.14 - i * 0.035)); noise(0.03, 0.3, 3000, 0, 1.5); }
  else if (name === 'cling') { [1180, 1960].forEach((f) => tone('triangle', [[0, f], [1, f]], 0.2, 0.08)); }
  else if (name === 'clink') { [1750, 2630, 3900].forEach((f, i) => tone('sine', [[0, f], [1, f]], 0.35 - i * 0.08, 0.1 - i * 0.02)); noise(0.02, 0.2, 4200, 0, 2); }
  else if (name === 'bonk') { tone('sine', [[0, 420], [0.3, 210], [1, 180]], 0.22, 0.45); tone('triangle', [[0, 900], [1, 880]], 0.4, 0.1, 0.01); }
  else if (name === 'smash') { noise(0.18, 0.5, 4200, 0, 0.7); for (let i = 0; i < 9; i++) tone('sine', [[0, 2200 + Math.random() * 2600], [1, 1900 + Math.random() * 1500]], 0.12, 0.07, 0.02 + i * 0.045 * Math.random() * 2); }
  else if (name === 'burp') { tone('sawtooth', [[0, 120 * pitch], [0.3, 175 * pitch], [1, 78 * pitch]], 0.5, 0.26, 0, 620); noise(0.35, 0.12, 330, 0.03, 1.5); }
  else if (name === 'splat') { noise(0.3, 0.35, 380, 0, 1.4); tone('sine', [[0, 240], [1, 70]], 0.35, 0.3); }
  else if (name === 'crack') { noise(0.05, 0.4, 2600, 0, 2); noise(0.04, 0.3, 1800, 0.05, 2); }
  else if (name === 'howl') { tone('triangle', [[0, 300 * pitch], [0.25, 560 * pitch], [0.75, 520 * pitch], [1, 330 * pitch]], 1.4, 0.26, 0, 1500); tone('sine', [[0, 302 * pitch], [0.25, 565 * pitch], [0.75, 524 * pitch], [1, 332 * pitch]], 1.4, 0.12); }
  else if (name === 'alert') { tone('triangle', [[0, 780], [1, 780]], 0.07, 0.16); tone('triangle', [[0, 1170], [1, 1170]], 0.16, 0.16, 0.08); }
  else if (name === 'zap') { tone('triangle', [[0, 900], [1, 1800]], 0.12, 0.12); noise(0.05, 0.08, 6000); }
  else if (name === 'hit') { noise(0.1, 0.28, 700, 0, 0.8); tone('sine', [[0, 260], [1, 90]], 0.12, 0.3); }
  else if (name === 'rise') { tone('sawtooth', [[0, 180], [1, 1400]], 1.6, 0.09, 0, 2200); noise(1.5, 0.05, 3000, 0.1, 0.6); }
  else if (name === 'boom') { noise(0.7, 0.55, 260, 0, 0.6); tone('sine', [[0, 170], [0.4, 60], [1, 34]], 0.7, 0.7); noise(0.4, 0.14, 5000, 0.02, 0.5); }
  else if (name === 'versus') { for (const at of [0, 0.42]) { noise(0.18, 0.35, 900, at, 0.6); tone('sawtooth', [[0, 220], [1, 110]], 0.25, 0.18, at, 1200); } [440, 554, 659, 880].forEach((f) => tone('sawtooth', [[0, f], [1, f]], 0.8, 0.07, 0.8, 2400)); noise(0.6, 0.3, 4000, 0.8, 0.5); }
  else if (name === 'spray') noise(0.07, 0.13, 5200, 0, 1.2);
  else if (name === 'groove') for (let i = 0; i < 24; i++) beat(i + (i > 15 ? 16 : 0), i > 7 ? 'noi' : '', i * 0.15);
  else if (name === 'hop') { tone('triangle', [[0, 240], [1, 760]], 0.24, 0.2); noise(0.25, 0.08, 1500); }
  else if (name === 'land') { noise(0.1, 0.3, 320); tone('sine', [[0, 150], [1, 60]], 0.14, 0.4); }
  else if (name === 'sneeze') { noise(0.16, 0.12, 900 * pitch, 0, 2); noise(0.2, 0.42, 2100 * pitch, 0.2, 0.9); tone('triangle', [[0, 620 * pitch], [1, 260 * pitch]], 0.16, 0.18, 0.2, 1800); }
  else if (name === 'sniff') { noise(0.09, 0.14, 1500, 0, 1.5); noise(0.07, 0.11, 1900, 0.13, 1.5); }
  else if (name === 'snore') { noise(0.55, 0.12, 260 * pitch, 0, 3); noise(0.4, 0.05, 700, 0.7, 2); }
  else if (name === 'munch') noise(0.07, 0.35, 900 + Math.random() * 700, 0, 2);
  else if (name === 'pour') for (let i = 0; i < 12; i++) noise(0.04, 0.3, 1800 + Math.random() * 1600, i * 0.04, 4);
  else if (name === 'bounce') tone('sine', [[0, 260], [1, 110]], 0.1, 0.4);
  else if (name === 'heart') tone('sine', [[0, 620], [1, 1050]], 0.16, 0.12);
  else if (name === 'brush') noise(0.12, 0.12, 3200, 0, 0.8);
  else if (name === 'tap') tone('sine', [[0, 520], [1, 380]], 0.07, 0.18);
  else if (name === 'grow') [523, 659, 784, 1047, 1319].forEach((f, i) => tone('triangle', [[0, f], [1, f]], 0.4, 0.2, i * 0.12));
}
