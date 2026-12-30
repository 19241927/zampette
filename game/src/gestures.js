// I segni dei comandi: si disegnano con il dito, davanti al cane.
const ring = Array.from({ length: 25 }, (_, i) => [0.5 + 0.5 * Math.sin(i / 24 * Math.PI * 2), 0.5 - 0.5 * Math.cos(i / 24 * Math.PI * 2)]);
/** Tracciato da mostrare per ogni comando, in un quadrato da 0 a 1. */
export const SIGNS = {
  seduto: [[0.5, 0], [0.5, 1]], zampa: [[0.5, 1], [0.5, 0]], giu: [[0.15, 0], [0.15, 1], [0.95, 1]], parla: [[0, 0.1], [0.5, 0.95], [1, 0.1]],
  gira: [[0, 0.5], [1, 0.5]], rotola: ring, bang: [[0.05, 0.05], [0.95, 0.05], [0.05, 0.95], [0.95, 0.95]],
};
export const HOW = { seduto: 'dito in giù', zampa: 'dito in su', giu: 'giù e poi di lato', parla: 'una V', gira: 'dito di lato', rotola: 'un cerchio', bang: 'una Z' };

const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const length = (p) => p.slice(1).reduce((s, q, i) => s + far(p[i], q), 0);
/** `n` punti alla stessa distanza uno dall'altro. */
function even(p, n) {
  const step = length(p) / (n - 1), out = [p[0]]; let left = step;
  for (let i = 1, a = p[0]; i < p.length; i++) { let d = far(a, p[i]); while (d >= left && out.length < n) { const t = left / d; a = [a[0] + (p[i][0] - a[0]) * t, a[1] + (p[i][1] - a[1]) * t]; out.push(a); d = far(a, p[i]); left = step; } left -= d; a = p[i]; }
  while (out.length < n) out.push(p[p.length - 1]); return out;
}
const box = (p) => { const x = p.map((q) => q[0]), y = p.map((q) => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)]; };
/** Stessa grandezza per tutti, larghezza e altezza adattate: conta la forma, non le proporzioni. */
const fit = (p) => { const [x, y, w, h] = box(p); return p.map((q) => [(q[0] - x) / w, (q[1] - y) / h]); };
const SHAPES = ['giu', 'parla', 'bang'].map((k) => [k, fit(even(SIGNS[k], 32))]);

/** Riconosce il segno dai punti toccati (in pixel). Restituisce il comando, oppure null. */
export function read(points, min = 45) {
  if (points.length < 3) return null;
  const all = length(points), [, , w, h] = box(points); if (Math.max(w, h) < min) return null;
  const a = points[0], b = points[points.length - 1], chord = far(a, b);
  if (chord > all * 0.86) { // una linea dritta, in su, in giù o di lato
    const dx = Math.abs(b[0] - a[0]), dy = Math.abs(b[1] - a[1]);
    return dy > dx * 1.5 ? (b[1] > a[1] ? 'seduto' : 'zampa') : dx > dy * 1.5 ? 'gira' : null;
  }
  const p = even(points, 32); let turn = 0;
  for (let i = 2; i < p.length; i++) { const u = Math.atan2(p[i - 1][1] - p[i - 2][1], p[i - 1][0] - p[i - 2][0]), v = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]); turn += Math.atan2(Math.sin(v - u), Math.cos(v - u)); }
  if (Math.abs(turn) > 4.3 && chord < Math.max(w, h) * 0.6 && Math.min(w, h) > Math.max(w, h) * 0.35) return 'rotola';
  if (Math.min(w, h) < Math.max(w, h) * 0.2) return null;
  const q = fit(p); let best = null, d = 0.2;
  for (const [k, t] of SHAPES) { const e = q.reduce((s, c, i) => s + far(c, t[i]), 0) / 32; if (e < d) { d = e; best = k; } }
  return best;
}
