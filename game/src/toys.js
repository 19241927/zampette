// I giocattoli: stanno nella scatola, il cane li porta in giro e tu li rimetti a posto.
import * as THREE from 'three';
import { mat, mesh, group, box, cyl, ball } from './shapes.js';

/** `y`: altezza da terra quando è appoggiato; `own`: ce l'hai già dall'inizio. */
export const TOYS = {
  palla: { name: 'Pallina', y: 0.075, own: true }, osso: { name: 'Osso di gomma', y: 0.035, own: true }, corda: { name: 'Corda da tirare', y: 0.03 }, papera: { name: 'Paperella che fischia', y: 0.06, squeak: true },
  frisbee: { name: 'Frisbee', y: 0.016 }, orsetto: { name: 'Orsetto', y: 0.08 }, riccio: { name: 'Riccio che fischia', y: 0.07, squeak: true },
};
const soft = (c) => mat(c, { flatShading: false }), sph = (g, r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = mesh(g, new THREE.SphereGeometry(r, 18, 12), soft(c), x, y, z); m.scale.set(sx, sy, sz); return m; };

const MAKE = {
  palla: (g) => { ball(g, 0.075, '#f4d03f', 0, 0, 0, 1); mesh(g, new THREE.TorusGeometry(0.073, 0.01, 4, 14), '#ffffff').rotation.x = 0.6; },
  osso: (g) => { const c = '#e8857a', r = cyl(g, 0.024, 0.024, 0.2, 9, c, 0, 0, 0); r.rotation.z = Math.PI / 2; for (const s of [-1, 1]) for (const t of [-1, 1]) sph(g, 0.036, c, s * 0.105, 0, t * 0.026); },
  corda: (g) => { for (let i = 0; i < 9; i++) sph(g, 0.024, i % 2 ? '#fffaf0' : '#4a90c4', (i - 4) * 0.026, 0, Math.sin(i * 0.8) * 0.012); for (const s of [-1, 1]) { sph(g, 0.036, '#4a90c4', s * 0.125, 0, 0); for (let i = -1; i < 2; i++) { const t = cyl(g, 0.006, 0.01, 0.07, 6, '#fffaf0', s * 0.17, 0, i * 0.018); t.rotation.set(0, -s * i * 0.3, s * Math.PI / 2); } } },
  papera: (g) => { sph(g, 0.065, '#f7cf3e', 0, 0, 0, 1.25, 0.88, 0.95); sph(g, 0.044, '#f7cf3e', 0.045, 0.075, 0); const b = cyl(g, 0.004, 0.02, 0.04, 8, '#f08a3c', 0.098, 0.072, 0); b.rotation.z = -Math.PI / 2; for (const s of [-1, 1]) { sph(g, 0.007, '#3b2b28', 0.079, 0.088, s * 0.021); sph(g, 0.034, '#eebb2c', -0.015, 0.008, s * 0.055, 1.2, 0.7, 0.4); } const t = cyl(g, 0.002, 0.026, 0.05, 8, '#f7cf3e', -0.085, 0.03, 0); t.rotation.z = 0.9; },
  frisbee: (g) => { cyl(g, 0.105, 0.115, 0.022, 26, soft('#4fae9a'), 0, 0, 0); mesh(g, new THREE.TorusGeometry(0.108, 0.011, 8, 30), '#3f9583').rotation.x = Math.PI / 2; cyl(g, 0.05, 0.05, 0.004, 20, '#fffaf0', 0, 0.013, 0); },
  orsetto: (g) => { const c = '#b9845a', l = '#e6c79c'; sph(g, 0.062, c, 0, 0, 0, 1, 1.05, 0.85); sph(g, 0.042, l, 0, -0.004, 0.022, 1, 1.05, 0.85); sph(g, 0.052, c, 0, 0.095, 0); sph(g, 0.024, l, 0, 0.083, 0.042); sph(g, 0.008, '#3b2b28', 0, 0.092, 0.064); for (const s of [-1, 1]) { sph(g, 0.02, c, s * 0.038, 0.137, 0); sph(g, 0.006, '#3b2b28', s * 0.019, 0.105, 0.046); sph(g, 0.024, c, s * 0.065, 0.022, 0.02, 1, 1.4, 1); sph(g, 0.028, c, s * 0.04, -0.05, 0.05, 1, 0.9, 1.4); } },
  riccio: (g) => { for (let i = 0; i < 34; i++) { const y = 1 - (i + 0.5) / 34 * 1.55, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); if (d.x > 0.62) continue; const m = mesh(g, new THREE.ConeGeometry(0.013, 0.045, 5), '#a98fd0', d.x * 0.08, d.y * 0.062, d.z * 0.07); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); } sph(g, 0.068, '#8f72bd', 0, 0, 0, 1.1, 0.92, 1); sph(g, 0.042, '#f3dcc0', 0.055, -0.008, 0); sph(g, 0.012, '#3b2b28', 0.099, -0.002, 0); for (const s of [-1, 1]) sph(g, 0.007, '#3b2b28', 0.08, 0.018, s * 0.022); },
};
export function makeToy(id) { const g = new THREE.Group(); MAKE[id](g); g.userData.toy = id; return g; }
/** I quattro posti in cima alla cesta: i giochi che si vedono e si prendono da fuori. */
export const TOP4 = [[-0.17, 0.27, 0.07], [0.16, 0.28, 0.08], [-0.05, 0.29, -0.09], [0.18, 0.28, -0.09]];
/** Come sta girato ogni gioco nella cesta. */
export const POSE = { palla: [0, 0, 0], osso: [0.3, 0.4, 0.35], corda: [0.2, -0.5, 0.2], papera: [0, -0.9, 0.1], frisbee: [1, 0, -0.35], orsetto: [-0.15, 0.1, 0.1], riccio: [0, -1.1, 0.2] };
