// Il cane: modello low poly costruito da pochi numeri, pose e zampe che restano a terra.
import * as THREE from 'three';
import { smooth, fur as skin, mesh, group, pearl as ball, mat } from './shapes.js';
import { sculpt, field, bodyCoat, faceCoat } from './sculpt.js';
import { dress } from './wardrobe.js';
import { faceOf, head as skullOf, seek } from './face.js';

// `size` taglia, `es` orecchie, `mane` collo peloso, `spots` macchie, `snout` muso scuro, `curly` pompon.
// L lunghezza, R torace, leg zampe, H testa, muz muso; `spot` è il punto preferito per le carezze.
import { COATS } from './coats.js';

export const BREEDS = {
  corgi: { wool: 0.35, earF: { l: 1.12, w: 0.98, tip: 0.13, out: 0.3 }, size: 0.72, L: 0.62, R: 0.165, leg: 0.2, H: 0.165, muz: 0.62, ear: 'up', tail: 'stub', spot: 'body', name: 'Biscotto', fav: 'pollo',
    main: '#e0893f', light: '#fff4e3', dark: '#c26f2c', eye: '#2a1c18', blaze: true, socks: true,
    text: 'Zampe corte e gran sedere. Allegro con tutti, impazzisce per i grattini sulla schiena.' },
  beagle: { earF: { l: 1.2, w: 1.02, fwd: 0.08, y: 0.5, free: 0.06, z: -0.16 }, size: 0.72, L: 0.56, R: 0.15, leg: 0.33, H: 0.155, muz: 0.75, ear: 'drop', tail: 'up', spot: 'ear', name: 'Macchia', fav: 'umido',
    main: '#b9682f', light: '#fff6ea', dark: '#3a2a28', eye: '#2a1c18', blaze: true, socks: true, saddle: true,
    text: 'Segue il naso ovunque. Se gli tocchi le orecchie si scioglie.' },
  golden: { wool: 0.8, earC: '#d79c48', earF: { l: 1.02, w: 1.0, fwd: 0.06, y: 0.62, z: -0.14, wool: 1 }, size: 0.86, L: 0.62, R: 0.175, leg: 0.36, H: 0.17, muz: 0.75, ear: 'drop', tail: 'plume', spot: 'head', name: 'Miele', fav: 'crocchette',
    main: '#e6b566', light: '#f7dca4', dark: '#cf9747', eye: '#2a1c18',
    text: 'Il più affettuoso del canile. Ti porge la testa prima ancora che allunghi la mano.' },
  husky: { wool: 0.6, earF: { l: 0.95, w: 0.9, tip: 0.07, out: 0.12, jag: 1.1 }, size: 0.86, L: 0.6, R: 0.175, leg: 0.36, H: 0.165, muz: 0.7, ear: 'up', tail: 'curl', spot: 'head', name: 'Neve', fav: 'pollo',
    main: '#6d7787', light: '#f8fafc', dark: '#4b5463', eye: '#4aa3df', blaze: true, socks: true, mask: true,
    text: 'Occhi di ghiaccio e testa dura, ma si fida di chi gli gratta la fronte.' },
  bassotto: { earF: { l: 1.18, w: 1.0, y: 0.4, fwd: 0.06 }, size: 0.66, L: 0.74, R: 0.135, leg: 0.17, H: 0.145, muz: 0.95, ear: 'drop', tail: 'thin', spot: 'body', name: 'Wurstel', fav: 'verdure',
    main: '#7a4127', light: '#c9824a', dark: '#54291a', eye: '#20130f',
    text: 'Lungo lungo e coraggiosissimo. Una carezza sul dorso e si addormenta.' },
  labrador: { earF: { l: 1.0, w: 1.0, fwd: 0.12, y: 0.6, point: 0.35, free: 0.06, z: -0.16 }, size: 0.87, L: 0.6, R: 0.18, leg: 0.36, H: 0.17, muz: 0.78, ear: 'drop', tail: 'up', spot: 'body', name: 'Cacao',
    main: '#6b4230', light: '#8a5a42', dark: '#513022', eye: '#2a1c12',
    text: 'Pensa alla pappa anche mentre dorme. Se gli vuoi bene, cucina.' },
  shiba: { wool: 0.4, earF: { l: 0.86, w: 0.98, tip: 0.1, out: 0.24 }, size: 0.76, L: 0.54, R: 0.155, leg: 0.32, H: 0.165, muz: 0.6, ear: 'up', es: 0.82, tail: 'curl', spot: 'head', name: 'Miso',
    main: '#d9874a', light: '#fff3e2', dark: '#bd6d35', eye: '#20130f', socks: true, cheek: 0.52, brow: '#fff3e2',
    text: 'Fiero e pulito come un gatto. Decide lui quando è ora delle coccole.' },
  dalmata: { earF: { l: 1.0, w: 0.95, fwd: 0.1, y: 0.52, point: 0.4 }, size: 0.85, L: 0.62, R: 0.16, leg: 0.42, H: 0.155, muz: 0.8, ear: 'drop', tail: 'thin', spot: 'body', name: 'Domino',
    main: '#fbfaf6', light: '#ffffff', dark: '#2b2a2e', eye: '#2a1c18', spots: 1, brow: '#e4e1da',
    text: 'Non ha due macchie uguali e non sta fermo due minuti.' },
  carlino: { earF: { l: 1.0, w: 1.15, fwd: 0.34, y: 0.62, z: 0.02, point: 0.8, lift: 0.1 }, size: 0.68, L: 0.46, R: 0.17, leg: 0.22, H: 0.17, muz: 0.24, ear: 'button', es: 0.74, tail: 'curl', thin: 0.72, spot: 'ear', name: 'Tappo',
    main: '#dfbd8b', light: '#f0d9b3', dark: '#3d302c', eye: '#1b1210', snout: '#4e3d37', cheek: 0.72, brow: '#c79f6c', earOut: 0.1,
    text: 'Faccia corrucciata, cuore di burro. Russa anche da sveglio.' },
  border: { wool: 0.85, earF: { l: 1.0, w: 1.0, fwd: 0.12, y: 0.62, z: -0.1, wool: 1, bulge: 0.12 }, size: 0.81, L: 0.62, R: 0.165, leg: 0.36, H: 0.155, muz: 0.76, ear: 'drop', tail: 'plume', spot: 'head', name: 'Lampo',
    main: '#2f2e35', light: '#fbfaf6', dark: '#222127', eye: '#4a2c17', blaze: true, socks: true, mane: 1.12, brow: '#45434c',
    text: 'Capisce prima che tu finisca il gesto. Gli serve sempre qualcosa da imparare.' },
  barboncino: { size: 0.72, L: 0.5, R: 0.145, leg: 0.36, H: 0.15, muz: 0.78, ear: 'puff', tail: 'stub', spot: 'head', name: 'Zucchero',
    main: '#f1ddca', light: '#fbeee0', dark: '#e2c6ae', eye: '#20130f', curly: true, brow: '#dfc3ab',
    text: 'Esce dal parrucchiere anche quando non ci è mai andato.' },
  pastore: { wool: 0.45, earF: { l: 1.12, w: 0.86, tip: 0.07, out: 0.14 }, size: 0.9, L: 0.66, R: 0.18, leg: 0.39, H: 0.165, muz: 0.86, ear: 'up', es: 1.12, tail: 'plume', spot: 'head', name: 'Argo',
    main: '#c48a4e', light: '#e3bd86', dark: '#312824', eye: '#2a1c12', saddle: true, snout: '#51403a', cheek: 0.86, earC: '#4a3a32', brow: '#e3bd86',
    text: 'Ti guarda e aspetta. Se glielo chiedi, lo ha già fatto.' },
  chihuahua: { earF: { l: 1.02, w: 1.02, tip: 0.13, out: 0.62 }, L: 0.46, R: 0.135, leg: 0.3, H: 0.175, muz: 0.42, size: 0.58, ear: 'up', es: 1.28, tail: 'up', spot: 'ear', name: 'Peperoncino',
    main: '#e2b27a', light: '#fff1dc', dark: '#c18e55', eye: '#1b1210', cheek: 0.62,
    text: 'Il più piccolo di tutti, ma nessuno ha il coraggio di dirglielo.' },
  bulldog: { earF: { l: 1.0, w: 0.86, tip: 0.2, out: 0.3 }, size: 0.7, L: 0.48, R: 0.185, leg: 0.22, H: 0.18, muz: 0.24, ear: 'bat', tail: 'stub', spot: 'body', name: 'Polpetta',
    main: '#6f7480', light: '#e9e7e4', dark: '#565a65', eye: '#1b1210', blaze: true, cheek: 0.76, brow: '#8b909b',
    text: 'Orecchie da pipistrello e nessuna fretta. Il suo sport è il divano.' },
  samoiedo: { wool: 1, earF: { l: 0.86, w: 0.95, tip: 0.13, out: 0.2 }, size: 0.84, L: 0.6, R: 0.21, leg: 0.34, H: 0.175, muz: 0.62, ear: 'up', es: 0.8, tail: 'curl', thick: 1.6, spot: 'body', name: 'Nuvola',
    main: '#fdfbf5', light: '#ffffff', dark: '#efe8da', eye: '#20130f', mane: 1.16, brow: '#efe8da',
    text: 'Una nuvola che sorride. Lascia pelo dappertutto e non si scusa.' },
  sanbernardo: { wool: 0.75, earF: { l: 1.2, w: 1.08, fwd: 0.1, y: 0.74, z: -0.08, wool: 1, bulge: 0.15, full: 1 }, L: 0.7, R: 0.225, leg: 0.4, H: 0.19, muz: 0.6, size: 1.02, ear: 'drop', tail: 'plume', spot: 'head', name: 'Barile',
    main: '#b56a38', light: '#fff8ec', dark: '#4a2b20', eye: '#2a1c18', blaze: true, socks: true, mane: 1.05, brow: '#c98a5c',
    text: 'Enorme e gentilissimo. Prova a sedersi in braccio, e non si accorge di quanto pesa.' },
};

