// La musica delle sfide: una base hip hop vera e quattro tamburi, tutti sullo stesso orologio (quello dell'audio).
// Base: «Mean hip hop rap beat» di theojt (freesound 569879) con tamburi e voci dello Stargate Sample Pack e uno scratch di cityrocker (128645). Tutto CC0, cioè di pubblico dominio.
import base from './audio/base.ogg';
import colpi from './audio/colpi.ogg';
import { audio, sound } from './sound.js';
import { BEAT } from './battle.js';

const BAR = BEAT * 4, INTRO = 0, BREAK = 1, LOOP = 2, LONG = 8, SLOT = 0.5; // la base: introduzione, stacco, poi otto battute di giro
const HIT = { su: 0, giro: 1, salto: 2, giu: 3, conta: 4, piatto: 5 };
let wait = null, song = null, drums = null, bus = null, t0 = 0, turn = 0;
const bytes = (url) => { const s = atob(url.slice(url.indexOf(',') + 1)), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };
const open = (ctx, url) => new Promise((ok, no) => ctx.decodeAudioData(bytes(url), ok, no));
/** Prepara i suoni: ci vuole un attimo, meglio farlo prima che servano. */
export function load() { const { ctx } = audio(); if (!ctx || !sound.on) return Promise.resolve(); return (wait ??= Promise.all([open(ctx, base), open(ctx, colpi)]).then(([a, b]) => { song = a; drums = b; }).catch(() => { wait = null; })); }
const live = () => { const { ctx } = audio(); return bus && ctx && ctx.state === 'running' ? ctx : null; };
function piece(ctx, buffer, from, len, at, vol, edge = 0.004) {
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buffer; s.connect(g).connect(bus);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + edge); g.gain.setValueAtTime(vol, at + len); g.gain.linearRampToValueAtTime(0, at + len + edge); s.start(at, from, len + edge * 2);
}
export const deck = {
  start() { this.stop(0.05); const { ctx, out } = audio(); if (!ctx) return; bus = ctx.createGain(); bus.gain.value = 1.3; bus.connect(out); t0 = ctx.currentTime + 0.2; turn = 0; },
  /** A che punto è la musica che si sente adesso, contando il ritardo delle casse. Senza audio: null. */
  now() { const ctx = live(); return ctx ? ctx.currentTime - t0 - Math.min(0.3, ctx.outputLatency || ctx.baseLatency || 0.02) : null; },
  /** Una battuta intera che parte al secondo `t` della sfida. */
  bar(t, kind) {
    const ctx = live(), i = kind === 'via' ? INTRO : kind === 'stacco' ? BREAK : LOOP + turn++ % LONG; if (!ctx || !song || !sound.on) return;
    const at = t0 + t, late = Math.max(0, ctx.currentTime - at); if (late < BAR - 0.1) piece(ctx, song, i * BAR + late, BAR - late, at + late, kind === 'noi' ? 0.8 : 1);
  },
  /** Un tamburo al secondo `t`; se è già passato non suona, perché fuori tempo è peggio che niente. */
  hit(k, t, vol = 1) { const ctx = live(); if (!ctx || !drums || !sound.on) return; const at = t0 + t; if (at < ctx.currentTime - 0.03) return; const n = HIT[k]; piece(ctx, drums, n * SLOT, n === HIT.piatto ? 1.9 : SLOT - 0.02, Math.max(at, ctx.currentTime), vol, 0.001); },
  stop(fade = 1.2) { const { ctx } = audio(), old = bus; bus = null; if (!old || !ctx) return; const n = ctx.currentTime; old.gain.setValueAtTime(old.gain.value, n); old.gain.linearRampToValueAtTime(0, n + fade); setTimeout(() => old.disconnect(), fade * 1000 + 200); },
  /** Un paio di battute fuori dalle sfide, quando balla da solo. */
  taste() { load().then(() => { if (bus) return; this.start(); this.bar(0, 'giro'); this.bar(BAR, 'giro'); const mine = bus; setTimeout(() => { if (bus === mine) this.stop(0.9); }, BAR * 2000 - 700); }); },
};
