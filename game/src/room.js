// La cameretta e il canile.
import * as THREE from 'three';
import { box, cyl, ball, mesh, group, mat, skin } from './shapes.js';

// Dove può camminare il cane, e dove sono le sue cose.
export const AREA = { x0: -0.95, x1: 1.05, z0: -1.15, z1: 1.2 };
export const RUG = { x: 0.05, z: 0.1, r: 1.22, y: 0.032 };
export const SPOTS = { bowl: [-1.05, 0.55], bed: [1.42, -0.55], slipper: [-0.7, -0.95], door: [0.72, -2.6], garden: [0.95, -4.3], front: [0, 0.75] };

const glow = (c, i = 1) => mat(c, { emissive: c, emissiveIntensity: i });

function lights(scene) {
  const hemi = new THREE.HemisphereLight('#fff6e8', '#b07a56', 1.7);
  const sun = new THREE.DirectionalLight('#ffe9c9', 2.4);
  sun.position.set(-1.7, 3.9, 4.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 4.4, bottom: -3.2, near: 0.5, far: 13 });
  sun.shadow.radius = 4; sun.shadow.normalBias = 0.02;
  scene.add(hemi, sun, sun.target);
  return { hemi, sun };
}

function planks(p, x0, x1, z0, z1, w, colors) {
  let i = 0;
  for (let x = x0; x < x1; x += w) {
    let z = z0 - ((i * 7) % 5) * 0.28, j = 0;
    while (z < z1) {
      const l = 1.5, m = box(p, w - 0.012, 0.04, l - 0.012, colors[(i * 3 + j * 2) % colors.length], x + w / 2, -0.02, z + l / 2);
      m.castShadow = false; z += l; j++;
    }
    i++;
  }
}

const PAW = [[0, -0.05, 0.1, 0.085], [-0.12, 0.06, 0.042, 0.055], [-0.045, 0.12, 0.042, 0.058], [0.045, 0.12, 0.042, 0.058], [0.12, 0.06, 0.042, 0.055]];
function paw(p, color, x, y, z, s = 1) {
  const g = group(p, x, y, z); g.scale.setScalar(s);
  for (const [a, b, rx, ry] of PAW) { const m = mesh(g, new THREE.CircleGeometry(1, 9), color, a, b, 0); m.scale.set(rx, ry, 1); m.castShadow = false; }
  return g;
}

