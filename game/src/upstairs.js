// Il piano di sopra (camera e bagno) e i tappeti di tutta la casa.
import * as THREE from 'three';
import { mat, mesh, group, box, cyl, ball } from './shapes.js';
import { lights, paw, planks, SUN, PLACES, RUGS_AT } from './room.js';

const soft = (c, o) => mat(c, { flatShading: false, ...o }), lerp = (a, b, u) => new THREE.Color(a).lerp(new THREE.Color(b), u);
const LOOK = {
  tappeto: { w: 1.1, h: 0.74, n: [11, 7], c: ['#b8604a', '#f3dcb0', '#d98a70'] }, zerbino: { w: 0.66, h: 0.4, n: [8, 5], c: ['#7f9a86', '#c3d2c0', '#9fb0a4'] },
  scendiletto: { w: 1.0, h: 0.66, n: [10, 7], c: ['#5f7fa8', '#f1ead6', '#8aa6c8'] }, tappetino: { w: 0.8, h: 0.5, n: [9, 6], c: ['#e08c9c', '#fff3ee', '#f0b3bd'] },
};

/** Un tappeto fatto di quadretti: se il cane lo morde ne spariscono un po'. */
export function makeRug(scene, id) {
  const { w, h, n: [nx, nz], c } = LOOK[id], [x, z] = RUGS_AT[id], g = group(scene, x, 0, z), N = nx * nz, sx = w / nx, sz = h / nz;
  const cells = new THREE.InstancedMesh(new THREE.BoxGeometry(sx * 0.985, 0.02, sz * 0.985), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), N); cells.receiveShadow = true; cells.frustumCulled = false; g.add(cells);
  const at = (i) => [i % nx, Math.floor(i / nx)], rnd = (i) => { const q = Math.sin(i * 127.1 + nx) * 43758.5453; return q - Math.floor(q); };
  for (let i = 0; i < N; i++) { const [a, b] = at(i), edge = !a || !b || a === nx - 1 || b === nz - 1; cells.setColorAt(i, new THREE.Color(edge ? c[0] : (a + b) % 2 ? c[1] : c[2])); }
  // Prima sparisce l'angolo davanti a sinistra, poi buchi un po' dappertutto
  const order = [...Array(N).keys()].sort((i, j) => { const d = (k) => { const [a, b] = at(k); return Math.hypot(a, (nz - 1 - b) * 1.15) + rnd(k) * 1.3; }; return d(i) - d(j); }), few = Math.round(N * 0.17), wild = [...order.slice(0, few), ...order.slice(few).sort((i, j) => rnd(i + 5) - rnd(j + 5))].slice(0, Math.round(N * 0.6));
  const tufts = group(g); for (let i = 0; i < 9; i++) { const t = ball(tufts, 0.022 + rnd(i) * 0.016, c[i % 3], (rnd(i + 20) - 0.7) * w * 1.05, 0.02, (rnd(i + 40) - 0.2) * h * 1.05, 0); t.castShadow = false; t.scale.y = 0.6; }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
  return {
    id, w, h, at: [x, z], level: 0,
    /** `level`: 0 intero, 1 morsicato, 2 distrutto; `sewn` da 0 a 1 mentre lo ricuci. */
    set(level, sewn = 0) {
      this.level = level; const gone = level === 2 ? wild : level ? order.slice(0, Math.ceil(few * (1 - sewn))) : [], out = new Set(gone);
      for (let i = 0; i < N; i++) { const [a, b] = at(i), k = level === 2 ? 1 : 0; p.set((a + 0.5) * sx - w / 2 + (rnd(i) - 0.5) * 0.05 * k, 0.01 + rnd(i + 9) * 0.004 * k, (b + 0.5) * sz - h / 2 + (rnd(i + 3) - 0.5) * 0.05 * k); q.setFromAxisAngle(up, (rnd(i + 7) - 0.5) * 0.9 * k); cells.setMatrixAt(i, m.compose(p, q, s.setScalar(out.has(i) ? 0 : 1))); }
      cells.instanceMatrix.needsUpdate = true; tufts.children.forEach((t, i) => { t.visible = level === 2 || (level === 1 && i < 5 * (1 - sewn)); });
    },
    /** Il punto del pavimento è sul tappeto? */
    under(v) { return Math.abs(v.x - x) < w / 2 + 0.06 && Math.abs(v.z - z) < h / 2 + 0.06; },
  };
}

