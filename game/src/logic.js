import { FOODS, RECIPES, combine } from './kitchen.js';
import { GOODS, stockFor } from './shop.js';
import { TOYS } from './toys.js';
import { FINDS } from './treasures.js';
import { SPECIALS, NEED, FIRST } from './moves.js';

// Regole del gioco, senza grafica: bisogni, crescita, addestramento.
export const NEEDS = { fame: 'Pappa', gioco: 'Gioco', coccole: 'Coccole', pulito: 'Pulizia' };

// `rate`: quanto in fretta cala ogni bisogno a quell'età. `grow`: quanta cura serve per passare alla successiva.
export const STAGES = [
  { name: 'Cucciolo', rate: { fame: 1.2, gioco: 0.8, coccole: 1.3, pulito: 0.8 }, grow: 750,
    intro: 'È piccolo e deve ancora imparare tutto.',
    can: ['Mangia spesso e vuole <b>tante coccole</b>', 'La <b>pipì</b> gli scappa: aprigli la porta del giardino in tempo', 'Può imparare <b>Seduto</b> e <b>Zampa</b>', 'Le <b>scale</b> sono troppo alte: lo porti su in braccio'] },
  { name: 'Adolescente', rate: { fame: 1, gioco: 1.6, coccole: 0.8, pulito: 1.1 }, grow: 1700,
    intro: 'Ha energia da vendere, e un po\' la testa tra le nuvole.',
    can: ['Vuole <b>giocare</b> molto più di prima', 'È l\'età dei <b>guai</b>: ruba i calzini e mordicchia il letto. Se lo becchi sul fatto toccalo, così impara', 'Può vincere la paura delle <b>scale</b>', 'Può imparare <b>Giù</b>, <b>Parla</b> e <b>Gira</b>'] },
  { name: 'Adulto', rate: { fame: 0.8, gioco: 0.8, coccole: 0.9, pulito: 0.8 }, grow: Infinity,
    intro: 'Si è tranquillizzato, rispetto a quando era adolescente.',
    can: ['<b>Riposa di più</b> e gioca meno', 'Basta calzini rubati, e quasi <b>nessun guaio</b>', 'Può imparare <b>Rotola</b> e <b>Bang!</b>', 'Se compri la <b>porticina</b>, impara a uscire in giardino da solo'] },
];

// Voci dei menu. `later`: si vede solo un punto interrogativo, il modo per sbloccarle è ancora da decidere.
export const MENUS = {
  gioca: { palla: { name: 'Pallina' }, comandi: { name: 'Comandi' }, mosse: { name: 'Mosse' } },
  pulisci: { spazzola: { name: 'Spazzola' }, bagno: { name: 'Bagnetto' } },
};

// Comandi. `stage`: età minima; `after`: comando da sapere già abbastanza bene.
export const SKILLS = {
  seduto: { name: 'Seduto', stage: 0 }, zampa: { name: 'Zampa', stage: 0, after: 'seduto' },
  giu: { name: 'Giù', stage: 1 }, parla: { name: 'Parla', stage: 1, after: 'zampa' }, gira: { name: 'Gira', stage: 1, after: 'giu' },
  rotola: { name: 'Rotola', stage: 2, after: 'giu' }, bang: { name: 'Bang!', stage: 2, after: 'rotola' },
};
const ENOUGH = 60;

// ——— la casa ———
/** Livello allenatore per il bagno al piano di sopra. */
export const BATH_LEVEL = 3;
/** Le cose che può mordicchiare: dove sono e quanto costa ricomprarle. */
export const BITTEN = { letto: { name: 'il tuo letto', place: 'camera', price: 18 }, cuccia: { name: 'la sua cuccia', place: 'sotto', price: 12 } };
const START = { manzo: 2, carota: 2 }, FOOD_MAX = 9;
/** Monete per ogni punto: una stellina ne vale due. */
const COINS = 0.2;

