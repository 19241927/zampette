// La cameretta e il canile.
import * as THREE from 'three';
import { box, cyl, ball, mesh, group, mat, skin } from './shapes.js';

// Dove può camminare il cane, e dove sono le sue cose.
export const AREA = { x0: -0.95, x1: 1.05, z0: -1.15, z1: 1.2 };
export const RUG = { x: 0.05, z: 0.1, r: 1.22, y: 0.032 };
export const SPOTS = { bowl: [-1.05, 0.55], bed: [1.3, -0.75], slipper: [-0.72, -0.5], front: [0, 0.75] };

const glow = (c, i = 1) => mat(c, { emissive: c, emissiveIntensity: i });

function lights(scene) {
  const hemi = new THREE.HemisphereLight('#fff6e8', '#b07a56', 1.7);
  const sun = new THREE.DirectionalLight('#ffe9c9', 2.4);
  sun.position.set(-1.7, 3.9, 4.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 0.5, far: 11 });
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
  const scene = new THREE.Scene(), l = lights(scene), W = '#6fae9f', BACK = -2.6;
  // Guscio
  scene.background = new THREE.Color('#7a5232');
  box(scene, 6, 0.02, 6.6, '#8a5c36', 0, -0.05, 0.5).castShadow = false;
  planks(scene, -2.8, 2.8, BACK, 3.6, 0.28, ['#c98f58', '#d29a63', '#bf844e', '#cc935d']);
  for (const [w, h, d, x, y, z] of [[5.8, 3.4, 0.1, 0, 1.7, BACK - 0.05], [0.1, 3.4, 6.4, -2.75, 1.7, 0.5], [0.1, 3.4, 6.4, 2.75, 1.7, 0.5]]) {
    const m = box(scene, w, h, d, W, x, y, z); m.castShadow = false;
    const low = box(scene, w + 0.03, 0.9, d + 0.03, '#f3e6cf', x, 0.45, z); low.castShadow = false;
    box(scene, w + 0.07, 0.06, d + 0.09, '#fffaf0', x, 0.92, z).castShadow = false;
    box(scene, w + 0.07, 0.14, d + 0.07, '#fffaf0', x, 0.07, z).castShadow = false;
  }
  const ceil = box(scene, 5.8, 0.1, 6.4, '#f7ecd9', 0, 3.45, 0.5); ceil.castShadow = false;

  // Finestra
  const win = group(scene, 0.05, 1.72, BACK + 0.02);
  const sky = mesh(win, new THREE.PlaneGeometry(1.3, 1.2), new THREE.MeshBasicMaterial({ color: '#9ddcf0' })); sky.castShadow = false;
  const orb = mesh(win, new THREE.CircleGeometry(0.13, 12), new THREE.MeshBasicMaterial({ color: '#fff3b8' }), 0.34, 0.3, 0.005); orb.castShadow = false;
  const hill = new THREE.MeshBasicMaterial({ color: '#7dba6b' }), hill2 = new THREE.MeshBasicMaterial({ color: '#5fa060' });
  for (const [x, y, r, m, z] of [[-0.3, -0.6, 0.32, hill, 0.006], [0.32, -0.62, 0.26, hill2, 0.008]]) {
    const h = mesh(win, new THREE.CircleGeometry(r, 9, 0, Math.PI), m, x, y, z); h.castShadow = false;
  }
  for (const [w, h, x, y] of [[1.46, 0.08, 0, 0.63], [1.6, 0.1, 0, -0.65], [0.08, 1.3, -0.69, 0], [0.08, 1.3, 0.69, 0], [0.04, 1.2, 0, 0], [1.3, 0.04, 0, 0.05]])
    box(win, w, h, y === -0.65 ? 0.2 : 0.09, '#fffaf0', x, y, 0.05);
  box(win, 1.95, 0.04, 0.04, '#a86b3f', 0, 0.78, 0.13);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(win, 0.1, 1.52, 0.06 + (i % 2) * 0.05, i % 2 ? '#f4c04f' : '#eab03b', s * (0.6 + i * 0.095), 0.0, 0.13);
  cyl(win, 0.07, 0.05, 0.11, 7, '#e8674f', -0.3, -0.54, 0.1);
  for (let i = 0; i < 5; i++) { const f = ball(win, 0.045, i % 2 ? '#4f9a57' : '#6fb568', -0.3 + Math.cos(i * 1.3) * 0.05, -0.44 + (i % 3) * 0.045, 0.1 + Math.sin(i * 1.3) * 0.04, 0); f.scale.y = 1.7; }

  // Letto
  const bed = group(scene, -1.92, 0, -1.45);
  box(bed, 1.4, 0.24, 2.1, '#a86b3f', 0, 0.2, 0); box(bed, 1.46, 0.95, 0.1, '#a86b3f', 0, 0.48, -1.08); box(bed, 1.46, 0.5, 0.08, '#a86b3f', 0, 0.26, 1.06);
  box(bed, 1.3, 0.2, 2.02, '#fffaf0', 0, 0.42, 0); box(bed, 1.38, 0.17, 1.4, '#e8674f', 0, 0.5, 0.3); box(bed, 1.4, 0.18, 0.3, '#ffd9c4', 0, 0.505, -0.42);
  for (const [x, z] of [[-0.35, -0.8], [0.32, -0.8]]) box(bed, 0.55, 0.16, 0.36, '#ffffff', x, 0.58, z).rotation.x = 0.35;
  for (const [x, z] of [[-0.35, 0.1], [0.3, 0.45], [-0.2, 0.75]]) { const q = paw(bed, '#f58d76', x, 0.588, z, 0.9); q.rotation.x = -Math.PI / 2; }

  // Quadri sopra il letto
  for (const [x, y, w, h, bg, fg] of [[-1.75, 1.95, 0.5, 0.62, '#ffd057', '#e8674f'], [-1.2, 1.7, 0.36, 0.36, '#fffaf0', '#6fae9f']]) {
    box(scene, w + 0.06, h + 0.06, 0.04, '#7a4b2d', x, y, BACK + 0.02); box(scene, w, h, 0.05, bg, x, y, BACK + 0.02);
    paw(scene, fg, x, y - 0.02, BACK + 0.05, w * 2);
  }

  // Scrivania, sedia e mensola
  const desk = group(scene, 1.85, 0, -2.2);
  box(desk, 1.5, 0.07, 0.72, '#d9a066', 0, 0.86, 0);
  for (const x of [-0.68, 0.68]) for (const z of [-0.28, 0.28]) box(desk, 0.07, 0.84, 0.07, '#fffaf0', x, 0.42, z);
  box(desk, 0.46, 0.025, 0.3, '#59616e', -0.1, 0.91, 0.05); box(desk, 0.46, 0.3, 0.02, '#59616e', -0.1, 1.06, -0.12).rotation.x = -0.2;
  const screen = box(desk, 0.41, 0.24, 0.012, glow('#bfe9f2', 0.35), -0.1, 1.062, -0.106); screen.rotation.x = -0.2; screen.castShadow = false;
  cyl(desk, 0.045, 0.04, 0.1, 8, '#e8674f', 0.28, 0.94, 0.12);
  cyl(desk, 0.1, 0.12, 0.03, 9, '#3d4b52', 0.52, 0.91, -0.1); box(desk, 0.03, 0.34, 0.03, '#3d4b52', 0.52, 1.07, -0.1);
  const shade = cyl(desk, 0.07, 0.15, 0.17, 9, glow('#ffd98a', 0.3), 0.52, 1.28, -0.1); shade.castShadow = false;
  const lamp = new THREE.PointLight('#ffc476', 0, 5, 1.6); lamp.position.set(1.9, 1.35, -1.7); scene.add(lamp);
  box(scene, 1.3, 0.05, 0.24, '#a86b3f', 1.85, 1.85, BACK + 0.14);
  ['#e8674f', '#f4c04f', '#5c8fb0', '#fffaf0', '#8a5b88', '#4f9a57', '#e8674f'].forEach((c, i) => {
    const h = 0.24 + ((i * 5) % 4) * 0.03, b = box(scene, 0.06, h, 0.17, c, 1.33 + i * 0.075, 1.875 + h / 2, BACK + 0.14); if (i === 6) b.rotation.z = -0.22;
  });
  cyl(scene, 0.08, 0.06, 0.12, 7, '#fffaf0', 2.25, 1.94, BACK + 0.14); for (let i = 0; i < 4; i++) ball(scene, 0.07, '#5fa85c', 2.25 + Math.cos(i * 1.6) * 0.06, 2.05 + i * 0.03, BACK + 0.14 + Math.sin(i * 1.6) * 0.04, 0);

  // Filo di lucine
  const bulbs = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12, x = -2.6 + u * 5.2, y = 2.92 - Math.abs(Math.sin(u * Math.PI * 3)) * 0.2;
    const b = ball(scene, 0.04, mat('#ffe3a0', { emissive: '#ffc25a', emissiveIntensity: 0.4 }), x, y, BACK + 0.09, 0); b.castShadow = false; bulbs.push(b);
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
  /** `level` da 0 a 1; `pouring` fa cadere i pezzi dall'alto. */
  function fillBowl(food, level, pouring) {
    for (const k in dishes) dishes[k].visible = k === food && level > 0;
    bag.visible = !!pouring; if (!food) return;
    bagBody.material = mat({ crocchette: '#e8674f', umido: '#8a5b88', pollo: '#f4c04f', verdure: '#4f9a57' }[food]);
    dishes[food].children.forEach((o, i) => {
      const f = pouring ? Math.min(1, (level * (N + 8) - i) / 8) : i < level * N ? 1 : 0;
      o.visible = f > 0; o.position.y = o.userData.y + (1 - f * f) * 0.42;
    });
  }

  const slipper = () => { const g = new THREE.Group(); box(g, 0.13, 0.03, 0.3, '#5c4a72', 0, 0.02, 0); const t = skin(g, [[-0.02, 0.07, 0.06, 0.02], [0.08, 0.075, 0.06, 0.03], [0.16, 0.05, 0.03, 0.02]], 7, '#8a6fa8', 0, 0.03, 0); t.castShadow = true; return g; };
  const s1 = slipper(), s2 = slipper(); s1.position.set(SPOTS.slipper[0], 0, SPOTS.slipper[1] - 0.25); s1.rotation.y = 0.7; s2.position.set(SPOTS.slipper[0] - 0.22, 0, SPOTS.slipper[1] - 0.12); s2.rotation.y = 0.35; scene.add(s1, s2);

  const crate = group(scene, 2.15, 0, 0.35);
  box(crate, 0.55, 0.05, 0.5, '#b9824c', 0, 0.05, 0);
  for (const s of [-1, 1]) for (const y of [0.1, 0.24]) { box(crate, 0.6, 0.11, 0.04, '#d9a066', 0, y, s * 0.26); box(crate, 0.04, 0.11, 0.5, '#d9a066', s * 0.28, y, 0); }
  ball(crate, 0.12, '#f4c04f', -0.1, 0.26, 0.05); ball(crate, 0.1, '#5c8fb0', 0.13, 0.27, -0.08); box(crate, 0.3, 0.06, 0.07, '#e8674f', 0.05, 0.32, 0.12).rotation.set(0.3, 0.5, 0.5);

  // Pianta
  const pl = group(scene, -2.3, 0, 0.4); cyl(pl, 0.2, 0.15, 0.32, 8, '#fffaf0', 0, 0.16, 0);
  for (let i = 0; i < 8; i++) { const a = i * 2.4, q = group(pl, 0, 0.3, 0); q.rotation.set(0, a, 0); const f = skin(q, [[0, 0.02, 0.02], [0.3, 0.1, 0.02, 0.25 + (i % 3) * 0.12], [0.5, 0.02, 0.01, 0.35 + (i % 3) * 0.2]], 5, i % 2 ? '#4f9a57' : '#6bb263'); f.castShadow = true; }

  // Giochi che si spostano
  const toy = {};
  toy.ball = new THREE.Group(); ball(toy.ball, 0.075, '#f4d03f', 0, 0, 0, 1); const band = mesh(toy.ball, new THREE.TorusGeometry(0.073, 0.01, 4, 14), '#ffffff'); band.rotation.x = 0.6;
  toy.bone = new THREE.Group(); { const c = '#fff6e4', r = cyl(toy.bone, 0.022, 0.022, 0.2, 7, c, 0, 0, 0); r.rotation.z = Math.PI / 2; for (const s of [-1, 1]) for (const t of [-1, 1]) ball(toy.bone, 0.034, c, s * 0.105, 0, t * 0.024, 0); }
  toy.sock = new THREE.Group(); { box(toy.sock, 0.08, 0.035, 0.2, '#fffaf0', 0, 0, 0); box(toy.sock, 0.08, 0.035, 0.05, '#e8674f', 0, 0.001, -0.08); box(toy.sock, 0.081, 0.036, 0.03, '#e8674f', 0, 0, 0.0); box(toy.sock, 0.14, 0.035, 0.08, '#fffaf0', 0.04, 0, 0.1); }
  for (const k in toy) { toy[k].visible = false; scene.add(toy[k]); }

  const col = (a, b, u) => new THREE.Color(a).lerp(new THREE.Color(b), u);
  let dim = 0;
  return {
    scene, toy, bowl: fillBowl,
    /** Luce secondo l'ora vera; `asleep` abbassa la luce per la nanna. */
    light(hour, asleep, dt) {
      const day = Math.max(0, Math.min(1, Math.min((hour - 6) / 2, (20.5 - hour) / 2.5)));
      const dusk = Math.max(0, 1 - Math.abs(hour - 19) / 1.6);
      dim += ((asleep ? 1 : 0) - dim) * Math.min(1, dt * 2);
      const k = (0.5 + 0.5 * day) * (1 - dim * 0.5);
      l.hemi.intensity = 1.75 * k; l.sun.intensity = 2.3 * (0.42 + 0.58 * day) * (1 - dim * 0.72);
      l.hemi.color.copy(col('#b9b4ea', '#fff6e8', day * (1 - dim * 0.6)));
      l.sun.color.copy(col('#ffc890', '#ffe9c9', day));
      lamp.intensity = (1 - day) * 3.2 * (1 - dim * 0.4) + dim * 0.8;
      sky.material.color.copy(col('#27325f', '#9ddcf0', day)).lerp(new THREE.Color('#f5a37a'), dusk * 0.6);
      hill.color.copy(col('#2c4a52', '#7dba6b', day)); hill2.color.copy(col('#233c49', '#5fa060', day));
      orb.material.color.set(day > 0.3 ? '#fff3b8' : '#f4f1ff');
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
