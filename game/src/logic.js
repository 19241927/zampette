// Regole del gioco, senza grafica: bisogni, crescita, addestramento.
export const NEEDS = { fame: 'Pappa', gioco: 'Gioco', coccole: 'Coccole', pulito: 'Pulizia' };

// `rate`: quanto in fretta cala ogni bisogno a quell'età. `grow`: quanta cura serve per passare alla successiva.
export const STAGES = [
  { name: 'Cucciolo', rate: { fame: 1.2, gioco: 0.8, coccole: 1.3, pulito: 0.8 }, grow: 750,
    intro: 'È piccolo: mangia spesso, vuole tante coccole e deve ancora imparare a fare la pipì in giardino.' },
  { name: 'Adolescente', rate: { fame: 1, gioco: 1.6, coccole: 0.8, pulito: 1.1 }, grow: 1700,
    intro: 'Ha energia da vendere e ruba i calzini. Ora può imparare comandi nuovi!' },
  { name: 'Adulto', rate: { fame: 0.8, gioco: 0.8, coccole: 0.9, pulito: 0.8 }, grow: Infinity,
    intro: 'È diventato grande e più tranquillo. È pronto per i comandi più difficili!' },
];

// Voci dei menu. `later`: si vede solo un punto interrogativo, il modo per sbloccarle è ancora da decidere.
export const MENUS = {
  pappa: { crocchette: { name: 'Crocchette' }, umido: { name: 'Polpette e carote' }, pollo: { name: 'Pollo e riso' }, verdure: { name: 'Verdurine' } },
  gioca: { palla: { name: 'Pallina' }, comandi: { name: 'Comandi' }, altro: { name: 'Altro', later: true } },
  pulisci: { spazzola: { name: 'Spazzola' }, bagno: { name: 'Bagnetto', later: true } },
};

// Comandi. `stage`: età minima; `after`: comando da sapere già abbastanza bene.
export const SKILLS = {
  seduto: { name: 'Seduto', stage: 0 }, zampa: { name: 'Zampa', stage: 0, after: 'seduto' },
  giu: { name: 'Giù', stage: 1 }, parla: { name: 'Parla', stage: 1, after: 'zampa' }, gira: { name: 'Gira', stage: 1, after: 'giu' },
  rotola: { name: 'Rotola', stage: 2, after: 'giu' }, bang: { name: 'Bang!', stage: 2, after: 'rotola' },
};
const ENOUGH = 60;

// Frigo e fornelli: ingredienti e ricette.
export const FOODS = { manzo: 'Carne', carota: 'Carote', piselli: 'Piselli' };
export const RECIPES = { umido: ['manzo', 'carota'], verdure: ['carota', 'piselli'] };
/** Livello allenatore che serve per ogni ricetta. */
export const RECIPE_LEVEL = { umido: 2, verdure: 3 };
const START = { manzo: 2, carota: 3, piselli: 2 }, FOOD_MAX = 6;

// A che livello si sbloccano le cose di casa.
export const COLOR_LEVEL = { corallo: 1, sabbia: 1, mare: 2, sole: 3, bosco: 5, lavanda: 6 };
export const SHAPE_LEVEL = { ciambella: 1, cuscino: 3, cesta: 5 };

// Livello dell'allenatore, cioè tuo: il cane ha solo la sua età, e il livello resta anche se cambi cane.
// Una stellina ogni dieci punti (`xp`).
export const starsOf = (xp) => Math.floor(xp / 10);
// `BREED_LEVEL`: quando una razza arriva al canile.
export const BREED_LEVEL = { golden: 1, bassotto: 1, husky: 1, beagle: 4, corgi: 7 };
export const xpFor = (level) => 50 * (level - 1) * (level + 2);
export const levelOf = (xp) => { let l = 1; while (xp >= xpFor(l + 1)) l++; return l; };

/** Di notte dorme, secondo l'ora vera. I cuccioli vanno a letto prima. */
export const isNight = (hour, stage) => hour < 7 || hour >= (stage === 0 ? 21 : 22);

const OPEN = 100 / (14 * 60);      // a gioco aperto un bisogno si svuota in 14 minuti
const CLOSED = 100 / (12 * 3600);  // a gioco chiuso in 12 ore
const FLOOR = 15;                  // mentre non ci sei non sta mai davvero male
const clamp = (v) => Math.max(0, Math.min(100, v));