// Livello dell'allenatore, cioè tuo: il cane ha solo la sua età, e il livello resta anche se cambi cane.
// Una stellina ogni dieci punti (`xp`).
export const starsOf = (xp) => Math.floor(xp / 10);
// `BREED_LEVEL`: quando una razza arriva al canile.
export const BREED_LEVEL = { golden: 1, bassotto: 1, husky: 1, labrador: 2, shiba: 3, beagle: 4, dalmata: 5, carlino: 6, corgi: 7, border: 8, barboncino: 9, pastore: 10, chihuahua: 11, bulldog: 12, samoiedo: 13, sanbernardo: 14 };
export const TOP_LEVEL = 14;
/** Il carattere di ogni razza. `rate`: quanto calano i bisogni; `give`: quanto rende una cura; `learn` e `toilet`: quanto impara; `speed`: quanto corre; `habit`: che cosa fa spesso da solo; `yard` e `out`: che cosa fa in giardino; `hates`: quello che detesta; `loves`: il suo piatto preferito. */
export const TRAITS = {
  golden: { breed: 'Golden retriever', name: 'Coccolone', does: 'Le coccole valgono di più, e viene spesso a chiedertele.', give: { coccole: 1.4 }, habit: 'beg', yard: 'rotola', out: 'si rotola nell\'erba a pancia in su', loves: 'polloverdure', hates: 'salmonepatate' },
  bassotto: { breed: 'Bassotto', name: 'Dormiglione', does: 'Appena può schiaccia un pisolino, e si stanca poco di stare in casa.', rate: { gioco: 0.7 }, habit: 'nap', yard: 'scava', out: 'scava buche come un matto', loves: 'polpettone', hates: 'vellutata' },
  husky: { breed: 'Husky', name: 'Chiacchierone', does: 'Ulula quando gli va. Ha tanta energia: vuole giocare spesso.', rate: { gioco: 1.3 }, habit: 'howl', yard: 'ulula', out: 'ulula verso il cielo', loves: 'salmoneriso', hates: 'polpettone' },
  labrador: { breed: 'Labrador', name: 'Golosone', does: 'Ha fame prima degli altri e controlla di continuo la ciotola.', rate: { fame: 1.3 }, give: { fame: 1.15 }, habit: 'food', yard: 'mela', out: 'fa la posta alle mele dell\'albero', loves: 'spezzatino', hates: 'verdure' },
  shiba: { breed: 'Shiba inu', name: 'Indipendente', does: 'Sta bene anche da solo: vuole poche coccole e si sporca poco.', rate: { coccole: 0.6, pulito: 0.75 }, habit: 'pose', yard: 'posa', out: 'si mette in posa e controlla tutto', loves: 'salmonepatate', hates: 'risocarne' },
  beagle: { breed: 'Beagle', name: 'Fiuto da record', does: 'Annusa ogni angolo e impara in fretta a fare la pipì fuori.', toilet: 1.4, habit: 'sniff', yard: 'scova', out: 'segue le tracce fino all\'albero, e a volte scova lo scoiattolo', loves: 'umido', hates: 'frittata' },
  dalmata: { breed: 'Dalmata', name: 'Velocissimo', does: 'Corre più di tutti e ogni tanto parte a razzo per casa.', speed: 1.3, rate: { gioco: 1.2 }, habit: 'zoom', yard: 'corri', out: 'corre in tondo a tutta velocità', loves: 'pollo', hates: 'polpettone' },
  carlino: { breed: 'Carlino', name: 'Russatore', does: 'Fa tanti pisolini e russa forte. Non si allontana mai molto da te.', rate: { gioco: 0.7 }, habit: 'snore', yard: 'sole', out: 'si schiaccia un pisolino al sole', loves: 'dolcetto', hates: 'salmoneriso' },
  corgi: { breed: 'Corgi', name: 'Sederino ballerino', does: 'Balla da solo in mezzo alla stanza. Giocare lo rende felicissimo.', give: { gioco: 1.35 }, habit: 'dance', yard: 'balla', out: 'fa il suo balletto sull\'erba', loves: 'risocarne', hates: 'frittata' },
  border: { breed: 'Border collie', name: 'Genio', does: 'Impara i comandi molto più in fretta degli altri.', learn: 1.6, rate: { gioco: 1.2 }, habit: 'play', yard: 'corri', out: 'corre in tondo, come se avesse un gregge', loves: 'frittata', hates: 'pollo' },
  barboncino: { breed: 'Barboncino', name: 'Elegantone', does: 'Resta pulito a lungo e si mette in posa per farsi ammirare.', rate: { pulito: 0.45 }, habit: 'pose', yard: 'posa', out: 'si mette in posa tra i fiori', loves: 'vellutata', hates: 'polpettone' },
  pastore: { breed: 'Pastore tedesco', name: 'Ubbidiente', does: 'Impara bene comandi e pipì fuori, e fa la guardia alla porta.', learn: 1.3, toilet: 1.3, habit: 'guard', yard: 'guardia', out: 'fa la guardia allo steccato', loves: 'spezzatino', hates: 'salmoneriso' },
  chihuahua: { breed: 'Chihuahua', name: 'Vocione', does: 'Abbaia a tutto, anche alla porta chiusa. Mangia pochissimo.', rate: { fame: 0.7 }, habit: 'bark', yard: 'guardia', out: 'abbaia a tutto quello che passa oltre lo steccato', loves: 'verdure', hates: 'risocarne' },
  bulldog: { breed: 'Bulldog francese', name: 'Pigrone', does: 'Vuole giocare poco e dormire molto. Le coccole gli bastano.', speed: 0.85, rate: { gioco: 0.55 }, habit: 'nap', yard: 'sole', out: 'si schiaccia un pisolino al sole', loves: 'polpettone', hates: 'verdure' },
  samoiedo: { breed: 'Samoiedo', name: 'Nuvola di pelo', does: 'Perde ciuffi ovunque, ma spazzolarlo rende tantissimo.', rate: { pulito: 1.2 }, give: { pulito: 1.5 }, habit: 'shed', yard: 'rotola', out: 'si rotola nell\'erba e lascia ciuffi', loves: 'salmonepatate', hates: 'umido' },
  sanbernardo: { breed: 'San Bernardo', name: 'Gigante buono', does: 'Si sdraia vicino a te e resta lì. Mangia parecchio.', speed: 0.85, rate: { fame: 1.2 }, give: { coccole: 1.25 }, habit: 'lean', yard: 'sole', out: 'si sdraia al fresco e non si muove più', loves: 'risocarne', hates: 'salmoneriso' },
};
const oldXpFor = (level) => 50 * (level - 1) * (level + 2);
/** I primi livelli volano, poi si allungano: il 14 arriva in due o tre settimane. */
export const xpFor = (level) => oldXpFor(level) + 8 * Math.max(0, level - 3) ** 3;
/** Punti di prima dei livelli più lunghi: stesso livello e stesso avanzamento. */
const reLevel = (xp) => { let l = 1; while (xp >= oldXpFor(l + 1)) l++; const a = oldXpFor(l), b = xpFor(l); return Math.ceil(b + (xp - a) / (oldXpFor(l + 1) - a) * (xpFor(l + 1) - b)); };
export const levelOf = (xp) => { let l = 1; while (xp >= xpFor(l + 1)) l++; return l; };

