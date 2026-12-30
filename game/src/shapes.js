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

export const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rgb = {};
const bytes = (c) => (rgb[c] ??= [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));

/**
 * Pelle liscia tesa su anelli [z, raggioX, raggioY, y], con le estremità arrotondate.
 * `paint` è un colore, oppure una funzione (x, y, z) che restituisce [coloreA, coloreB, quantoB]:
 * in quel caso il disegno del pelo finisce in una texture, così le macchie hanno bordi netti.
 */
export function pelt(rings, n, paint) {
  const cap = ([rz, rx, ry, ry0 = 0], s) => { const r = Math.min(rx, ry); return [[rz + s * r * 0.6, 0.001, 0.001, ry0], [rz + s * r * 0.5, rx * 0.52, ry * 0.52, ry0], [rz + s * r * 0.28, rx * 0.84, ry * 0.84, ry0]]; };
  const R = [...cap(rings[0], -1), ...rings.map(([a, b, c, d = 0]) => [a, b, c, d]), ...cap(rings[rings.length - 1], 1).reverse()];
  const SUB = 4, seg = n * 3, last = (R.length - 1) * SUB, tau = Math.PI * 2;
  const ring = (s) => {
    const i = Math.min(R.length - 2, Math.floor(s / SUB)), t = s / SUB - i, p = [R[Math.max(0, i - 1)], R[i], R[i + 1], R[Math.min(R.length - 1, i + 2)]];
    return [0, 1, 2, 3].map((k) => { const [a, b, c, d] = p.map((q) => q[k]); return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); });
  };
  const at = ([z, rx, ry, y], u) => { const a = u * tau - Math.PI / 2; return [Math.cos(a) * Math.max(0.0005, rx), y + Math.sin(a) * Math.max(0.0005, ry), z]; };
  const pos = [], uv = [], idx = [], W = seg + 1;
  for (let i = 0; i <= last; i++) { const r = ring(i); for (let k = 0; k <= seg; k++) {
    pos.push(...at(r, k / seg)); uv.push(k / seg, i / last);
    if (i && k < seg) { const A = (i - 1) * W + k, C = A + W; idx.push(A, A + 1, C, A + 1, C + 1, C); }
  } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const nm = g.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i <= last; i++) { // la cucitura sotto la pancia non si deve vedere
    const a = i * W, b = a + seg; v.fromBufferAttribute(nm, a).add(w.fromBufferAttribute(nm, b)).normalize(); nm.setXYZ(a, v.x, v.y, v.z); nm.setXYZ(b, v.x, v.y, v.z);
  }
  for (let k = 0; k <= seg; k++) { nm.setXYZ(k, 0, 0, -1); nm.setXYZ(last * W + k, 0, 0, 1); }
  if (typeof paint === 'string') return [g, mat(paint, { flatShading: false, roughness: 0.85 })];
  const S = 160, px = new Uint8Array(S * S * 4);
  for (let j = 0; j < S; j++) { const r = ring((j + 0.5) / S * last); for (let i = 0; i < S; i++) {
    const [a, b, t] = paint(...at(r, (i + 0.5) / S)), A = bytes(a), B = bytes(b), o = (j * S + i) * 4;
    for (let c = 0; c < 3; c++) px[o + c] = A[c] + (B[c] - A[c]) * t; px[o + 3] = 255;
  } }
  const tex = new THREE.DataTexture(px, S, S); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }); m.userData.own = true;
  return [g, m];
}
export const fur = (parent, rings, n, paint, x, y, z) => mesh(parent, ...pelt(rings, n, paint), x, y, z);

/**
 * Pelle che si piega su più ossa, senza giunture: zampe e coda.
 * `rest` è la posizione a riposo di ogni osso, `weigh(x, y, z)` dice [osso, osso, quanto del secondo].
 */
export function bendy(parent, [g, m], bones, rest, weigh) {
  const p = g.attributes.position, si = [], sw = [];
  for (let i = 0; i < p.count; i++) { const [a, b, t] = weigh(p.getX(i), p.getY(i), p.getZ(i)); si.push(a, b, 0, 0); sw.push(1 - t, t, 0, 0); }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  const o = new THREE.SkinnedMesh(g, m);
  o.bind(new THREE.Skeleton(bones, rest.map(([x, y, z]) => new THREE.Matrix4().makeTranslation(-x, -y, -z))), new THREE.Matrix4());
  o.castShadow = o.receiveShadow = true; o.frustumCulled = false; parent.add(o);
  return o;
}
/** Pallina liscia. */
export const pearl = (p, r, color, x, y, z) => mesh(p, new THREE.SphereGeometry(r, 16, 12), typeof color === 'string' ? mat(color, { flatShading: false }) : color, x, y, z);