export class Care {
  constructor(data) {
    Object.assign(this, { breed: 'corgi', name: 'Fido', stage: 0, growth: 0, needs: {}, skills: {}, bladder: 20, toilet: 0, outing: 0, puddle: null, outfit: { collar: 'rosso' }, pension: [], home: null, xp: null, born: 0, last: 0 }, data);
    // La casa è tua, non del cane: ti segue quando li scambi
    const h = this.home || {}; this.home = { ready: {}, day: null, bed: 'sabbia', shape: 'ciambella', bowl: 'corallo', ...h, food: { ...START, ...h.food } };
    const old = this.needs; this.needs = {};
    for (const k in NEEDS) this.needs[k] = Number.isFinite(old[k]) ? clamp(old[k]) : 55;
    for (const k of ['bladder', 'toilet', 'outing']) this[k] = Number.isFinite(this[k]) ? clamp(this[k]) : 0;
    for (const k in SKILLS) this.skills[k] = Number.isFinite(this.skills[k]) ? clamp(this.skills[k]) : 0;
    this.stage = Math.max(0, Math.min(STAGES.length - 1, this.stage | 0));
    // Chi giocava prima dei livelli parte da quello che ha già fatto
    if (!Number.isFinite(this.xp)) this.xp = this.growth + STAGES.slice(0, this.stage).reduce((s, q) => s + q.grow, 0);
  }

  static adopt(breed, name, now, xp = 0, outfit) {
    return new Care({ breed, xp, outfit: outfit || { collar: 'rosso' }, name: name.trim().slice(0, 14) || 'Fido', born: now, last: now });
  }

  get wants() { return Object.keys(NEEDS); }
  /** Ogni giorno in frigo si aggiungono ingredienti freschi (finché non c'è un negozio). Dice se ne sono arrivati. */
  restock(day) {
    const h = this.home, first = h.day === null; if (h.day === day) return false; h.day = day; if (first) return false;
    for (const k in FOODS) h.food[k] = Math.min(FOOD_MAX, (h.food[k] || 0) + (k === 'carota' ? 2 : 1));
    return true;
  }
  canCook(dish) { return this.level >= RECIPE_LEVEL[dish] && RECIPES[dish].every((k) => this.home.food[k] > 0); }
  /** Usa gli ingredienti e mette in frigo due porzioni. */
  cook(dish, stars = 1) { if (!this.canCook(dish)) return false; if (!this.home.prova) for (const k of RECIPES[dish]) this.home.food[k]--; this.home.ready[dish] = (this.home.ready[dish] || 0) + 2; this.earn(4 + stars * 4); return true; }
  /** Una porzione finisce nella ciotola; le crocchette non finiscono mai. */
  serve(dish) { if (dish !== 'crocchette') this.home.ready[dish] = Math.max(0, (this.home.ready[dish] || 0) - 1); }

