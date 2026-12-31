// Il piano di sopra (camera e bagno) e i tappeti di tutta la casa.
import { hungTowel, makeSponge } from './linen.js';
import * as THREE from 'three';
import { mat, mesh, group, box, cyl, ball } from './shapes.js';
import { lights, paw, planks, flooring, paintable, SUN, PLACES, RUGS_AT } from './room.js';

const soft = (c, o) => mat(c, { flatShading: false, ...o }), lerp = (a, b, u) => new THREE.Color(a).lerp(new THREE.Color(b), u);
const LOOK = {
  zerbino: { w: 0.66, h: 0.4, n: [8, 5], c: ['#7f9a86', '#c3d2c0', '#9fb0a4'] },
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
function shell({ wall, floor, trim = '#fffaf0', tiles, hall }) {
  const tile = new THREE.MeshStandardMaterial({ color: tiles ? floor[1] : '#fff', flatShading: true, roughness: 0.9 }); let setFloor = () => {};
  const scene = new THREE.Scene(), l = lights(scene), W = hall ? 1.35 : 1.6, B = -2.4, Z1 = 4.4, TOP = 2.75, flat = (...a) => { const m = box(scene, ...a); m.castShadow = false; return m; }; scene.background = new THREE.Color('#9ddcf0');
  if (hall) { /* il pavimento lo mette il corridoio, attorno al buco delle scale */ } else if (tiles) { flat(W * 2, 0.03, Z1 - B, '#d8e4e0', 0, -0.04, 1); const n = 8, s = W * 2 / n, im = [0, 1].map((k) => { const q = new THREE.InstancedMesh(new THREE.BoxGeometry(s * 0.975, 0.03, s * 0.975), (k ? tile : mat(floor[k])), 160); q.receiveShadow = true; q.count = 0; scene.add(q); return q; }), m = new THREE.Matrix4(); for (let i = 0; i < n; i++) for (let j = 0; j < 17; j++) { const q = im[(i + j) % 2]; q.setMatrixAt(q.count++, m.makeTranslation(-W + (i + 0.5) * s, -0.015, B + (j + 0.5) * s)); } } else { flat(W * 2, 0.02, Z1 - B, '#7a5236', 0, -0.05, 1); setFloor = flooring(scene, [[-W, W - 0.01, B, Z1, W * 2 / 12]], floor); }
  const { paint, WM, WL: side } = paintable(wall); flat(0.1, TOP, Z1 - B, side, -W - 0.05, TOP / 2, 1); if (!hall) flat(0.1, TOP, Z1 - B, side, W + 0.05, TOP / 2, 1);
  const ceil = flat(W * 2 + 0.3, 0.1, Z1 - B, new THREE.MeshStandardMaterial({ color: '#fbf6ea', emissive: '#fbf1de' }), 0, TOP + 0.05, 1);
  // Parete di fondo con il vano della porta
  if (!hall) { const dx = -1.14, dw = 0.74, dh = 2.02; flat(dx - dw / 2 + W, TOP, 0.12, WM, (dx - dw / 2 - W) / 2, TOP / 2, B - 0.06); flat(W - dx - dw / 2, TOP, 0.12, WM, (dx + dw / 2 + W) / 2, TOP / 2, B - 0.06); flat(dw, TOP - dh, 0.12, WM, dx, (TOP + dh) / 2, B - 0.06);
  for (const s of [-1, 1]) flat(0.06, dh, 0.16, trim, dx + s * dw / 2, dh / 2, B - 0.02); flat(dw + 0.06, 0.06, 0.16, trim, dx, dh, B - 0.02);
  flat(1.4, 0.02, 1.2, '#c99a6a', dx, -0.02, B - 0.6); flat(1.6, TOP, 0.06, '#f0dcb4', dx, TOP / 2, B - 1.2); const leaf = group(scene, dx - dw / 2 + 0.03, 0, B - 0.1); leaf.rotation.y = 1.25; box(leaf, dw - 0.05, dh - 0.03, 0.045, '#c98a5e', dw / 2, dh / 2, 0); ball(leaf, 0.032, '#f0c04f', dw - 0.12, 0.98, 0.05); flat(W - dx - dw / 2, 0.1, 0.03, trim, (dx + dw / 2 + W) / 2, 0.05, B + 0.015); }
  flat(0.03, 0.1, Z1 - B, trim, -W + 0.015, 0.05, 1); if (!hall) flat(0.03, 0.1, Z1 - B, trim, W - 0.015, 0.05, 1);
  const lamp = new THREE.PointLight('#ffc476', 0, 7, 1.4); scene.add(lamp); scene.userData.lamp = lamp;
  /** Finestra sulla parete di fondo, con il cielo di quest'ora. */
  const sky = new THREE.MeshBasicMaterial({ color: '#9ddcf0' }), orb = new THREE.MeshBasicMaterial({ color: '#fff3b8' });
  const sash = new THREE.MeshStandardMaterial({ color: trim, roughness: 0.9, flatShading: true });
  const pane = (x, y, w, h) => { const q = mesh(scene, new THREE.PlaneGeometry(w, h), sky, x, y, B + 0.008); q.castShadow = q.receiveShadow = false; const o = mesh(scene, new THREE.CircleGeometry(0.075, 18), orb, x + w * 0.24, y + h * 0.22, B + 0.012); o.castShadow = o.receiveShadow = false; for (const s of [-1, 1]) flat(0.05, h + 0.1, 0.05, sash, x + s * w / 2, y, B + 0.02); for (const s of [-1, 0, 1]) flat(w, s ? 0.05 : 0.025, 0.05, sash, x, y + s * h / 2, B + 0.02); flat(0.025, h, 0.04, sash, x, y, B + 0.02); flat(w + 0.16, 0.035, 0.12, sash, x, y - h / 2 - 0.03, B + 0.05); };
  /** `power.on`: null decide l'ora, 1 accesa, 0 spenta. `glow`: i paralumi che si accendono con lei. */
  const power = { on: null, glow: [], k: 1, lit: false };
  const light = (hour, dt = 0) => {
    const day = Math.max(0, Math.min(1, Math.min((hour - 6) / 2, (20.5 - hour) / 2.5))), dusk = Math.max(0, 1 - Math.abs(hour - 19) / 1.6), k = 0.5 + 0.5 * day;
    l.sun.position.copy(SUN); l.hemi.intensity = 1.75 * k; l.sun.intensity = 2.3 * (0.42 + 0.58 * day); l.hemi.color.copy(lerp('#b9b4ea', '#fff6e8', day)); l.sun.color.copy(lerp('#ffc890', '#ffe9c9', day)); ceil.material.emissiveIntensity = 0.42 * day; { const auto = 1 - day, to = power.on === null ? auto : power.on ? Math.max(0.55, auto) : 0; power.lit = power.on === null ? day < 0.6 : !!power.on; power.k += (to - power.k) * (dt ? Math.min(1, dt * 14) : 1); lamp.intensity = power.k * 3.4; if (power.on === 0) { const d = 1 - 0.42 * (1 - day); l.hemi.intensity *= d; l.sun.intensity *= d; } for (const m of power.glow) m.emissiveIntensity = power.lit ? 0.6 : 0.03; }
    sky.color.copy(lerp('#27325f', '#9ddcf0', day)).lerp(new THREE.Color('#f5a37a'), dusk * 0.6); orb.color.set(day > 0.3 ? '#fff3b8' : '#f4f1ff');
  };
  return { sash, trim, scene, power, flat, pane, lamp, light, B, W, paint, WM, side, tile, setFloor };
}

/** Il corridoio: due porte socchiuse e la scala che scende. */
export function makeHall() {
  const { scene, flat, lamp, light, B, W, paint, WM, side: SIDE } = shell({ wall: '#efe4cc', hall: true }), F = ['#c99f78', '#cfa680', '#c4986f', '#cca27a'], T = '#fffaf0', H = 2.75, dw = 0.9, dh = 2.02, X = 0.6, L = [-W, -0.675, -0.95, 0.75];
  flat(W * 2, 0.02, L[2] - B, '#8a5c36', 0, -0.05, (B + L[2]) / 2); flat(W - L[1], 0.02, 5.4, '#8a5c36', (W + L[1]) / 2, -0.05, L[2] + 2.7); flat(L[1] - L[0], 0.02, 3.6, '#8a5c36', (L[0] + L[1]) / 2, -0.05, L[3] + 1.8); flat(W * 2, 0.02, 2.1, '#8a5c36', 0, -0.05, B - 1.05);
  const setFloor = flooring(scene, [[-W, W - 0.01, B, L[2], 0.2249], [L[1], W - 0.01, L[2], 4.4, 0.2249], [L[0], L[1], L[3], 4.4, 0.2249]], F), runner = new THREE.MeshStandardMaterial({ color: '#b8604a', flatShading: true, roughness: 0.9 }), seen = [], peek = (c) => { const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.22, flatShading: true, roughness: 0.9 }); seen.push([m, c]); return m; }; flat(1, 0.02, 2.4, '#8a6a4a', -1, -2.05, -0.1);
  const EW = WM, R = -1.5; for (const [a, b] of [[-W, -X - dw / 2], [-X + dw / 2, W]]) { flat(b - a, H, 0.12, EW, (a + b) / 2, H / 2, B - 0.06); flat(b - a, 0.1, 0.03, T, (a + b) / 2, 0.05, B + 0.015); }
  { const e = SIDE; for (const [a, b] of [[B, R - dw / 2], [R + dw / 2, 4.4]]) { flat(0.12, H, b - a, e, W + 0.06, H / 2, (a + b) / 2); flat(0.03, 0.1, b - a, T, W - 0.015, 0.05, (a + b) / 2); } flat(0.12, H - dh, dw, e, W + 0.06, (H + dh) / 2, R); }
  lamp.position.set(0.2, 2.3, 0.2); scene.background = new THREE.Color('#cdb48c');
  // Una porta socchiusa: `at` è già girato verso il corridoio, `s` dice da che lato sono i cardini
  const door = (at, s) => {
    for (const q of [-1, 1]) flatIn(at, 0.06, dh, 0.16, T, q * dw / 2, dh / 2, -0.02); flatIn(at, dw + 0.06, 0.06, 0.16, T, 0, dh, -0.02);
    const g = group(at, s * (dw / 2 - 0.03), 0, -0.08); box(g, dw - 0.07, dh - 0.04, 0.045, '#c98a5e', -s * (dw - 0.07) / 2, dh / 2, 0); for (const [y, h] of [[0.52, 0.66], [1.42, 0.8]]) flatIn(g, 0.48, h, 0.052, '#b97a50', -s * (dw - 0.07) / 2, y, 0); for (const q of [-1, 1]) ball(g, 0.032, '#f0c04f', -s * (dw - 0.15), 0.98, q * 0.05); g.rotation.y = -s * 1.2; return g;
  };
  // In fondo la camera: il letto sta a destra, lontano dalla porta che si apre
  const Z = B - 0.12, D = 2.4; { const g = peek('#d9dcea'); flat(W * 2, H, 0.06, g, 0, H / 2, Z - D); for (const q of [-1, 1]) flat(0.06, H, D, g, q * (W + 0.03), H / 2, Z - D / 2); flat(dw, H - dh, 0.12, EW, -X, (H + dh) / 2, B - 0.06); planks(scene, -W, W, Z - D, B, 0.2249, F); }
  door(group(scene, -X, 0, B), -1);
  { const b = group(scene, -0.02, 0, Z - 1.72); box(b, 1.1, 0.95, 0.07, '#b98457', 0, 0.475, -0.6); box(b, 1.04, 0.3, 1.15, '#a87348', 0, 0.2, 0); box(b, 1.1, 0.16, 0.85, '#7f97c4', 0, 0.42, 0.17); box(b, 1.08, 0.13, 0.35, '#fffaf0', 0, 0.42, -0.42); for (const q of [-1, 1]) { const p = mesh(b, new THREE.SphereGeometry(0.22, 18, 12), soft('#fffdf6'), q * 0.26, 0.52, -0.42); p.scale.set(1.1, 0.38, 0.7); paw(b, '#a9bbdc', q * 0.25, 0.505, 0.2, 0.8).rotation.x = -Math.PI / 2; } }
  // Sulla parete destra il bagno, con le sue piastrelle
  const side = group(scene, W, 0, R); side.rotation.y = -Math.PI / 2; const leaf = door(side, 1), x0 = W + 0.12, x1 = x0 + 2, z0 = -3.1, z1 = -0.7;
  { const g = peek('#f4ead8'), cxx = (x0 + x1) / 2; flat(x1 - x0, H, 0.06, g, cxx, H / 2, z0); flat(x1 - x0, H, 0.06, g, cxx, H / 2, z1); flat(0.06, H, z1 - z0, g, x1, H / 2, (z0 + z1) / 2); flat(x1 - x0, 1.1, 0.02, '#bfe0da', cxx, 0.55, z0 + 0.045); flat(x1 - x0, 0.04, 0.05, T, cxx, 1.12, z0 + 0.05); flat(0.02, 1.1, z1 - z0, '#bfe0da', x1 - 0.045, 0.55, (z0 + z1) / 2);
    flat(x1 - W, 0.02, z1 - z0, '#d8e4e0', (W + x1) / 2, -0.045, (z0 + z1) / 2); const n = 0.24; for (let i = 0; i < 9; i++) for (let j = 0; j < 10; j++) flat(n * 0.975, 0.03, n * 0.975, (i + j) % 2 ? '#a9cfc9' : '#f7f4ea', W + n / 2 + 0.005 + i * n, -0.016, z0 + n / 2 + j * n); tubAt(scene, x0 + 0.85, z0 + 0.55); }
  const lock = group(side, 0, 1.12, -0.03); box(lock, 0.13, 0.11, 0.05, '#f0c04f', 0, 0, 0); mesh(lock, new THREE.TorusGeometry(0.042, 0.011, 8, 18, Math.PI), '#9aa3a6', 0, 0.055, 0); cyl(lock, 0.013, 0.013, 0.056, 10, '#6b4634', 0, 0, 0).rotation.x = Math.PI / 2;
  // Quadretto e scala che scende verso di te
  flat(0.44, 0.52, 0.025, '#b98457', 0.6, 1.5, B + 0.015); flat(0.36, 0.44, 0.01, T, 0.6, 1.5, B + 0.03); paw(scene, '#d98a70', 0.6, 1.5, B + 0.037, 1.1);
  const cx = (L[0] + L[1]) / 2, w = L[1] - L[0]; for (let i = 0; i < 9; i++) { const z = L[2] + 0.1 + i * 0.2, y = -0.2 * (i + 1); flat(w, 0.2, 0.2, '#fbf3e2', cx, y - 0.1, z); flat(w, 0.03, 0.22, '#c99a66', cx, y, z); flat(w * 0.56, 0.012, 0.2, runner, cx, y + 0.02, z); }
  flat(0.04, 2, L[3] - L[2], '#e3d6ba', L[1] + 0.02, -1.03, (L[2] + L[3]) / 2); flat(w, 2, 0.04, '#e3d6ba', cx, -1.03, L[3] + 0.02); flat(0.04, 2, L[3] - L[2], '#e3d6ba', L[0] - 0.02, -1.03, (L[2] + L[3]) / 2);
  for (const z of [L[2] + 0.2, L[3]]) { box(scene, 0.07, 0.86, 0.07, '#c99a66', L[1], 0.43, z); ball(scene, 0.05, '#c99a66', L[1], 0.9, z, 2); } box(scene, 0.05, 0.045, L[3] - L[2] - 0.2, '#c99a66', L[1], 0.8, (L[2] + L[3] + 0.2) / 2); for (let i = 1; i < 8; i++) cyl(scene, 0.014, 0.014, 0.8, 8, T, L[1], 0.4, L[2] + 0.2 + i * 0.187); box(scene, w, 0.045, 0.05, '#c99a66', cx, 0.8, L[3]); for (let i = 1; i < 4; i++) cyl(scene, 0.014, 0.014, 0.8, 8, T, L[1] - i * 0.157, 0.4, L[3]);
  return { scene, light, rugs: [], look(wall, floor, tint, near = []) { paint(wall); setFloor(floor); runner.color.set(tint || '#b8604a'); seen.forEach(([m, c], i) => { m.color.set(near[i] || c); m.emissive.set(near[i] || c); }); }, /** Bagno ancora chiuso: porta accostata e lucchetto. */ lock(on) { lock.visible = on; leaf.rotation.y = on ? 0 : -1.2; } };
}
const flatIn = (p, w, h, d, c, x, y, z) => { const m = box(p, w, h, d, c, x, y, z); m.castShadow = false; return m; };