/** Di notte dorme, secondo l'ora vera. I cuccioli vanno a letto prima. */
export const isNight = (hour, stage) => hour < 7 || hour >= (stage === 0 ? 21 : 22);

const OPEN = 100 / (14 * 60);      // a gioco aperto un bisogno si svuota in 14 minuti
const CLOSED = 100 / (12 * 3600);  // a gioco chiuso in 12 ore
const FLOOR = 15;                  // mentre non ci sei non sta mai davvero male
const clamp = (v) => Math.max(0, Math.min(100, v));

export class Care {
  constructor(data) {
    Object.assign(this, { breed: 'corgi', coat: null, name: 'Fido', stage: 0, growth: 0, needs: {}, skills: {}, bladder: 20, toilet: 0, outing: 0, puddle: null, stairs: false, nerve: 0, leash: 0, tried: {}, loathed: false, clue: null, moves: [], star: null, groove: 0, flap: 0, manners: null, outfit: { collar: 'rosso' }, pension: [], home: null, xp: null, born: 0, last: 0 }, data);
    // La casa è tua, non del cane: ti segue quando li scambi
    const h = this.home || {}; this.home = { ready: {}, tasty: {}, day: null, shop: null, broken: {}, toys: {}, finds: {}, walks: 0, wins: 0, dry: 0, look: {}, decor: {}, bed: 'sabbia', shape: 'ciambella', bowl: 'corallo', water: 100, towel: 'azzurro', sponge: 'classica', photos: {}, plates: {}, ...h, food: { ...(h.food || START) } };
    if (!Number.isFinite(this.home.water)) this.home.water = 100; this.home.water = clamp(this.home.water);
    const old = this.needs; this.needs = {};
    for (const k in NEEDS) this.needs[k] = Number.isFinite(old[k]) ? clamp(old[k]) : 55;
    for (const k of ['bladder', 'toilet', 'outing', 'leash']) this[k] = Number.isFinite(this[k]) ? clamp(this[k]) : 0;
    for (const k in SKILLS) this.skills[k] = Number.isFinite(this.skills[k]) ? clamp(this.skills[k]) : 0;
    this.moves = Object.keys(SPECIALS).filter((k) => (this.moves || []).includes(k)); this.groove = +this.groove || 0; if (!this.moves.includes(this.star)) this.star = this.star === FIRST ? FIRST : this.moves[this.moves.length - 1] || FIRST;
    this.stage = Math.max(0, Math.min(STAGES.length - 1, this.stage | 0));
    for (const id in this.home.broken) if (!BITTEN[id]) delete this.home.broken[id];
    // Educazione: i cani già cresciuti sanno più o meno come ci si comporta
    this.manners = Number.isFinite(this.manners) ? clamp(this.manners) : [0, 40, 100][this.stage];
    // Da cucciolo le scale sono troppo alte: si imparano da adolescente, in tre lezioni
    if (!this.stage) this.stairs = false; this.flap = Math.max(0, Math.min(3, this.flap | 0)); this.nerve = Math.max(0, Math.min(2, this.nerve | 0));
    // Chi giocava prima dei livelli parte da quello che ha già fatto
    if (!Number.isFinite(this.xp)) this.xp = this.growth + STAGES.slice(0, this.stage).reduce((s, q) => s + q.grow, 0);
    // Chi giocava prima del negozietto tiene quello che aveva già sbloccato
    if (h.food && !h.curve) this.xp = reLevel(this.xp); this.home.curve = 1;
    const H = this.home, lv = this.level;
    if (H.prova && !H.owned) Object.assign(H, { owned: Object.keys(GOODS), coins: 5000, food: Object.fromEntries(Object.keys(FOODS).map((k) => [k, FOOD_MAX])) });
    if (H.prova) H.owned = [...new Set([...H.owned, ...Object.keys(GOODS)])]; // la prova ha sempre tutto, anche le novità
    if (!H.owned) H.owned = Object.keys(GOODS).filter((k) => GOODS[k].level <= lv && !GOODS[k].late && (h.food || !/^(neck|head):/.test(k))); // chi comincia adesso ha solo il collare
    if (!H.known) H.known = [...(lv > 1 ? ['umido'] : []), ...(lv > 2 ? ['verdure'] : [])];
    if (!Number.isFinite(H.coins)) H.coins = 60 + 20 * (lv - 1);
  }

