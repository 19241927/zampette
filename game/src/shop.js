// Il negozietto: ogni giorno tre ingredienti e tre cose per il cane o per la casa.
import { FOODS, RECIPES } from './kitchen.js';

const g = (name, level, extra) => ({ name, level, price: 25 + level * 15, ...extra });
const H = (price) => ({ late: true, price }), HOUSE = /^(floor|decor|up|yard):/;
/** `level`: livello allenatore da cui può arrivare in negozio. `late`: aggiunto dopo, non regalato a chi giocava già. */
export const GOODS = {
  'neck:bandana': g('Bandana', 1), 'neck:papillon': g('Papillon', 2), 'neck:sciarpa': g('Sciarpa', 1, { late: true }),
  'head:fiocco': g('Fiocco', 1), 'head:berretto': g('Berretto di lana', 1, { late: true }), 'head:fiore': g('Fiore', 2), 'head:cappellino': g('Cappellino', 3), 'head:paglia': g('Cappello di paglia', 3, { late: true }), 'head:occhiali': g('Occhiali', 4), 'head:orecchie': g('Orecchie da coniglio', 4, { late: true }), 'head:cilindro': g('Cilindro', 5, { late: true }), 'head:corona': g('Corona', 6, { price: 200 }),
  'color:corallo': g('Color corallo', 1), 'color:sabbia': g('Color sabbia', 1), 'color:menta': g('Color menta', 1, { late: true }), 'color:mare': g('Color mare', 2), 'color:rosa': g('Color rosa', 2, { late: true }), 'color:sole': g('Color sole', 3), 'color:notte': g('Color notte', 4, { late: true }), 'color:bosco': g('Color bosco', 5), 'color:lavanda': g('Color lavanda', 6),
  'toy:corda': g('Corda da tirare', 1, { late: true }), 'toy:papera': g('Paperella che fischia', 1, { late: true }), 'toy:frisbee': g('Frisbee', 2, { late: true }), 'toy:orsetto': g('Orsetto', 3, { late: true }), 'toy:riccio': g('Riccio che fischia', 4, { late: true }),
  'shape:ciambella': g('Cuccia a ciambella', 1), 'shape:cuscino': g('Cuccia a cuscino', 3), 'shape:cesta': g('Cuccia a cesta', 5),
  'towel:righe': g('Asciugamano a righe', 1, { late: true }), 'towel:zampine': g('Asciugamano a zampine', 2, { late: true }), 'towel:nuvola': g('Asciugamano nuvola', 3, { late: true }), 'towel:orsetto': g('Asciugamano orsetto', 4, { late: true }),
  'floor:noce': g('Pavimento di noce', 2, H(80)), 'floor:grigio': g('Pavimento grigio', 5, H(130)), 'floor:ciliegio': g('Pavimento di ciliegio', 8, H(180)),
  'decor:pianta': g('Pianta', 1, H(45)), 'decor:tappeto': g('Tappeto rotondo', 2, H(65)), 'decor:mensola': g('Mensola dei tesori', 3, H(80)), 'decor:lucine': g('Lucine', 4, H(95)), 'decor:ritratto': g('Ritratto del tuo cane', 5, H(120)), 'decor:pouf': g('Pouf', 6, H(130)), 'decor:lampada': g('Lampada', 7, H(150)),
  'yard:casetta': g('Cuccia da giardino', 2, H(85)),
  'up:ciotolona': g("Ciotola dell'acqua grande", 2, H(70)), 'up:porticina': g('Porticina per il giardino', 4, H(140)), 'up:dispenser': g('Distributore di crocchette', 6, H(220)),
  'sponge:cuore': g('Spugna a cuore', 1, { late: true }), 'sponge:nuvola': g('Spugna a nuvola', 2, { late: true }), 'sponge:zampa': g('Spugna a zampetta', 3, { late: true }),
};
export const PIECES_A_DAY = 3;

/** La merce di oggi. Due ingredienti stanno sempre bene insieme, il terzo è a caso. */
export function stockFor(day, level, owned) {
  let s = (day * 69621 + 77) % 2147483647; const rnd = (n) => (s = s * 16807 % 2147483647) % n; for (let i = 0; i < 3; i++) rnd(9);
  const sets = Object.values(RECIPES).map((r) => r.sets[0]), food = [...sets[rnd(sets.length)]].slice(0, 2), rest = Object.keys(FOODS).filter((k) => !food.includes(k)); food.push(rest[rnd(rest.length)]);
  const list = Object.keys(GOODS).filter((k) => GOODS[k].level <= level && !owned.includes(k)), goods = [];
  // Se c'è qualcosa per la casa, almeno una delle tre cose è quella
  const house = list.filter((k) => HOUSE.test(k)); if (house.length) { const k = house[rnd(house.length)]; goods.push(k); list.splice(list.indexOf(k), 1); }
  while (goods.length < 3 && list.length) goods.push(list.splice(rnd(list.length), 1)[0]);
  return { day, food, left: Object.fromEntries(food.map((k) => [k, PIECES_A_DAY])), goods };
}
