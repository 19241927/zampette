// Il giardino: l'albero, la cuccia di legno da comprare e i segni dei dentini sul letto e sulla cuccia di casa.
import * as THREE from 'three';
import { box, cyl, ball, mesh, group, mat } from './shapes.js';

/** Dove stanno, sul prato: l'albero a destra, la cuccia a sinistra. */
export const TREE = [5.5, 2.42], HOUSE = [5.2, 0.5], FACE = Math.atan2(-1, 0.32);
const soft = (c, o) => mat(c, { flatShading: false, ...o }), dark = (c, k) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;

/** L'albero di mele. */
export function makeTree(scene) {
  const g = group(scene, TREE[0], 0, TREE[1]), w = '#8a5c36'; cyl(g, 0.12, 0.2, 1.5, 9, w, 0, 0.7, 0); for (const [a, s] of [[0.7, 1], [-0.8, -1]]) { const b = cyl(g, 0.045, 0.08, 0.6, 7, w, 0, 1.45, s * 0.2); b.rotation.x = a; }
  for (const [r, c, x, y, z] of [[0.78, '#6fb35f', 0, 2.05, 0], [0.52, '#7fc06c', -0.2, 1.72, -0.6], [0.5, '#64a856', -0.1, 1.8, 0.6], [0.42, '#86c873', -0.35, 2.45, 0.1]]) ball(g, r, c, x, y, z);
  for (const [x, y, z] of [[-0.72, 1.9, 0.1], [-0.62, 2.3, -0.32], [-0.62, 1.62, -0.75], [-0.52, 1.6, 0.85], [-0.66, 2.35, 0.4], [-0.55, 1.45, -0.4]]) { ball(g, 0.065, '#e8674f', x, y, z, 1); }
  for (const [x, z] of [[-0.25, 0.18], [-0.3, -0.12], [0.05, 0.3]]) { const t = cyl(g, 0, 0.02, 0.1, 4, '#5f9d50', x, 0.03, z); t.castShadow = false; } return g;
}

/** La cuccia di legno, con il tetto colorato: `k` è la taglia del cane. Davanti è +z. */
export function makeHouse(color = '#d98a70', k = 1) {
  const g = new THREE.Group(), s = group(g); s.scale.setScalar(k); const W = 0.84, D = 0.92, H = 0.6, P = 0.98, wood = '#dcae78', T = 0.045;
  const face = (hole) => { const q = new THREE.Shape(); q.moveTo(-W / 2, 0); q.lineTo(W / 2, 0); q.lineTo(W / 2, H); q.lineTo(0, P); q.lineTo(-W / 2, H); q.closePath(); if (hole) { const o = new THREE.Path(), r = 0.265, y = 0.38; o.moveTo(-r, 0.035); o.lineTo(-r, y); o.absarc(0, y, r, Math.PI, 0, true); o.lineTo(r, 0.035); o.closePath(); q.holes.push(o); } return new THREE.ExtrudeGeometry(q, { depth: T, bevelEnabled: false, curveSegments: 14 }); };
  mesh(s, face(true), mat(wood), 0, 0.03, D / 2 - T); mesh(s, face(false), mat(dark(wood, 0.9)), 0, 0.03, -D / 2); for (const e of [-1, 1]) { box(s, T, H, D, dark(wood, 0.94), e * (W / 2 - T / 2), 0.03 + H / 2, 0); for (const y of [0.2, 0.4]) box(s, 0.006, 0.012, D, dark(wood, 0.75), e * (W / 2 + 0.002), 0.03 + y, 0); }
  box(s, W + 0.04, 0.05, D + 0.04, dark(wood, 0.8), 0, 0.03, 0); const pad = mesh(s, new THREE.CylinderGeometry(0.34, 0.36, 0.05, 24), soft('#f3e6cf'), 0, 0.08, 0); pad.scale.z = 1.15; box(s, W - 0.1, 0.5, 0.01, '#6b4a30', 0, 0.32, -D / 2 + 0.055);
  const a = Math.atan2(P - H, W / 2), L = Math.hypot(P - H, W / 2) + 0.12; for (const e of [-1, 1]) { const r = group(s, 0, P + 0.055, 0); r.rotation.z = -e * a; box(r, L, 0.05, D + 0.2, color, e * L / 2, 0, 0); for (let i = 1; i < 4; i++) box(r, 0.012, 0.012, D + 0.2, dark(color, 0.82), e * L * i / 4, 0.028, 0); }
  const sign = group(s, 0, 0.83, D / 2 + 0.012); box(sign, 0.24, 0.1, 0.02, '#fffaf0', 0, 0, 0); ball(sign, 0.022, color, 0, -0.012, 0.014, 1).scale.z = 0.3; for (const x of [-0.03, 0, 0.03]) ball(sign, 0.011, color, x, x ? 0.014 : 0.022, 0.014, 1).scale.z = 0.3;
  return g;
}