  /** Come sta, in una faccina: 2 bene, 1 così così, 0 male. */
  get face() { const v = this.wants.map((k) => this.needs[k]), low = Math.min(...v), all = v.reduce((a, b) => a + b, 0) / v.length; return low < 15 || all < 35 ? 0 : low < 35 || all < 50 ? 1 : 2; }
  get level() { return levelOf(this.xp); }
  get levelProgress() { const a = xpFor(this.level), b = xpFor(this.level + 1); return (this.xp - a) / (b - a); }
  /** Curarlo fa crescere lui e te; insegnargli qualcosa dà stelline solo a te. */
  earn(n) { this.growth += n; this.xp += n; }
  /** Stelline che mancano al prossimo livello. */
  get starsLeft() { return Math.ceil((xpFor(this.level + 1) - this.xp) / 10); }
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
    this.bladder = clamp(this.bladder + dt * 100 / 420);
    this.outing = clamp(this.outing + dt * 100 / 480);
    for (const k in NEEDS) this.needs[k] = clamp(this.needs[k] - OPEN * dt * this.info.rate[k]);
  }

  /** Tempo passato con il gioco chiuso. Le ore di sonno non contano. */
  away(now) {
    const step = 900e3, from = Math.max(this.last, now - 4 * 864e5);
    let awake = 0;
    for (let t = from; t < now; t += step) if (!isNight(new Date(t).getHours(), this.stage)) awake += Math.min(step, now - t) / 1000;
    for (const k in NEEDS) this.needs[k] = Math.min(this.needs[k], Math.max(FLOOR, this.needs[k] - CLOSED * awake * this.info.rate[k]));
    this.bladder = Math.min(this.bladder, 50); // mentre non ci sei si arrangia
    this.last = now;
  }

  /** Soddisfa un bisogno. Fa crescere solo la cura che serviva davvero. */
  give(need, amount) {
    const before = this.needs[need];
    this.needs[need] = clamp(before + amount);
    const got = this.needs[need] - before;
    this.earn(got);
    return got;
  }

  grow() {
    if (!this.readyToGrow) return false;
    this.stage++;
    this.growth = 0;
    return true;
  }

  /** Perché un comando è ancora chiuso, oppure null se si può provare. */
  locked(skill) {
    const { stage, after } = SKILLS[skill];
    if (stage > this.stage) return `Da ${STAGES[stage].name.toLowerCase()}`;
    return after && this.skills[after] < ENOUGH ? `Prima ${SKILLS[after].name}` : null;
  }

  // ——— pipì ———
  /** Ogni otto minuti circa gli viene voglia di giardino, anche se non gli scappa. */
  get wantsOut() { return this.outing >= 100; }
  get needsOut() { return this.bladder >= 65; }
  /** Quanti secondi resiste da quando gli scappa: più ha imparato, più aspetta. */
  get patience() { return this.toilet >= 100 ? Infinity : 45 + this.toilet * 1.5; }
  /** L'ha fatta. In giardino impara; in casa no. */
  relieve(outside) {
    const needed = this.bladder >= 30;
    this.bladder = 0;
    if (outside && needed) { this.toilet = clamp(this.toilet + 14); this.earn(12); }
    return needed;
  }

  /** Che cosa fa quando gli chiedi un comando: quello giusto, o un altro a caso. */
  obey(skill, rnd = Math.random) {
    if (rnd() < 0.4 + 0.6 * this.skills[skill] / 100) return skill;
    const others = Object.keys(SKILLS).filter((k) => k !== skill && (k === 'giu' || !this.locked(k)));
    return others[Math.floor(rnd() * others.length)];
  }

  /** Il premio insegna: se arriva dopo il gesto sbagliato, lo confonde. */
  praise(asked, did) {
    const ok = asked === did, before = this.skills[asked];
    this.skills[asked] = clamp(this.skills[asked] + (ok ? 20 : -5));
    // Un passo avanti vale una stellina, saperlo del tutto altre cinque; ripassare vale poco
    if (ok) { this.give('gioco', 14); this.xp += before >= 100 ? 2 : this.skills[asked] >= 100 ? 60 : 10; }
    return ok;
  }
}

/** Modalità prova: tutto sbloccato, su una copia. Il salvataggio vero resta da parte. */
export function trial(care, now) {
  const c = new Care(JSON.parse(JSON.stringify(care)));
  Object.assign(c, { stage: 2, growth: 0, xp: xpFor(10), last: now }); for (const k in SKILLS) c.skills[k] = 100;
  Object.assign(c.home, { prova: true, food: { manzo: 6, carota: 6, piselli: 6 }, ready: { ...c.home.ready, umido: 2, verdure: 2 } });
  return c;
}

// ——— pensione ———
export const PENSION_MAX = 5;
/** Il cane di casa va in pensione e al suo posto arriva `next`; livello e suoni restano a te. */
export function swap(care, next, now) {
  const { pension, xp, mute, home, ...self } = care, rest = pension.filter((c) => c !== next);
  return new Care({ ...next, needs: Object.fromEntries(Object.entries(next.needs).map(([k, v]) => [k, Math.max(v, 65)])), bladder: 20, puddle: null, xp, mute, home, pension: [...rest, JSON.parse(JSON.stringify({ ...self, puddle: null }))], last: now });
}

const NAMES = { golden: ['Miele', 'Oscar', 'Biondo', 'Sole'], bassotto: ['Wurstel', 'Pepe', 'Otto', 'Cacao'], husky: ['Neve', 'Luna', 'Artico', 'Zara'], beagle: ['Macchia', 'Toby', 'Birba', 'Nocciola'], corgi: ['Biscotto', 'Pagnotta', 'Leo', 'Zenzero'] };
/** I tre cuccioli di oggi, tra le razze sbloccate: ogni giorno cambiano. */
export function pupsOf(day, level) {
  let s = (day * 48271 + 11) % 2147483647; const rnd = (n) => (s = s * 16807 % 2147483647) % n;
  const list = Object.keys(BREED_LEVEL).filter((b) => BREED_LEVEL[b] <= level), out = [];
  while (out.length < 3 && list.length) { const [breed] = list.splice(rnd(list.length), 1); out.push({ breed, name: NAMES[breed][rnd(4)] }); }
  return out;
}