/** Scatola della stanza, porta aperta sul pianerottolo e luce secondo l'ora. */
function shell({ wall, floor, trim = '#fffaf0', tiles }) {
  const scene = new THREE.Scene(), l = lights(scene), W = 1.6, B = -2.4, Z1 = 4.4, TOP = 2.75, flat = (...a) => { const m = box(scene, ...a); m.castShadow = false; return m; }; scene.background = new THREE.Color('#9ddcf0');
  if (tiles) { flat(W * 2, 0.03, Z1 - B, '#d8e4e0', 0, -0.04, 1); const n = 8, s = W * 2 / n, im = [0, 1].map((k) => { const q = new THREE.InstancedMesh(new THREE.BoxGeometry(s * 0.975, 0.03, s * 0.975), mat(floor[k]), 160); q.receiveShadow = true; q.count = 0; scene.add(q); return q; }), m = new THREE.Matrix4(); for (let i = 0; i < n; i++) for (let j = 0; j < 17; j++) { const q = im[(i + j) % 2]; q.setMatrixAt(q.count++, m.makeTranslation(-W + (i + 0.5) * s, -0.015, B + (j + 0.5) * s)); } } else { flat(W * 2, 0.02, Z1 - B, '#7a5236', 0, -0.05, 1); planks(scene, -W, W - 0.01, B, Z1, W * 2 / 12, floor); }
  const side = mat(wall, { emissive: wall, emissiveIntensity: 0.12 }); flat(0.1, TOP, Z1 - B, side, -W - 0.05, TOP / 2, 1); flat(0.1, TOP, Z1 - B, side, W + 0.05, TOP / 2, 1);
  const ceil = flat(W * 2 + 0.3, 0.1, Z1 - B, new THREE.MeshStandardMaterial({ color: '#fbf6ea', emissive: '#fbf1de' }), 0, TOP + 0.05, 1);
  // Parete di fondo con il vano della porta
  const dx = -1.14, dw = 0.74, dh = 2.02; flat(dx - dw / 2 + W, TOP, 0.12, wall, (dx - dw / 2 - W) / 2, TOP / 2, B - 0.06); flat(W - dx - dw / 2, TOP, 0.12, wall, (dx + dw / 2 + W) / 2, TOP / 2, B - 0.06); flat(dw, TOP - dh, 0.12, wall, dx, (TOP + dh) / 2, B - 0.06);
  for (const s of [-1, 1]) flat(0.06, dh, 0.16, trim, dx + s * dw / 2, dh / 2, B - 0.02); flat(dw + 0.06, 0.06, 0.16, trim, dx, dh, B - 0.02);
  flat(1.4, 0.02, 1.2, '#c99a6a', dx, -0.02, B - 0.6); flat(1.6, TOP, 0.06, '#f0dcb4', dx, TOP / 2, B - 1.2); const leaf = group(scene, dx - dw / 2 + 0.03, 0, B - 0.1); leaf.rotation.y = 1.25; box(leaf, dw - 0.05, dh - 0.03, 0.045, '#c98a5e', dw / 2, dh / 2, 0); ball(leaf, 0.032, '#f0c04f', dw - 0.12, 0.98, 0.05);
  flat(0.03, 0.1, Z1 - B, trim, -W + 0.015, 0.05, 1); flat(0.03, 0.1, Z1 - B, trim, W - 0.015, 0.05, 1); flat(W - dx - dw / 2, 0.1, 0.03, trim, (dx + dw / 2 + W) / 2, 0.05, B + 0.015);
  const lamp = new THREE.PointLight('#ffc476', 0, 7, 1.4); scene.add(lamp);
  /** Finestra sulla parete di fondo, con il cielo di quest'ora. */
  const sky = new THREE.MeshBasicMaterial({ color: '#9ddcf0' }), orb = new THREE.MeshBasicMaterial({ color: '#fff3b8' });
  const pane = (x, y, w, h) => { const q = mesh(scene, new THREE.PlaneGeometry(w, h), sky, x, y, B + 0.008); q.castShadow = q.receiveShadow = false; const o = mesh(scene, new THREE.CircleGeometry(0.075, 18), orb, x + w * 0.24, y + h * 0.22, B + 0.012); o.castShadow = o.receiveShadow = false; for (const s of [-1, 1]) flat(0.05, h + 0.1, 0.05, trim, x + s * w / 2, y, B + 0.02); for (const s of [-1, 0, 1]) flat(w, s ? 0.05 : 0.025, 0.05, trim, x, y + s * h / 2, B + 0.02); flat(0.025, h, 0.04, trim, x, y, B + 0.02); flat(w + 0.16, 0.035, 0.12, trim, x, y - h / 2 - 0.03, B + 0.05); };
  const light = (hour) => {
    const day = Math.max(0, Math.min(1, Math.min((hour - 6) / 2, (20.5 - hour) / 2.5))), dusk = Math.max(0, 1 - Math.abs(hour - 19) / 1.6), k = 0.5 + 0.5 * day;
    l.sun.position.copy(SUN); l.hemi.intensity = 1.75 * k; l.sun.intensity = 2.3 * (0.42 + 0.58 * day); l.hemi.color.copy(lerp('#b9b4ea', '#fff6e8', day)); l.sun.color.copy(lerp('#ffc890', '#ffe9c9', day)); ceil.material.emissiveIntensity = 0.42 * day; lamp.intensity = (1 - day) * 3.4;
    sky.color.copy(lerp('#27325f', '#9ddcf0', day)).lerp(new THREE.Color('#f5a37a'), dusk * 0.6); orb.color.set(day > 0.3 ? '#fff3b8' : '#f4f1ff');
  };
  return { scene, flat, pane, lamp, light, B, W };
}

