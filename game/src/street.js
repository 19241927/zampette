// La strada della passeggiata: pezzi da sei metri che si ricostruiscono sempre più avanti.
import * as THREE from 'three';
import { box, cyl, ball, mesh, group, mat } from './shapes.js';
import { lights } from './room.js';

const LEN = 6, COUNT = 5, rnd = (a, b) => a + Math.random() * (b - a), any = (l) => l[Math.random() * l.length | 0];
const col = (a, b, u) => new THREE.Color(a).lerp(new THREE.Color(b), u);
const poolMat = new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0, depthWrite: false });

/** Cose da annusare: come sono fatte e se ci si può fare la pipì. */
const PROPS = {
  lampione: { x: 0.92, pee: 1, make(g) { cyl(g, 0.09, 0.11, 0.16, 8, '#3f5a57', 0, 0.08, 0); cyl(g, 0.04, 0.05, 3.2, 8, '#4d6c68', 0, 1.6, 0); const p = mesh(g, new THREE.CircleGeometry(1.25, 28), poolMat, -0.45, 0.012, 0); p.rotation.x = -Math.PI / 2; p.castShadow = p.receiveShadow = false; } },
  idrante: { x: 0.88, pee: 1, make(g) { cyl(g, 0.12, 0.13, 0.05, 10, '#b8432f', 0, 0.025, 0); cyl(g, 0.085, 0.1, 0.36, 10, '#e2503c', 0, 0.22, 0); cyl(g, 0.115, 0.115, 0.035, 10, '#b8432f', 0, 0.41, 0); ball(g, 0.09, '#e2503c', 0, 0.43, 0); const a = cyl(g, 0.045, 0.045, 0.3, 8, '#f4c04f', 0, 0.29, 0); a.rotation.z = Math.PI / 2; } },
  albero: { x: 0.86, pee: 1, make(g) { const s = box(g, 0.62, 0.02, 0.62, '#7d5638', 0, 0.006, 0); s.castShadow = false; cyl(g, 0.09, 0.14, 2.6, 7, '#8a5c36', 0, 1.3, 0); for (const [x, y, z, r] of [[0, 3.2, 0, 0.85], [0.4, 2.9, 0.4, 0.6], [-0.4, 3, -0.4, 0.6]]) ball(g, r, '#5c9f5e', x, y, z); for (let i = 0; i < 4; i++) ball(g, 0.05, '#79b562', rnd(-0.25, 0.25), 0.03, rnd(-0.25, 0.25), 0); } },
  cestino: { x: 0.9, pee: 1, make(g) { cyl(g, 0.16, 0.13, 0.5, 10, '#4a7fa0', 0, 0.27, 0); cyl(g, 0.175, 0.175, 0.04, 10, '#355f7a', 0, 0.53, 0); const p = ball(g, 0.06, '#fffaf0', -0.2, 0.045, 0.2, 0); p.rotation.set(1, 2, 0); } },
  cespuglio: { x: -0.82, pee: 1, make(g) { for (const [x, y, z, r] of [[0, 0.2, 0, 0.26], [0.03, 0.15, 0.24, 0.2], [-0.05, 0.16, -0.25, 0.22]]) ball(g, r, '#6aa75c', x, y, z); for (let i = 0; i < 6; i++) ball(g, 0.03, '#ef8fa8', 0.1 + rnd(0, 0.1), rnd(0.18, 0.36), rnd(-0.3, 0.3), 0); } },
  foglie: { x: -0.72, make(g) { for (let i = 0; i < 26; i++) { const r = Math.sqrt(Math.random()) * 0.32, a = Math.random() * 6.3, b = box(g, 0.1, 0.012, 0.07, any(['#e89a4a', '#d9683f', '#f0bf55', '#b97a3d']), Math.cos(a) * r, 0.015 + (0.32 - r) * 0.5 * Math.random(), Math.sin(a) * r); b.rotation.set(rnd(-0.5, 0.5), a, rnd(-0.5, 0.5)); } } },
  scatola: { x: -0.78, make(g) { g.rotation.y = rnd(-0.4, 0.4); box(g, 0.4, 0.3, 0.34, '#c99a62', 0, 0.15, 0); box(g, 0.07, 0.302, 0.342, '#e6c792', 0, 0.151, 0); const f = box(g, 0.2, 0.012, 0.34, '#b9854f', 0.28, 0.33, 0); f.rotation.z = 0.5; } },
  vaso: { x: -0.84, make(g) { cyl(g, 0.17, 0.12, 0.26, 9, '#cf7550', 0, 0.13, 0); for (let i = 0; i < 7; i++) { const a = i * 0.9; ball(g, 0.055, i % 2 ? '#f4c04f' : '#fffaf0', Math.cos(a) * 0.1, 0.34 + (i % 3) * 0.05, Math.sin(a) * 0.1, 0); } ball(g, 0.14, '#5c9f5e', 0, 0.29, 0); } },
  posta: { x: -0.86, pee: 1, make(g) { cyl(g, 0.04, 0.05, 0.6, 7, '#7b6a5e', 0, 0.3, 0); box(g, 0.24, 0.24, 0.34, '#e2503c', 0, 0.7, 0); box(g, 0.012, 0.03, 0.2, '#43302b', 0.122, 0.74, 0); } },
  pozzanghera: { x: 0.45, make(g) { for (const [x, z, r] of [[0, 0, 0.24], [0.16, 0.14, 0.15], [-0.12, -0.16, 0.13]]) { const m = mesh(g, new THREE.CircleGeometry(r, 20), mat('#8fc3d8', { roughness: 0.15 }), x, 0.008 + r * 0.004, z); m.rotation.x = -Math.PI / 2; m.castShadow = false; } } },
};
const SIDE = {
  case(g) { const c = any(['#fffaf0', '#cfe0d2', '#f0d9a8']); for (let z = 0.15; z < LEN; z += 0.3) { box(g, 0.035, 0.72, 0.17, c, -1.12, 0.38, -z); } for (const y of [0.25, 0.55]) box(g, 0.03, 0.05, LEN, c, -1.15, y, -LEN / 2); grass(g); for (let i = 0; i < 4; i++) ball(g, 0.05, any(['#ef8fa8', '#f4c04f', '#fffaf0']), rnd(-1.9, -1.35), 0.08, -rnd(0, LEN), 0); },
  siepe(g) { for (let z = 0.3; z < LEN; z += 0.6) { const b = box(g, 0.42, rnd(0.62, 0.74), 0.64, z % 1.2 < 0.6 ? '#5c9558' : '#68a35f', -1.33, 0.34, -z); b.rotation.y = rnd(-0.05, 0.05); } grass(g); },
  muretto(g) { const c = any(['#c98a6a', '#d8b48c', '#b9a08c']); box(g, 0.24, 0.55, LEN, c, -1.24, 0.27, -LEN / 2); box(g, 0.32, 0.06, LEN, '#efe3cc', -1.24, 0.58, -LEN / 2); for (let i = 0; i < 9; i++) box(g, 0.01, 0.07, 0.24, '#b9755a', -1.118, 0.1 + (i % 3) * 0.15, -rnd(0.2, LEN - 0.2)); grass(g); },
  parco(g) { grass(g, -1.06); for (let i = 0; i < 7; i++) { const x = rnd(-2.4, -1.35), z = -rnd(0.2, LEN); if (i < 2) { cyl(g, 0.1, 0.14, 1.6, 7, '#8a5c36', x - 0.3, 0.8, z); ball(g, 0.75, '#5c9f5e', x - 0.3, 2.1, z); } else ball(g, 0.045, any(['#fffaf0', '#f4c04f', '#ef8fa8']), x, 0.07, z, 0); } },
};
function grass(g, x = -1.02) { const m = box(g, 3, 0.06, LEN, '#86c06b', x - 1.5, 0, -LEN / 2); m.castShadow = false; for (let i = 0; i < 9; i++) { const t = mesh(g, new THREE.ConeGeometry(0.03, 0.1, 4), '#6fae58', x - rnd(0.08, 1.2), 0.07, -rnd(0, LEN)); t.castShadow = false; } }
function car(g, z) {
  const c = group(g, 2.35, 0, z), k = any(['#e8674f', '#4a90c4', '#f4c04f', '#6d9f8f', '#fffaf0']); box(c, 1.35, 0.42, 2.9, k, 0, 0.45, 0); box(c, 1.15, 0.4, 1.5, k, 0, 0.84, 0.1); box(c, 1.17, 0.27, 1.3, '#37505c', 0, 0.86, 0.1); box(c, 1.0, 0.27, 1.52, '#37505c', 0, 0.86, 0.1);
  for (const x of [-0.62, 0.62]) for (const q of [-0.9, 0.9]) { const w = cyl(c, 0.26, 0.26, 0.18, 12, '#37322f', x, 0.26, q); w.rotation.z = Math.PI / 2; const h = cyl(c, 0.12, 0.12, 0.19, 10, '#d8d2c8', x, 0.26, q); h.rotation.z = Math.PI / 2; } for (const x of [-0.45, 0.45]) box(c, 0.2, 0.1, 0.03, '#b8432f', x, 0.52, 1.45);
}

