// Collari e accessori. `level`: livello a cui si sbloccano.
import * as THREE from 'three';
import { mesh, group, pearl, mat } from './shapes.js';

export const COLLARS = { rosso: '#e2503c', giallo: '#f2b632', verde: '#4f9a6b', azzurro: '#4a90c4', viola: '#8b67b0', rosa: '#ef8fa8' };
export const NECK = { bandana: { name: 'Bandana', level: 1 }, papillon: { name: 'Papillon', level: 2 } };
export const HEAD = { fiocco: { name: 'Fiocco', level: 1 }, fiore: { name: 'Fiore', level: 2 }, cappellino: { name: 'Cappellino', level: 3 }, occhiali: { name: 'Occhiali', level: 4 }, corona: { name: 'Corona', level: 6 } };

const soft = (c, extra) => mat(c, { flatShading: false, ...extra });

function bow(parent, s, color) {
  for (const k of [-1, 1]) { const w = mesh(parent, new THREE.SphereGeometry(s, 14, 10), soft(color), k * s * 0.95, 0, 0); w.scale.set(1, 0.72, 0.42); w.rotation.z = k * 0.25; }
  pearl(parent, s * 0.42, color, 0, 0, s * 0.2);
}

export function dress(dog, { collar = 'rosso', neck, head }) {
  const { R, H, nl } = dog, color = COLLARS[collar] || COLLARS.rosso, [, ny, nz] = dog.neckRest;
  const g = group(dog.neck), out = [g];
  // Il collare segue la forma vera del collo: da ogni lato si cerca la superficie
  const axis = new THREE.Vector3(0, Math.sin(1), Math.cos(1)), side = new THREE.Vector3(1, 0, 0), front = new THREE.Vector3(0, -Math.cos(1), Math.sin(1));
  const surface = (a, along, gap) => {
    const c = axis.clone().multiplyScalar(along), dir = side.clone().multiplyScalar(Math.sin(a)).addScaledVector(front, Math.cos(a));
    let r = R * 0.2; for (let i = 0; i < 40; i++) { const p = c.clone().addScaledVector(dir, r), d = dog.shape(p.x, p.y + ny, p.z + nz); if (d > -0.0005) break; r += Math.max(0.0008, -d * 0.7); }
    return c.addScaledVector(dir, r + gap);
  };
  const at = nl * 0.42, ring = (gap) => new THREE.CatmullRomCurve3(Array.from({ length: 28 }, (_, i) => surface(i / 28 * Math.PI * 2, at, gap)), true);
  const band = H * 0.05;
  mesh(g, new THREE.TubeGeometry(ring(band * 0.25), 56, band, 8, true), soft(color, { roughness: 0.6 }));
  const tag = surface(0, at, band * 0.9);
  if (neck !== 'papillon') pearl(g, H * 0.085, '#ffd057', tag.x, tag.y - H * 0.07, tag.z + H * 0.03);

  if (neck === 'bandana') { // stoffa appoggiata al petto, sotto il collare
    const N = 16, M = 8, pos = [], idx = [];
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
      const v = j / M, a = (i / N * 2 - 1) * 1.45 * (1 - v * 0.97), p = surface(a, at - v * nl * 0.62, 0);
      p.addScaledVector(side.clone().multiplyScalar(Math.sin(a)).addScaledVector(front, Math.cos(a)), H * (0.03 + 0.05 * Math.sin(v * Math.PI * 0.8))); pos.push(p.x, p.y, p.z);
      if (i < N && j < M) { const q = j * (N + 1) + i; idx.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    mesh(g, geo, soft(color, { side: THREE.DoubleSide }));
  } else if (neck === 'papillon') { const b = group(g, tag.x, tag.y, tag.z + H * 0.07); b.rotation.x = 0.1; bow(b, H * 0.23, color); }

  if (head) {
    const h = group(dog.head); out.push(h);
    if (head === 'fiocco') { const b = group(h, H * 0.42, H * 0.92, H * 0.12); b.rotation.set(-0.35, 0.2, -0.45); bow(b, H * 0.2, '#ef8fa8'); }
    else if (head === 'fiore') { const b = group(h, H * 0.52, H * 0.84, H * 0.24); b.rotation.set(-0.5, 0.5, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; pearl(b, H * 0.1, '#fffaf0', Math.cos(a) * H * 0.13, Math.sin(a) * H * 0.13, 0).scale.z = 0.5; } pearl(b, H * 0.085, '#f2b632', 0, 0, H * 0.04); }
    else if (head === 'cappellino') { const b = group(h, 0, H * 1.0, 0); b.rotation.x = -0.12; mesh(b, new THREE.ConeGeometry(H * 0.36, H * 0.85, 28), soft('#4a90c4'), 0, H * 0.36, 0); for (const [y, r] of [[0.1, 0.32], [0.42, 0.185]]) mesh(b, new THREE.TorusGeometry(H * r, H * 0.028, 8, 28), soft('#f2b632'), 0, H * y, 0).rotation.x = Math.PI / 2; pearl(b, H * 0.12, '#ef8fa8', 0, H * 0.8, 0); }
    else if (head === 'occhiali') {
      const frame = soft('#3b2f2b', { roughness: 0.4 }), wire = (...p) => mesh(h, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(([x, y, z]) => new THREE.Vector3(x * H, y * H, z * H))), 16, H * 0.028, 8), frame);
      for (const s of [-1, 1]) {
        const e = group(h, s * H * 0.44, H * 0.15, H * 0.93); e.rotation.set(-0.12, s * 0.34, 0); mesh(e, new THREE.TorusGeometry(H * 0.26, H * 0.032, 10, 30), frame);
        wire([s * 0.68, 0.2, 0.84], [s * 0.93, 0.24, 0.55], [s * 1.06, 0.24, 0.1], [s * 1.03, 0.16, -0.12]);
      }
      wire([-0.2, 0.2, 1.0], [0, 0.26, 1.03], [0.2, 0.2, 1.0]);
    }
    else if (head === 'corona') { const b = group(h, 0, H * 0.98, 0); b.rotation.x = -0.12; const gold = soft('#f4c232', { roughness: 0.35, metalness: 0.25, side: THREE.DoubleSide }); mesh(b, new THREE.CylinderGeometry(H * 0.42, H * 0.38, H * 0.2, 28, 1, true), gold, 0, H * 0.04, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, x = Math.sin(a) * H * 0.41, z = Math.cos(a) * H * 0.41; mesh(b, new THREE.ConeGeometry(H * 0.12, H * 0.24, 12), gold, x, H * 0.22, z); pearl(b, H * 0.045, '#e2503c', x, H * 0.36, z); } }
  }
  return out;
}
