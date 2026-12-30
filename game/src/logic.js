// Regole del gioco, senza grafica: bisogni, crescita, addestramento.
export const NEEDS = {
  fame: 'Pappa', sonno: 'Nanna', coccole: 'Coccole', denti: 'Dentini',
  gioco: 'Gioco', impara: 'Imparare', pelo: 'Pelo',
};

// Ogni età ha i suoi bisogni. `grow`: quanta cura serve per passare alla successiva.
export const STAGES = [
  { name: 'Cucciolo', needs: ['fame', 'sonno', 'coccole', 'denti'], grow: 700,
    intro: 'Dorme tanto, vuole coccole e gli prudono i dentini: dagli un ossetto, o se la prenderà con le tue ciabatte.' },
  { name: 'Adolescente', needs: ['fame', 'gioco', 'coccole', 'impara'], grow: 1500,
    intro: 'Ha energia da vendere e ruba i calzini. Fallo correre e insegnagli i comandi.' },
  { name: 'Adulto', needs: ['fame', 'gioco', 'coccole', 'pelo'], grow: Infinity,
    intro: 'È diventato grande! Ora è più tranquillo, ma il pelo va spazzolato spesso.' },
];

export const SKILLS = { seduto: 'Seduto', zampa: 'Zampa', giu: 'Giù', rotola: 'Rotola' };

const OPEN = 100 / (14 * 60);      // a gioco aperto un bisogno si svuota in 14 minuti
const CLOSED = 100 / (12 * 3600);  // a gioco chiuso in 12 ore
const FLOOR = 15;                  // mentre non ci sei non sta mai davvero male
const clamp = (v) => Math.max(0, Math.min(100, v));

export class Care {
  constructor(data) {
    Object.assign(this, { breed: 'corgi', name: 'Fido', stage: 0, growth: 0, needs: {}, skills: {}, born: 0, last: 0 }, data);
    for (const k in NEEDS) this.needs[k] = Number.isFinite(this.needs[k]) ? clamp(this.needs[k]) : 55;
    for (const k in SKILLS) this.skills[k] = Number.isFinite(this.skills[k]) ? clamp(this.skills[k]) : 0;
    this.stage = Math.max(0, Math.min(STAGES.length - 1, this.stage | 0));
  }

  static adopt(breed, name, now) {
    return new Care({ breed, name: name.trim().slice(0, 14) || 'Fido', born: now, last: now });
  }

  get info() { return STAGES[this.stage]; }
  get progress() { return this.info.grow === Infinity ? 1 : Math.min(1, this.growth / this.info.grow); }
  get readyToGrow() { return this.growth >= this.info.grow; }
  get mood() { const n = this.info.needs; return n.reduce((s, k) => s + this.needs[k], 0) / n.length; }
  /** Il bisogno più urgente, se ce n'è uno. */
  get want() {
    const k = this.info.needs.reduce((a, b) => (this.needs[b] < this.needs[a] ? b : a));
    return this.needs[k] < 35 ? k : null;
  }

  tick(dt, asleep = false) {
    for (const k of this.info.needs) if (!(asleep && k === 'sonno')) this.needs[k] = clamp(this.needs[k] - OPEN * dt);
  }

  /** Tempo passato con il gioco chiuso. */
  away(now) {
    const s = Math.max(0, (now - this.last) / 1000);
    for (const k of this.info.needs) {
      if (k === 'sonno') this.needs[k] = clamp(this.needs[k] + s / 60); // intanto ha dormito
      else this.needs[k] = Math.min(this.needs[k], Math.max(FLOOR, this.needs[k] - CLOSED * s));
    }
    this.last = now;
  }

  /** Soddisfa un bisogno. Fa crescere solo la cura che serviva davvero. */
  give(need, amount) {
    const before = this.needs[need];
    this.needs[need] = clamp(before + amount);
    const got = this.needs[need] - before;
    if (this.info.needs.includes(need)) this.growth += got;
    return got;
  }

  grow() {
    if (!this.readyToGrow) return false;
    this.stage++;
    this.growth = 0;
    for (const k of this.info.needs) this.needs[k] = Math.max(this.needs[k], 45);
    return true;
  }

  /** Che cosa fa quando gli chiedi un comando: quello giusto, o un altro a caso. */
  obey(skill, rnd = Math.random) {
    if (rnd() < 0.4 + 0.6 * this.skills[skill] / 100) return skill;
    const others = Object.keys(SKILLS).filter((k) => k !== skill);
    return others[Math.floor(rnd() * others.length)];
  }

  /** Il premio insegna: se arriva dopo il gesto sbagliato, lo confonde. */
  praise(asked, did) {
    const ok = asked === did;
    this.skills[asked] = clamp(this.skills[asked] + (ok ? 20 : -5));
    if (ok) this.give('impara', 20);
    return ok;
  }
}