const painted = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92 });
/** Fonde tutti i pezzi opachi in due forme sole (con e senza ombra), così il telefono fatica meno. */
function melt(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), sets = { true: [], false: [] }, m4 = new THREE.Matrix4();
  g.traverse((o) => { if (o.isMesh && o.material !== poolMat && o.material.roughness > 0.5) sets[o.castShadow].push(o); });
  for (const k in sets) {
    const pos = [], nor = [], colr = []; for (const o of sets[k]) { const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld)); const c = o.material.color, n = q.attributes.position.count; for (let i = 0; i < n * 3; i++) { pos.push(q.attributes.position.array[i]); nor.push(q.attributes.normal.array[i]); } for (let i = 0; i < n; i++) colr.push(c.r, c.g, c.b); q.dispose(); o.geometry.dispose(); o.removeFromParent(); }
    const b = new THREE.BufferGeometry(); for (const [n, a] of [['position', pos], ['normal', nor], ['color', colr]]) b.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); const m = mesh(g, b, painted); m.castShadow = k === 'true';
  }
}

export function makeStreet() {
  const scene = new THREE.Scene(), l = lights(scene), chunks = []; let next = 0, theme = 'case', left = 2, last = ''; scene.background = new THREE.Color(); scene.fog = new THREE.Fog('#fff', 7, 15);
  Object.assign(l.sun.shadow.camera, { left: -3.6, right: 3.6, top: 6, bottom: -5, far: 17 }); l.sun.shadow.camera.updateProjectionMatrix();
  function build() {
    const n = next++, g = group(scene, 0, 0, 6 - n * LEN), spots = []; if (--left < 0) { theme = any(Object.keys(SIDE).filter((k) => k !== theme)); left = 1 + (Math.random() * 3 | 0); }
    const flat = (...a) => { const m = box(g, ...a); m.castShadow = false; return m; };
    flat(2.24, 0.1, LEN, '#dcd2c2', 0.09, -0.05, -LEN / 2); for (let z = 0; z < LEN; z += 0.75) flat(2.24, 0.004, 0.022, '#bfb3a2', 0.09, 0.001, -z); for (let i = 0; i < 5; i++) flat(0.72, 0.003, 0.7, i % 2 ? '#d3c7b5' : '#e4dbcc', -0.67 + 0.755 * (Math.random() * 3 | 0), 0.0006, -0.375 - 0.75 * (Math.random() * 8 | 0)); flat(0.02, 0.004, LEN, '#bfb3a2', -0.29, 0.001, -LEN / 2); flat(0.02, 0.004, LEN, '#bfb3a2', 0.465, 0.001, -LEN / 2);
    for (let z = 0; z < LEN; z += 1) flat(0.17, 0.13, 0.97, '#efe8da', 1.29, -0.045, -z - 0.5); flat(4.4, 0.04, LEN, '#6d6a72', 3.57, -0.13, -LEN / 2); for (let z = 0.6; z < LEN; z += 1.5) flat(0.1, 0.01, 0.8, '#f3ead6', 3.5, -0.108, -z);
    if (n % 5 === 3) for (let i = 0; i < 6; i++) flat(1.9, 0.01, 0.34, '#f3ead6', 2.35, -0.106, -1.2 - i * 0.62); else if (Math.random() < 0.45) car(g, -rnd(1.6, 4.4));
    SIDE[theme](g);
    if (n > 1) for (const z of [rnd(0.7, 2), rnd(3.6, 5.1)]) {
      let k; do k = any(Object.keys(PROPS)); while (k === last || (theme === 'siepe' && k === 'cespuglio')); last = k; const p = PROPS[k], o = group(g, p.x, 0, -z); p.make(o); spots.push({ kind: k, x: p.x, z: g.position.z - z, pee: !!p.pee });
    }
    melt(g); chunks.push({ g, spots, end: g.position.z - LEN });
  }
  const clear = (c) => { scene.remove(c.g); c.g.traverse((o) => o.geometry && o.geometry.dispose()); };
  for (let i = 0; i < COUNT; i++) build();
  return {
    scene, get spots() { return chunks.flatMap((c) => c.spots); },
    update(z, hour, disco = 0) {
      while (chunks[0].end > z + 3.5) { clear(chunks.shift()); build(); }
      l.sun.target.position.set(0, 0, z - 2); l.sun.position.set(-2.6, 7, z + 1.6);
      const day = Math.max(0, Math.min(1, Math.min((hour - 6) / 2, (20.5 - hour) / 2.5))), dusk = Math.max(0, 1 - Math.abs(hour - 19) / 1.6), sky = col('#4a5590', '#cfe9ee', day).lerp(new THREE.Color('#f5b58f'), dusk * 0.6).lerp(new THREE.Color('#5b4a86'), disco * 0.75);
      scene.background.copy(sky); scene.fog.color.copy(sky); l.hemi.intensity = (1.25 + 0.65 * day) * (1 - disco * 0.45); l.sun.intensity = (0.75 + 1.5 * day) * (1 - disco * 0.55); l.hemi.color.copy(col('#aeb0ee', '#fff6e8', day)); l.sun.color.copy(col('#a9b4ff', '#ffe9c9', day)); poolMat.opacity = 0.42 * (1 - day);
    },
  };
}
