// Le cose che il cane trova annusando in passeggiata. `rare`: più è alto, più si trova.
import * as THREE from 'three';
import { box, cyl, ball, mesh, group, mat } from './shapes.js';
import { FINDS } from './treasures.js';

const smooth = (c, x) => mat(c, { flatShading: false, ...x });
const BUILD = {
  bastone(g) { const a = cyl(g, 0.018, 0.022, 0.34, 7, '#8a5c36', 0, 0, 0); a.rotation.z = Math.PI / 2; const b = cyl(g, 0.01, 0.014, 0.1, 6, '#8a5c36', 0.06, 0.045, 0); b.rotation.z = -0.6; },
  pigna(g) { for (let i = 0; i < 5; i++) cyl(g, 0.012 + 0.01 * i, 0.028 + 0.011 * Math.sin(i * 0.75) * 2, 0.03, 8, i % 2 ? '#7c4f30' : '#93633d', 0, 0.06 - i * 0.026, 0); },
  piuma(g) { const m = ball(g, 0.1, '#6fa8c9', 0, 0.02, 0); m.scale.set(0.35, 1.1, 0.08); const s = cyl(g, 0.005, 0.005, 0.26, 5, '#fffaf0', 0, -0.03, 0.006); g.rotation.z = -0.7; return s; },
  calzino(g) { box(g, 0.075, 0.15, 0.05, '#e8674f', 0, 0.045, 0); box(g, 0.14, 0.07, 0.05, '#e8674f', 0.032, -0.055, 0); box(g, 0.079, 0.028, 0.054, '#fffaf0', 0, 0.075, 0); box(g, 0.079, 0.028, 0.054, '#f4c04f', 0, 0.02, 0); box(g, 0.035, 0.074, 0.054, '#f4c04f', 0.09, -0.055, 0); },
  tennis(g) { mesh(g, new THREE.SphereGeometry(0.075, 20, 14), smooth('#d5e04f')); for (const s of [-1, 1]) { const t = mesh(g, new THREE.TorusGeometry(0.058, 0.005, 6, 28), '#fffaf0', s * 0.047, 0, 0); t.rotation.y = Math.PI / 2; } },
  ciambella(g) { const t = mesh(g, new THREE.TorusGeometry(0.065, 0.034, 10, 22, 4.9), smooth('#d9a066')); const u = mesh(g, new THREE.TorusGeometry(0.065, 0.031, 10, 22, 4.9), smooth('#ef8fa8'), 0, 0, 0.012); t.rotation.z = u.rotation.z = 0.9; for (let i = 0; i < 8; i++) box(g, 0.014, 0.005, 0.006, ['#fffaf0', '#f4c04f', '#4a90c4'][i % 3], Math.cos(1.1 + i * 0.56) * 0.065, Math.sin(1.1 + i * 0.56) * 0.065, 0.044).rotation.z = i; },
  chiave(g) { const m = smooth('#d9a531', { metalness: 0.3, roughness: 0.4 }); mesh(g, new THREE.TorusGeometry(0.042, 0.013, 8, 20), m, 0, 0.075, 0); cyl(g, 0.012, 0.012, 0.16, 8, m, 0, -0.045, 0); box(g, 0.045, 0.018, 0.016, m, 0.025, -0.115, 0); box(g, 0.035, 0.018, 0.016, m, 0.02, -0.08, 0); },
  soldo(g) { const c = cyl(g, 0.08, 0.08, 0.018, 24, smooth('#f4c04f', { metalness: 0.3, roughness: 0.4 }), 0, 0, 0); c.rotation.x = Math.PI / 2; const d = cyl(g, 0.058, 0.058, 0.022, 24, smooth('#e0a42e', { metalness: 0.3, roughness: 0.4 }), 0, 0, 0); d.rotation.x = Math.PI / 2; ball(g, 0.02, '#f7d98a', 0, -0.012, 0.012); for (const x of [-0.026, 0, 0.026]) ball(g, 0.011, '#f7d98a', x, 0.018 - Math.abs(x) * 0.3, 0.012); },
  quadrifoglio(g) { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78, h = group(g, Math.cos(a) * 0.012, 0.03 + Math.sin(a) * 0.012, 0); h.rotation.z = a - Math.PI / 2; for (const s of [-1, 1]) { const b = ball(h, 0.034, '#5c9f5e', s * 0.018, 0.04, 0); b.scale.z = 0.3; } } const s = cyl(g, 0.005, 0.006, 0.13, 5, '#4c8450', 0.012, -0.055, 0); s.rotation.z = 0.2; },
  dentiera(g) { for (const s of [1, -1]) { const h = group(g, 0, s * 0.03, 0); h.rotation.x = -s * 0.22; const p = mesh(h, new THREE.TorusGeometry(0.062, 0.02, 8, 16, Math.PI), smooth('#ef8fa8')); p.rotation.x = Math.PI / 2; for (let i = 0; i < 7; i++) { const a = 0.25 + i * 0.44; box(h, 0.021, 0.028, 0.014, '#fffaf0', Math.cos(a) * 0.066, -s * 0.021, Math.sin(a) * 0.066).rotation.y = Math.PI / 2 - a; } } },
  gnomo(g) { mesh(g, new THREE.ConeGeometry(0.085, 0.19, 12), '#e2503c', 0, 0.05, 0); const r = mesh(g, new THREE.TorusGeometry(0.083, 0.018, 7, 16), '#fffaf0', 0, -0.045, 0); r.rotation.x = Math.PI / 2; ball(g, 0.024, '#fffaf0', 0, 0.15, 0); },
  antenna(g) { const m = smooth('#8fd3b6', { emissive: '#3f8577', emissiveIntensity: 0.5 }); cyl(g, 0.045, 0.06, 0.03, 12, '#8b67b0', 0, -0.1, 0); for (const s of [-1, 1]) { const t = cyl(g, 0.008, 0.008, 0.17, 6, '#8b67b0', s * 0.035, -0.01, 0); t.rotation.z = -s * 0.35; mesh(g, new THREE.SphereGeometry(0.028, 14, 10), m, s * 0.065, 0.075, 0); } },
};
export function makeFind(id) { const g = new THREE.Group(), i = group(g); BUILD[id](i); return g; }
export { FINDS };