/** La vasca, tutta bianca, con i piedini. */
function tubAt(scene, x, z) {
  const t = group(scene, x, 0, z), c = '#fffdf8', shape = [[0.42, 0.1], [0.5, 0.16], [0.545, 0.3], [0.575, 0.5], [0.625, 0.52], [0.625, 0.55], [0.555, 0.55], [0.52, 0.3], [0.46, 0.17], [0.001, 0.15]].map(([a, b]) => new THREE.Vector2(a, b)), tub = mesh(t, new THREE.LatheGeometry(shape, 40), soft(c, { side: THREE.DoubleSide, roughness: 0.35 })); tub.scale.set(1.22, 1, 0.66);
  for (const a of [-1, 1]) for (const b of [-1, 1]) sph(t, c, a * 0.42, 0.06, b * 0.2);
  const water = mesh(t, new THREE.CircleGeometry(0.545, 40), new THREE.MeshStandardMaterial({ color: '#8fd6ea', transparent: true, opacity: 0.72, roughness: 0.15 }), 0, 0.44, 0); water.rotation.x = -Math.PI / 2; water.scale.set(1.2, 0.64, 1); water.castShadow = false; t.userData.water = water; return t;
}
const sph = (p, c, x, y, z) => mesh(p, new THREE.SphereGeometry(0.05, 14, 10), soft(c), x, y, z);

