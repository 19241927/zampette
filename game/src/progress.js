// La festa quando sali di livello.
import { ICON } from './icons.js';
import { PORTRAITS } from './portraits.js';
import { GOODS } from './shop.js';
import { BREED_LEVEL, BATH_LEVEL } from './logic.js';

const breedAt = (l) => Object.keys(BREED_LEVEL).find((b) => BREED_LEVEL[b] === l && l > 1), goodsAt = (l) => (l > 1 ? Object.keys(GOODS).filter((k) => GOODS[k].level === l) : []);
const low = (t) => t[0].toLowerCase() + t.slice(1);
/** Che cosa arriva a un livello, a parole. La razza resta una sorpresa. */
export function prizes(l) {
  const out = [], g = goodsAt(l).sort((a, b) => rank(a) - rank(b)); if (l === BATH_LEVEL) out.push('il bagno di sopra'); if (breedAt(l)) out.push('una razza a sorpresa');
  if (g.length) out.push(low(GOODS[g[0]].name)); if (g.length > 1) out.push(g.length === 2 ? low(GOODS[g[1]].name) : `altre ${g.length - 1} cose`); return out;
}
/** Prima le cose che si notano di più. */
const ORDER = ['up', 'yard', 'toy', 'decor', 'head', 'neck', 'floor', 'towel', 'sponge', 'shape', 'color'], rank = (k) => ORDER.indexOf(k.split(':')[0]);
const SHOWN = /^(yard|toy|decor|towel|sponge):/, SIGN = { up: 'casa', head: 'vesti', neck: 'vesti', floor: 'casa', shape: 'letto', color: 'cloth' };

/** Le caselle della festa: al massimo quattro, con la foto quando c'è. */
export function gifts(l, shoot, shot) {
  const b = breedAt(l), goods = goodsAt(l).sort((a, c) => rank(a) - rank(c)), out = [], room = 4 - (b ? 1 : 0) - (l === BATH_LEVEL ? 1 : 0), show = goods.slice(0, goods.length > room ? room - 1 : room), rest = goods.length - show.length;
  if (b) out.push(`<div class="shut"><img alt="" src="${PORTRAITS[b]}">Una razza nuova<small>vai a scoprirla al canile</small></div>`);
  if (l === BATH_LEVEL) out.push(`<div><span>${ICON.vasca}</span>Il bagno di sopra<small>per fare il bagnetto</small></div>`);
  shoot(show.filter((k) => SHOWN.test(k)));
  for (const k of show) out.push(`<div>${SHOWN.test(k) ? `<img alt="" src="${shot(k)}">` : `<span>${ICON[SIGN[k.split(':')[0]]]}</span>`}${GOODS[k].name}<small>al negozietto</small></div>`);
  if (rest) out.push(`<div><span>${ICON.negozio}</span>Altre ${rest} cose<small>al negozietto</small></div>`);
  return out.length ? `<div class="gifts${out.length === 1 ? ' one' : ''}">${out.join('')}</div>` : '';
}

/** Coriandoli su tutto lo schermo. */
export function confetti(n = 46) {
  const C = ['#e0533c', '#f4b830', '#4f9a6a', '#4a90c8', '#8a68b0', '#f090aa'], box = document.body;
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i'), x = Math.random() * innerWidth, s = (Math.random() - 0.5) * 160, r = Math.random() * 720; e.className = 'coriandolo'; e.style.background = C[i % 6]; box.append(e);
    e.animate([{ transform: `translate(${x}px,-30px) rotate(0)` }, { transform: `translate(${x + s}px,${innerHeight + 30}px) rotate(${r}deg)` }], { duration: 2200 + Math.random() * 1600, delay: Math.random() * 500, easing: 'cubic-bezier(.3,.1,.7,1)', fill: 'both' }).onfinish = () => e.remove();
  }
}
