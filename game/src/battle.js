// Le regole della gara di ballo, senza grafica: quattro giri, prima lui e poi noi.
export const BEAT = 60 / 100, INTRO = 4, ROUNDS = 4;
export const MOVES = { su: 'In piedi', giro: 'Giro', salto: 'Salto', giu: 'Inchino' };
export const RIVALS = ['DJ Polpetta', 'Mambo', 'Lady Croccantina', 'Il Professore', 'Sir Abbaialot', 'Zampa Elettrica', 'Nonna Pina', 'Tango', 'Capitan Bava', 'Il Conte Crocchetta'];

export class Battle {
  constructor(wins = 0, rnd = Math.random) {
    const keys = Object.keys(MOVES); this.wins = wins; this.mine = 0; this.done = {}; this.best = 0;
    // Le prime volte ogni giro ha solo due mosse diverse
    this.rounds = Array.from({ length: ROUNDS }, (_, r) => {
      const pool = wins < 1 && r < 3 ? [keys[rnd() * 4 | 0]] : [...keys]; while (pool.length < 2) { const k = keys[rnd() * 4 | 0]; if (!pool.includes(k)) pool.push(k); }
      const out = []; while (out.length < 4) { const k = pool[rnd() * pool.length | 0]; if (out.length < 2 || out[out.length - 1] !== k || out[out.length - 2] !== k) out.push(k); }
      return out;
    });
  }
  /** Dall'ultimo giro in poi le mosse vanno tenute a mente, ma solo se hai già vinto due volte. */
  hidden(r) { return this.wins >= 2 && r === ROUNDS - 1; }
  /** Dove siamo: `turn` lui, noi, via o fine; `i` la battuta del turno. */
  at(t) {
    const b = t / BEAT - INTRO; if (b < 0) return { turn: 'via', r: 0, i: Math.floor(b + INTRO) }; const r = Math.floor(b / 8); if (r >= ROUNDS) return { turn: 'fine', r: ROUNDS - 1, i: 4 };
    const q = b - r * 8; return { turn: q < 4 ? 'lui' : 'noi', r, i: Math.floor(q % 4) };
  }
  /** Una mossa al momento `t`: perfetto, bene, sbagliato, oppure null se non è il nostro turno. */
  tap(move, t) {
    const b = t / BEAT - INTRO, r = Math.floor(b / 8); if (b < 0 || r >= ROUNDS) return null;
    const q = b - r * 8 - 4, i = Math.max(0, Math.min(3, Math.round(q))), id = `${r}.${i}`; if (q < -0.5 || this.done[id]) return null;
    const err = Math.abs(q - i) * BEAT, how = move !== this.rounds[r][i] ? 'sbagliato' : err < 0.16 ? 'perfetto' : 'bene';
    this.done[id] = how; this.mine += { perfetto: 100, bene: 60, sbagliato: 0 }[how] * (r === ROUNDS - 1 ? 2 : 1); return { how, r, i };
  }
  static get max() { return 400 * (ROUNDS + 1); }
  /** Quanto fa l'altro cane: bravo di più a ogni tua vittoria, imbattibile mai. */
  get goal() { return Math.round(Battle.max * Math.min(0.72, 0.35 + 0.05 * this.wins) / 20) * 20; }
  rival(t) { const b = t / BEAT - INTRO; let n = 0; for (let r = 0; r < ROUNDS; r++) n += Math.max(0, Math.min(4, Math.floor(b - r * 8) + 1)) * (r === ROUNDS - 1 ? 2 : 1); return b < 0 ? 0 : Math.round(this.goal * n / (4 * (ROUNDS + 1))); }
  get won() { return this.mine >= this.goal; }
}
