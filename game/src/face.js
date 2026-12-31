// I musi: ogni razza ha la sua testa. Tutte le misure sono in teste (1 = raggio della testa).
import { field } from './sculpt.js';

// w h d cranio · mw larghezza del muso, m0 m1 raggio alla base e in punta, my altezza · jo labbra, jx jy dove stanno · ck guance
// ex ey occhi, ez grandezza, lid palpebra (0 niente), sad angolo esterno all'ingiù · ir iride · no naso · tuft ciuffi sulle guance
const BASE = { w: 0.97, h: 0.92, d: 0.92, mw: 1.15, m0: 0.42, m1: 0.24, my: -0.2, jo: 0.18, jx: 0.12, jy: -0.29, ck: 0.42, cx: 0.44, cy: -0.24, chin: 0.15, ex: 0.42, ey: 0.13, ez: 1, lid: 0, sad: 0, ir: '#6b3d22', no: 1, tuft: 0, soft: 0.04, slope: 0.9, bw: 1, ring: 0, fold: 0 };
const OF = {
  corgi: { w: 1.02, h: 0.86, mw: 1.0, m0: 0.4, m1: 0.18, jo: 0.14, jx: 0.09, ck: 0.5, cx: 0.5, ex: 0.42, ey: 0.12, ez: 1.02, no: 0.88, tuft: 0.55, bw: 1.15 },
  beagle: { w: 1.0, h: 0.95, d: 0.94, mw: 1.1, m0: 0.43, m1: 0.24, jo: 0.16, jx: 0.115, ck: 0.42, cx: 0.44, ex: 0.42, ey: 0.14, ez: 1.06, ir: '#4a2a1a', no: 1.02 },
  golden: { w: 0.97, h: 0.92, mw: 1.24, m0: 0.44, m1: 0.29, jo: 0.21, jx: 0.15, ck: 0.42, ex: 0.42, ey: 0.14, ez: 1.04, lid: 0.1, sad: 0.12, ir: '#5a3119', no: 1.06, soft: 0.3, tuft: 0.35 },
  husky: { w: 0.95, h: 0.87, mw: 1.0, m0: 0.4, m1: 0.21, jo: 0.15, jx: 0.1, ck: 0.38, cx: 0.4, cy: -0.22, ex: 0.41, ey: 0.12, ez: 0.94, lid: 0.3, sad: -0.3, ir: '#4aa3df', no: 0.95, ruff: 1, bw: 0.7, slope: 0.55 },
  bassotto: { w: 0.89, h: 0.86, d: 0.9, mw: 1.12, m0: 0.41, m1: 0.235, my: -0.18, jo: 0.165, jx: 0.115, ck: 0.36, cx: 0.42, ex: 0.41, ey: 0.13, ez: 1.08, lid: 0.18, sad: 0.12, ir: '#5a2d18', no: 0.95 },
  labrador: { w: 1.02, h: 0.96, d: 0.94, mw: 1.16, m0: 0.45, m1: 0.27, jo: 0.18, jx: 0.135, ck: 0.43, cx: 0.45, ex: 0.42, ey: 0.14, ez: 1.04, ir: '#5a3119', no: 1.08, soft: 0.1 },
  shiba: { w: 0.97, h: 0.86, mw: 0.98, m0: 0.38, m1: 0.18, jo: 0.14, jx: 0.09, ck: 0.4, cx: 0.42, cy: -0.24, ex: 0.41, ey: 0.1, ez: 0.84, lid: 0.28, sad: -0.32, ir: '#4a2613', no: 0.84, ruff: 0.8, slope: 0.4 },
  dalmata: { w: 0.86, h: 0.88, mw: 1.12, m0: 0.4, m1: 0.26, jo: 0.19, jx: 0.13, ck: 0.32, cx: 0.38, ex: 0.4, ey: 0.15, ez: 0.98, ir: '#7a4a22', no: 1.05 },
  carlino: { w: 1.06, h: 0.9, d: 0.86, mw: 1.42, m0: 0.44, m1: 0.32, my: -0.22, jo: 0.23, jx: 0.2, jy: -0.31, ck: 0.5, cx: 0.5, cy: -0.3, chin: 0.18, ex: 0.5, ey: 0.08, ez: 1.32, lid: 0.12, sad: 0.2, ir: '#4a2513', no: 0.86, soft: 0.09, ring: 0.8, fold: 1 },
  border: { w: 0.9, h: 0.86, mw: 1.0, m0: 0.39, m1: 0.2, jo: 0.15, jx: 0.1, ck: 0.4, ex: 0.4, ey: 0.13, ez: 0.98, lid: 0.14, sad: -0.1, ir: '#9a5a24', no: 0.92, tuft: 0.85, bw: 0.95 },
  barboncino: { w: 0.84, h: 0.86, mw: 0.95, m0: 0.35, m1: 0.18, my: -0.17, jo: 0.13, jx: 0.08, ck: 0.28, cx: 0.36, ex: 0.4, ey: 0.12, ez: 1.1, ir: '#3d2114', no: 0.95, soft: 0.2 },
  pastore: { w: 0.9, h: 0.85, mw: 1.05, m0: 0.42, m1: 0.23, my: -0.17, jo: 0.16, jx: 0.11, ck: 0.4, ex: 0.4, ey: 0.13, ez: 0.88, lid: 0.3, sad: -0.24, ir: '#a86a28', no: 1.02, tuft: 0.55, soft: 0.14, slope: 0.6 },
  chihuahua: { w: 1.02, h: 0.98, d: 0.9, mw: 0.9, m0: 0.3, m1: 0.14, my: -0.25, jo: 0.11, jx: 0.07, jy: -0.31, ck: 0.36, cx: 0.44, chin: 0.11, ex: 0.47, ey: 0.05, ez: 1.42, ir: '#4a2815', no: 0.66 },
  bulldog: { w: 1.06, h: 0.86, d: 0.86, mw: 1.45, m0: 0.44, m1: 0.32, my: -0.2, jo: 0.27, jx: 0.23, jy: -0.33, ck: 0.54, cx: 0.52, cy: -0.32, chin: 0.2, ex: 0.5, ey: 0.1, ez: 1.02, lid: 0.45, sad: 0.2, ir: '#5a3420', no: 1.02, bw: 0.8, fold: 0.8 },
  samoiedo: { w: 1.02, h: 0.88, mw: 1.0, m0: 0.4, m1: 0.2, jo: 0.16, jx: 0.11, ck: 0.54, cx: 0.52, ex: 0.4, ey: 0.11, ez: 0.86, lid: 0.12, sad: -0.2, ir: '#35200f', no: 0.95, tuft: 1.25 },
  sanbernardo: { w: 1.0, h: 0.94, d: 0.94, mw: 1.3, m0: 0.5, m1: 0.36, my: -0.22, jo: 0.27, jx: 0.19, jy: -0.38, ck: 0.42, cx: 0.44, cy: -0.26, chin: 0.24, jaw: 0.9, flew: 1, fur: 0.9, barry: 0.85, scarf: 1, ex: 0.42, ey: 0.13, ez: 1.02, lid: 0.16, sad: 0.24, ir: '#7a4524', no: 1.25, bw: 1 },
};
export const faceOf = (breed) => ({ ...BASE, ...OF[breed] });