  static adopt(breed, name, now, xp = 0, outfit) {
    return new Care({ breed, xp, outfit: outfit || { collar: 'rosso' }, name: name.trim().slice(0, 14) || 'Fido', born: now, last: now });
  }

  get wants() { return Object.keys(NEEDS); }
  /** Dice se è un giorno nuovo dall'ultima volta. */
  newDay(day) { const h = this.home, first = h.day === null, same = h.day === day; h.day = day; return !first && !same; }

  /** Il distributore c'è solo se l'hai comprato e lo vuoi in casa. */
  get feeds() { return this.owns('up:dispenser') && this.home.feeder === true; }

  // ——— negozietto ———
  /** Quello che si vende oggi: resta uguale fino a domani, anche se compri o sali di livello. */
  shop(day) { const h = this.home; if (!h.shop || h.shop.day !== day) h.shop = stockFor(day, this.level, h.owned); return h.shop; }
  /** I giocattoli che hai: `home.toys` dice quali sono in giro, tutti gli altri sono nella scatola. */
  get toys() { return Object.keys(TOYS).filter((k) => TOYS[k].own || this.owns(`toy:${k}`)); }
  owns(id) { return this.home.owned.includes(id); }
  /** Compra un ingrediente o una cosa della merce di oggi. Falso se non si può. */
  buy(id) {
    const h = this.home, s = h.shop, food = FOODS[id], price = (food || GOODS[id]).price;
    if (h.coins < price || !s) return false;
    if (food) { if (!(s.left[id] > 0) || (h.food[id] || 0) >= FOOD_MAX) return false; s.left[id]--; h.food[id] = (h.food[id] || 0) + 1; }
    else { if (!s.goods.includes(id) || this.owns(id)) return false; h.owned.push(id); const [kind, k] = id.split(':'); if (kind === 'decor') h.decor[k] = 'sotto'; if (id === 'yard:casetta') h.kennel = 'corallo'; if (id === 'up:dispenser') h.feeder = true; }
    h.coins -= price; return true;
  }

