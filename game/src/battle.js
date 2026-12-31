// Le regole della battaglia di ballo, senza grafica. Lui fa quattro mosse, noi rispondiamo a tempo: chi balla bene toglie energia all'altro.
import { SPECIALS } from './moves.js';

export const BEAT = 60 / 84, INTRO = 4, PAUSE = 2, ROUNDS = 6;
export const MOVES = { su: 'In piedi', giro: 'Giro', salto: 'Salto', giu: 'Inchino' };
export const RIVALS = ['DJ Polpetta', 'Mambo', 'Lady Croccantina', 'Il Professore', 'Sir Abbaialot', 'Zampa Elettrica', 'Nonna Pina', 'Tango', 'Capitan Bava', 'Conte Crocchetta'];

export class Battle {
  constructor(wins = 0, rnd = Math.random) { Object.assign(this, { wins, rnd, mine: 100, his: 100, rounds: [], tricks: [], done: {}, over: false, supers: 0, segs: [{ turn: 'via', r: 0, from: 0, len: INTRO }] }); this.bag = Object.keys(SPECIALS); this.open(0); }
  get end() { const s = this.segs[this.segs.length - 1]; return s.from + s.len; }
  /** Quanto fanno male le nostre mosse e i nostri errori: a ogni vittoria i rivali sono più tosti. */
  hurt(how) { return { perfetto: 6, bene: 4, super: 14 }[how] / (1 + 0.06 * Math.min(8, this.wins)); }
  get miss() { return 5 + Math.min(5, this.wins * 0.6); }
  open(r) {
    const keys = Object.keys(MOVES), rnd = this.rnd, pool = this.wins < 1 && r < 3 ? [keys[rnd() * 4 | 0]] : [...keys]; while (pool.length < 2) { const k = keys[rnd() * 4 | 0]; if (!pool.includes(k)) pool.push(k); }
    const out = []; while (out.length < 4) { const k = pool[rnd() * pool.length | 0]; if (out.length < 2 || out[out.length - 1] !== k || out[out.length - 2] !== k) out.push(k); }
    this.rounds[r] = out; const add = (turn, len, to) => this.segs.push({ turn, r, from: this.end, len, to }); if (r) add('cambio', PAUSE, 'lui'); add('lui', 4); if (this.shows(r)) { this.tricks[r] = this.bag.splice(rnd() * this.bag.length | 0, 1)[0]; add('sua', 4, 'lui'); } add('cambio', PAUSE, 'noi'); add('noi', 4);
  }
  // Tra un turno e l'altro ci sono due battute di stacco (`cambio`), così si capisce a chi tocca
  /** Dopo due vittorie, un giro ogni tre va tenuto a mente. */
  hidden(r) { return this.wins >= 2 && r % 3 === 2; }
  /** Dal secondo giro lui chiude con una super mossa, ogni volta diversa. Non quando c'è da ricordare la fila. */
  shows(r) { return r > 0 && !this.hidden(r) && this.bag.length > 0; }
  at(t) {
    const b = t / BEAT; for (const s of this.segs) if (b < s.from + s.len) return { turn: s.turn, r: s.r, i: Math.max(0, Math.floor(b - s.from)), u: (b - s.from) / s.len, to: s.to || s.turn, q: s.turn === 'noi' ? b - s.from : s.to === 'noi' ? b - s.from - s.len : null };
    return { turn: 'fine', r: this.rounds.length - 1, i: 4, u: 1, to: 'fine', q: null };
  }
  stop(from) { this.over = true; this.segs = this.segs.filter((s) => s.from < from); const s = this.segs[this.segs.length - 1]; s.len = Math.min(s.len, from - s.from); }
  hit(n) { this.his = Math.max(0, this.his - n); }
  /** Una mossa al momento `t`, oppure null se non è il nostro turno. */
  tap(move, t) {
    if (this.over) return null; const b = t / BEAT, s = this.segs.find((q) => q.turn === 'noi' && b >= q.from - 0.5 && b < q.from + q.len); if (!s) return null;
    const q = b - s.from, i = Math.max(0, Math.min(3, Math.round(q))), id = `${s.r}.${i}`; if (this.done[id]) return null;
    const how = move !== this.rounds[s.r][i] ? 'sbagliato' : Math.abs(q - i) * BEAT < 0.2 ? 'perfetto' : 'bene'; this.done[id] = how;
    if (how === 'sbagliato') this.mine = Math.max(0, this.mine - this.miss); else this.hit(this.hurt(how)); if (!this.mine || !this.his) this.stop(b);
    return { how, r: s.r, i };
  }
  /** Fa andare avanti la battaglia: restituisce le mosse saltate e le super mosse appena guadagnate. */
  step(t) {
    const b = t / BEAT, out = []; if (this.over) return out; const s = this.segs[this.segs.length - 1]; if (s.turn !== 'noi') return out;
    for (let i = 0; i < 4; i++) { const id = `${s.r}.${i}`; if (!this.done[id] && b > s.from + i + 0.5) { this.done[id] = 'perso'; this.mine = Math.max(0, this.mine - this.miss); out.push({ how: 'perso', r: s.r, i }); if (!this.mine) { this.stop(b); return out; } } }
    if (b < s.from + 3.75) return out; const got = [0, 1, 2, 3].map((i) => this.done[`${s.r}.${i}`]);
    if (got.every((g) => g === 'perfetto' || g === 'bene') && got.filter((g) => g === 'perfetto').length >= 2) { this.supers++; this.hit(this.hurt('super')); this.segs.push({ turn: 'super', r: s.r, from: this.end, len: 4 }); out.push({ how: 'super', r: s.r }); }
    if (!this.his || s.r + 1 >= ROUNDS) this.over = true; else this.open(s.r + 1); return out;
  }
  get won() { return this.mine >= this.his; }
}

/** Si piacciono o no? Ogni incontro è a caso: amico, cosi (niente di che), litiga, offeso. */
export const chemistry = (r) => (r < 0.45 ? 'amico' : r < 0.65 ? 'cosi' : r < 0.88 ? 'litiga' : 'offeso');