/** Che cosa mordicchia: i ciuffi d'imbottitura che escono dal tuo letto o dalla sua cuccia. */
const BITES = {
  letto: { at: [0.07, 0.42, -0.62], half: [0.3, 0.45, 0.42], cloth: '#7f97c4', puffs: [[0.05, 0.47, -0.6, 0.075], [0.02, 0.4, -0.7, 0.06], [0.1, 0.5, -0.7, 0.06], [0.0, 0.33, -0.58, 0.05], [-0.06, 0.03, -0.55, 0.05], [-0.16, 0.025, -0.72, 0.04], [0.16, 0.51, -0.6, 0.055], [-0.02, 0.44, -0.85, 0.07], [0.05, 0.49, -0.95, 0.06], [-0.28, 0.025, -0.5, 0.045], [-0.1, 0.03, -0.92, 0.05], [0.24, 0.51, -0.78, 0.06]] },
  cuccia: { at: [-0.12, 0.15, 2.3], half: [0.36, 0.26, 0.4], cloth: '#c4b199', puffs: [[-0.1, 0.2, 2.32, 0.07], [-0.07, 0.16, 2.44, 0.06], [-0.14, 0.13, 2.22, 0.055], [-0.3, 0.03, 2.36, 0.05], [-0.36, 0.025, 2.2, 0.04], [0.0, 0.17, 2.52, 0.055], [-0.05, 0.22, 2.24, 0.05], [0.12, 0.17, 2.62, 0.065], [-0.22, 0.03, 2.55, 0.05], [0.62, 0.17, 2.55, 0.06], [0.75, 0.03, 2.62, 0.045], [-0.4, 0.025, 2.5, 0.04]] },
};
export function makeBite(scene, id) {
  const { at, half, puffs, cloth } = BITES[id], g = group(scene), c = new THREE.Vector3(...at), h = new THREE.Vector3(...half), zone = new THREE.Box3(c.clone().sub(h), c.clone().add(h)), hit = new THREE.Vector3(), rnd = (i) => { const q = Math.sin(i * 91.7 + 3) * 4375.5; return q - Math.floor(q); };
  const all = puffs.map(([x, y, z, r], i) => { const q = group(g, x, y, z); r *= 1.5; for (let j = 0; j < 4; j++) { const m = ball(q, r * (0.55 + rnd(i + j * 7) * 0.4), soft('#fffdf6', { roughness: 1 }), (rnd(i * 3 + j) - 0.5) * r * 1.5, (rnd(i + j) - 0.3) * r * 0.7, (rnd(i * 5 + j) - 0.5) * r * 1.5, 2); m.castShadow = false; } if (i % 2) { const s = box(q, r * 0.9, 0.006, r * 0.5, cloth, r * 0.4, r * 0.55, r * 0.4); s.rotation.set(rnd(i), rnd(i + 4) * 3, 0.4); s.castShadow = false; } return q; });
  return {
    id, level: 0,
    /** `level`: 0 intero, 1 morsicato, 2 disfatto; `sewn` da 0 a 1 mentre lo rimbocchi. */
    set(level, sewn = 0) { this.level = level; const n = level === 2 ? all.length : level ? 6 * (1 - sewn) : 0; g.visible = !!level; all.forEach((q, i) => { q.visible = i < n; q.scale.setScalar(level === 2 ? 1.25 : 1); }); },
    /** Il dito è lì sopra? */
    under(ray) { return !!this.level && !!ray.intersectBox(zone, hit); },
  };
}