/** Un uovo: centro, raggi e quanto si fonde con il resto. */
function egg([cx, cy, cz], [a, b, c], k) {
  const r = Math.max(a, b, c), s = [[cx, cy, cz], [cx, cy, cz], r, r, 0, k];
  s.shape = (x, y, z) => { x -= cx; y -= cy; z -= cz; const u = Math.sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2), g = Math.sqrt((x / a / a) ** 2 + (y / b / b) ** 2 + (z / c / c) ** 2); return g < 1e-6 ? -Math.min(a, b, c) : u * (u - 1) / g; };
  return s;
}

/** Le forme della testa, già in misura: `M` è la punta del muso. */
export function head(F, H, M) {
  const h = (...v) => v.map((q) => q * H), m = M / H, S = [];
  S.push(egg(h(0, 0.03, -0.12), h(F.w, F.h, F.d), H * 0.1));
  for (const s of [-1, 1]) S.push(egg(h(s * F.cx, F.cy, 0.16), h(F.ck, F.ck * 0.92, F.ck * 1.15), H * 0.32));
  S.push([h(0, F.my, 0.42), h(0, F.my - 0.03, m - F.m1 * 0.86), F.m0 * H, F.m1 * H, 0, H * 0.34, F.mw]);
  S.push(egg(h(0, F.jy - F.jo * 0.62, m - F.m1 - 0.08), h(F.chin * 1.15, F.chin, F.chin * 1.3), H * 0.08));
  for (const s of [-1, 1]) S.push(egg(h(s * F.jx, F.jy, m - F.jo * 0.92), h(F.jo * 0.98, F.jo, F.jo * 1.2), H * 0.06));
  if (F.fold) S.push([h(-0.2, F.my + 0.33, m - 0.16), h(0.2, F.my + 0.33, m - 0.16), 0.1 * H * F.fold, 0.1 * H * F.fold, 0, H * 0.07]); // la piega sopra il naso
  if (F.tuft) for (const s of [-1, 1]) for (const [x, y, z, X, Y, Z, r] of [[0.56, -0.12, -0.1, 0.98, -0.44, -0.3, 0.36]]) {
    const f = 0.5 + 0.45 * Math.min(1.2, F.tuft), w = (F.cx + F.ck - 0.88) * 0.6; S.push([h(s * x, y, z), h(s * (x + (X + w - x) * f), y + (Y - y) * f, z + (Z - z) * f), r * H, H * 0.085, 0, H * 0.22]);
  }
  if (F.flew) for (const s of [-1, 1]) S.push(egg(h(s * 0.24, F.jy - 0.1, m - 0.42), h(0.27, 0.27, 0.34), H * 0.12)); // labbra piene: il muso è squadrato
  if (F.jaw) S.push(egg(h(0, -0.42 - 0.1 * F.jaw, 0.36), h(0.56, 0.3 + 0.04 * F.jaw, F.flew ? 0.64 : 0.56), H * 0.16)); // mandibola piena, dal mento alla gola
  // Collare di pelo ai lati della faccia: tre ciocche larghe a triangolo, una sull'altra
  if (F.ruff) for (const s of [-1, 1]) for (const [x, y, z, X, Y, Z, r] of [[0.6, 0.02, -0.02, 1.06, -0.36, -0.14, 0.3], [0.55, -0.2, 0.06, 0.95, -0.62, -0.06, 0.3], [0.44, -0.32, 0.16, 0.82, -0.72, 0.12, 0.27]]) {
    const f = 0.55 + 0.45 * F.ruff, w = F.w / 0.96; S.push([h(s * x * w, y, z), h(s * (x + (X - x) * f) * w, y + (Y - y) * f, z + (Z - z) * f), r * H, H * 0.04, 0, H * 0.05]);
  }
  // Pelo sulle guance: ciocche larghe a ventaglio, dal lato della faccia fin sotto la mascella
  if (F.fur) for (const s of [-1, 1]) [[0, 0.1, -0.08], [-17, 0.16, 0], [-35, 0.22, 0.05], [-53, 0.15, 0.1], [-70, 0.16, 0.16]].forEach(([deg, out, z]) => {
    const a = deg * Math.PI / 180, b = a - 0.42, r0 = F.ck * 0.5, r1 = F.ck + 0.02 + out * F.fur;
    S.push([h(s * (F.cx + Math.cos(a) * r0), F.cy + Math.sin(a) * r0, z + 0.1), h(s * (F.cx + Math.cos(b) * r1), F.cy + Math.sin(b) * r1, z - 0.08), 0.24 * H, 0.05 * H, 0, H * 0.07]);
  });
  return S;
}

/** Cerca la pelle partendo da `p` lungo `d`; restituisce punto e direzione verso fuori. */
export function seek(S, p, d, far = 60) {
  const f = field(S), q = [...p]; for (let i = 0; i < far; i++) { const v = f(...q); if (v < 0.0004) break; for (let k = 0; k < 3; k++) q[k] += d[k] * v * 0.9; }
  const e = 0.002, n = [0, 1, 2].map((k) => { const a = [...q], b = [...q]; a[k] += e; b[k] -= e; return f(...a) - f(...b); }), l = Math.hypot(...n) || 1; return [q, n.map((v) => v / l)];
}