/** Una pantofola, morbida, con la zampa sopra. */
function slipper(parent, s) {
  const g = group(parent), c = '#ef9aa6', sole = mesh(g, new THREE.CapsuleGeometry(0.052, 0.13, 6, 16), soft('#fff3e4')); sole.rotation.x = Math.PI / 2; sole.scale.set(1, 1, 0.26); sole.position.y = 0.014; const top = mesh(g, new THREE.SphereGeometry(0.062, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), soft(c, { side: THREE.DoubleSide })); top.scale.set(0.98, 0.95, 1.28); top.position.set(0, 0.022, 0.05); const fluff = mesh(g, new THREE.TorusGeometry(0.046, 0.015, 8, 20, Math.PI), soft('#fffaf2')); fluff.position.set(0, 0.026, -0.008); fluff.rotation.x = -0.35; for (const e of [-1, 1]) { const o = mesh(g, new THREE.SphereGeometry(0.02, 12, 8), soft(c), e * 0.032, 0.078, 0.055); o.scale.set(1, 1.25, 0.6); const y = mesh(g, new THREE.SphereGeometry(0.0055, 8, 6), '#43302b', e * 0.02, 0.066, 0.109); y.castShadow = false; } const n = mesh(g, new THREE.SphereGeometry(0.008, 10, 8), '#43302b', 0, 0.05, 0.128); n.castShadow = false; g.userData.s = s; return g;
}

