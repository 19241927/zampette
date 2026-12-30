// Ingredienti e ricette. Si mettono insieme due o tre cose: se stanno bene viene un piatto, altrimenti poltiglia.
/** `work`: che cosa ci fai sul tagliere; `color` è il colore nella pentola. Solo cibi che un cane può mangiare. */
export const FOODS = {
  manzo: { name: 'Carne', price: 8, work: 'roll', color: '#7a3d2a' }, pollo: { name: 'Pollo', price: 8, work: 'chop', color: '#ecc08c' }, salmone: { name: 'Salmone', price: 10, work: 'chop', color: '#f08c6a' },
  uovo: { name: 'Uova', price: 6, work: 'egg', color: '#f7cf4e' }, riso: { name: 'Riso', price: 4, work: 'rinse', color: '#fffdf4' }, patata: { name: 'Patate', price: 4, work: 'chop', color: '#ecd68a' },
  carota: { name: 'Carote', price: 4, work: 'chop', color: '#f08a3c' }, piselli: { name: 'Piselli', price: 4, work: 'open', color: '#6cb04a' }, zucca: { name: 'Zucca', price: 5, work: 'chop', color: '#e8912f' }, mela: { name: 'Mele', price: 5, work: 'chop', color: '#f6eab8' },
};
/** `sets`: gli abbinamenti che funzionano; il primo è quello scritto nel ricettario. */
export const RECIPES = {
  umido: { name: 'Polpette e carote', sets: [['manzo', 'carota']], broth: '#b5714a' }, verdure: { name: 'Verdurine', sets: [['carota', 'piselli']], broth: '#c9cf86' },
  pollo: { name: 'Pollo e riso', sets: [['pollo', 'riso']], broth: '#f3dfae' }, polloverdure: { name: 'Pollo e verdure', sets: [['pollo', 'carota'], ['pollo', 'piselli'], ['pollo', 'zucca'], ['pollo', 'carota', 'piselli']], broth: '#e8c987' },
  spezzatino: { name: 'Spezzatino', sets: [['manzo', 'patata'], ['manzo', 'patata', 'carota'], ['manzo', 'patata', 'piselli']], broth: '#a8623c' }, risocarne: { name: 'Riso e polpette', sets: [['manzo', 'riso']], broth: '#dcb88a' },
  salmonepatate: { name: 'Salmone e patate', sets: [['salmone', 'patata']], broth: '#f3cfa0' }, salmoneriso: { name: 'Riso al salmone', sets: [['salmone', 'riso']], broth: '#f7dcc4' },
  frittata: { name: 'Frittatina', sets: [['uovo', 'patata'], ['uovo', 'piselli']], broth: '#f6d465' }, polpettone: { name: 'Polpettone', sets: [['manzo', 'uovo']], broth: '#99542f' },
  vellutata: { name: 'Vellutata di zucca', sets: [['zucca', 'patata'], ['zucca', 'carota'], ['zucca', 'riso']], broth: '#f0a63f' }, dolcetto: { name: 'Dolcetto di mele', sets: [['mela', 'carota'], ['mela', 'uovo']], broth: '#f0d59a' },
};
export const MUSH = { name: 'Poltiglia', broth: '#7d7a4c' };
export const dishOf = (k) => RECIPES[k] || MUSH;
const PLAIN = ['carota', 'piselli', 'patata', 'riso'];
/** Che cosa viene fuori da questi ingredienti. */
export function combine(keys) {
  const same = (s, k) => s.length === k.length && s.every((x) => k.includes(x)), find = (k) => Object.keys(RECIPES).find((r) => RECIPES[r].sets.some((s) => same(s, k)));
  const hit = find(keys); if (hit || keys.length < 3) return hit || 'poltiglia';
  // Un contorno semplice in più non rovina il piatto
  for (const extra of keys) if (PLAIN.includes(extra)) { const r = find(keys.filter((k) => k !== extra)); if (r) return r; }
  return 'poltiglia';
}
