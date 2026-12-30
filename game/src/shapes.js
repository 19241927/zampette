// Forme low poly di base.
import * as THREE from 'three';

const mats = {};
export const mat = (color, extra) => (mats[color + JSON.stringify(extra || 0)] ??=
  new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9, ...extra }));
const painted = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 });

export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, typeof material === 'string' ? mat(material) : material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
export const group = (parent, x = 0, y = 0, z = 0) => {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g;
};
export const box = (p, w, h, d, c, x, y, z) => mesh(p, new THREE.BoxGeometry(w, h, d), c, x, y, z);
export const cyl = (p, r1, r2, h, n, c, x, y, z) => mesh(p, new THREE.CylinderGeometry(r1, r2, h, n), c, x, y, z);
export const ball = (p, r, c, x, y, z, detail = 1) => mesh(p, new THREE.IcosahedronGeometry(r, detail), c, x, y, z);

/**
 * Pelle tesa su una fila di anelli lungo z: [z, raggioX, raggioY, y].
 * `paint(x, y, z)` sceglie il colore di ogni triangolo.
 */
export function loft(rings, n, paint) {
  const pts = rings.map(([z, rx, ry, y = 0], i) => Array.from({ length: n }, (_, k) => {
    const a = (k + (i % 2) / 2) / n * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * rx, y + Math.sin(a) * ry, z);
  }));
  const pos = [], col = [], c = new THREE.Color();
  const tri = (a, b, d) => {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z);
    c.set(typeof paint === 'string' ? paint : paint((a.x + b.x + d.x) / 3, (a.y + b.y + d.y) / 3, (a.z + b.z + d.z) / 3));
    for (let i = 0; i < 3; i++) col.push(c.r, c.g, c.b);
  };
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) {
    const k2 = (k + 1) % n, A = pts[i], B = pts[i + 1];
    if (i % 2) { tri(A[k], A[k2], B[k2]); tri(A[k], B[k2], B[k]); }
    else { tri(A[k], A[k2], B[k]); tri(A[k2], B[k2], B[k]); }
  }
  for (const [ring, z, y, flip] of [[pts[0], rings[0][0], rings[0][3] || 0, 1], [pts[pts.length - 1], rings[rings.length - 1][0], rings[rings.length - 1][3] || 0, 0]]) {
    const mid = new THREE.Vector3(0, y, z);
    for (let k = 0; k < n; k++) flip ? tri(ring[(k + 1) % n], ring[k], mid) : tri(ring[k], ring[(k + 1) % n], mid);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
export const skin = (parent, rings, n, paint, x, y, z) => mesh(parent, loft(rings, n, paint), painted, x, y, z);

const velvet = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
/** Come `skin`, ma liscia e con le estremità arrotondate: per il pelo dei cani. */
export function fur(parent, rings, n, paint, x, y, z) {
  const cap = ([rz, rx, ry, ry0 = 0], s) => { const r = Math.min(rx, ry); return [[rz + s * r * 0.55, 0.001, 0.001, ry0], [rz + s * r * 0.42, rx * 0.6, ry * 0.6, ry0]]; };
  const first = rings[0], last = rings[rings.length - 1];
  const R = [...cap(first, -1), ...rings.map(([a, b, c, d = 0]) => [a, b, c, d]), ...cap(last, 1).reverse()];
  const fine = [], SUB = 4, seg = n * 2 + 2;
  for (let i = 0; i < R.length - 1; i++) for (let u = 0; u < SUB; u++) {
    const p = [R[Math.max(0, i - 1)], R[i], R[i + 1], R[Math.min(R.length - 1, i + 2)]], t = u / SUB;
    fine.push([0, 1, 2, 3].map((k) => {
      const [a, b, c, d] = p.map((q) => q[k]);
      return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    }));
  }
  fine.push(R[R.length - 1]);
  const pos = [], col = [], idx = [], c = new THREE.Color();
  fine.forEach(([fz, rx, ry, fy], i) => {
    for (let k = 0; k < seg; k++) {
      const a = k / seg * Math.PI * 2 + Math.PI / 2, px = Math.cos(a) * Math.max(0.001, rx), py = fy + Math.sin(a) * Math.max(0.001, ry);
      pos.push(px, py, fz); c.set(typeof paint === 'string' ? paint : paint(px, py, fz)); col.push(c.r, c.g, c.b);
      if (i) { const A = (i - 1) * seg + k, B = (i - 1) * seg + (k + 1) % seg, C = A + seg, D = B + seg; idx.push(A, B, C, B, D, C); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const nm = g.attributes.normal; for (let k = 0; k < seg; k++) { nm.setXYZ(k, 0, 0, -1); nm.setXYZ(nm.count - 1 - k, 0, 0, 1); }
  return mesh(parent, g, velvet, x, y, z);
}
/** Pallina liscia. */
export const pearl = (p, r, color, x, y, z) => mesh(p, new THREE.SphereGeometry(r, 16, 12), typeof color === 'string' ? mat(color, { flatShading: false }) : color, x, y, z);