export function makeBedroom() {
  const { scene, flat, pane, lamp, light, B, W } = shell({ wall: '#d9dcea', floor: ['#c99f78', '#cfa680', '#c4986f', '#cca27a'] });
  // Il tuo letto, contro la parete di fondo
  const b = group(scene, 0.72, 0, -1.42), WD = '#b98457'; box(b, 1.28, 0.95, 0.07, WD, 0, 0.475, -0.94); box(b, 1.28, 0.42, 0.06, WD, 0, 0.21, 0.94); box(b, 1.22, 0.16, 1.86, '#a87348', 0, 0.2, 0); box(b, 1.16, 0.16, 1.8, '#fffaf0', 0, 0.35, 0);
  const quilt = mesh(b, new THREE.BoxGeometry(1.26, 0.14, 1.28, 6, 1, 6), '#7f97c4', 0, 0.42, 0.29); { const a = quilt.geometry.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > 0) a.setY(i, 0.07 + Math.sin(a.getX(i) * 9) * Math.cos(a.getZ(i) * 7) * 0.012); quilt.geometry.computeVertexNormals(); }
  box(b, 1.27, 0.15, 0.2, '#f1ead6', 0, 0.425, -0.32); for (const s of [-1, 1]) { const p = mesh(b, new THREE.SphereGeometry(0.27, 20, 14), soft('#fffdf6'), s * 0.3, 0.49, -0.66); p.scale.set(1, 0.38, 0.72); } for (const [x, z] of [[-0.3, 0.1], [0.3, 0.42], [-0.28, 0.72], [0.3, -0.1]]) paw(b, '#a9bbdc', x, 0.505, z, 0.8).rotation.x = -Math.PI / 2;
  // Comodino con la lampada
  const c = group(scene, -0.17, 0, B + 0.26); box(c, 0.4, 0.46, 0.36, WD, 0, 0.25, 0); box(c, 0.44, 0.03, 0.4, '#c99a66', 0, 0.49, 0); flat(0.32, 0.16, 0.02, '#c99a66', -0.17, 0.33, B + 0.45); ball(c, 0.016, '#fffaf0', 0, 0.33, 0.205, 1); cyl(c, 0.06, 0.07, 0.02, 14, '#fffaf0', -0.04, 0.515, 0); cyl(c, 0.012, 0.012, 0.16, 8, '#fffaf0', -0.04, 0.6, 0); cyl(c, 0.055, 0.11, 0.13, 16, mat('#ffe0a0', { emissive: '#ffd080', emissiveIntensity: 0.45 }), -0.04, 0.72, 0); lamp.position.set(-0.2, 1.05, B + 0.6); box(c, 0.13, 0.03, 0.17, '#d98a70', 0.12, 0.52, 0.04).rotation.y = 0.3;
  pane(0.72, 1.66, 0.86, 0.8); for (const s of [-1, 1]) { const q = mesh(scene, new THREE.BoxGeometry(0.24, 1.12, 0.05, 5, 1, 1), '#f0c9a8', 0.72 + s * 0.56, 1.62, B + 0.09); const a = q.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) + Math.sin(a.getX(i) * 52) * 0.02); q.geometry.computeVertexNormals(); } const rod = cyl(scene, 0.014, 0.014, 1.56, 8, WD, 0.72, 2.2, B + 0.1); rod.rotation.z = Math.PI / 2;
  // Armadio e quadretti
  const a = group(scene, W - 0.24, 0, 0.42); box(a, 0.46, 1.95, 0.95, '#efe3cc', 0, 1.0, 0); for (const s of [-1, 1]) { box(a, 0.02, 1.75, 0.42, '#fffaf0', -0.235, 1.02, s * 0.225); ball(a, 0.022, WD, -0.26, 1, s * 0.05, 1); } box(a, 0.5, 0.05, 1.0, '#c99a66', 0, 2.0, 0);
  flat(0.3, 0.36, 0.025, WD, -0.22, 1.62, B + 0.015); flat(0.24, 0.3, 0.01, '#fffaf0', -0.22, 1.62, B + 0.03); paw(scene, '#d98a70', -0.22, 1.62, B + 0.037, 0.75);
  return { scene, light, rugs: [makeRug(scene, 'scendiletto')] };
}