const AGES = [ // proporzioni: cucciolo, adolescente, adulto
  { s: 0.62, L: 0.76, R: 1.02, leg: 0.66, H: 1.38, muz: 0.62, ear: 1, eye: 1.25 },
  { s: 0.84, L: 0.93, R: 0.86, leg: 1.14, H: 1.08, muz: 0.92, ear: 1.22, eye: 1.08 },
  { s: 1, L: 1, R: 1, leg: 1, H: 1, muz: 1, ear: 1, eye: 1 },
];

// Altezza di fianchi e spalle (in zampe), spostamento dei piedi, testa, rotolamento.
const POSES = {
  stand: { r: 1.14, f: 1.17, rz: 0, fz: 0, head: 0 },
  sit: { r: 0.34, f: 1.14, rz: 0.6, fz: -0.04, head: 0.05, arch: 1 },
  lie: { r: 0.3, f: 0.34, rz: 0.75, fz: 1, head: 0.05 },
  sleep: { r: 0.24, f: 0.2, rz: 0.7, fz: 1, head: -0.05, neck: 0.8 },
  bow: { r: 1.08, f: 0.42, rz: 0, fz: 0.85, head: 0.35, arch: -0.6 },
  eat: { r: 1.07, f: 0.72, rz: 0, fz: 0.3, head: -0.8, neck: 1.0 },
  paw: { r: 0.34, f: 1.14, rz: 0.6, fz: -0.04, head: 0.12, paw: 1, arch: 1 },
  zampa: { r: 1.1, f: 1.14, rz: 0, fz: 0.05, head: -0.05, paw: 0.85 }, // in piedi, con una zampa avanti
  pee: { arch: 0.8, r: 0.55, f: 1.08, rz: 0.12, fz: 0, head: 0.1 },
  su: { r: 0.95, f: 1, rz: 0.3, fz: 0.45, head: 0.1, neck: 0.15, up: 1, arch: 0.25 },
  duck: { r: 0.94, f: 0.8, rz: 0, fz: 0.05, head: -0.1, neck: 0.85, tuck: 1 }, // testa e coda basse, per passare dalla porticina
  belly: { r: 0.62, f: 0.62, rz: 0.2, fz: 0.25, head: 0.1, neck: 0.95, roll: 1 },
};
const KEYS = ['arch', 'up', 'r', 'f', 'rz', 'fz', 'head', 'neck', 'paw', 'roll', 'tuck'];
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Batuffolo di pelo riccio: tanti riccioli tondi uno accanto all'altro. */
const CURLS = Array.from({ length: 46 }, (_, i) => { const y = 1 - (i + 0.5) / 23, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
function puff(parent, r, color, x, y, z) {
  const g = new THREE.IcosahedronGeometry(r, r > 0.07 ? 9 : 6), p = g.attributes.position, n = new THREE.Vector3(), nor = [], c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    n.fromBufferAttribute(p, i).normalize(); let m = -1, near = null; for (const q of CURLS) { const d = q[0] * n.x + q[1] * n.y + q[2] * n.z; if (d > m) { m = d; near = q; } }
    const R1 = 0.34, base = 0.8, dot = m * base, t = dot + Math.sqrt(Math.max(0, dot * dot - base * base + R1 * R1)); // fin dove arriva il ricciolo in quella direzione
    c.set(n.x * t - near[0] * base, n.y * t - near[1] * base, n.z * t - near[2] * base).normalize().lerp(n, 0.35).normalize(); nor.push(c.x, c.y, c.z); p.setXYZ(i, n.x * r * t, n.y * r * t, n.z * r * t);
  }
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return mesh(parent, g, mat(color, { flatShading: false, roughness: 0.95 }), x, y, z);
}

/** Una macchia morbida per terra al posto dell'ombra vera: non pesa niente e il cane non sembra sospeso. */
const shade = (() => {
  const n = 64, px = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const r = Math.hypot((i % n + 0.5) / n * 2 - 1, (Math.floor(i / n) + 0.5) / n * 2 - 1); px.set([255, 255, 255, 255 * (1 - smooth(0.15, 1, r))], i * 4); }
  const map = new THREE.DataTexture(px, n, n); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  return new THREE.MeshBasicMaterial({ map, color: '#4a2c1a', transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
})();
/** L'occhio è una pallina sola: iride e pupilla sono cerchi disegnati dalla scheda grafica, tondi a ogni distanza. */
const eyeball = (r, iris, icy) => {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.15 }), u = { eyeR: { value: r }, irisC: { value: new THREE.Color(iris) }, ring: { value: new THREE.Vector2(icy ? 0.27 : 0.4, 0.59) } }; m.userData.own = true;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEye;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vEye; uniform float eyeR; uniform vec3 irisC; uniform vec2 ring;').replace('#include <color_fragment>', `#include <color_fragment>
      { float r = vEye.z > 0.0 ? length(vEye.xy) / eyeR : 1.0, e = fwidth(r) * 0.75 + 0.012;
        diffuseColor.rgb = mix(vec3(0.0061, 0.0033, 0.0030), irisC, smoothstep(ring.x - e, ring.x + e, r)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0116, 0.0060, 0.0052), smoothstep(ring.y - e, ring.y + e, r)); }`);
  };
  m.customProgramCacheKey = () => 'occhio'; return m;
};
const furry = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
/** Scolpire un cane è lento: le ultime forme restano in memoria. */
const carvings = new Map();
/** La stessa forma vista allo specchio: il secondo orecchio non va ricalcolato. */
function mirror(g) { const m = g.clone(); for (const k of ['position', 'normal']) { const a = m.attributes[k]; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); } const x = m.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } return m; }
function carved(key, make) { const g = carvings.get(key) || make(); carvings.delete(key); carvings.set(key, g); if (carvings.size > 24) carvings.delete(carvings.keys().next().value); return g; }

export class Dog {
  constructor(breed, stage, coat = null) {
    this.root = new THREE.Group();
    this.pose = 'stand';
    this.k = { arch: 0, up: 0, r: 1, f: 1, rz: 0, fz: 0, head: 0, neck: 0, paw: 0, roll: 0, tuck: 0 };
    this.look = null; this.joy = 0.4; this.shut = 0; this.smile = 0; this.slap = 0; this.gait = 0; this.speed = 0;
    this.pant = 0; this.jaw = 0; this.tilt = 0; this.t = Math.random() * 9; this.blink = 2; this.yap = 0; this.flip = 0; this.hop = 0; this.bend = 0; this.worm = null; this.wormK = 0; this.land = null; this.lean = 0; this.wagP = Math.random() * 6; this.wagA = 0.2; this.puff = 0; this.arms = null; this.armK = 0; this.armAt = [[0, 0, 0], [0, 0, 0]]; this.dirtU = { value: 0 }; this.gapeU = { value: 0 }; this.cross = 0; this.crossK = 0; this.moodU = { value: new THREE.Vector2() }; this.outfit = {};
    this.build(breed, stage, coat);
  }

  build(breed, stage, coat = null) {
    const dye = (COATS[breed] || {})[coat] || {}, b = { ...BREEDS[breed], ...dye }, a = AGES[stage], F = this.F = { ...faceOf(breed), ...(dye.ir ? { ir: dye.ir } : {}) };
    if (this.tiltG) { this.root.remove(this.tiltG);
      this.tiltG.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.skeleton) o.skeleton.dispose(); if (o.material && o.material.userData.own) { o.material.dispose(); } });
    }
    this.root.scale.setScalar(this.size = a.s * (b.size || 1));
    const L = b.L * a.L, R = b.R * a.R, H = b.H * a.H, leg = Math.max(b.leg * a.leg, R * 1.32), muz = b.muz * a.muz;
    Object.assign(this, { L, R, H, leg, spot: b.spot, fav: b.fav, earsUp: b.ear === 'up' || b.ear === 'bat' });
    if (!this.blob) { this.blob = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shade); this.blob.rotation.x = -Math.PI / 2; this.blob.raycast = () => {}; this.root.add(this.blob); }
    this.blob.scale.set(R * 1.75, L * 0.5 + R * 1.5, 1); this.blob.position.set(0, 0.008, L * 0.06);
    const top = this.tiltG = group(this.root), body = this.body = group(top);

    // Collo, testa, coda e zampe: qui solo le ossa, la pelle viene dopo tutta insieme
    const nl = R * 0.75 + H * 0.75, up = leg * 0.6, lo = leg * 0.56;
    const PV = this.pv = L * 0.14, hips = this.hips = group(body, 0, 0, -PV), chest = this.chest = group(body, 0, 0, PV);
    const neck = this.neck = group(chest, 0, R * 0.32, L * 0.38 - PV);
    const head = this.head = group(neck, 0, Math.sin(1) * nl + H * 0.12, Math.cos(1) * nl + H * 0.08);
    const T = { stub: [2, 0.045, 0.07, 0.2], thin: [6, 0.065, 0.034, 0.1], up: [6, 0.066, 0.036, 0.16], plume: [6, 0.075, 0.05, 0.05], curl: [8, 0.055, 0.046, 0.42] }[b.tail];
    const [TN, tl, tr] = [T[0], T[1] * a.L, T[2] * a.R * (b.thick || b.thin || 1)], ty = R * 0.48, tz = -L * 0.5;
    let link = group(hips, 0, ty, tz + PV);
    this.tail = [link]; this.tailBend = T[3];
    for (let i = 1; i < TN; i++) this.tail.push(link = group(link, 0, 0, -tl));
    this.legs = [];
    for (const hind of [true, false]) for (const s of [-1, 1]) {
      const r = R * (hind ? 0.42 : 0.38), upper = group(top), lower = group(upper, 0, -up, 0), foot = group(lower, 0, -lo, 0);
      this.legs.push({ upper, lower, foot, hind, s, up, lo, r, x: s * R * (hind ? 0.58 : 0.54), sole: r * 0.36 });
    }

    // Forme da fondere: [da, a, raggio, raggio, osso, quanto si fonde, larghezza]
    const fluff = b.mane || (b.tail === 'plume' || b.tail === 'curl' ? 1.06 : 1), K = R * 0.42;
    // Osso 0 la pancia, 1 il collo, 2 la testa, 3 il bacino, 4 il petto. Torace profondo, vita più stretta
    // Il busto è un tubo solo, con il raggio che cambia dolcemente: niente giunte, niente gonfiori
    const ends = [-L * 0.37, L * 0.36], line = (u) => R * (0.1 - 0.06 * u * u), wide = (u) => R * (0.825 + (0.045 + (fluff - 1) * 0.8) * u * u * (3 - 2 * u));
    const S = [0, 1, 2].map((i) => { const a = i / 3, c = (i + 1) / 3, at = (u) => [0, line(u), ends[0] + (ends[1] - ends[0]) * u]; return Object.assign([at(a), at(c), wide(a), wide(c), [3, 0, 4][i], R * 0.03], { bone: i > 0 }); });
    S[0].shape = (x, y, z) => { const u = Math.max(0, Math.min(1, (z - ends[0]) / (ends[1] - ends[0]))), dy = y - line(u), dz = z - ends[0] - (ends[1] - ends[0]) * u; return Math.sqrt(x * x + dy * dy + dz * dz) - wide(u); };
    S.push([[0, R * 0.26, L * 0.35], [0, R * 0.32 + Math.sin(1) * nl, L * 0.38 + Math.cos(1) * nl], R * 0.74 * (b.mane || 1), H * 0.6 * (b.mane || 1), 1, K]);
    const nape = H * 0.8 * Math.min(1, F.w, F.h * 1.08, F.d * 1.08), skull = [0, R * 0.32 + head.position.y, L * 0.38 + head.position.z];
    S.push([[0, skull[1], skull[2] - H * 0.22], [0, skull[1] + H * 0.02, skull[2] - H * 0.13], nape, nape, 2, H * 0.7, 1.05]); // dietro la faccia: raccorda la nuca
    const bones = [body, neck, head, hips, chest], rest = [[0, 0, 0], [0, R * 0.32, L * 0.38], skull, [0, 0, -PV], [0, 0, PV]];
    for (const l of this.legs) {
      const n = bones.length, z = (l.hind ? -1 : 1) * L * 0.4, { x, r } = l;
      bones.push(l.upper, l.lower, l.foot); rest.push([x, 0, z], [x, -up, z], [x, -up - lo, z]);
      if (l.hind) S.push([[x * 0.9, R * 0.06, z + L * 0.01], [x, -up * 0.45, z], r * 1.08, r * 0.92, n, K * 0.75, 0.9], [[x, -up * 0.45, z], [x, -up, z], r * 0.94, r * 0.62, n, r * 0.4]);
      else S.push([[x * 1.02, R * 0.12, z - L * 0.03], [x * 1.02, -up * 0.5, z], r * 0.86, r * 0.78, n, K * 0.75, 0.86], [[x * 1.02, -up * 0.5, z], [x, -up, z], r * 0.8, r * 0.62, n, r * 0.4]);
      S.push([[x, -up, z], [x, -up - lo * 0.92, z], r * 0.62, r * 0.5, n + 1, r * 0.35], [[x, -up - lo + r * 0.14, z], [x, -up - lo + r * 0.08, z + r * 0.66], r * 0.5, r * 0.47, n + 2, r * 0.3, 1.34]);
    }
    const plump = b.tail === 'plume' ? [0.9, 1.05, 1.15, 1.1, 0.9, 0.62, 0.34] : b.tail === 'curl' ? [1, 1.06, 1.08, 1.04, 0.96, 0.84, 0.68, 0.5, 0.32] : b.tail === 'stub' ? [1, 0.9, 0.6] : [1, 0.92, 0.83, 0.73, 0.62, 0.5, 0.36];
    for (let i = 0; i < TN; i++) {
      S.push([[0, i ? ty : ty * 0.8, i ? tz - i * tl : -L * 0.42], [0, ty, tz - (i + 1) * tl], tr * plump[i], tr * plump[i + 1], bones.length, i ? tr * 0.03 : R * 0.3]);
      bones.push(this.tail[i]); rest.push([0, ty, tz - i * tl]);
    }
    // Pelo lungo: ciocche a punta, di lunghezze diverse, sul petto, sotto la pancia, dietro le zampe e lungo la coda
    const wool = b.wool || 0, lock = (p, q, r, bone, k = 0.14, tip = 0.05) => S.push([p, q, r, R * tip, bone, R * k]);
    if (wool) {
      const w = 0.5 + 0.5 * wool, cz = L * 0.36, on = (x, y, out) => [x * R, y * R, cz + Math.sqrt(Math.max(0.04, 0.76 - x * x - y * y)) * R * out];
      // Petto: tre file che si coprono, la punta scende e resta vicina al corpo
      const bib = [[0, 0.24, 0.62], [-0.34, 0.16, 0.58], [0.34, 0.16, 0.62], [-0.18, -0.08, 0.66], [0.19, -0.06, 0.6], [-0.5, -0.14, 0.52], [0.5, -0.14, 0.58], [0.01, -0.34, 0.5], [-0.32, -0.36, 0.42], [0.33, -0.34, 0.46]];
      for (const [x, y, l] of bib) { const a = on(x, y, 0.7), t = on(x, y, 1)[2]; lock(a, [a[0] * 1.02, a[1] - l * w * R, Math.max(a[2], t - R * 0.06) + R * (y < -0.2 ? -0.04 : 0)], R * 0.31, 4, 0.15, 0.055); }
      // Pancia: un bordo solo, appena frastagliato, che sale verso le zampe dietro
      if (wool > 0.5) { const teeth = [0.5, 1, 0.55, 0.85, 0.4, 0.9, 0.5, 0.75, 0.35, 0.7, 0.45];
        S.push([[0, -R * 0.3, L * 0.24], [0, -R * 0.2, -L * 0.24], R * (0.5 + 0.1 * w), R * 0.46, 0, R * 0.3, 1.15]);
        for (const s of [-1, 1]) teeth.forEach((t, n) => { const u = n / 10, z = L * (0.25 - 0.46 * u), y = -0.88 - 0.1 * w + 0.24 * u; lock([s * R * 0.34, y * R + R * 0.34, z + R * 0.1], [s * R * 0.36, (y - 0.3 * t * w) * R, z - R * 0.24], R * 0.24, 0, 0.12, 0.05); });
      }
      for (const l of this.legs) { const z = (l.hind ? -1 : 1) * L * 0.4, n = bones.indexOf(l.upper), q = l.r;
        if (l.hind) for (const [a, c, d, e] of [[-0.1, 0.24, 1.16, 0.6], [0.1, 0.44, 1.2, 0.56], [0.3, 0.64, 1.1, 0.5], [0.5, 0.84, 0.92, 0.44], [0.68, 1.0, 0.74, 0.38]]) lock([l.x, -up * a, z - q * 0.4], [l.x * 1.03, -up * c, z - q * (0.55 + (d - 0.3) * w)], q * e, n, 0.18);
        else if (wool > 0.5) for (const [a, c, d] of [[0.3, 0.62, 1.12], [0.48, 0.8, 1.0], [0.64, 0.95, 0.9], [0.8, 1.1, 0.76]]) lock([l.x, -up * a, z - q * 0.15], [l.x, -up * c, z - q * (0.55 + (d - 0.1) * w)], q * 0.46, n, 0.14); }
      if (b.tail === 'plume') { // frangia: le ciocche si coprono una con l'altra, come una piuma
        for (let i = 1; i < TN; i++) for (const h of [0, 0.5]) lock([0, ty - tr * 0.35, tz - (i + h - 0.2) * tl], [0, ty - tr * (0.85 + (h ? 0.5 : 0.7) * w) * plump[i], tz - (i + h + 0.85) * tl], tr * plump[i] * 0.86, bones.indexOf(this.tail[i]), 0.2, 0.05);
      }
    }
    const look = { base: b.main, light: b.light, dark: b.dark }, sock0 = -Math.max(R * 0.95, up * 0.85), skinM = bodyCoat({
      ...look, R, L, up, lo, saddle: +!!b.saddle, mask: +!!b.mask, socks: +!!b.socks, sock0, sock1: sock0 - lo * 0.4, tailStep: tl, tailN: TN, tip: +!!b.socks, spots: b.spots || 0, foot: this.legs[0].r, under: wool > 0.5 ? 1.12 : 0.66, scarf: F.scarf || 0 }, this.dirtU);
    const hide = this.hide = new THREE.SkinnedMesh(carved(`${breed}${stage}`, () => sculpt(S, R * 0.1, R * 0.24)), skinM);
    hide.bind(new THREE.Skeleton(bones, rest.map(([x, y, z]) => new THREE.Matrix4().makeTranslation(-x, -y, -z))), new THREE.Matrix4());
    hide.castShadow = hide.receiveShadow = true; hide.boundingSphere = new THREE.Sphere(new THREE.Vector3(), (L + leg + H * 4) * 1.5); top.add(hide);
    this.shape = field([...S.slice(0, 5)]); this.neckRest = rest[1]; this.nl = nl;
    // Sagoma invisibile per sentire le carezze sul corpo
    const touch = mesh(body, new THREE.CapsuleGeometry(R * 0.98, L * 0.75, 4, 10), '#ffffff'); touch.rotation.x = Math.PI / 2; touch.visible = false; touch.userData.part = 'body';

    const M = H * (0.78 + muz * (0.75 - 0.19 * Math.max(0, Math.min(1, (b.muz - 0.42) / 0.3))));
    const skullS = skullOf(F, H, M), front = (x, y) => seek(skullS, [x * H, y * H, H * 3], [0, 0, -1]), bald = F.fur ? skullOf({ ...F, fur: 0 }, H, M) : skullS, side = (s, y, z) => seek(bald, [s * H * 3, y * H, z * H], [-s, 0, 0]), tint = b.mask ? b.dark : b.main;
    this.mug = mesh(head, carved(`testa ${breed}${stage}`, () => { const g = sculpt(skullS, H * (F.fur || F.flew || F.ruff ? 0.06 : 0.07), H * 0.1); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); return g; }),
      faceCoat({ tuft: b.curly ? 1 : 0, barry: F.barry || 0, base: tint, light: b.snout || b.light, dark: b.dark, spots: b.spots || 0, H, cheek: b.cheek || (b.mask ? 0.3 : b.blaze ? 0.68 : 0.78), blaze: b.blaze ? F.bw : 0, tipZ: M / H, noseY: front(0, F.my + F.m1 * 0.62)[0][1] / H - 0.03, smile: Math.min(0.15, (F.jx + F.jo) * 0.36), soft: F.soft, slope: F.slope, ring: F.ring, eyeX: F.ex, eyeY: F.ey }, this.dirtU, this.gapeU, this.moodU)); this.mug.userData.part = 'head';
    // Naso: poggia sulla punta del muso, tutto fuori
    const tipN = front(0, F.my + F.m1 * 0.62)[0], nose = ball(head, H * 0.155 * F.no, mat('#2b2024', { roughness: 0.3, flatShading: false }), 0, tipN[1], tipN[2] - H * 0.035);
    nose.scale.set(1.2, 0.86, 0.6); nose.userData.part = 'head';
    // Lingua: esce dal sorriso (che è disegnato sul muso) e penzola davanti al mento
    const lipZ = front(0, F.jy - F.jo * 0.55)[0][2], jaw = this.jawG = group(head, 0, (F.jy - 0.11) * H, lipZ + H * 0.05); jaw.rotation.x = 0.16;
    const pink = mat('#f2788a', { flatShading: false, roughness: 0.6 }), tg = this.tongue = group(jaw);
    const lick = mesh(tg, new THREE.SphereGeometry(H * 0.1, 18, 12), pink, 0, -H * 0.075, 0); lick.scale.set(1, 1.15, 0.42); lick.castShadow = false;
    const root = mesh(tg, new THREE.SphereGeometry(H * 0.1, 18, 12), pink, 0, -H * 0.01, -H * 0.02); root.scale.set(0.98, 0.7, 0.4); root.castShadow = false;
    const fold = mesh(tg, new THREE.CapsuleGeometry(H * 0.007, H * 0.09, 3, 6), mat('#cf5a70', { flatShading: false }), 0, -H * 0.055, H * 0.041); fold.castShadow = false;
    this.mouth = group(head, 0, -H * 0.42, M * 0.92); const nosy = b.spots ? b.light : tint;

    // Occhi
    const er = H * 0.17 * a.eye * F.ez, icy = F.ir === '#4aa3df';
    this.eyes = [-1, 1].map((s) => {
      const [p, n] = front(s * F.ex, F.ey), e = group(head, p[0], p[1], p[2] - er * 0.12);
      e.rotation.set(Math.max(-0.3, -n[1] * 0.4), Math.atan2(n[0], n[2]) * 0.72, 0);
      const open = group(e), put = (r2, c, z, flat = 0.6) => { const o = mesh(open, new THREE.SphereGeometry(r2, 20, 14), c, 0, 0, z); o.scale.z = flat; o.castShadow = false; return o; };
put(er, eyeball(er, F.ir, icy), 0, 0.62);
      const shine = new THREE.MeshBasicMaterial({ color: '#ffffff' });
      mesh(open, new THREE.SphereGeometry(er * 0.25, 10, 8), shine, -er * 0.28, er * 0.32, er * 0.56).castShadow = false;
      mesh(open, new THREE.SphereGeometry(er * 0.12, 8, 6), shine, er * 0.3, -er * 0.28, er * 0.58).castShadow = false;
      if (F.lid) { const l = mesh(open, new THREE.SphereGeometry(er * 1.09, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(b.lid || nosy, { flatShading: false, roughness: 0.85 })); l.rotation.set(-1.25 + F.lid * 1.3, 0, 0); const t = group(open); t.add(l); t.rotation.z = -s * F.sad; t.scale.z = 0.7; l.castShadow = false; }
      // Arco dell'occhio chiuso e contento
      const arc = mesh(e, new THREE.TorusGeometry(er * 0.8, er * 0.15, 6, 14, Math.PI), '#2b2024', 0, -er * 0.35, er * 0.28);
      arc.castShadow = false;
      const brow = ball(e, er * 0.4, b.brow || (b.mask || b.saddle || breed === 'bassotto' ? b.light : b.dark), -s * er * 0.1, er * 1.45, -er * 0.1);
      brow.scale.set(1.3, 0.55, 0.5); brow.rotation.z = -s * F.sad * 0.8; brow.castShadow = false;
      return { at: e, open, arc, brow, y: er * 1.5, s, tilt: brow.rotation.z, bz: brow.position.z };
    });

    // Orecchie
    const E = { l: 1, w: 1, tip: 0.1, out: 0.22, y: 0.5, z: -0.12, ...b.earF }, es = H * a.ear * (b.es || 1), upright = this.earsUp, earC = b.earC || (upright ? b.main : b.saddle ? b.main : b.dark), inC = b.earIn || '#eeb09c';
    this.ears = [-1, 1].map((s) => {
      const at = upright ? [s * H * F.w * 0.56, H * F.h * 0.68, -H * 0.12] : side(s, E.y, E.z)[0], e = group(head, at[0] - (upright ? 0 : s * H * (b.ear === 'drop' && !E.wool ? 0.15 : 0.06)), at[1], at[2]), inner = group(e);
      if (b.ear === 'puff') {
        for (const [y, r] of [[-0.05, 0.3], [-0.45, 0.4], [-0.88, 0.44]]) puff(inner, es * r, b.dark, s * es * 0.08, y * es, 0).userData.part = 'ear';
        e.userData.rest = s * 0.1;
      } else if (upright) { // dritte: base larga, punta arrotondata, un po' a coppa
        inner.rotation.set(-Math.PI / 2 - 0.05, 0, 0); const w = E.w, l = E.l, t = E.tip, cup = (o, k) => { const g = o.geometry, q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + k * q.getX(i) ** 2 / es);
          g.computeVertexNormals(); o.userData.part = 'ear'; };
        const P = [[-0.2, 0.42 * w, 0.17], [0.2 * l, 0.41 * w, 0.14], [0.52 * l, 0.2 * w + t, 0.105], [0.8 * l, 0.03 * w + t, 0.075], [0.93 * l, t * 0.72, 0.06], [0.985 * l, t * 0.36, 0.045]];
        if (E.jag) { // il bordo esterno, in basso, è fatto di pelo: due ciocche ricavate nella forma stessa dell'orecchio
          const mix3 = (z) => { let n = 0; while (n < 4 && z > P[n + 1][0]) n++; const A = P[Math.max(0, n - 1)], B = P[n], C = P[n + 1], D = P[Math.min(5, n + 2)], q = Math.max(0, Math.min(1, (z - B[0]) / (C[0] - B[0]))); return [1, 2].map((k) => B[k] + 0.5 * q * (C[k] - A[k] + q * (2 * A[k] - 5 * B[k] + 4 * C[k] - D[k] + q * (3 * (B[k] - C[k]) + D[k] - A[k])))); };
          const tooth = (z) => { let o = 0; for (const [a, b, h] of [[-0.3, -0.03, 0.1], [-0.08, 0.17, 0.085]]) { const q = (z - a) / (b - a); if (q > 0 && q < 1.25) o = Math.max(o, h * (q < 1 ? q * q * (1.6 - 0.6 * q) : Math.max(0, 1 - (q - 1) * 4) ** 1.5)); } return o * E.jag; };
          const rows = [], N = 16; for (let n = 0; n <= N; n++) { const z = -0.2 + (0.985 * l + 0.2) * n / N, [W, T] = mix3(z); rows.push([es * z, es * W, es * T]); }
          const o = skin(inner, rows, 9, earC), q = o.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i) / es; if (s * x > 0) { const e = Math.min(1, Math.abs(x) / es / Math.max(0.05, mix3(z)[0])); q.setX(i, x + s * es * tooth(z) * e ** 4); q.setY(i, q.getY(i) * (1 - 0.3 * e ** 4)); } }
          cup(o, -0.35);
        } else cup(skin(inner, P.map((p) => p.map((v) => v * es)), 10, earC), -0.35);
        cup(skin(inner, [[0, es * 0.27 * w, es * 0.05], [es * 0.24 * l, es * 0.26 * w, es * 0.05], [es * 0.5 * l, es * (0.1 * w + t * 0.7), es * 0.035], [es * 0.72 * l, es * t * 0.6, es * 0.02]], 10, inC, 0, -es * 0.105, es * 0.02), -0.4);
        inner.rotation.y = -s * 0.22; e.userData.rest = -s * E.out;
      } else if (b.ear === 'button') { // piccole, piegate in avanti (il carlino)
        inner.rotation.set(Math.PI / 2, 0, 0); const w = E.w, l = E.l, f = E.fwd || 0;
        const o = skin(inner, [[-es * 0.04, es * 0.09, es * 0.2 * w, -es * 0.02], [es * 0.12 * l, es * 0.1, es * 0.31 * w, 0], [es * 0.45 * l, es * 0.085, es * 0.4 * w, es * f * 0.4], [es * 0.85 * l, es * 0.075, es * 0.38 * w * (1 - (E.point || 0) * 0.45), es * f * 0.8], [es * 1.1 * l, es * 0.05, es * 0.2 * w * (1 - (E.point || 0) * 0.5), es * f]], 10, earC), q = o.geometry.attributes.position;
        // Quanto sporge la guancia a ogni altezza: l'orecchio ci si appoggia sopra, senza affondare
        const rest = []; let far = 0; for (let k = 0; k <= 12; k++) { let x = 0; for (const c of [-0.25, 0, 0.25]) { const g = side(s, at[1] / H - k / 12 * es * l * 1.15 / H + (E.up || 0), at[2] / H + (c * w + f * k / 12) * es / H)[0]; if (s * g[0] > 0 && s * g[0] < H * 1.6) x = Math.max(x, s * g[0]); } far = Math.max(x, far * 0.985); rest.push(far - Math.abs(at[0]) + H * 0.09); }
        for (let i = 1; i < 12; i++) rest[i] = (rest[i - 1] + rest[i] * 2 + rest[i + 1]) / 4;
        for (let i = 0; i < q.count; i++) { const u = Math.max(0, q.getZ(i) / (es * l)), v = q.getY(i) / es, g = Math.min(11.99, u / 1.15 * 12), j = Math.floor(g), out = rest[j] + (rest[j + 1] - rest[j]) * (g - j); q.setX(i, q.getX(i) + s * (Math.max(0, out) * Math.min(1, 0.6 + u * 2) + es * ((E.lift || 0.06) * Math.sin(Math.min(1, u * 1.6) * Math.PI) - 0.16 * v * v))); }
        o.geometry.computeVertexNormals(); o.userData.part = 'ear'; e.userData.rest = s * (E.out - 0.18); if (E.up) { inner.position.y = es * E.up; }
      } else if (E.wool) { // pelose: continuano la curva della testa e scendono morbide lungo la guancia
        const l = E.l, w = E.w, f = E.fwd || 0, Y = [0.06, -0.14, -0.4, -0.68, -0.92].map((v) => v * es * l), thin = E.bulge ? 0.46 : 0.3, Rz = (E.full ? [0.18, 0.28, 0.35, 0.39, 0.34] : [0.2, 0.3, 0.37, 0.35, 0.22]).map((v) => v * es * w), Zc = (y) => f * es * Math.min(1, Math.max(0, -y / (es * l)));
        let far = 0; const Xs = Y.map((y, n) => { let x = 0; for (const c of [-0.6, 0, 0.6]) { const g = side(s, (at[1] + y) / H, (at[2] + Zc(y) + c * Rz[n]) / H)[0]; if (s * g[0] > 0 && s * g[0] < H * 1.6) x = Math.max(x, s * g[0]); } far = Math.max(x, far * 0.97); return far + es * ([-0.1, -0.03, 0.075, 0.09, 0.09][n] + (E.bulge || 0) * (E.full ? [0.1, 0.55, 0.95, 1.12, 1.05] : [0.1, 0.62, 1, 0.92, 0.35])[n]) - Math.abs(at[0]); });
        const X = (y, z) => { const v = (z - Zc(y)) / (es * w), dip = es * (E.bulge ? 0.95 : 0.75) * v * v * smooth(-0.62, -0.1, y / (es * l)); if (y > Y[1]) return Xs[1] + (Xs[0] - Xs[1]) * (y - Y[1]) / (Y[0] - Y[1]) - Math.max(0, y - Y[0]) * 1.8 - dip; let n = 1; while (n < 3 && y < Y[n + 1]) n++; const q = Math.max(0, Math.min(1.3, (Y[n] - y) / (Y[n] - Y[n + 1]))); if (E.bulge) { const A = Xs[n - 1], B = Xs[n], C = Xs[n + 1], D = Xs[Math.min(4, n + 2)]; return B + 0.5 * q * (C - A + q * (2 * A - 5 * B + 4 * C - D + q * (3 * (B - C) + D - A))) - dip; } return Xs[n] + (Xs[n + 1] - Xs[n]) * smooth(0, 1, q) - dip; }, flat = [];
        for (let n = 0; n < 4; n++) flat.push([[0, Y[n], Zc(Y[n])], [0, Y[n + 1], Zc(Y[n + 1])], Rz[n], Rz[n + 1], 0, es * 0.03]);
        // Ciuffetti sul bordo per chi ha il pelo lungo: davanti, dietro e in punta
        for (const [y, z, y2, z2, r] of [[-0.22, 0.16, -0.5, 0.44, 0.15], [-0.46, 0.2, -0.78, 0.45, 0.15], [-0.7, 0.14, -1.02, 0.31, 0.15], [-0.14, -0.14, -0.4, -0.43, 0.15], [-0.38, -0.2, -0.68, -0.49, 0.15], [-0.64, -0.16, -0.95, -0.38, 0.15], [-0.8, 0.02, -1.2, 0.08, 0.17], [-0.78, -0.08, -1.12, -0.17, 0.15]])
          flat.push([[0, y * es * l, Zc(y * es * l) + z * es * w], [0, y2 * es * l, Zc(y2 * es * l) + z2 * es * w], r * es, es * 0.055, 0, es * 0.09]);
        // Una foglia sola: si disegna piatta e poi si piega sulla testa
        const leaf = field(flat), xs = [Math.min(...Xs) - es * 0.3, Math.max(...Xs)].map((v) => v * s), y1 = -es * l * 1.25, Q = [Object.assign([[Math.min(...xs), y1, -0.6 * es * w], [Math.max(...xs), Y[0] + es * 0.12, (0.6 * w + Math.max(0, f)) * es], es * 0.12, es * 0.12, 0, es * 0.02], { shape: (x, y, z) => { const e = es * 0.004, t = thin * (0.6 + 0.4 * smooth(0.1, -0.4, y / (es * l))), X0 = (x - s * X(y, z)) / t, d = leaf(X0, y, z), a = Math.min(1, Math.abs(leaf(X0 + e, y, z) - d) / e); return Math.max(d / Math.sqrt(a * a / t / t + 1 - a * a), H * 0.3 - s * (x + at[0])); } })]; // mai oltre la cima della testa
        const g = carved(`orecchio ${breed}${stage}${coat}${s}`, () => { const twin = carvings.get(`orecchio ${breed}${stage}${coat}${-s}`); if (twin) return mirror(twin); // in cima è del colore della testa, poi sfuma nel suo
          const q = sculpt(Q, es * (E.bulge ? 0.048 : 0.055), es * 0.1), pp = q.attributes.position, A = new THREE.Color(nosy), B = new THREE.Color(earC), c = new THREE.Color(), col = []; for (let k = 0; k < pp.count; k++) { c.copy(A).lerp(B, b.spots ? 1 : smooth(-0.02, -0.42, pp.getY(k) / (es * l))); col.push(c.r, c.g, c.b); }
          q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.deleteAttribute('skinIndex'); q.deleteAttribute('skinWeight'); return q; });
        mesh(inner, g, furry).userData.part = 'ear'; e.userData.rest = 0;
      } else { // a penzoloni: escono dalla testa, girano e scendono appoggiate alla guancia
        inner.rotation.set(Math.PI / 2, 0, 0); const w = E.w, l = E.l, f = E.fwd || 0;
        // Stretta dove nasce, larga e tonda in basso
        const pt = 1 - (E.point || 0) * 0.4, o = skin(inner, [[-es * 0.06, es * 0.05, es * 0.14 * w, -es * 0.03], [es * 0.05 * l, es * 0.08, es * 0.24 * w, -es * 0.02], [es * 0.2 * l, es * 0.095, es * 0.31 * w, 0], [es * 0.48 * l, es * 0.095, es * 0.385 * w, es * f * 0.4], [es * 0.78 * l, es * 0.085, es * 0.37 * w * pt, es * f * 0.75], [es * 1.0 * l, es * 0.07, es * 0.26 * w * pt, es * f * 0.95], [es * 1.1 * l, es * 0.05, es * 0.14 * w * pt, es * f]], 10, earC), q = o.geometry.attributes.position;
        // Quanto sporge la guancia a ogni altezza: l'orecchio ci si appoggia sopra, senza affondare
        const rest = []; let far = 0; for (let k = 0; k <= 12; k++) { let x = 0; for (const c of [-0.25, 0, 0.25]) { const g = side(s, at[1] / H - k / 12 * es * l * 1.15 / H + (E.up || 0), at[2] / H + (c * w + f * k / 12) * es / H)[0]; if (s * g[0] > 0 && s * g[0] < H * 1.6) x = Math.max(x, s * g[0]); } far = Math.max(x, far * 0.985); rest.push(far - Math.abs(at[0]) + H * (E.gap ?? 0.17)); }
        for (let i = 1; i < 12; i++) rest[i] = (rest[i - 1] + rest[i] * 2 + rest[i + 1]) / 4;
        for (let i = 0; i < q.count; i++) { const u = Math.max(0, q.getZ(i) / (es * l)), v = q.getY(i) / es, g = Math.min(11.99, u / 1.15 * 12), j = Math.floor(g), out = rest[j] + (rest[j + 1] - rest[j]) * (g - j); q.setX(i, q.getX(i) + s * (Math.max(0, out) * smooth(-0.12, 0.42, u) + es * ((E.lift || 0.02) * Math.sin(Math.min(1, u * 1.6) * Math.PI) + (E.free || 0) * u * u - 0.09 * v * v))); }
        o.geometry.computeVertexNormals(); o.userData.part = 'ear'; e.userData.rest = s * (E.out - 0.18); if (E.up) { inner.position.y = es * E.up; }
      }
      e.userData.s = s;
      return e;
    });

    // Pompon: ciuffo in testa, caviglie e coda
    this.topknot = null;
    if (b.curly) {
      this.topknot = puff(head, H * 0.86, b.main, 0, H * 0.5, -H * 0.3); this.topknot.scale.set(1.1, 0.88, 0.95); this.topknot.userData.part = 'head';
      for (const l of this.legs) puff(l.lower, l.r * 0.95, b.main, 0, -lo * 0.62, 0).userData.part = 'leg';
      puff(this.tail[TN - 1], R * 0.45, b.main, 0, 0, -tl * 1.4).userData.part = 'tail';
    }

    this.parts = [];
    top.traverse((o) => { if (o.userData.part) this.parts.push(o); });
    this.rinsed(0); this.fit(); this.wear(this.outfit);
  }

  /** Lava il punto toccato: `hit` è il tocco sul cane, `r` quanto è largo, `k` fin dove si pulisce (1 del tutto). */
  wipe(hit, r, k) {
    const face = hit.object !== this.hide && this.head.getObjectById(hit.object.id), m = face ? this.mug : this.hide, p = (face ? this.head : this.body).worldToLocal(hit.point.clone()), at = m.geometry.attributes.position; r /= this.size;
    const w = m.geometry.attributes.wiped || (m.geometry.setAttribute('wiped', new THREE.BufferAttribute(new Float32Array(at.count), 1).setUsage(THREE.DynamicDrawUsage)), m.geometry.attributes.wiped);
    // In verticale arriva più lontano: così l'acqua e il sapone colano anche lungo le zampe
    for (let i = 0; i < at.count; i++) { const x = (at.getX(i) - p.x) * 0.45, y = (at.getY(i) - p.y) * (at.getY(i) < p.y ? 0.35 : 0.9), z = at.getZ(i) - p.z, d = Math.sqrt(x * x + y * y + z * z) / r; if (d < 1) { const v = k * Math.min(1, (1 - d) * 2.2); if (v > w.array[i]) w.array[i] = v; } } w.needsUpdate = true;
  }
  /** Porta tutto il pelo verso il pulito (1) o azzera il conto (0). */
  rinsed(v) { for (const m of [this.hide, this.mug]) { const w = m.geometry.attributes.wiped; if (!w) { if (v) this.wipe({ object: m, point: new THREE.Vector3(0, -99, 0) }, 0.01, 0); continue; } for (let i = 0; i < w.count; i++) w.array[i] = v ? Math.max(v, w.array[i]) : 0; w.needsUpdate = true; } }

  /** Collare e accessori: { collar, neck, head }. */
  wear(outfit) {
    this.outfit = { ...outfit };
    for (const g of this.worn || []) { g.removeFromParent(); g.traverse((o) => o.geometry && o.geometry.dispose()); }
    this.worn = dress(this, this.outfit); if (this.topknot) this.topknot.visible = !this.outfit.head;
  }

  /** Prova ogni posa e misura quanto alzare il corpo perché niente attraversi il pavimento. */
  fit() {
    const keep = { pose: this.pose, k: { ...this.k }, t: this.t, look: this.look }, pos = this.root.position.clone(), rot = this.root.rotation.y;
    this.lift = {}; this.up = 0; this.eatNeck = 1; this.look = null; this.root.position.set(0, 0, 0); this.root.rotation.y = 0;
    const lowest = (pose) => {
      this.pose = pose; this.update(9); this.root.updateMatrixWorld(true);
      let m = 9; const v = new THREE.Vector3();
      this.tiltG.traverse((o) => { if (!o.isMesh || !o.visible) return; const n = o.geometry.attributes.position.count; for (let i = 0; i < n; i += 7) m = Math.min(m, o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).y); });
      return m;
    };
    // Mangiando il muso arriva alla ciotola, non al pavimento
    const muzzle = () => { lowest('eat'); return this.mouth.getWorldPosition(new THREE.Vector3()).y; };
    while (this.eatNeck > -0.4 && muzzle() < 0.17) this.eatNeck -= 0.1;
    for (const p in POSES) { this.up = 0; this.lift[p] = 0; const m = lowest(p); this.lift[p] = Math.max(0, 0.002 - m) / this.size; }
    { this.up = 0; lowest('duck'); const v = new THREE.Vector3(); let top = 0; this.tiltG.traverse((o) => { if (!o.isMesh || !o.visible) return; const n = o.geometry.attributes.position.count; for (let i = 0; i < n; i += 5) top = Math.max(top, o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).y); }); this.duckTop = top + this.lift.duck * this.size; }
    Object.assign(this, keep); this.up = 0; this.root.position.copy(pos); this.root.rotation.y = rot;
  }

  /** Punto del mondo dove si trova la testa. */
  headAt(v = new THREE.Vector3()) { return this.head.getWorldPosition(v); }

  update(dt) {
    this.t += dt;
    const p = POSES[this.low && this.pose === 'stand' ? 'duck' : this.pose], k = this.k, { L, R, leg, t } = this;
    for (const q of KEYS) k[q] = damp(k[q], q === 'neck' && this.pose === 'eat' ? this.eatNeck : p[q] || 0, q === 'roll' ? 6 : 8, dt);
    this.up = damp(this.up, this.lift[this.pose], 8, dt);

    // Corpo: fianchi e spalle danno altezza e inclinazione
    // Fasi che avanzano poco alla volta: se cambia l'umore cambia il ritmo, senza scatti
    this.puff += dt * (this.pant > 0.3 ? 8 : this.pose === 'sleep' ? 1.6 : 2.6); const breathe = Math.sin(this.puff) * 0.006;
    const bounce = Math.abs(Math.sin(this.gait)) * Math.min(1, this.speed) * leg * 0.16;
    const low = R * 1.06 / leg; // la pancia non attraversa il pavimento
    const zr = -L * 0.4, span = L * 0.8, { land, size, root } = this, dir = Math.cos(root.rotation.y), under = (f, z) => (land ? (f(root.position.z + dir * z * size) - root.position.y) / size : 0);
    // Sulle scale ogni zampa ha il suo scalino e il corpo segue la pendenza
    const gr = land ? under(land.line, zr) : 0, gf = land ? under(land.line, zr + Math.cos(this.lean) * span) : 0, clear = land ? R * 0.45 * Math.abs(Math.sin(this.lean)) : 0;
    const stub = Math.min(1, 0.3 / leg); // in piedi, chi ha le zampe lunghe piega le ginocchia
    const hr = Math.max(low, k.r * (1 - k.up * (1 - Math.max(0.74, stub)))) * leg + bounce + gr + clear; let hf = Math.max(low, k.f) * leg + bounce + gf + clear; hf += (hr + span * 0.95 - hf) * k.up; // in piedi: le spalle stanno sopra i fianchi, qualunque sia la razza
    let pitch = Math.asin(Math.max(-0.75, Math.min(0.85 + 0.1 * k.up, (hf - hr) / span))); if (land) pitch = this.lean + (pitch - this.lean) * Math.min(0.5, dt * 14); this.lean = pitch;
    const cy = (hr + hf) / 2, cz = zr + Math.cos(pitch) * span / 2;
    this.body.position.set(0, cy + breathe, cz);
    this.body.rotation.x = -pitch;
    this.wagP += dt * (4 + this.joy * 7.5); this.wagA = damp(this.wagA, this.pose === 'sleep' ? 0.04 : 0.12 + this.joy * 0.55, 5, dt); const wag = Math.sin(this.wagP) * this.wagA;
    this.body.rotation.y = wag * 0.07 * this.joy * (1 - k.tuck);
    // La schiena: seduto fa la curva, camminando ondeggia appena, nel verme l'onda la attraversa tutta
    const step = Math.sin(this.gait * 2) * 0.05 * Math.min(1, this.speed), side = Math.sin(this.gait) * 0.07 * Math.min(1, this.speed); let ah = -0.5 * k.arch + step, ac = -0.16 * k.arch - step;
    this.wormK = damp(this.wormK, this.worm === null ? 0 : 1, 10, dt); const wk = this.wormK; let roll0 = null;
    if (wk > 0.001) {
      if (this.worm !== null) this.wormAt = this.worm; const f = this.wormAt, A = 0.62, tc = A * Math.sin(f), tm = A * 0.8 * Math.sin(f - 1.35), th = A * Math.sin(f - 2.7), pv = this.pv, q = L * 0.3, up1 = pv * Math.sin(tm) + q * Math.sin(tc), up2 = -pv * Math.sin(tm) - q * Math.sin(th);
      const y0 = R * 1.0 + Math.max(0, -Math.min(up1, up2, 0)); this.body.position.y += (y0 - this.body.position.y) * wk; this.body.position.z += (0 - this.body.position.z) * wk; this.body.rotation.x += (-tm - this.body.rotation.x) * wk; ac += (-(tc - tm) - ac) * wk; ah += (-(th - tm) - ah) * wk; roll0 = { tc, th, f };
    }
    this.hips.rotation.set(ah, side, 0); this.chest.rotation.set(ac, -side, 0);
    if (Math.abs(ah) + Math.abs(ac) > 0.01 && wk < 0.5) { // la schiena curva sposta fianchi e spalle: il corpo si rimette in modo che stiano all'altezza giusta
      const d = L * 0.4 - this.pv, yH = d * Math.sin(ah), zH = -this.pv - d * Math.cos(ah), yC = -d * Math.sin(ac), zC = this.pv + d * Math.cos(ac), len = Math.hypot(yC - yH, zC - zH), a = Math.asin(Math.max(-0.75, Math.min(0.85 + 0.1 * k.up, (hf - hr) / len))) - Math.atan2(yC - yH, zC - zH), q = (land ? pitch : a), c = Math.cos(-q), n = Math.sin(-q);
      this.body.rotation.x = -q; this.body.position.y = hr - (yH * c - zH * n) + breathe; this.body.position.z = zr - (yH * n + zH * c); pitch = q;
    }
    const bend = (hind) => { const d = L * 0.4 - this.pv, a = hind ? ah : ac, y = hind ? d * Math.sin(a) : -d * Math.sin(a), z = (hind ? -1 : 1) * (this.pv + d * Math.cos(a)), X = this.body.rotation.x, c = Math.cos(X), n = Math.sin(X); return [this.body.position.y + y * c - z * n, this.body.position.z + y * n + z * c]; }, atH = bend(true), atC = bend(false);

    // Pancia all'aria
    this.tiltG.rotation.z = k.roll * Math.PI * 0.93; this.tiltG.scale.x = 1 - k.tuck * Math.max(0, 1 - 0.38 / (R * 2.12 * size)); // i più grossi si stringono un po'
    this.tiltG.position.y = k.roll * (cy + R) + Math.sin(k.roll * Math.PI) * R * 0.4 + this.up;
    // Capriola all'indietro: gira attorno alla pancia. `flip` va da 0 a 1, `hop` è l'altezza del salto
    const turn = this.bend - this.flip * Math.PI * 2, mid = leg * 1.05; this.tiltG.rotation.x = turn; this.tiltG.position.y += this.hop / this.size + mid * (1 - Math.cos(turn)); this.tiltG.position.z = -mid * Math.sin(turn);

    for (const l of this.legs) {
      const [hy, base] = l.hind ? atH : atC;
      const ph = this.gait + ((l.hind ? 1 : -1) * l.s > 0 ? 0 : Math.PI);
      const run = Math.min(1, this.speed);
      let fz = base + (l.hind ? k.rz : k.fz) * leg + Math.cos(ph) * leg * 0.55 * run;
      let fy = l.sole + Math.max(0, -Math.sin(ph)) * leg * 0.4 * run;
      const gy = land ? Math.max(under(land.step, fz), (l.hind ? gr : gf) - leg * 0.7) : 0; fy += gy;
      if (!l.hind && l.s > 0 && k.paw > 0.01) { fz += k.paw * leg * 0.95; fy += k.paw * (hy * 0.72 + Math.sin(t * 5) * leg * 0.06) * (1 - this.slap) + this.slap * 0.02; } // `slap`: la zampa alzata scende di colpo
      if (k.roll > 0.01) {
        const kick = Math.sin(t * 7 + ph) * leg * 0.12 * this.joy;
        fy = fy + (hy * 0.35 + kick - fy) * k.roll; fz += k.roll * leg * (l.hind ? 0.1 : 0.2);
      }
      const dy = hy - fy, dz = fz - base, d = Math.min((l.up + l.lo) * 0.999, Math.max(Math.abs(l.up - l.lo) + 0.01, Math.hypot(dy, dz)));
      const th = Math.atan2(dz, dy), al = Math.acos(Math.max(-1, Math.min(1, (l.up ** 2 + d * d - l.lo ** 2) / (2 * l.up * d))));
      let a1 = th + (l.hind ? al : -al), ky = hy - Math.cos(a1) * l.up, kz = base + Math.sin(a1) * l.up;
      const floor = l.sole * 2.6 + gy; // gomiti e ginocchia non vanno sotto il pavimento
      if (ky < floor && k.roll < 0.01 && hy > floor) {
        ky = floor; a1 = Math.sign(a1 || -1) * Math.acos(Math.min(1, (hy - ky) / l.up)); kz = base + Math.sin(a1) * l.up;
        fz = kz + Math.sqrt(Math.max(0, l.lo ** 2 - (ky - fy) ** 2));
      }
      const a2 = Math.atan2(fz - kz, ky - fy);
      l.upper.position.set(l.x, hy, base);
      l.upper.rotation.x = -a1; l.lower.rotation.x = a1 - a2;
      l.foot.rotation.x = a2 * (1 - k.roll * 0.6) - (!l.hind && l.s > 0 ? k.paw * 0.6 : 0);
      if (roll0) { // pancia a terra: davanti spinge con le zampe, dietro le lascia andare
        const push = l.hind ? 0 : Math.max(0, Math.sin(roll0.f - 0.3)), t1 = l.hind ? -1.5 - roll0.th * 0.9 : 1.15 - push * 0.55, t2 = l.hind ? -1.35 - roll0.th * 0.5 : 1.45 - push * 1.1, mixTo = (o, v) => { o.rotation.x += (v - o.rotation.x) * wk; };
        l.upper.position.y = Math.max(l.upper.position.y, l.sole * 2.4 * wk); mixTo(l.upper, -t1); mixTo(l.lower, t1 - t2); mixTo(l.foot, l.hind ? 0.4 : t2 * 0.9);
      }
    }

    // In piedi le zampe davanti stanno avanti con i polsi giù, staccate dal petto
    if (k.up > 0.02 && !this.arms) for (const l of this.legs) if (!l.hind) { const u = k.up * (1 - this.armK), sway = Math.sin(t * 3 + l.s) * 0.06; l.upper.rotation.x += (-1.0 + sway - l.upper.rotation.x) * u; l.lower.rotation.x += (0.75 - l.lower.rotation.x) * u; l.foot.rotation.x += (0.75 - l.foot.rotation.x) * u; }
    // Zampe davanti libere, per ballare in piedi: di lato, in avanti, piega
    this.armK = damp(this.armK, this.arms ? 1 : 0, 12, dt); for (const l of this.legs) if (!l.hind) { const a = this.armAt[l.s < 0 ? 0 : 1]; if (this.arms) this.arms[l.s < 0 ? 0 : 1].forEach((v, i) => { a[i] = damp(a[i], v, 22, dt); }); const q = this.armK; l.upper.scale.setScalar(1 - q * (1 - Math.max(0.74, stub))); l.upper.rotation.z = a[0] * q; l.lower.rotation.z = a[2] * q; if (q > 0.01) { l.upper.rotation.x += (a[1] - l.upper.rotation.x) * q; l.lower.rotation.x *= 1 - q; l.foot.rotation.x *= 1 - q; } }

    // Testa: compensa il corpo e segue quello che gli interessa
    let yaw = 0, lift = k.head;
    if (this.look && this.pose !== 'sleep' && this.pose !== 'eat') {
      const h = this.headAt(), d = this.look.clone().sub(h);
      yaw = Math.max(-1.1, Math.min(1.1, angle(Math.atan2(d.x, d.z) - this.root.rotation.y)));
      lift = Math.max(-0.5, Math.min(0.55, Math.atan2(d.y, Math.hypot(d.x, d.z))));
      if (k.roll > 0.5) { yaw *= -0.4; lift = 0.2; }
    }
    if (this.pose === 'eat') lift += Math.sin(t * 11) * 0.07;
    this.neck.rotation.x = damp(this.neck.rotation.x, pitch - ac * (1 - wk) + k.neck - Math.sin(this.gait * 2) * 0.04 * this.speed + (roll0 ? (-0.08 + Math.sin(roll0.f + 0.8) * -0.42 - pitch) * wk : 0), 9, dt);
    this.neck.position.y = R * 0.32 + k.roll * Math.max(0, this.H - R * 0.75) * -1;
    this.neck.rotation.y = damp(this.neck.rotation.y, yaw * 0.4, 7, dt);
    this.head.rotation.x = damp(this.head.rotation.x, -lift - k.neck, 8, dt);
    this.head.rotation.y = damp(this.head.rotation.y, yaw * 0.6, 7, dt);
    this.head.rotation.z = damp(this.head.rotation.z, this.tilt, 6, dt);

    // Faccia
    this.yap -= dt;
    this.blink -= dt;
    if (this.blink < -0.13) this.blink = 1.5 + Math.random() * 4;
    this.smile = Math.max(0, this.smile - dt); // occhietti felici, per i secondi che gli dai
    const shut = this.pose === 'sleep' || this.shut > 0.5 || this.smile > 0, sleepy = this.pose === 'sleep';
    for (const e of this.eyes) {
      e.open.visible = !shut; e.arc.visible = shut;
      e.arc.rotation.z = sleepy ? Math.PI : 0;
      e.open.scale.y = this.blink < 0 ? 0.12 : 1;
      { const q = this.crossK = damp(this.crossK, this.cross, 5, dt); e.brow.position.y = e.y * (1 + this.joy * 0.1 - q * 0.22); e.brow.rotation.z = e.tilt + e.s * q * 0.75; e.brow.position.z = e.bz + q * e.y * 0.22; }
    }
    const open = Math.max(this.jaw, this.yap > 0 ? 0.9 : 0, this.pant * (0.55 + 0.2 * Math.sin(t * 9)));
    this.gapeU.value = damp(this.gapeU.value, open, 18, dt);
    this.tongue.visible = this.pant > 0.25 && this.jaw < 0.5; this.tongue.scale.y = 0.85 + this.gapeU.value * 0.35;
    for (const e of this.ears) {
      const flap = Math.sin(t * 9) * 0.03 * this.joy + bounce * 2.5;
      e.rotation.z = damp(e.rotation.z, e.userData.rest + e.userData.s * (flap + this.shut * 0.18) - (this.earsUp ? e.userData.s * k.roll * 1.25 : 0), 10, dt);
    }
    this.tail.forEach((g, i) => {
      g.rotation.y = wag * (i ? 0.45 : 0.9);
      g.rotation.x = i ? this.tailBend : (this.tail.length > 1 ? 0.45 + this.joy * 0.35 : 0.3) + pitch * 0.6;
      if (!i) g.rotation.x -= ah * 0.8; if (roll0) g.rotation.x += (Math.sin(roll0.f - 3.6 - i * 0.5) * 0.3 - g.rotation.x) * wk;
      if (k.tuck > 0.01 && this.tail.length > 1) { g.rotation.x += ((i ? this.tailBend * 0.25 : -0.55) - g.rotation.x) * k.tuck; g.rotation.y *= 1 - k.tuck * 0.75; }
      if (sleepy) g.rotation.x *= i ? 0.6 : -0.6;
      g.rotation.x += ((i ? 0 : -0.35) - g.rotation.x) * k.roll;
    });
  }
}
