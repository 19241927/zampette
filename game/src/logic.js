// Regole del gioco, senza grafica: bisogni, crescita, addestramento.
export const NEEDS = { fame: 'Pappa', gioco: 'Gioco', coccole: 'Coccole' };

// `rate`: quanto in fretta cala ogni bisogno a quell'età. `grow`: quanta cura serve per passare alla successiva.
export const STAGES = [
  { name: 'Cucciolo', rate: { fame: 1.2, gioco: 0.8, coccole: 1.3 }, grow: 550,
    intro: 'È piccolo: mangia spesso, vuole tante coccole e ogni tanto fa un pisolino.' },
  { name: 'Adolescente', rate: { fame: 1, gioco: 1.6, coccole: 0.8 }, grow: 1300,
    intro: 'Ha energia da vendere e ruba i calzini. In «Gioca» hai sbloccato i comandi!' },
  { name: 'Adulto', rate: { fame: 0.8, gioco: 0.8, coccole: 0.9 }, grow: Infinity,
    intro: 'È diventato grande e più tranquillo. In «Coccole» hai sbloccato la spazzola!' },
];

// Menu «Pappa» e «Gioca». `stage`: età in cui si sblocca. Per aggiungere un gioco si parte da qui.
export const FOODS = { crocchette: 'Crocchette', umido: 'Bocconcini', pollo: 'Pollo e riso', verdure: 'Verdurine' };
export const GAMES = { palla: { name: 'Pallina', stage: 0 }, comandi: { name: 'Comandi', stage: 1 } };

/** Di notte dorme, secondo l'ora vera. I cuccioli vanno a letto prima. */
export const isNight = (hour, stage) => hour < 7 || hour >= (stage === 0 ? 21 : 22);

export const SKILLS = { seduto: 'Seduto', zampa: 'Zampa', giu: 'Giù', rotola: 'Rotola' };

const OPEN = 100 / (14 * 60);      // a gioco aperto un bisogno si svuota in 14 minuti
const CLOSED = 100 / (12 * 3600);  // a gioco chiuso in 12 ore
const FLOOR = 15;                  // mentre non ci sei non sta mai davvero male
const clamp = (v) => Math.max(0, Math.min(100, v));

export class Care {
  constructor(data) {
    Object.assign(this, { breed: 'corgi', name: 'Fido', stage: 0, growth: 0, needs: {}, skills: {}, born: 0, last: 0 }, data);
    const old = this.needs; this.needs = {};
    for (const k in NEEDS) this.needs[k] = Number.isFinite(old[k]) ? clamp(old[k]) : 55;
    for (const k in SKILLS) this.skills[k] = Number.isFinite(this.skills[k]) ? clamp(this.skills[k]) : 0;
    this.stage = Math.max(0, Math.min(STAGES.length - 1, this.stage | 0));
  }

  static adopt(breed, name, now) {
    return new Care({ breed, name: name.trim().slice(0, 14) || 'Fido', born: now, last: now });
  }

  get wants() { return Object.keys(NEEDS); }
  get info() { return STAGES[this.stage]; }
  get progress() { return this.info.grow === Infinity ? 1 : Math.min(1, this.growth / this.info.grow); }
  get readyToGrow() { return this.growth >= this.info.grow; }
  get mood() { const n = this.wants; return n.reduce((s, k) => s + this.needs[k], 0) / n.length; }
  /** Il bisogno più urgente, se ce n'è uno. */
  get want() {
    const k = this.wants.reduce((a, b) => (this.needs[b] < this.needs[a] ? b : a));
    return this.needs[k] < 35 ? k : null;
  }

  tick(dt, asleep = false) {
    if (asleep) return;
    for (const k in NEEDS) this.needs[k] = clamp(this.needs[k] - OPEN * dt * this.info.rate[k]);
  }

  /** Tempo passato con il gioco chiuso. Le ore di sonno non contano. */
  away(now) {
    const step = 900e3, from = Math.max(this.last, now - 4 * 864e5);
    let awake = 0;
    for (let t = from; t < now; t += step) if (!isNight(new Date(t).getHours(), this.stage)) awake += Math.min(step, now - t) / 1000;
    for (const k in NEEDS) this.needs[k] = Math.min(this.needs[k], Math.max(FLOOR, this.needs[k] - CLOSED * awake * this.info.rate[k]));
    this.last = now;
  }

  /** Soddisfa un bisogno. Fa crescere solo la cura che serviva davvero. */
  give(need, amount) {
    const before = this.needs[need];
    this.needs[need] = clamp(before + amount);
    const got = this.needs[need] - before;
    this.growth += got;
    return got;
  }

  grow() {
    if (!this.readyToGrow) return false;
    this.stage++;
    this.growth = 0;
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
    if (ok) this.give('gioco', 14);
    return ok;
  }
}