export function makeBedroom() {
  const { sash, trim, power, scene, flat, pane, lamp, light, B, W, paint, setFloor } = shell({ wall: '#d9dcea', floor: ['#c99f78', '#cfa680', '#c4986f', '#cca27a'] });
  // Il tuo letto, contro la parete di fondo
  const b = group(scene, 0.72, 0, -1.42), WD = '#b98457'; box(b, 1.28, 0.95, 0.07, WD, 0, 0.475, -0.94); box(b, 1.28, 0.42, 0.06, WD, 0, 0.21, 0.94); box(b, 1.22, 0.16, 1.86, '#a87348', 0, 0.2, 0); box(b, 1.16, 0.16, 1.8, '#fffaf0', 0, 0.35, 0);
  const cloth = new THREE.MeshStandardMaterial({ color: '#7f97c4', flatShading: true, roughness: 0.9 }), quilt = mesh(b, new THREE.BoxGeometry(1.26, 0.14, 1.28, 6, 1, 6), cloth, 0, 0.42, 0.29); { const a = quilt.geometry.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > 0) a.setY(i, 0.07 + Math.sin(a.getX(i) * 9) * Math.cos(a.getZ(i) * 7) * 0.012); quilt.geometry.computeVertexNormals(); }
  box(b, 1.27, 0.15, 0.2, '#f1ead6', 0, 0.425, -0.32); for (const s of [-1, 1]) { const p = mesh(b, new THREE.SphereGeometry(0.27, 20, 14), soft('#fffdf6'), s * 0.3, 0.49, -0.66); p.scale.set(1, 0.38, 0.72); } for (const [x, z] of [[-0.3, 0.1], [0.3, 0.42], [-0.28, 0.72], [0.3, -0.1]]) paw(b, '#a9bbdc', x, 0.505, z, 0.8).rotation.x = -Math.PI / 2;
  // Comodino con la lampada
  const shade = new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffd080', emissiveIntensity: 0.45, roughness: 0.9 }); power.glow.push(shade);
  const c = group(scene, -0.17, 0, B + 0.26); box(c, 0.4, 0.46, 0.36, WD, 0, 0.25, 0); box(c, 0.44, 0.03, 0.4, '#c99a66', 0, 0.49, 0); flat(0.32, 0.16, 0.02, '#c99a66', -0.17, 0.33, B + 0.45); ball(c, 0.016, '#fffaf0', 0, 0.33, 0.205, 1); cyl(c, 0.06, 0.07, 0.02, 14, '#fffaf0', -0.04, 0.515, 0); cyl(c, 0.012, 0.012, 0.16, 8, '#fffaf0', -0.04, 0.6, 0); cyl(c, 0.055, 0.11, 0.13, 16, shade, -0.04, 0.72, 0); lamp.position.set(-0.2, 1.05, B + 0.6); box(c, 0.13, 0.03, 0.17, '#d98a70', 0.12, 0.52, 0.04).rotation.y = 0.3;
  pane(0.72, 1.66, 0.86, 0.8); const cotton = new THREE.MeshStandardMaterial({ color: '#f0c9a8', roughness: 0.95, side: THREE.DoubleSide }), GW = 25, GH = 13;
  // Tende vere: si allargano, si stringono e ondeggiano. `at` è quanto sono chiuse
  const drapes = [-1, 1].map((s) => { const g = new THREE.PlaneGeometry(1, 1.16, GW - 1, GH - 1), q = mesh(scene, g, cotton, 0.72, 2.19, B + 0.1); for (let i = 0; i <= 9; i++) if (i % 3 === 0) mesh(scene, new THREE.TorusGeometry(0.02, 0.004, 6, 14), WD, 0, 2.2, B + 0.1).userData.ring = [s, i / 9]; return { s, q, at: 0.32, to: 0.32, v: 0, lean: 0 }; }), rings = scene.children.filter((o) => o.userData.ring); let breeze = 0;
  function hang(d) { const p = d.q.geometry.attributes.position, w = d.at, out = 0.74; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const u = i / (GW - 1), v = j / (GH - 1), deep = 0.042 * (0.35 / Math.max(0.3, w)) ** 0.5; p.setXYZ(j * GW + i, d.s * (out - u * w) + d.lean * v * v * 0.35, -v * 1.13 + Math.abs(d.lean) * v * 0.03, Math.sin(u * 28) * deep * (0.55 + 0.45 * v) + Math.sin(breeze * 1.1 + u * 3 + v * 2 + d.s) * 0.008 * v); } p.needsUpdate = true; d.q.geometry.computeVertexNormals(); for (const r of rings) if (r.userData.ring[0] === d.s) r.position.x = 0.72 + d.s * (out - r.userData.ring[1] * w); }
  function curtains(dt) { breeze += dt; for (const d of drapes) { d.at += (d.to - d.at) * Math.min(1, dt * 7); d.v = (d.v - d.lean * 46 * dt) * Math.exp(-dt * 2.6); d.lean += d.v * dt; hang(d); } } drapes.forEach(hang); const rod = cyl(scene, 0.014, 0.014, 1.56, 8, WD, 0.72, 2.2, B + 0.1); rod.rotation.z = Math.PI / 2;
  // Armadio e quadretti
  const a = group(scene, W - 0.24, 0, 0.42); box(a, 0.46, 1.95, 0.95, '#efe3cc', 0, 1.0, 0); box(a, 0.01, 1.7, 0.86, '#8a6a4e', -0.228, 1.02, 0); { const rod = cyl(a, 0.01, 0.01, 0.84, 8, WD, -0.26, 1.72, 0); rod.rotation.x = Math.PI / 2; ['#e98f86', '#8fc7b0', '#f4c04f', '#7ba0b5', '#fffaf0'].forEach((c, i) => { const o = box(a, 0.03, 0.42 + (i % 2) * 0.12, 0.13, c, -0.25, 1.47 - (i % 2) * 0.06, (i - 2) * 0.155); o.rotation.y = 0.2; }); box(a, 0.05, 0.12, 0.26, '#d98a70', -0.25, 0.27, -0.2); box(a, 0.05, 0.16, 0.2, '#a9bbdc', -0.25, 0.29, 0.18); }
  const doors = [-1, 1].map((s) => { const h = group(a, -0.29, 1.02, s * 0.435); box(h, 0.03, 1.75, 0.42, '#fffaf0', 0, 0, -s * 0.21); box(h, 0.012, 1.5, 0.28, '#f3ead8', -0.018, 0, -s * 0.21).castShadow = false; ball(h, 0.022, WD, -0.03, -0.02, -s * 0.385, 1); return { h, s }; }); let ajar = 0, want = 0; box(a, 0.5, 0.05, 1.0, '#c99a66', 0, 2.0, 0);
  flat(0.3, 0.36, 0.025, WD, -0.22, 1.62, B + 0.015); flat(0.24, 0.3, 0.01, '#fffaf0', -0.22, 1.62, B + 0.03); paw(scene, '#d98a70', -0.22, 1.62, B + 0.037, 0.75);
  // Quanto affonda la coperta dove la tocchi
  let dent = 0; const shoes = [-1, 1].map((s) => slipper(scene, s));
  return {
    scene, power, shoes, light(hour, dt = 0) { light(hour, dt); curtains(Math.min(dt, 0.04)); ajar += (want - ajar) * Math.min(1, dt * 5); for (const { h, s } of doors) h.rotation.y = s * ajar * 1.9; if (dent > 0.001) { dent *= Math.exp(-dt * 7); quilt.scale.y = 1 - 0.3 * dent * Math.cos((1 - dent) * 9); } },
    /** Apre o chiude l'armadio. */
    wardrobe(on) { want = on ? 1 : 0; }, press() { dent = 1; },
    /** Un colpetto alla tenda dal lato `s`, oppure la si sposta di `dx`. */
    sway(x, k = 1) { const d = drapes[x < 0.72 ? 0 : 1]; d.v += (Math.random() < 0.5 ? -1 : 1) * k; }, slide(i, dx) { const d = drapes[i], was = d.to; d.to = Math.max(0.24, Math.min(0.72, d.to - d.s * dx)); d.v += dx * 9; return Math.abs(d.to - was); },
    rugs: [makeRug(scene, 'scendiletto')], look(wall, floor, tint, _, drape, frame) { sash.color.set(frame || trim); paint(wall); setFloor(floor); cloth.color.set(tint || '#7f97c4'); cotton.color.set(drape || '#f0c9a8'); },
  };
}