export function makeBath() {
  const { scene, flat, pane, lamp, light, B, W } = shell({ wall: '#f4ead8', floor: ['#f7f4ea', '#a9cfc9'], tiles: true });
  flat(W + 0.75, 1.1, 0.03, '#bfe0da', (W - 0.75) / 2, 0.55, B + 0.012); for (let i = 1; i < 11; i++) flat(0.008, 1.1, 0.004, '#fffaf0', -0.75 + i * 0.214, 0.55, B + 0.03); for (let i = 1; i < 5; i++) flat(W + 0.75, 0.008, 0.004, '#fffaf0', (W - 0.75) / 2, i * 0.22, B + 0.03); flat(W + 0.75, 0.04, 0.05, '#fffaf0', (W - 0.75) / 2, 1.12, B + 0.02); lamp.position.set(-0.3, 2.2, -0.6);
  // Vasca con i piedini
  const [tx, tz] = PLACES.bagno.tub, t = group(scene, tx, 0, tz), shape = [[0.42, 0.1], [0.5, 0.16], [0.545, 0.3], [0.575, 0.5], [0.625, 0.52], [0.625, 0.55], [0.555, 0.55], [0.52, 0.3], [0.46, 0.17], [0.001, 0.15]].map(([a, b]) => new THREE.Vector2(a, b)), tub = mesh(t, new THREE.LatheGeometry(shape, 40), soft('#fffdf8', { side: THREE.DoubleSide, roughness: 0.35 })); tub.scale.set(1.22, 1, 0.66);
  const skirt = mesh(t, new THREE.CylinderGeometry(0.57, 0.5, 0.26, 40, 1, true), soft('#e98f86', { side: THREE.DoubleSide }), 0, 0.32, 0); skirt.scale.set(1.235, 1, 0.675); for (const a of [-1, 1]) for (const b of [-1, 1]) ball(t, 0.05, '#f0c04f', a * 0.42, 0.06, b * 0.2, 1);
  const water = mesh(t, new THREE.CircleGeometry(0.545, 40), new THREE.MeshStandardMaterial({ color: '#8fd6ea', transparent: true, opacity: 0.72, roughness: 0.15 }), 0, 0.44, 0); water.rotation.x = -Math.PI / 2; water.scale.set(1.2, 0.64, 1); water.castShadow = false;
  cyl(t, 0.018, 0.018, 0.3, 10, '#c9d2d2', 0.64, 0.66, -0.3); const sp = cyl(t, 0.018, 0.018, 0.18, 10, '#c9d2d2', 0.56, 0.8, -0.3); sp.rotation.z = Math.PI / 2; for (const s of [-1, 1]) ball(t, 0.028, s < 0 ? '#e8674f' : '#4a90c4', 0.64, 0.7, -0.3 + s * 0.07, 1);
  const duck = group(t, -0.56, 0.45, 0.05); ball(duck, 0.05, '#f7cf3e', 0, 0.02, 0, 2).scale.set(1.2, 0.85, 0.9); ball(duck, 0.033, '#f7cf3e', 0.035, 0.075, 0, 2); const bk = cyl(duck, 0.002, 0.014, 0.03, 6, '#f08a3c', 0.075, 0.072, 0); bk.rotation.z = -Math.PI / 2; duck.rotation.y = -0.6;
  pane(tx, 1.72, 0.7, 0.56);
  // Lavandino e specchio a sinistra, water a destra
  const s = group(scene, -W + 0.2, 0, 0.4); cyl(s, 0.06, 0.09, 0.72, 12, '#fffdf8', 0, 0.36, 0); const bowl = cyl(s, 0.24, 0.15, 0.16, 20, '#fffdf8', 0.02, 0.8, 0); bowl.scale.z = 1.15; cyl(s, 0.19, 0.19, 0.01, 20, '#a9dcec', 0.02, 0.882, 0); cyl(s, 0.014, 0.014, 0.14, 8, '#c9d2d2', -0.15, 0.93, 0); const mi = cyl(scene, 0.3, 0.3, 0.03, 28, '#c99a66', -W + 0.02, 1.55, 0.4); mi.rotation.z = Math.PI / 2; const gl = cyl(scene, 0.255, 0.255, 0.034, 28, mat('#d6eef2', { roughness: 0.1 }), -W + 0.022, 1.55, 0.4); gl.rotation.z = Math.PI / 2;
  const w = group(scene, W - 0.3, 0, -0.42); cyl(w, 0.12, 0.15, 0.36, 16, '#fffdf8', 0, 0.18, 0); const seat = cyl(w, 0.21, 0.17, 0.09, 24, '#fffdf8', -0.05, 0.4, 0); seat.scale.x = 1.2; const lid = cyl(w, 0.2, 0.2, 0.025, 24, '#e98f86', -0.05, 0.457, 0); lid.scale.x = 1.2; box(w, 0.17, 0.4, 0.42, '#fffdf8', 0.2, 0.62, 0); ball(w, 0.025, '#c9d2d2', 0.2, 0.83, 0, 1);
  // Asciugamani e boccette
  flat(0.6, 0.03, 0.16, '#c99a66', -0.32, 1.42, B + 0.09); for (const [x, c, h] of [[-0.52, '#7ba0b5', 0.16], [-0.42, '#ecbd5a', 0.12], [-0.33, '#e98f86', 0.18]]) { cyl(scene, 0.032, 0.036, h, 10, c, x, 1.435 + h / 2, B + 0.09); cyl(scene, 0.014, 0.014, 0.03, 8, '#fffaf0', x, 1.45 + h, B + 0.09); } for (const [i, c] of ['#f3c3c4', '#fffaf0', '#a9cfc9'].entries()) box(scene, 0.2, 0.05, 0.13, c, -0.15, 1.46 + i * 0.052, B + 0.09);

  // Schiuma del bagnetto
  const foam = group(scene), ballGeo = new THREE.IcosahedronGeometry(1, 1), white = new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: false, roughness: 0.6, emissive: '#cfe6ee', emissiveIntensity: 0.25 });
  return {
    scene, light, rugs: [makeRug(scene, 'tappetino')], foam, water,
    /** Aggiunge schiuma in un punto, se non ce n'è già. */
    lather(p, size) { if (foam.children.some((o) => o.position.distanceTo(p) < size * 0.9)) return false; const o = new THREE.Mesh(ballGeo, white); o.position.copy(p); o.scale.setScalar(size * (0.75 + Math.random() * 0.5)); foam.add(o); return true; },
    /** Sciacqua vicino al raggio; dice quante bolle restano. */
    rinse(ray, r) { for (const o of [...foam.children]) if (ray.distanceToPoint(o.position) < r) { o.scale.multiplyScalar(0.72); if (o.scale.x < 0.012) foam.remove(o); } return foam.children.length; },
    dry() { foam.clear(); },
  };
}