export function makeRoom() {
  const scene = new THREE.Scene(), l = lights(scene), W = '#6fae9f', B = -2.6;
  scene.background = new THREE.Color('#9ddcf0');
  box(scene, 6, 0.02, 6.2, '#8a5c36', 0, -0.05, 0.5).castShadow = false;
  planks(scene, -2.8, 2.8, B, 3.6, 0.28, ['#c98f58', '#d29a63', '#bf844e', '#cc935d']);
  const flat = (...a) => { const m = box(scene, ...a); m.castShadow = false; return m; };
  // Pareti laterali e soffitto
  for (const x of [-2.75, 2.75]) { flat(0.1, 3.4, 6.4, W, x, 1.7, 0.5); flat(0.13, 0.9, 6.4, '#f3e6cf', x, 0.45, 0.5); flat(0.17, 0.06, 6.4, '#fffaf0', x, 0.92, 0.5); flat(0.17, 0.14, 6.4, '#fffaf0', x, 0.07, 0.5); }
  flat(5.8, 0.1, 6.4, '#f7ecd9', 0, 3.45, 0.5);
  // Parete di fondo, con i buchi veri della finestra e della portafinestra
  const D0 = 0.1, D1 = 1.34, DH = 2.12, wall = (x0, x1, y0, y1) => flat(x1 - x0, y1 - y0, 0.12, W, (x0 + x1) / 2, (y0 + y1) / 2, B - 0.06);
  wall(-2.8, -2.05, 0.9, 3.4); wall(-0.85, D0, 0.9, 3.4); wall(-2.05, -0.85, 0.9, 1.35); wall(-2.05, -0.85, 2.4, 3.4); wall(D0, D1, DH, 3.4); wall(D1, 2.8, 0.9, 3.4);
  for (const [a, b] of [[-2.8, D0], [D1, 2.8]]) { const w = b - a, x = (a + b) / 2; flat(w, 0.92, 0.12, '#f3e6cf', x, 0.46, B - 0.045); flat(w, 0.06, 0.16, '#fffaf0', x, 0.92, B - 0.04); flat(w, 0.14, 0.15, '#fffaf0', x, 0.07, B - 0.04); }

  // Finestra sopra il divano
  const win = group(scene, -1.45, 1.875, B);
  for (const [w, h, x, y] of [[1.32, 0.08, 0, 0.55], [1.42, 0.09, 0, -0.56], [0.08, 1.1, -0.63, 0], [0.08, 1.1, 0.63, 0], [0.04, 1.05, 0, 0], [1.2, 0.04, 0, 0.05]]) box(win, w, h, y === -0.56 ? 0.22 : 0.14, '#fffaf0', x, y, 0);
  const curtain = (x, y, h, n, s) => { for (let i = 0; i < n; i++) box(scene, 0.1, h, 0.06 + (i % 2) * 0.05, i % 2 ? '#f4c04f' : '#eab03b', x + s * i * 0.095, y, B + 0.12); };
  curtain(-2.03, 1.82, 1.34, 3, -1); curtain(-0.87, 1.82, 1.34, 3, 1); box(scene, 1.75, 0.04, 0.04, '#a86b3f', -1.45, 2.52, B + 0.12);

  // Portafinestra sul giardino
  for (const x of [D0, D1]) box(scene, 0.08, DH, 0.18, '#fffaf0', x, DH / 2, B - 0.02);
  box(scene, D1 - D0 + 0.08, 0.09, 0.18, '#fffaf0', (D0 + D1) / 2, DH, B - 0.02); flat(D1 - D0, 0.03, 0.2, '#e9d5b4', (D0 + D1) / 2, 0.012, B - 0.04);
  curtain(D0 - 0.06, 1.13, 2.2, 2, -1); curtain(D1 + 0.06, 1.13, 2.2, 2, 1); box(scene, 1.75, 0.04, 0.04, '#a86b3f', (D0 + D1) / 2, 2.27, B + 0.12);
  const glass = new THREE.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: 0.16 });
  const leaves = [1, -1].map((s) => {
    const g = group(scene, s > 0 ? D0 + 0.04 : D1 - 0.04, 0, B - 0.02), w = (D1 - D0) / 2 - 0.045, h = DH - 0.06;
    for (const x of [0.03, w - 0.03]) box(g, 0.06, h, 0.045, '#fffaf0', s * x, h / 2 + 0.02, 0);
    for (const [y, t] of [[0.12, 0.22], [1.02, 0.045], [h, 0.06]]) box(g, w, t, 0.045, '#fffaf0', s * w / 2, y, 0);
    const p = mesh(g, new THREE.PlaneGeometry(w - 0.1, h - 0.24), glass, s * w / 2, h / 2 + 0.1, 0); p.castShadow = p.receiveShadow = false;
    box(g, 0.02, 0.12, 0.09, '#c98f3f', s * (w - 0.035), 1.02, 0.0); return g;
  });

  // Giardino
  const grass = flat(16, 0.1, 9, '#86c06b', 0, -0.075, B - 4.6);
  for (let i = 0; i < 5; i++) { const m = cyl(scene, 0.24, 0.24, 0.02, 9, i % 2 ? '#d9cdb8' : '#cbbfa9', 0.72 + Math.sin(i * 1.9) * 0.12, -0.02, B - 0.42 - i * 0.52); m.scale.x = 1.25; }
  for (let i = 0; i < 26; i++) { box(scene, 0.26, 0.95, 0.05, '#fffaf0', -5.2 + i * 0.42, 0.42, -7.6); }
  for (const y of [0.25, 0.68]) box(scene, 11, 0.09, 0.05, '#efe4cf', 0, y, -7.56);
  for (const [x, z, h] of [[-4, -9, 2.6], [-2.4, -9.6, 3.2], [-0.8, -9, 2.4], [1.1, -9.8, 3], [2.9, -9, 2.5], [4.5, -9.6, 3.1]]) { cyl(scene, 0.12, 0.16, 1, 6, '#8a5c36', x, 0.4, z); ball(scene, h * 0.4, '#5c9f5e', x, h * 0.72, z); }
  { const x = 2.0, z = -5.6; cyl(scene, 0.1, 0.16, 1.4, 7, '#8a5c36', x, 0.65, z); ball(scene, 0.75, '#6fb35f', x, 1.75, z); ball(scene, 0.5, '#7fc06c', x - 0.55, 1.45, z + 0.2); for (let i = 0; i < 6; i++) ball(scene, 0.07, '#e8674f', x - 0.5 + (i % 3) * 0.45, 1.4 + (i % 2) * 0.5, z + 0.62, 0); }
  for (const [x, z, r] of [[-1.6, -6.6, 0.5], [-0.8, -6.9, 0.38], [0.2, -7, 0.32]]) { const m = ball(scene, r, '#5fa45c', x, r * 0.55, z); m.scale.y = 0.85; }
  for (let i = 0; i < 16; i++) { const x = -0.9 + (i * 0.73) % 3.1, z = B - 1.3 - (i * 1.37) % 3.2; if (Math.abs(x - 0.75) < 0.35) continue; cyl(scene, 0.01, 0.01, 0.14, 4, '#4f8a4a', x, 0.04, z); ball(scene, 0.045, ['#f4c04f', '#f58d9c', '#ffffff'][i % 3], x, 0.13, z, 0); }
  const sunOrb = mesh(scene, new THREE.CircleGeometry(0.7, 20), new THREE.MeshBasicMaterial({ color: '#fff3b8' }), -3.2, 5.6, -14); sunOrb.castShadow = false;

  // Divano
  const sofa = group(scene, -1.5, 0, -2.02);
  box(sofa, 1.75, 0.26, 0.8, '#e8674f', 0, 0.27, 0); box(sofa, 1.75, 0.55, 0.24, '#dd5b44', 0, 0.62, -0.34).rotation.x = -0.1;
  for (const s of [-1, 1]) { box(sofa, 0.24, 0.52, 0.86, '#dd5b44', s * 0.84, 0.38, 0); box(sofa, 0.7, 0.13, 0.62, '#f07a63', s * 0.365, 0.45, 0.07); for (const z of [-0.3, 0.32]) box(sofa, 0.07, 0.15, 0.07, '#8a5c36', s * 0.82, 0.07, z); }
  for (const [x, c, r] of [[-0.52, '#f4c04f', 0.15], [0.5, '#fffaf0', -0.2]]) { const q = box(sofa, 0.36, 0.36, 0.13, c, x, 0.68, -0.12); q.rotation.set(-0.3, 0, r); }
  const cp = paw(sofa, '#e8674f', 0.5, 0.7, -0.04, 0.6); cp.rotation.set(-0.3, 0, -0.2);

  // Lampada a stelo tra divano e porta
  cyl(scene, 0.14, 0.16, 0.03, 12, '#3d4b52', -0.38, 0.015, -2.28); cyl(scene, 0.015, 0.015, 1.5, 6, '#3d4b52', -0.38, 0.77, -2.28);
  const shade = cyl(scene, 0.13, 0.21, 0.26, 12, glow('#ffd98a', 0.3), -0.38, 1.56, -2.28); shade.castShadow = false;
  const lamp = new THREE.PointLight('#ffc476', 0, 6, 1.5); lamp.position.set(-0.3, 1.5, -1.85); scene.add(lamp);

  // Libreria a destra della porta
  const shelf = group(scene, 2.18, 0, -2.36);
  box(shelf, 1.0, 1.75, 0.03, '#94592f', 0, 0.9, -0.16);
  for (const x of [-0.49, 0.49]) box(shelf, 0.05, 1.8, 0.36, '#a86b3f', x, 0.9, 0); for (const y of [0.06, 0.62, 1.18, 1.78]) box(shelf, 1.03, 0.05, 0.36, '#a86b3f', 0, y, 0);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { const h = 0.3 + ((i * 5 + r * 3) % 4) * 0.035; if (r && i > 4) break; box(shelf, 0.065, h, 0.22, ['#e8674f', '#f4c04f', '#5c8fb0', '#fffaf0', '#8a5b88', '#4f9a57'][(i + r * 2) % 6], -0.4 + i * 0.075, 0.65 + r * 0.56 + h / 2, 0.02); }
  ball(shelf, 0.11, '#f4c04f', 0.27, 1.32, 0.02); box(shelf, 0.42, 0.36, 0.28, '#d9a066', -0.22, 0.27, 0.03); box(shelf, 0.36, 0.3, 0.28, '#5c8fb0', 0.25, 0.24, 0.03);
  cyl(shelf, 0.1, 0.075, 0.15, 8, '#fffaf0', 0.2, 1.88, 0); for (let i = 0; i < 6; i++) ball(shelf, 0.09, i % 2 ? '#5fa85c' : '#6fb568', 0.2 + Math.cos(i * 1.6) * 0.09, 2.02 + i * 0.025, Math.sin(i * 1.6) * 0.06, 0);
  // Quadretto
  box(scene, 0.44, 0.52, 0.04, '#7a4b2d', -0.38, 2.12, B + 0.02); box(scene, 0.38, 0.46, 0.05, '#ffd057', -0.38, 2.12, B + 0.02); paw(scene, '#e8674f', -0.38, 2.1, B + 0.05, 0.85);

  // Filo di lucine
  const bulbs = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12, x = -2.6 + u * 5.2, y = 3.05 - Math.abs(Math.sin(u * Math.PI * 3)) * 0.2;
    const b = ball(scene, 0.04, mat('#ffe3a0', { emissive: '#ffc25a', emissiveIntensity: 0.4 }), x, y, B + 0.09, 0); b.castShadow = false; bulbs.push(b);
  }

  // Tappeto
  for (const [r, c, y] of [[1.22, '#e98a6c', 0.008], [1.06, '#fbe7cb', 0.014], [0.92, '#e98a6c', 0.02]]) {
    const m = cyl(scene, r, r, 0.012, 22, c, 0.05, y, 0.1); m.castShadow = false;
  }
  const rp = paw(scene, '#fbe7cb', 0.05, 0.03, 0.12, 3); rp.rotation.x = -Math.PI / 2;

  // Cuccia, ciotola, ciabatte, cesta dei giochi
  const [cx, cz] = SPOTS.bed, cu = group(scene, cx, 0, cz);
  cyl(cu, 0.5, 0.54, 0.1, 14, '#5c8fb0', 0, 0.05, 0); cyl(cu, 0.4, 0.4, 0.05, 14, '#fff3dd', 0, 0.105, 0);
  const rim = mesh(cu, new THREE.TorusGeometry(0.47, 0.1, 6, 16, Math.PI * 1.6), '#5c8fb0', 0, 0.13, 0); rim.rotation.set(-Math.PI / 2, 0, -Math.PI * 0.3); rim.scale.z = 0.75;

  const bowl = group(scene, SPOTS.bowl[0] - 0.32, 0, SPOTS.bowl[1]);
  box(bowl, 0.5, 0.012, 0.8, '#f4c04f', 0, 0.012, 0);
  for (const [z, c, inside] of [[-0.18, '#e8674f', '#a8432f'], [0.2, '#5c8fb0', '#8fd6ea']]) {
    cyl(bowl, 0.15, 0.19, 0.11, 18, c, 0, 0.07, z); cyl(bowl, 0.135, 0.135, 0.01, 18, inside, 0, 0.122, z);
    mesh(bowl, new THREE.TorusGeometry(0.143, 0.017, 6, 20), c, 0, 0.126, z).rotation.x = Math.PI / 2;
  }
  // Il cibo: tanti pezzetti che cadono dal sacchetto e riempiono la ciotola
  const N = 44, dishes = {};
  const piece = {
    crocchette: (g, i) => ball(g, 0.024, ['#a9713f', '#8c5a30', '#c08a4e'][i % 3], 0, 0, 0, 0),
    umido: (g, i) => box(g, 0.05, 0.034, 0.042, ['#8e4632', '#a65a3e', '#7a3828'][i % 3], 0, 0, 0),
    pollo: (g, i) => (i % 3 ? ball(g, 0.017, '#fffdf4', 0, 0, 0, 0) : box(g, 0.075, 0.026, 0.034, '#f0c98f', 0, 0, 0)),
    verdure: (g, i) => (i % 2 ? cyl(g, 0.03, 0.03, 0.016, 8, '#f08a3c', 0, 0, 0) : ball(g, 0.02, i % 4 ? '#6cb04a' : '#8fce62', 0, 0, 0, 0)),
  };
  const bag = group(bowl, 0.2, 0.62, -0.18); bag.visible = false; bag.rotation.z = 1.0;
  const bagBody = box(bag, 0.22, 0.32, 0.13, '#ffffff', 0, 0, 0); box(bag, 0.225, 0.05, 0.135, '#fffaf0', 0, 0.12, 0); paw(bag, '#fffaf0', 0, -0.03, 0.068, 0.55);
  for (const k in piece) {
    const g = dishes[k] = group(bowl, 0, 0, -0.18); g.visible = false;
    for (let i = 0; i < N; i++) {
      const o = group(g), layer = i < 20 ? 0 : i < 34 ? 1 : 2, a = i * 2.4, rad = [0.108, 0.078, 0.042][layer] * Math.sqrt(((i * 7) % 20 + 1) / 20);
      piece[k](o, i); o.rotation.set(i * 1.1 % 0.7, i * 1.7, i * 0.9 % 0.6);
      o.position.set(Math.cos(a) * rad, 0.14 + layer * 0.027, Math.sin(a) * rad); o.userData.y = o.position.y;
    }
  }
  /** Riempie fino a `level` (0–1): i pezzi nuovi cadono dal sacchetto, quelli mangiati spariscono. */
  function fillBowl(food, level, dt = 0) {
    for (const k in dishes) dishes[k].visible = k === food;
    if (food) dishes[food].children.forEach((o, i) => {
      const f = o.userData.f = i < level * N ? Math.min(1, (o.userData.f || 0) + dt * 3.2) : 0;
      o.visible = f > 0; o.position.y = o.userData.y + (1 - f * f) * 0.4;
    });
  }
  /** La scatola in mano: `lift` segue il dito. */
  function holdBag(food, lift = 0, shake = 0) {
    bag.visible = !!food; if (!food) return;
    bagBody.material = mat({ crocchette: '#4f86b5', umido: '#8a5b88', pollo: '#f4c04f', verdure: '#4f9a57' }[food]);
    bag.position.y = 0.66 + lift; bag.rotation.z = 1.05 + shake;
  }

  const slipper = () => { const g = new THREE.Group(); box(g, 0.13, 0.03, 0.3, '#5c4a72', 0, 0.02, 0); const t = skin(g, [[-0.02, 0.07, 0.06, 0.02], [0.08, 0.075, 0.06, 0.03], [0.16, 0.05, 0.03, 0.02]], 7, '#8a6fa8', 0, 0.03, 0); t.castShadow = true; return g; };
  const s1 = slipper(), s2 = slipper(); s1.position.set(SPOTS.slipper[0], 0, SPOTS.slipper[1] - 0.25); s1.rotation.y = 0.7; s2.position.set(SPOTS.slipper[0] - 0.22, 0, SPOTS.slipper[1] - 0.12); s2.rotation.y = 0.35; scene.add(s1, s2);

  const crate = group(scene, 2.2, 0, 0.6);
  box(crate, 0.55, 0.05, 0.5, '#b9824c', 0, 0.05, 0);
  for (const s of [-1, 1]) for (const y of [0.1, 0.24]) { box(crate, 0.6, 0.11, 0.04, '#d9a066', 0, y, s * 0.26); box(crate, 0.04, 0.11, 0.5, '#d9a066', s * 0.28, y, 0); }
  ball(crate, 0.12, '#f4c04f', -0.1, 0.26, 0.05); ball(crate, 0.1, '#5c8fb0', 0.13, 0.27, -0.08); box(crate, 0.3, 0.06, 0.07, '#e8674f', 0.05, 0.32, 0.12).rotation.set(0.3, 0.5, 0.5);

  // Pianta
  const pl = group(scene, -2.35, 0, -0.9); cyl(pl, 0.2, 0.15, 0.32, 8, '#fffaf0', 0, 0.16, 0);
  for (let i = 0; i < 8; i++) { const a = i * 2.4, q = group(pl, 0, 0.3, 0); q.rotation.set(0, a, 0); const f = skin(q, [[0, 0.02, 0.02], [0.3, 0.1, 0.02, 0.25 + (i % 3) * 0.12], [0.5, 0.02, 0.01, 0.35 + (i % 3) * 0.2]], 5, i % 2 ? '#4f9a57' : '#6bb263'); f.castShadow = true; }

  // Giochi che si spostano
  const toy = {};
  toy.ball = new THREE.Group(); ball(toy.ball, 0.075, '#f4d03f', 0, 0, 0, 1); const band = mesh(toy.ball, new THREE.TorusGeometry(0.073, 0.01, 4, 14), '#ffffff'); band.rotation.x = 0.6;
  toy.bone = new THREE.Group(); { const c = '#fff6e4', r = cyl(toy.bone, 0.022, 0.022, 0.2, 7, c, 0, 0, 0); r.rotation.z = Math.PI / 2; for (const s of [-1, 1]) for (const t of [-1, 1]) ball(toy.bone, 0.034, c, s * 0.105, 0, t * 0.024, 0); }
  toy.sock = new THREE.Group(); { box(toy.sock, 0.08, 0.035, 0.2, '#fffaf0', 0, 0, 0); box(toy.sock, 0.08, 0.035, 0.05, '#e8674f', 0, 0.001, -0.08); box(toy.sock, 0.081, 0.036, 0.03, '#e8674f', 0, 0, 0.0); box(toy.sock, 0.14, 0.035, 0.08, '#fffaf0', 0.04, 0, 0.1); }
  for (const k in toy) { toy[k].visible = false; scene.add(toy[k]); }

  // Pozzanghera da pulire
  const puddle = group(scene); puddle.visible = false;
  const wet = new THREE.MeshStandardMaterial({ color: '#ecc52e', roughness: 0.15, transparent: true, opacity: 0.85 });
  for (const [x, z, r] of [[0, 0, 0.15], [0.13, 0.05, 0.09], [-0.11, 0.08, 0.1], [-0.03, -0.12, 0.08]]) { const m = cyl(puddle, r, r, 0.004, 20, wet, x, r * 0.02, z); m.castShadow = false; }

  const col = (a, b, u) => new THREE.Color(a).lerp(new THREE.Color(b), u);
  let dim = 0, open = 0;
  return {
    scene, toy, bowl: fillBowl, bag: holdBag, puddle, doorOpen: false,
    /** Porta e luce, secondo l'ora vera; `asleep` abbassa la luce quando dorme. */
    light(hour, asleep, dt) {
      open += ((this.doorOpen ? 1 : 0) - open) * Math.min(1, dt * 5);
      leaves[0].rotation.y = open * 1.75; leaves[1].rotation.y = -open * 1.75;
      const day = Math.max(0, Math.min(1, Math.min((hour - 6) / 2, (20.5 - hour) / 2.5)));
      const dusk = Math.max(0, 1 - Math.abs(hour - 19) / 1.6);
      dim += ((asleep ? 1 : 0) - dim) * Math.min(1, dt * 2);
      const k = (0.5 + 0.5 * day) * (1 - dim * 0.5);
      l.hemi.intensity = 1.75 * k; l.sun.intensity = 2.3 * (0.42 + 0.58 * day) * (1 - dim * 0.72);
      l.hemi.color.copy(col('#b9b4ea', '#fff6e8', day * (1 - dim * 0.6)));
      l.sun.color.copy(col('#ffc890', '#ffe9c9', day));
      lamp.intensity = (1 - day) * 3.4 * (1 - dim * 0.4) + dim * 0.8;
      scene.background.copy(col('#27325f', '#9ddcf0', day)).lerp(new THREE.Color('#f5a37a'), dusk * 0.6);
      grass.material.color.copy(col('#4c7a72', '#86c06b', day));
      sunOrb.material.color.set(day > 0.3 ? '#fff3b8' : '#f4f1ff');
      bulbs.forEach((b) => { b.material.emissiveIntensity = 0.3 + (1 - day) * 1.4; });
    },
  };
}

