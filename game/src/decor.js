// Decora la casa: colori delle stanze, mobili e miglioramenti. Ogni mobile ha il suo posto in ogni stanza dove può stare.
import * as THREE from 'three';
import { box, cyl, ball, mesh, group, mat } from './shapes.js';
import { COLORS, paw } from './room.js';
import { makeFind } from './finds.js';
import { PORTRAITS } from './portraits.js';

export const ROOMS = { sotto: 'Soggiorno', camera: 'Camera', bagno: 'Bagno', corridoio: 'Corridoio' };
/** Mobile → stanza → [x, y, z, rotazione]. */
export const SPOT = {
  pianta: { sotto: [1.38, 0, 0.42], camera: [-1.38, 0, 0.95], bagno: [-0.6, 0, -2.12], corridoio: [1.14, 0, -0.5] },
  tappeto: { sotto: [-0.5, 0, 1.3], corridoio: [0.35, 0, 0.2] },
  mensola: { sotto: [-0.2, 1.52, -2.9], camera: [-0.2, 1.24, -2.4], corridoio: [0.6, 1.04, -2.4] },
  lucine: { sotto: [0.02, 2.48, -2.86, 1.5], camera: [0, 2.52, -2.36, 1.5], bagno: [0, 2.52, -2.36, 1.5], corridoio: [0, 2.52, -2.36, 1.27] },
  ritratto: { sotto: [-0.2, 2.08, -2.9], camera: [-0.22, 1.66, -2.36], corridoio: [0.6, 1.52, -2.36] },
  pouf: { sotto: [-2.0, 0, 1.08], camera: [-1.33, 0, 0.25] },
  lampada: { sotto: [-2.2, 0, 0.55], camera: [-1.42, 0, -0.95] },
};
const smooth = (c, x) => mat(c, { flatShading: false, ...x }), dark = (c, k = 0.8) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;
const BUILD = {
  pianta(g) {
    cyl(g, 0.15, 0.11, 0.24, 18, smooth('#d98a70'), 0, 0.12, 0); cyl(g, 0.165, 0.165, 0.05, 18, smooth('#cf7c62'), 0, 0.235, 0); cyl(g, 0.14, 0.14, 0.01, 16, '#5b4030', 0, 0.258, 0);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, k = i / 8, q = group(g, 0, 0.25, 0); q.rotation.set(0, a, 0); const s = group(q); s.rotation.x = 0.95 - k * 0.72; cyl(s, 0.007, 0.01, 0.4 + k * 0.28, 5, '#5a8a4c', 0, (0.4 + k * 0.28) / 2, 0); const f = mesh(s, new THREE.SphereGeometry(0.11, 12, 8), smooth(['#5f9d58', '#74b065', '#4f8b50'][i % 3]), 0, 0.46 + k * 0.28, 0); f.scale.set(0.78, 1.4, 0.2); }
  },
  tappeto(g, { accent }) { for (const [r, c, y] of [[0.68, dark(accent, 0.85), 0.008], [0.62, '#fff6e6', 0.013], [0.52, accent, 0.018], [0.2, '#fff6e6', 0.023]]) { const m = cyl(g, r, r, 0.012, 48, smooth(c, { roughness: 1 }), 0, y, 0); m.castShadow = false; } const p = paw(g, dark(accent, 0.85), 0, 0.03, 0.01, 1.1); p.rotation.x = -Math.PI / 2; },
  mensola(g, { finds }) {
    box(g, 0.94, 0.035, 0.17, '#c99a66', 0, 0, 0.085); for (const s of [-1, 1]) box(g, 0.03, 0.1, 0.12, '#b9824c', s * 0.36, -0.06, 0.06);
    const got = Object.keys(finds).slice(0, 6); got.forEach((k, i) => { const h = group(g, (i - (got.length - 1) / 2) * 0.15, 0, 0.09), o = makeFind(k), b = new THREE.Box3().setFromObject(o), s = Math.min(1, 0.135 / (b.max.x - b.min.x), 0.18 / (b.max.y - b.min.y)); o.scale.setScalar(s); o.position.set(-(b.max.x + b.min.x) / 2 * s, 0.018 - b.min.y * s, 0); h.add(o); });
  },
  lucine(g, _, half = 1.5) {
    const n = 15, at = (i) => { const u = i / (n - 1), w = (u * 3) % 1; return [(-1 + u * 2) * half, i === n - 1 ? 0 : -0.16 * Math.sin(w * Math.PI)]; }, c = ['#ffd070', '#ff9f8a', '#9fdcc0', '#a9cdf5'];
    for (let i = 0; i < n; i++) { const [x, y] = at(i); mesh(g, new THREE.SphereGeometry(0.032, 10, 8), smooth(c[i % 4], { emissive: c[i % 4], emissiveIntensity: 0.75 }), x, y - 0.035, 0.02).castShadow = false; if (i) { const [a, b] = at(i - 1), l = cyl(g, 0.005, 0.005, Math.hypot(x - a, y - b), 5, '#6b5a4c', (x + a) / 2, (y + b) / 2, 0.02); l.rotation.z = Math.atan2(y - b, x - a) - Math.PI / 2; l.castShadow = false; } }
  },
  ritratto(g, { breed, accent }) {
    box(g, 0.5, 0.5, 0.03, '#c99a66', 0, 0, 0.015); box(g, 0.43, 0.43, 0.01, '#fffaf0', 0, 0, 0.03); const d = mesh(g, new THREE.CircleGeometry(0.195, 36), smooth(accent), 0, 0, 0.037); d.castShadow = false;
    if (!breed) { paw(g, '#fffaf0', 0, -0.01, 0.042, 1); return; }
    const m = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false }), p = mesh(g, new THREE.PlaneGeometry(0.4, 0.4), m, 0, 0, 0.043); p.castShadow = p.receiveShadow = p.visible = false; new THREE.TextureLoader().load(PORTRAITS[breed], (t) => { t.colorSpace = THREE.SRGBColorSpace; m.map = t; m.needsUpdate = p.visible = true; });
  },
  pouf(g, { accent }) { const m = mesh(g, new THREE.SphereGeometry(0.27, 28, 18), smooth(accent, { roughness: 1 }), 0, 0.17, 0); m.scale.y = 0.66; for (let i = 0; i < 6; i++) { const t = mesh(g, new THREE.TorusGeometry(0.271, 0.005, 5, 40), smooth(dark(accent)), 0, 0.17, 0); t.rotation.y = i * Math.PI / 6; t.scale.y = 0.66; } mesh(g, new THREE.SphereGeometry(0.03, 12, 8), smooth(dark(accent)), 0, 0.35, 0).scale.y = 0.5; },
  lampada(g) { cyl(g, 0.12, 0.13, 0.025, 24, '#b9824c', 0, 0.012, 0); cyl(g, 0.012, 0.012, 1.25, 8, '#b9824c', 0, 0.63, 0); const s = mesh(g, new THREE.CylinderGeometry(0.1, 0.18, 0.24, 28, 1, true), smooth('#ffe2a4', { emissive: '#ffcf7a', emissiveIntensity: 0.5, side: THREE.DoubleSide }), 0, 1.32, 0); s.castShadow = false; },
};
export function makeDecor(id, o = {}, half) { const g = new THREE.Group(); BUILD[id](g, { accent: COLORS.corallo, finds: {}, ...o }, half); return g; }