  // ——— cucina ———
  has(keys) { return keys.length > 1 && keys.every((k) => this.home.food[k] > 0); }
  /** Usa gli ingredienti e mette in frigo tre porzioni. Restituisce il piatto e se è una ricetta nuova. */
  cook(keys, stars = 1) {
    if (!this.has(keys)) return null; const h = this.home, dish = combine(keys), good = dish !== 'poltiglia', fresh = good && !h.known.includes(dish);
    if (!h.prova) for (const k of keys) h.food[k]--;
    h.ready[dish] = (h.ready[dish] || 0) + (good ? 3 : 1); h.tasty[dish] = stars; (h.made ||= {})[dish] = [...keys]; if (fresh) h.known.push(dish);
    this.earn(good ? 4 + stars * 4 : 4); if (fresh) this.gain(40);
    return { dish, fresh };
  }
  /** Quanto gli piace: 'ama', 'odia', 'si' (c'è un ingrediente del preferito), 'no' (ce n'è uno del detestato), oppure 'ok'. */
  taste(dish) {
    const t = this.trait; if (!RECIPES[dish]) return 'ok'; if (dish === t.loves) return 'ama'; if (dish === t.hates) return 'odia';
    return this.shared(dish, t.loves).length ? 'si' : this.shared(dish, t.hates).length ? 'no' : 'ok';
  }
  shared(dish, other) { const used = (this.home.made || {})[dish] || RECIPES[dish].sets[0]; return used.filter((q) => RECIPES[other].sets[0].includes(q)); }
  /** Un indizio da un piatto normale, finché il preferito o il detestato sono da scoprire. Gli ingredienti capiti restano in `clue`. */
  hint(dish) {
    const k = this.taste(dish), t = this.trait; if (!(k === 'si' && !this.loved) && !(k === 'no' && !this.loathed)) return null; const C = (this.clue ||= { si: [], no: [] });
    for (const q of this.shared(dish, k === 'si' ? t.loves : t.hates)) if (!C[k].includes(q)) C[k].push(q); return k;
  }
  /** Una porzione finisce nella ciotola; le crocchette non finiscono mai. */
  serve(dish) { if (dish !== 'crocchette') this.home.ready[dish] = Math.max(0, (this.home.ready[dish] || 0) - 1); }