/** Lo sgabellino della spugna. */
export const PERCH = [-0.52, 0, -1.62];

export function makeBath(towel = 'azzurro', sponge = 'classica') {
  const { sash, trim, power, scene, flat, pane, lamp, light, B, W, paint, tile } = shell({ wall: '#f4ead8', floor: ['#f7f4ea', '#a9cfc9'], tiles: true });
  const dado = new THREE.MeshStandardMaterial({ color: '#bfe0da', flatShading: true, roughness: 0.9 }); flat(W + 0.75, 1.1, 0.03, dado, (W - 0.75) / 2, 0.55, B + 0.012); for (let i = 1; i < 11; i++) flat(0.008, 1.1, 0.004, '#fffaf0', -0.75 + i * 0.214, 0.55, B + 0.03); for (let i = 1; i < 5; i++) flat(W + 0.75, 0.008, 0.004, '#fffaf0', (W - 0.75) / 2, i * 0.22, B + 0.03); flat(W + 0.75, 0.04, 0.05, '#fffaf0', (W - 0.75) / 2, 1.12, B + 0.02); lamp.position.set(-0.3, 2.2, -0.6);
  // Vasca con i piedini
  const [tx, tz] = PLACES.bagno.tub, t = tubAt(scene, tx, tz);
  cyl(t, 0.018, 0.018, 0.3, 10, '#c9d2d2', 0.64, 0.66, -0.3); const sp = cyl(t, 0.018, 0.018, 0.18, 10, '#c9d2d2', 0.56, 0.8, -0.3); sp.rotation.z = Math.PI / 2; for (const s of [-1, 1]) ball(t, 0.028, s < 0 ? '#e8674f' : '#4a90c4', 0.64, 0.7, -0.3 + s * 0.07, 1);
  const duck = group(t, -0.56, 0.45, 0.05); ball(duck, 0.05, '#f7cf3e', 0, 0.02, 0, 2).scale.set(1.2, 0.85, 0.9); ball(duck, 0.033, '#f7cf3e', 0.035, 0.075, 0, 2); const bk = cyl(duck, 0.002, 0.014, 0.03, 6, '#f08a3c', 0.075, 0.072, 0); bk.rotation.z = -Math.PI / 2; duck.rotation.y = -0.6;
  pane(tx, 1.78, 1.3, 0.92);
  // Lavandino e specchio a sinistra, water a destra
  const s = group(scene, -W + 0.2, 0, 0.4); cyl(s, 0.06, 0.09, 0.72, 12, '#fffdf8', 0, 0.36, 0); const bowl = cyl(s, 0.24, 0.15, 0.16, 20, '#fffdf8', 0.02, 0.8, 0); bowl.scale.z = 1.15; cyl(s, 0.19, 0.19, 0.01, 20, '#a9dcec', 0.02, 0.882, 0); { const st = soft('#dfe6e8', { roughness: 0.25, metalness: 0.35 }); cyl(s, 0.016, 0.02, 0.15, 14, st, -0.15, 0.95, 0); const n = mesh(s, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.15, 1.02, 0], [-0.11, 1.055, 0], [-0.06, 1.05, 0], [-0.04, 1.005, 0]].map((p) => new THREE.Vector3(...p))), 14, 0.012, 10), st); n.castShadow = false; for (const q of [-1, 1]) { cyl(s, 0.018, 0.02, 0.03, 12, st, -0.15, 0.9, q * 0.075); ball(s, 0.013, q < 0 ? '#e8674f' : '#4a90c4', -0.15, 0.922, q * 0.075, 1); } }
  // Un filo d'acqua vero: esce dal rubinetto, fa i cerchi nel lavandino e finisce in due gocce
  const aqua = new THREE.MeshStandardMaterial({ color: '#8fdcf5', emissive: '#4fb4dc', emissiveIntensity: 0.25, transparent: true, opacity: 0.8, roughness: 0.05 }), jet = cyl(s, 0.0075, 0.0055, 1, 12, aqua, -0.04, 0.94, 0), hoop = [0, 1].map(() => { const o = mesh(s, new THREE.TorusGeometry(1, 0.05, 6, 28), aqua.clone(), -0.04, 0.89, 0); o.rotation.x = Math.PI / 2; o.castShadow = o.visible = false; return o; }), beads = [0, 1, 2].map(() => { const o = mesh(s, new THREE.SphereGeometry(0.0085, 12, 10), aqua); o.scale.y = 1.35; o.castShadow = o.visible = false; return o; }); jet.castShadow = jet.visible = false; let tapT = 9;
  function sink(dt) {
    if (tapT > 4) return; tapT += dt; const top = 0.998, low = 0.89, on = tapT < 1.25, a = on ? top : top - Math.max(0, tapT - 1.25) ** 2 * 5, b = Math.max(low, top - tapT * tapT * 5); jet.visible = a > b + 0.004; jet.scale.set(1 + Math.sin(tapT * 31) * 0.08, Math.max(0.001, a - b), 1); jet.position.y = (a + b) / 2;
    hoop.forEach((o, i) => { const u = (tapT * 1.5 + i * 0.5) % 1, k = tapT > 0.15 && tapT < 2.9 ? 1 : 0; o.visible = !!k; o.scale.set(0.015 + u * 0.085, 0.015 + u * 0.085, 0.03); o.material.opacity = 0.55 * (1 - u); });
    beads.forEach((o, i) => { const t = tapT - 1.45 - i * 0.42; o.visible = t > 0 && t < 0.38; if (!o.visible) return; const g = Math.max(0, t - 0.22); o.position.set(-0.04, top - g * g * 5, 0); o.scale.setScalar(Math.min(1, t * 5)); o.scale.y *= g ? 1.4 : 1; if (o.position.y < low) o.visible = false; });
  } const mi = cyl(scene, 0.3, 0.3, 0.03, 28, '#c99a66', -W + 0.02, 1.55, 0.4); mi.rotation.z = Math.PI / 2; const gl = cyl(scene, 0.255, 0.255, 0.034, 28, mat('#d6eef2', { roughness: 0.1 }), -W + 0.022, 1.55, 0.4); gl.rotation.z = Math.PI / 2;
  const w = group(scene, W - 0.3, 0, 0.6); cyl(w, 0.12, 0.15, 0.36, 16, '#fffdf8', 0, 0.18, 0); const seat = cyl(w, 0.21, 0.17, 0.09, 24, '#fffdf8', -0.05, 0.4, 0); seat.scale.x = 1.2; { const o = cyl(w, 0.135, 0.12, 0.004, 24, '#8fd6ea', -0.05, 0.447, 0); o.scale.x = 1.2; o.castShadow = false; const r = mesh(w, new THREE.TorusGeometry(0.165, 0.03, 10, 32), soft('#fff6ea'), -0.05, 0.45, 0); r.rotation.x = Math.PI / 2; r.scale.set(1.2, 1, 0.45); }
  const hinge = group(w, 0.15, 0.468, 0), lid = cyl(hinge, 0.2, 0.2, 0.025, 24, '#e98f86', -0.2, 0, 0); lid.scale.x = 1.2; paw(hinge, '#fffaf0', -0.2, 0.014, 0, 0.9).rotation.set(-Math.PI / 2, 0, Math.PI / 2); let lift = 0, lifted = 0, liftV = 0; box(w, 0.17, 0.46, 0.42, '#fffdf8', 0.21, 0.62, 0); box(w, 0.2, 0.36, 0.2, '#fffdf8', 0.18, 0.22, 0); ball(w, 0.025, '#c9d2d2', 0.2, 0.83, 0, 1);

  // L'asciugamano che hai scelto, appeso alla barra
  const rail = group(scene, -0.52, 1.52, B + 0.09), bar = cyl(rail, 0.011, 0.011, 0.44, 10, '#c9d2d2', 0, 0.03, 0.012); bar.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const q = cyl(rail, 0.01, 0.01, 0.09, 8, '#c9d2d2', s * 0.21, 0.03, -0.035); q.rotation.x = Math.PI / 2; } let hung = null, duckV = 0; const swing = { a: 0, v: 0 };
  const setTowel = (k) => { if (hung) hung.removeFromParent(); rail.add(hung = hungTowel(k)); }; setTowel(towel);

  // La spugna che hai scelto, sullo sgabellino vicino alla vasca
  const perch = group(scene, ...PERCH); cyl(perch, 0.135, 0.135, 0.03, 26, '#c99a66', 0, 0.36, 0); for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5, k = cyl(perch, 0.014, 0.018, 0.36, 8, '#b9824c', Math.cos(a) * 0.085, 0.18, Math.sin(a) * 0.085); k.rotation.set(Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14); }
  { const b = group(perch, 0.075, 0.375, -0.05); cyl(b, 0.026, 0.028, 0.085, 16, soft('#8fc7b0'), 0, 0.043, 0); cyl(b, 0.008, 0.008, 0.03, 8, '#fffaf0', 0, 0.1, 0); box(b, 0.034, 0.01, 0.014, '#fffaf0', -0.008, 0.118, 0); }
  const rest = group(perch, -0.035, 0.395, 0.03); let idleSponge = null; const setSponge = (k) => { if (idleSponge) { idleSponge.removeFromParent(); idleSponge.traverse((o) => o.geometry && o.geometry.dispose()); } rest.add(idleSponge = makeSponge(k).root); idleSponge.rotation.set(-Math.PI / 2 + 0.25, 0, 0.5); }; setSponge(sponge);

  // Lo scarico: l'acqua gira, scende, poi il rubinetto riempie di nuovo
  const pool = t.userData.water, spout = cyl(t, 0.013, 0.011, 1, 12, aqua, 0.47, 0.6, -0.3), eddy = mesh(t, new THREE.TorusGeometry(0.07, 0.008, 6, 30, 5), aqua, 0, 0.3, 0); eddy.rotation.x = Math.PI / 2; spout.castShadow = eddy.castShadow = spout.visible = eddy.visible = false; let drainT = -1, level = 1;
  function basin(dt) {
    if (drainT >= 0) { drainT += dt; const T = drainT; if (T < 2.1) level = 1 - (T / 2.1) ** 1.25; else if (T < 5.2) { pool.material.color.copy(fresh); level = Math.min(1, (T - 2.1) / 2.9); } else { level = 1; drainT = -1; } }
    const y = 0.165 + 0.275 * level, k = 0.8 + 0.2 * level; pool.visible = level > 0.015; pool.position.y = y; pool.scale.set(1.2 * k, 0.64 * k, 1); duck.position.y = y + 0.01; duck.position.x = -0.56 + (1 - level) * 0.13; duck.rotation.z = (1 - level) * 0.35; const down = drainT >= 0 && drainT < 2.1; eddy.visible = down; if (down) { eddy.position.y = y + 0.004; eddy.rotation.z -= dt * 13; eddy.scale.setScalar(0.6 + drainT * 0.5); duck.rotation.y -= dt * 4; }
    spout.visible = drainT > 2.1 && drainT < 5; if (spout.visible) { spout.scale.y = 0.79 - y; spout.position.y = (0.79 + y) / 2; }
  }

  // Schiuma del bagnetto
  const foam = group(scene), ballGeo = new THREE.IcosahedronGeometry(1, 1), white = new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: false, roughness: 0.6, emissive: '#cfe6ee', emissiveIntensity: 0.25 }), brown = new THREE.MeshStandardMaterial({ color: '#f1e4cf', roughness: 0.6, emissive: '#e8d6b8', emissiveIntensity: 0.22 }), fresh = new THREE.Color('#8fd6ea'), murky = new THREE.Color('#a68a66');
  return {
    scene, power, light(hour, dt = 0) { light(hour, dt); basin(dt); sink(dt); liftV = (liftV + (lifted * 1.72 - lift) * dt * 60) * Math.exp(-dt * 7); lift = Math.max(0, lift + liftV * Math.min(dt, 0.04)); hinge.rotation.z = -lift; if (hung) { swing.v = (swing.v - swing.a * 50 * dt) * Math.exp(-dt * 2.4); swing.a += swing.v * dt; hung.rotation.x = Math.max(0, Math.abs(swing.a)) * 0.6; hung.rotation.z = swing.a * 0.35; } if (duckV) { duckV = Math.max(0, duckV - dt * 1.6); duck.position.y += Math.sin(duckV * 14) * 0.022 * duckV; } },
    rugs: [makeRug(scene, 'tappetino')], setSponge,
    /** Alza o abbassa la tavoletta. */
    lid() { lifted = 1 - lifted; return !!lifted; }, trickle() { if (tapT < 1.2) return false; tapT = 0; return true; }, flap() { swing.v += 2.2; }, bob() { duckV = 1; },
    /** Scarica l'acqua sporca e riempie con quella pulita. */
    flush() { if (drainT < 0) drainT = 0; }, get draining() { return drainT >= 0; },
    /** Spugna o asciugamano spariscono dal loro posto mentre li usi. */
    using(what) { if (idleSponge) idleSponge.visible = what !== 'sponge'; if (hung) hung.visible = what !== 'towel'; }, look(wall, floor, tint, _, drape, frame) { sash.color.set(frame || trim); paint(wall); tile.color.set(tint || '#a9cfc9'); dado.color.set(tint || '#bfe0da'); }, foam, setTowel,
    /** Aggiunge schiuma in un punto, se non ce n'è già. */
    lather(p, size, dirty) { if (foam.children.some((o) => o.position.distanceTo(p) < size * 0.9)) return false; const o = new THREE.Mesh(ballGeo, dirty ? brown : white); o.position.copy(p); o.scale.setScalar(size * (0.75 + Math.random() * 0.5)); foam.add(o); return true; },
    /** Sciacqua vicino al raggio; dice quante bolle restano. */
    rinse(ray, r) { for (const o of [...foam.children]) if (ray.distanceToPoint(o.position) < r) { o.scale.multiplyScalar(0.72); if (o.scale.x < 0.012) foam.remove(o); } return foam.children.length; },
    /** Quanto è torbida l'acqua, da 0 a 1. */
    cloud(v) { t.userData.water.material.color.copy(fresh).lerp(murky, v); },
    dry() { foam.clear(); },
  };
}