/** Il distributore di crocchette: `food` sono quelle dietro il vetro. */
export function makeFeeder() {
  const g = new THREE.Group(); box(g, 0.2, 0.2, 0.15, smooth('#fffaf0'), 0, 0.1, 0); const t = cyl(g, 0.085, 0.085, 0.24, 20, smooth('#cfe9ee', { transparent: true, opacity: 0.45 }), 0, 0.32, 0); t.castShadow = false; cyl(g, 0.075, 0.075, 0.17, 16, '#a9713f', 0, 0.29, 0); cyl(g, 0.095, 0.095, 0.035, 20, smooth('#e8674f'), 0, 0.45, 0);
  const c = box(g, 0.09, 0.02, 0.13, '#e8674f', 0, 0.13, 0.11); c.rotation.x = 0.5; paw(g, '#e8674f', 0, 0.055, 0.077, 0.32); return g;
}
/** La porticina: pannello con lo sportellino che dondola. `h` è l'altezza del passaggio. */
export function makeFlap(h = 0.6, w = 0.44) {
  const g = new THREE.Group(), T = '#fffaf0', full = 0.485, side = (full - w) / 2, top = h > 0.72 ? 1 - h : 0.08; for (const s of [-1, 1]) box(g, side, h, 0.05, T, s * (w / 2 + side / 2), h / 2, 0); box(g, full, top, 0.05, T, 0, h + top / 2, 0); box(g, full, 0.03, 0.07, '#c99a66', 0, 0.02, 0);
  const f = group(g, 0, h, 0), H = h - 0.045; box(f, w - 0.016, H, 0.022, smooth('#d98a70'), 0, -H / 2 - 0.004, 0); for (const s of [-1, 1]) paw(f, T, 0, -H * 0.53, s * 0.0125, Math.min(0.72, h * 1.15)).rotation.y = s < 0 ? Math.PI : 0; g.userData.f = f; return g;
}

/** Mette i mobili scelti in una stanza. Restituisce il gruppo, da togliere quando si cambia. */
export function dress(scene, room, home, breed) {
  const g = group(scene), accent = COLORS[(home.look[room] || {}).tint] || COLORS.corallo;
  for (const id in home.decor) if (home.decor[id] === room && SPOT[id] && SPOT[id][room]) { const [x, y, z, half] = SPOT[id][room], o = makeDecor(id, { accent, finds: home.finds, breed }, half); o.position.set(x, y, z); g.add(o); }
  return g;
}
/** Il colore di un barattolo steso sul muro: più chiaro. */
export const onWall = (k) => (COLORS[k] ? `#${new THREE.Color(COLORS[k]).lerp(new THREE.Color('#fbf3e4'), 0.5).getHexString()}` : null);