  /** Come sta, in una faccina: 2 bene, 1 così così, 0 male. */
  get face() { const v = this.wants.map((k) => this.needs[k]), low = Math.min(...v), all = v.reduce((a, b) => a + b, 0) / v.length; return low < 15 || all < 35 ? 0 : low < 35 || all < 50 ? 1 : 2; }
  get level() { return levelOf(this.xp); }
  get levelProgress() { const a = xpFor(this.level), b = xpFor(this.level + 1); return (this.xp - a) / (b - a); }
  /** Curarlo fa crescere lui e te; insegnargli qualcosa dà stelline solo a te. */
  earn(n) { this.growth += n; this.gain(n); }
  /** Punti da allenatore, e le monete che ne vengono. */
  gain(n) { this.xp += n; this.home.coins += n * COINS; }
  /** Stelline che mancano al prossimo livello. */
  get starsLeft() { return Math.ceil((xpFor(this.level + 1) - this.xp) / 10); }
  get info() { return STAGES[this.stage]; }
  get trait() { return TRAITS[this.breed] || TRAITS.corgi; }
  /** Quanto cala un bisogno per questo cane: conta l'età e conta la razza. */
  rate(k) { return this.info.rate[k] * ((this.trait.rate || {})[k] || 1); }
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
    this.bladder = clamp(this.bladder + dt * 100 / [300, 400, 420][this.stage]);
    this.outing = clamp(this.outing + dt * 100 / 480);
    for (const k in NEEDS) this.needs[k] = clamp(this.needs[k] - OPEN * dt * this.rate(k));
  }

  /** Tempo passato con il gioco chiuso. Le ore di sonno non contano. */
  away(now) {
    const step = 900e3, from = Math.max(this.last, now - 4 * 864e5);
    let awake = 0; const fed = this.needs.fame;
    for (let t = from; t < now; t += step) if (!isNight(new Date(t).getHours(), this.stage)) awake += Math.min(step, now - t) / 1000;
    for (const k in NEEDS) this.needs[k] = Math.min(this.needs[k], Math.max(FLOOR, this.needs[k] - CLOSED * awake * this.rate(k)));
    this.home.water = Math.max(Math.min(this.home.water, 10), this.home.water - awake / 3600 * 6 * this.thrift); // qualche sorso anche quando non ci sei
    if (this.feeds) this.needs.fame = Math.max(this.needs.fame, Math.min(fed, 50)); // ci pensa il distributore
    this.news = this.alone((now - this.last) / 36e5);
    this.bladder = Math.min(this.bladder, 50); // mentre non ci sei si arrangia
    this.last = now;
  }

  // ——— acqua ———
  /** Con la ciotola grande l'acqua dura più del doppio. */
  get thrift() { return this.owns('up:ciotolona') ? 0.42 : 1; }
  /** Sa uscire da solo dalla porticina? Si impara da adulto, in tre lezioni. */
  get free() { return this.stage === 2 && this.flap >= 3 && this.owns('up:porticina'); }
  get canLearnFlap() { return this.stage === 2 && this.flap < 3 && this.owns('up:porticina'); }
  /** La ciotola dell'acqua è quasi vuota? */
  get dry() { return this.home.water <= 25; }
  /** Un sorso: l'acqua cala. Ritorna quanta ne ha bevuta davvero. */
  sip(n) { const got = Math.min(n, this.home.water); this.home.water -= got * this.thrift; this.bladder = Math.max(this.bladder, Math.min(60, this.bladder + got * 0.4)); return got; }

  /** Soddisfa un bisogno. Fa crescere solo la cura che serviva davvero. */
  give(need, amount) {
    const before = this.needs[need];
    this.needs[need] = clamp(before + amount * ((this.trait.give || {})[need] || 1));
    const got = this.needs[need] - before;
    this.earn(got);
    return got;
  }

  grow() {
    if (!this.readyToGrow) return false;
    this.stage++; this.manners = clamp(this.manners + 25);
    this.growth = 0;
    return true;
  }

  /** Perché un comando è ancora chiuso, oppure null se si può provare. */
  locked(skill) {
    const { stage, after } = SKILLS[skill];
    if (stage > this.stage) return `Da ${STAGES[stage].name.toLowerCase()}`;
    return after && this.skills[after] < ENOUGH ? `Prima ${SKILLS[after].name}` : null;
  }

  // ——— marachelle ———
  /** Può andare in questa stanza? Serve il coraggio di fare le scale, e il bagno deve essere aperto. */
  reach(place, from = 'sotto') { return place === 'sotto' || ((this.stairs || from !== 'sotto') && this.open(place)); }
  open(place) { return place !== 'bagno' || this.level >= BATH_LEVEL; }
  /** Quanto è tentato di combinare guai: soprattutto da adolescente, da educato mai. */
  get temptation() { return [0.022, 0.1, 0.012][this.stage] * (1 - this.manners / 100); }
  /** Beccato sul fatto: impara. Vero se da ora non lo fa più. */
  scold() { const was = this.manners; this.manners = clamp(was + 17 * (this.trait.learn || 1)); this.gain(10); return was < 100 && this.manners >= 100; }
  /** Rovina una cosa: 1 morsicata (si ricuce), 2 distrutta (si ricompra). */
  ruin(id, level) { this.home.broken[id] = Math.max(level, this.home.broken[id] || 0); }
  /** Aggiusta. Falso se non bastano le monete. */
  mend(id) { const h = this.home; if (h.broken[id] === 2) { if (h.coins < BITTEN[id].price) return false; h.coins -= BITTEN[id].price; } delete h.broken[id]; this.earn(5); return true; }
  /** Che cosa ha combinato mentre il gioco era chiuso, se ha combinato qualcosa. Gli adulti solo dopo un giorno intero. */
  alone(hours, rnd = Math.random) {
    const adult = this.stage === 2, list = Object.keys(BITTEN).filter((id) => !this.home.broken[id] && this.reach(BITTEN[id].place));
    if (!list.length || rnd() >= (adult ? (hours >= 24 ? 0.6 : 0) : hours >= 5 ? [0.3, 0.8][this.stage] * (1 - this.manners / 100) : 0)) return null;
    const id = list[rnd() * list.length | 0]; this.ruin(id, adult ? 2 : 1); return id;
  }

  // ——— passeggiata ———
  /** Impara ad andare al guinzaglio, oppure prende un brutto vizio. */
  train(n) { this.leash = clamp(this.leash + n * (n > 0 ? this.trait.learn || 1 : 1)); if (n > 0) this.gain(4); }
  /** Ha trovato qualcosa annusando? Succede di rado, ma dopo tante volte a vuoto tocca per forza. */
  lucky(rnd = Math.random) { const h = this.home; if (rnd() < (this.trait.habit === 'sniff' ? 0.09 : 0.05) || ++h.dry >= 22) { h.dry = 0; return true; } return false; }
  /** Un tesoro: vero se non l'avevi ancora. */
  find(id) { const h = this.home, fresh = !h.finds[id]; h.finds[id] = (h.finds[id] || 0) + 1; h.coins += FINDS[id].coins; this.gain(fresh ? 12 : 3); return fresh; }
  /** Punti che mancano alla prossima mossa speciale, contando dall'ultima; 0 se le sa tutte. */
  get nextMove() { return NEED[this.moves.length] || 0; }
  /**
   * Fine di una battaglia di ballo. Vincere vale un punto, più uno con una super mossa e uno restando pieni di energia:
   * con abbastanza punti impara una mossa a caso tra quelle che non sa.
   */
  dance(won, supers = 0, energy = 0, rnd = Math.random, seen = []) {
    this.give('gioco', 20); this.gain(won ? 20 : 8); if (!won) return { points: 0, learned: null }; this.home.wins++; this.home.coins += 12; const left = Object.keys(SPECIALS).filter((k) => !this.moves.includes(k)); if (!left.length) return { points: 0, learned: null };
    const points = 1 + (supers > 0 ? 1 : 0) + (energy >= 80 ? 1 : 0); this.groove += points; if (this.groove < this.nextMove) return { points, learned: null };
    const his = left.filter((k) => seen.includes(k)), from = his.length ? his : left, learned = from[rnd() * from.length | 0]; this.groove = 0; this.moves.push(learned); this.star = learned; this.gain(25); return { points, learned };
  }

  // ——— pipì ———
  /** Ogni otto minuti circa gli viene voglia di giardino, anche se non gli scappa. */
  get wantsOut() { return this.outing >= 100; }
  get needsOut() { return this.bladder >= 65; }
  /** Quanti secondi resiste da quando gli scappa: più ha imparato, più aspetta. */
  get patience() { return this.toilet >= 100 ? Infinity : (this.stage ? 45 : 24) + this.toilet * 1.5; }
  /** Da piccolo a volte non se ne accorge nemmeno: la fa e basta. */
  get oops() { return this.stage || this.toilet >= 60 ? 0 : 0.45 * (1 - this.toilet / 60); }
  /** Si sporca: pozzanghere, fango. */
  soil(n) { this.needs.pulito = clamp(this.needs.pulito - n); }
  /** L'ha fatta. In giardino impara; in casa no. */
  relieve(outside) {
    const needed = this.bladder >= 30;
    this.bladder = 0;
    if (outside && needed) { this.toilet = clamp(this.toilet + (this.stage ? 14 : 9) * (this.trait.toilet || 1)); this.earn(12); }
    return needed;
  }

  /** Capisce il segno? All'inizio non sempre: più ha provato, più è sicuro. */
  obey(skill, rnd = Math.random) { return rnd() < 0.55 + 0.45 * this.skills[skill] / 100; }

  /** Ogni prova insegna, anche quando non ha capito. */
  practise(skill, ok) {
    const before = this.skills[skill]; this.skills[skill] = clamp(before + (ok ? 20 : 6) * (this.trait.learn || 1));
    // Un passo avanti vale una stellina, saperlo del tutto altre cinque; ripassare vale poco
    if (ok) { this.give('gioco', 14); this.gain(before >= 100 ? 2 : this.skills[skill] >= 100 ? 60 : 10); } else this.skills[skill] = Math.min(this.skills[skill], Math.max(before, 99));
    return this.skills[skill] >= 100 && before < 100;
  }
}

