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
