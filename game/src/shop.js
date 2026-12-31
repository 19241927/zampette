// Il negozietto: ogni giorno tre ingredienti e tre cose per il cane o per la casa.
import { FOODS, RECIPES } from './kitchen.js';

const g = (name, level, extra) => ({ name, level, price: 25 + level * 15, ...extra });
/** `level`: livello allenatore da cui può arrivare in negozio. `late`: aggiunto dopo, non regalato a chi giocava già. */
export const GOODS = {
  'neck:bandana': g('Bandana', 1), 'neck:papillon': g('Papillon', 2), 'neck:sciarpa': g('Sciarpa', 1, { late: true }),
  'head:fiocco': g('Fiocco', 1), 'head:berretto': g('Berretto di lana', 1, { late: true }), 'head:fiore': g('Fiore', 2), 'head:cappellino': g('Cappellino', 3), 'head:paglia': g('Cappello di paglia', 3, { late: true }), 'head:occhiali': g('Occhiali', 4), 'head:orecchie': g('Orecchie da coniglio', 4, { late: true }), 'head:cilindro': g('Cilindro', 5, { late: true }), 'head:corona': g('Corona', 6, { price: 200 }),
  'color:corallo': g('Color corallo', 1), 'color:sabbia': g('Color sabbia', 1), 'color:menta': g('Color menta', 1, { late: true }), 'color:mare': g('Color mare', 2), 'color:rosa': g('Color rosa', 2, { late: true }), 'color:sole': g('Color sole', 3), 'color:notte': g('Color notte', 4, { late: true }), 'color:bosco': g('Color bosco', 5), 'color:lavanda': g('Color lavanda', 6),
  'toy:corda': g('Corda da tirare', 1, { late: true }), 'toy:papera': g('Paperella che fischia', 1, { late: true }), 'toy:frisbee': g('Frisbee', 2, { late: true }), 'toy:orsetto': g('Orsetto', 3, { late: true }), 'toy:riccio': g('Riccio che fischia', 4, { late: true }),
  'shape:ciambella': g('Cuccia a ciambella', 1), 'shape:cuscino': g('Cuccia a cuscino', 3), 'shape:cesta': g('Cuccia a cesta', 5),
  'towel:righe': g('Asciugamano a righe', 1, { late: true }), 'towel:zampine': g('Asciugamano a zampine', 2, { late: true }), 'towel:nuvola': g('Asciugamano nuvola', 3, { late: true }), 'towel:orsetto': g('Asciugamano orsetto', 4, { late: true }),
  'sponge:cuore': g('Spugna a cuore', 1, { late: true }), 'sponge:nuvola': g('Spugna a nuvola', 2, { late: true }), 'sponge:zampa': g('Spugna a zampetta', 3, { late: true }),
};
export const PIECES_A_DAY = 3;

/** La merce di oggi. Due ingredienti stanno sempre bene insieme, il terzo è a caso. */
export function stockFor(day, level, owned) {
  let s = (day * 69621 + 77) % 2147483647; const rnd = (n) => (s = s * 16807 % 2147483647) % n; for (let i = 0; i < 3; i++) rnd(9);
  const sets = Object.values(RECIPES).map((r) => r.sets[0]), food = [...sets[rnd(sets.length)]].slice(0, 2), rest = Object.keys(FOODS).filter((k) => !food.includes(k)); food.push(rest[rnd(rest.length)]);
  const list = Object.keys(GOODS).filter((k) => GOODS[k].level <= level && !owned.includes(k)), goods = [];
  while (goods.length < 3 && list.length) goods.push(list.splice(rnd(list.length), 1)[0]);
  return { day, food, left: Object.fromEntries(food.map((k) => [k, PIECES_A_DAY])), goods };
}