/** Modalità prova: tutto sbloccato, su una copia. Il salvataggio vero resta da parte. */
export function trial(care, now) {
  const c = new Care(JSON.parse(JSON.stringify(care)));
  Object.assign(c, { stage: 2, growth: 0, xp: xpFor(TOP_LEVEL), last: now }); for (const k in SKILLS) c.skills[k] = 100;
  c.moves = Object.keys(SPECIALS); Object.assign(c.home, { prova: true, decor: Object.keys(c.home.decor).length ? c.home.decor : { pianta: 'sotto', lucine: 'sotto', mensola: 'sotto' }, kennel: c.home.kennel ?? 'corallo', coins: 5000, owned: Object.keys(GOODS), food: Object.fromEntries(Object.keys(FOODS).map((k) => [k, FOOD_MAX])), ready: { ...c.home.ready, umido: 2, poltiglia: 1 }, tasty: { ...c.home.tasty, umido: 3 } });
  return c;
}

// ——— pensione ———
/** Il cane di casa va in pensione e al suo posto arriva `next`; livello e suoni restano a te. */
export function swap(care, next, now) {
  const { pension, xp, mute, home, ...self } = care, rest = pension.filter((c) => c !== next);
  return new Care({ ...next, needs: Object.fromEntries(Object.entries(next.needs).map(([k, v]) => [k, Math.max(v, 65)])), bladder: 20, puddle: null, xp, mute, home, pension: [...rest, JSON.parse(JSON.stringify({ ...self, puddle: null }))], last: now });
}