export const PEN = 2.1; // distanza tra un box e l'altro
export function makeKennel(count) {
  const scene = new THREE.Scene(); lights(scene).sun.shadow.camera.right = 3.4;
  scene.background = new THREE.Color('#a9dcea'); scene.fog = new THREE.Fog('#a9dcea', 9, 19);
  const W = count * PEN;
  const ground = box(scene, W + 16, 0.1, 14, '#8cc271', W / 2, -0.06, 2); ground.castShadow = false;
  const path = box(scene, W + 16, 0.02, 1.5, '#ead2a4', W / 2, 0, 2.2); path.castShadow = false;
  for (let i = 0; i < 26; i++) { const x = -5 + i * (W + 10) / 26; const t = cyl(scene, 0, 0.7 + (i % 3) * 0.15, 1.6 + (i % 4) * 0.3, 6, i % 2 ? '#5b9c62' : '#4d8a5c', x, 1.3, -5 - (i % 3)); t.castShadow = false; }
  for (let i = 0; i < count; i++) {
    const g = group(scene, i * PEN, 0, 0), c = ['#e8674f', '#f4c04f', '#5c8fb0', '#6fae9f', '#c97b9a'][i % 5];
    box(g, PEN - 0.1, 0.03, 1.9, '#e9cf8f', 0, 0.005, 0).castShadow = false;
    for (let j = 0; j < 22; j++) { const s = box(g, 0.2, 0.012, 0.015, j % 2 ? '#d9b765' : '#f6e2ab', Math.sin(j * 12.9) * 0.85, 0.028, Math.cos(j * 7.7) * 0.8); s.rotation.y = j * 1.7; s.castShadow = false; }
    // Casetta con il tetto colorato: il timpano è la parete stessa, a punta
    const wall = new THREE.Shape([[-0.56, 0], [0.56, 0], [0.56, 0.9], [0, 1.3], [-0.56, 0.9]].map(([a, b]) => new THREE.Vector2(a, b)));
    mesh(g, new THREE.ExtrudeGeometry(wall, { depth: 0.8, bevelEnabled: false }), '#fff3dd', 0, 0, -1.6); box(g, 0.56, 0.5, 0.02, '#4a3431', 0, 0.26, -0.795);
    const arch = cyl(g, 0.28, 0.28, 0.02, 28, '#4a3431', 0, 0.5, -0.795); arch.rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) { const r = box(g, 0.86, 0.09, 1.06, c, s * 0.35, 1.106, -1.17); r.rotation.z = -s * 0.62; }
    const ridge = box(g, 0.13, 0.13, 1.1, c, 0, 1.335, -1.17); ridge.rotation.z = Math.PI / 4;
    paw(g, c, 0, 0.98, -0.79, 0.75);
    // Staccionata ai lati
    for (const s of [-1, 1]) for (let j = 0; j < 5; j++) box(g, 0.05, 0.62, 0.13, '#fffaf0', s * PEN / 2, 0.31, -0.85 + j * 0.4);
    for (const s of [-1, 1]) for (const y of [0.2, 0.46]) box(g, 0.03, 0.06, 1.85, '#fffaf0', s * PEN / 2, y, -0.02);
    cyl(g, 0.12, 0.15, 0.09, 10, c, 0.72, 0.05, -0.35); cyl(g, 0.1, 0.1, 0.01, 10, '#8fd6ea', 0.72, 0.098, -0.35);
  }
  return scene;
}