const NAMES = { golden: ['Miele', 'Oscar', 'Biondo', 'Sole'], bassotto: ['Wurstel', 'Pepe', 'Otto', 'Cacao'], husky: ['Neve', 'Luna', 'Artico', 'Zara'], beagle: ['Macchia', 'Toby', 'Birba', 'Nocciola'], corgi: ['Biscotto', 'Pagnotta', 'Leo', 'Zenzero'],
  labrador: ['Cacao', 'Moka', 'Bruno', 'Ciocco'], shiba: ['Miso', 'Kira', 'Mochi', 'Akira'], dalmata: ['Domino', 'Pongo', 'Pois', 'Scacco'], carlino: ['Tappo', 'Gnocco', 'Bigné', 'Pancho'], border: ['Lampo', 'Zorro', 'Maya', 'Stella'],
  barboncino: ['Zucchero', 'Fifì', 'Panna', 'Ricciolo'], pastore: ['Argo', 'Rex', 'Kaiser', 'Diana'], chihuahua: ['Peperoncino', 'Lilli', 'Taco', 'Briciola'], bulldog: ['Polpetta', 'Bombo', 'Gigi', 'Olivia'], samoiedo: ['Nuvola', 'Fiocco', 'Bianca', 'Igloo'], sanbernardo: ['Barile', 'Beethoven', 'Orso', 'Heidi'] };
/** I cuccioli di oggi, al massimo tre, tra le razze sbloccate che non hai: ogni giorno cambiano, ma l'ultima razza sbloccata c'è sempre. */
export function pupsOf(day, level, owned = []) {
  let s = (day * 48271 + 11) % 2147483647; const rnd = (n) => (s = s * 16807 % 2147483647) % n;
  const list = Object.keys(BREED_LEVEL).filter((b) => BREED_LEVEL[b] <= level && !owned.includes(b)), out = []; if (!list.length) return out;
  const newest = list.reduce((a, b) => (BREED_LEVEL[b] > BREED_LEVEL[a] ? b : a));
  if (BREED_LEVEL[newest] > 1) { list.splice(list.indexOf(newest), 1); out.push({ breed: newest, name: NAMES[newest][rnd(4)] }); }
  while (out.length < 3 && list.length) { const [breed] = list.splice(rnd(list.length), 1); out.push({ breed, name: NAMES[breed][rnd(4)] }); }
  return out;
}
