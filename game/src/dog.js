// Il cane: modello low poly costruito da pochi numeri, pose e zampe che restano a terra.
import * as THREE from 'three';
import { fur as skin, mesh, group, pearl as ball, mat } from './shapes.js';
import { sculpt, field, bodyCoat, faceCoat } from './sculpt.js';
import { dress } from './wardrobe.js';

// `size` taglia, `es` orecchie, `mane` collo peloso, `spots` macchie, `snout` muso scuro, `curly` pompon.
// L lunghezza, R torace, leg zampe, H testa, muz muso; `spot` è il punto preferito per le carezze.
export const BREEDS = {
  corgi: { L: 0.62, R: 0.165, leg: 0.2, H: 0.165, muz: 0.62, ear: 'up', tail: 'stub', spot: 'body', name: 'Biscotto', fav: 'pollo',
    main: '#e0893f', light: '#fff4e3', dark: '#c26f2c', eye: '#2a1c18', blaze: true, socks: true,
    text: 'Zampe corte e gran sedere. Allegro con tutti, impazzisce per i grattini sulla schiena.' },
  beagle: { L: 0.56, R: 0.15, leg: 0.33, H: 0.155, muz: 0.75, ear: 'drop', tail: 'up', spot: 'ear', name: 'Macchia', fav: 'umido',
    main: '#b9682f', light: '#fff6ea', dark: '#3a2a28', eye: '#2a1c18', blaze: true, socks: true, saddle: true,
    text: 'Segue il naso ovunque. Se gli tocchi le orecchie si scioglie.' },
  golden: { L: 0.62, R: 0.175, leg: 0.36, H: 0.17, muz: 0.75, ear: 'drop', tail: 'plume', spot: 'head', name: 'Miele', fav: 'crocchette',
    main: '#e6b566', light: '#f7dca4', dark: '#cf9747', eye: '#2a1c18',
    text: 'Il più affettuoso del canile. Ti porge la testa prima ancora che allunghi la mano.' },
  husky: { L: 0.6, R: 0.175, leg: 0.36, H: 0.165, muz: 0.7, ear: 'up', tail: 'curl', spot: 'head', name: 'Neve', fav: 'pollo',
    main: '#6d7787', light: '#f8fafc', dark: '#4b5463', eye: '#4aa3df', blaze: true, socks: true, mask: true,
    text: 'Occhi di ghiaccio e testa dura, ma si fida di chi gli gratta la fronte.' },
  bassotto: { L: 0.74, R: 0.135, leg: 0.17, H: 0.145, muz: 0.95, ear: 'drop', tail: 'thin', spot: 'body', name: 'Wurstel', fav: 'verdure',
    main: '#7a4127', light: '#c9824a', dark: '#54291a', eye: '#20130f',
    text: 'Lungo lungo e coraggiosissimo. Una carezza sul dorso e si addormenta.' },
  labrador: { L: 0.6, R: 0.18, leg: 0.36, H: 0.17, muz: 0.78, ear: 'drop', tail: 'up', spot: 'body', name: 'Cacao',
    main: '#6b4230', light: '#8a5a42', dark: '#513022', eye: '#2a1c12',
    text: 'Pensa alla pappa anche mentre dorme. Se gli vuoi bene, cucina.' },
  shiba: { L: 0.54, R: 0.155, leg: 0.32, H: 0.165, muz: 0.6, ear: 'up', es: 0.82, tail: 'curl', spot: 'head', name: 'Miso',
    main: '#d9874a', light: '#fff3e2', dark: '#bd6d35', eye: '#20130f', socks: true, cheek: 0.52, brow: '#fff3e2',
    text: 'Fiero e pulito come un gatto. Decide lui quando è ora delle coccole.' },
  dalmata: { L: 0.62, R: 0.16, leg: 0.42, H: 0.155, muz: 0.8, ear: 'drop', tail: 'thin', spot: 'body', name: 'Domino',
    main: '#fbfaf6', light: '#ffffff', dark: '#2b2a2e', eye: '#2a1c18', spots: 1, brow: '#e4e1da',
    text: 'Non ha due macchie uguali e non sta fermo due minuti.' },
  carlino: { L: 0.46, R: 0.17, leg: 0.22, H: 0.17, muz: 0.24, ear: 'drop', es: 0.74, tail: 'curl', thin: 0.72, spot: 'ear', name: 'Tappo',
    main: '#dfbd8b', light: '#f0d9b3', dark: '#3d302c', eye: '#1b1210', snout: '#4e3d37', cheek: 0.72, brow: '#c79f6c', earOut: 0.1,
    text: 'Faccia corrucciata, cuore di burro. Russa anche da sveglio.' },
  border: { L: 0.62, R: 0.165, leg: 0.36, H: 0.155, muz: 0.76, ear: 'drop', tail: 'plume', spot: 'head', name: 'Lampo',
    main: '#2f2e35', light: '#fbfaf6', dark: '#222127', eye: '#4a2c17', blaze: true, socks: true, mane: 1.12, brow: '#45434c',
    text: 'Capisce prima che tu finisca il gesto. Gli serve sempre qualcosa da imparare.' },
  barboncino: { L: 0.5, R: 0.145, leg: 0.36, H: 0.15, muz: 0.78, ear: 'puff', tail: 'stub', spot: 'head', name: 'Zucchero',
    main: '#f1ddca', light: '#fbeee0', dark: '#e2c6ae', eye: '#20130f', curly: true, brow: '#dfc3ab',
    text: 'Esce dal parrucchiere anche quando non ci è mai andato.' },
  pastore: { L: 0.66, R: 0.18, leg: 0.39, H: 0.165, muz: 0.86, ear: 'up', es: 1.12, tail: 'plume', spot: 'head', name: 'Argo',
    main: '#c48a4e', light: '#e3bd86', dark: '#312824', eye: '#2a1c12', saddle: true, snout: '#51403a', cheek: 0.86, earC: '#4a3a32', brow: '#e3bd86',
    text: 'Ti guarda e aspetta. Se glielo chiedi, lo ha già fatto.' },
  chihuahua: { L: 0.46, R: 0.135, leg: 0.3, H: 0.175, muz: 0.42, size: 0.72, ear: 'up', es: 1.28, tail: 'up', spot: 'ear', name: 'Peperoncino',
    main: '#e2b27a', light: '#fff1dc', dark: '#c18e55', eye: '#1b1210', cheek: 0.62,
    text: 'Il più piccolo di tutti, ma nessuno ha il coraggio di dirglielo.' },
  bulldog: { L: 0.48, R: 0.185, leg: 0.22, H: 0.18, muz: 0.24, ear: 'bat', tail: 'stub', spot: 'body', name: 'Polpetta',
    main: '#6f7480', light: '#e9e7e4', dark: '#565a65', eye: '#1b1210', blaze: true, cheek: 0.76, brow: '#8b909b',
    text: 'Orecchie da pipistrello e nessuna fretta. Il suo sport è il divano.' },
  samoiedo: { L: 0.6, R: 0.19, leg: 0.34, H: 0.175, muz: 0.62, ear: 'up', es: 0.8, tail: 'curl', thick: 1.35, spot: 'body', name: 'Nuvola',
    main: '#fdfbf5', light: '#ffffff', dark: '#efe8da', eye: '#20130f', mane: 1.16, brow: '#efe8da',
    text: 'Una nuvola che sorride. Lascia pelo dappertutto e non si scusa.' },
  sanbernardo: { L: 0.7, R: 0.215, leg: 0.4, H: 0.19, muz: 0.72, size: 1.14, ear: 'drop', tail: 'plume', spot: 'head', name: 'Barile',
    main: '#a95a32', light: '#fff8ec', dark: '#5d3626', eye: '#2a1c18', blaze: true, socks: true, mane: 1.05, brow: '#c98a5c',
    text: 'Enorme e gentilissimo. Prova a sedersi in braccio, e non si accorge di quanto pesa.' },
};

const AGES = [ // proporzioni: cucciolo, adolescente, adulto
  { s: 0.62, L: 0.76, R: 1.02, leg: 0.66, H: 1.38, muz: 0.62, ear: 1, eye: 1.25 },
  { s: 0.84, L: 0.93, R: 0.86, leg: 1.14, H: 1.08, muz: 0.92, ear: 1.22, eye: 1.08 },
  { s: 1, L: 1, R: 1, leg: 1, H: 1, muz: 1, ear: 1, eye: 1 },
];

// Altezza di fianchi e spalle (in zampe), spostamento dei piedi, testa, rotolamento.
const POSES = {
  stand: { r: 1, f: 1, rz: 0, fz: 0, head: 0 },
  sit: { r: 0.34, f: 1.02, rz: 0.55, fz: 0.02, head: 0.05 },
  lie: { r: 0.3, f: 0.34, rz: 0.75, fz: 1, head: 0.05 },
  sleep: { r: 0.24, f: 0.2, rz: 0.7, fz: 1, head: -0.05, neck: 0.8 },
  bow: { r: 1, f: 0.42, rz: 0, fz: 0.85, head: 0.35 },
  eat: { r: 1, f: 0.72, rz: 0, fz: 0.3, head: -0.8, neck: 1.0 },
  paw: { r: 0.34, f: 1.02, rz: 0.55, fz: 0.02, head: 0.12, paw: 1 },
  pee: { r: 0.55, f: 0.98, rz: 0.12, fz: 0, head: 0.1 },
  su: { r: 0.95, f: 1, rz: 0.3, fz: 0.45, head: 0.1, neck: 0.15, up: 1 },
  belly: { r: 0.62, f: 0.62, rz: 0.2, fz: 0.25, head: 0.1, neck: 0.95, roll: 1 },
};
const KEYS = ['up', 'r', 'f', 'rz', 'fz', 'head', 'neck', 'paw', 'roll'];
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Batuffolo di pelo riccio. */
function puff(parent, r, color, x, y, z) {
  const g = new THREE.IcosahedronGeometry(r, 5), p = g.attributes.position, v = new THREE.Vector3(), n = new THREE.Vector3(), bump = (q) => 1 + 0.045 * (Math.sin(q.x * 9 + 1) * Math.sin(q.y * 9) + Math.sin(q.y * 8 + 2) * Math.sin(q.z * 9) + Math.sin(q.z * 8 + q.x * 5));
  const nor = []; for (let i = 0; i < p.count; i++) {
    n.fromBufferAttribute(p, i).normalize(); const b0 = bump(n), e = 0.02, gx = (bump(v.copy(n).setX(n.x + e)) - b0) / e, gy = (bump(v.copy(n).setY(n.y + e)) - b0) / e, gz = (bump(v.copy(n).setZ(n.z + e)) - b0) / e;
    v.set(n.x - gx * 1.2, n.y - gy * 1.2, n.z - gz * 1.2).normalize(); nor.push(v.x, v.y, v.z); p.setXYZ(i, n.x * r * b0, n.y * r * b0, n.z * r * b0);
  }
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return mesh(parent, g, mat(color, { flatShading: false, roughness: 0.95 }), x, y, z);
}

/** Scolpire un cane è lento: le ultime forme restano in memoria. */
const carvings = new Map();
function carved(key, make) { const g = carvings.get(key) || make(); carvings.delete(key); carvings.set(key, g); if (carvings.size > 8) carvings.delete(carvings.keys().next().value); return g; }

export class Dog {
  constructor(breed, stage) {
    this.root = new THREE.Group();
    this.pose = 'stand';
    this.k = { up: 0, r: 1, f: 1, rz: 0, fz: 0, head: 0, neck: 0, paw: 0, roll: 0 };
    this.look = null; this.joy = 0.4; this.shut = 0; this.gait = 0; this.speed = 0;
    this.pant = 0; this.jaw = 0; this.tilt = 0; this.t = Math.random() * 9; this.blink = 2; this.yap = 0; this.flip = 0; this.hop = 0; this.bend = 0; this.land = null; this.lean = 0; this.wagP = Math.random() * 6; this.wagA = 0.2; this.puff = 0; this.arms = null; this.armK = 0; this.armAt = [[0, 0, 0], [0, 0, 0]]; this.dirtU = { value: 0 }; this.gapeU = { value: 0 }; this.outfit = {};
    this.build(breed, stage);
  }

  build(breed, stage) {
    const b = BREEDS[breed], a = AGES[stage];
    if (this.tiltG) { this.root.remove(this.tiltG);
      this.tiltG.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.skeleton) o.skeleton.dispose(); if (o.material && o.material.userData.own) { o.material.dispose(); } });
    }
    this.root.scale.setScalar(this.size = a.s * (b.size || 1));
    const L = b.L * a.L, R = b.R * a.R, H = b.H * a.H, leg = Math.max(b.leg * a.leg, R * 1.32), muz = b.muz * a.muz;
    Object.assign(this, { L, R, H, leg, spot: b.spot, fav: b.fav, earsUp: b.ear === 'up' || b.ear === 'bat' });
    const top = this.tiltG = group(this.root), body = this.body = group(top);

    // Collo, testa, coda e zampe: qui solo le ossa, la pelle viene dopo tutta insieme
    const nl = R * 0.75 + H * 0.75, up = leg * 0.6, lo = leg * 0.56;
    const neck = this.neck = group(body, 0, R * 0.32, L * 0.38);
    const head = this.head = group(neck, 0, Math.sin(1) * nl + H * 0.12, Math.cos(1) * nl + H * 0.08);
    const T = { stub: [2, 0.045, 0.07, 0.2], thin: [6, 0.065, 0.034, 0.1], up: [6, 0.066, 0.036, 0.16], plume: [6, 0.075, 0.05, 0.05], curl: [8, 0.055, 0.046, 0.42] }[b.tail];
    const [TN, tl, tr] = [T[0], T[1] * a.L, T[2] * a.R * (b.thick || b.thin || 1)], ty = R * 0.48, tz = -L * 0.5;
    let link = group(body, 0, ty, tz);
    this.tail = [link]; this.tailBend = T[3];
    for (let i = 1; i < TN; i++) this.tail.push(link = group(link, 0, 0, -tl));
    this.legs = [];
    for (const hind of [true, false]) for (const s of [-1, 1]) {
      const r = R * (hind ? 0.42 : 0.38), upper = group(top), lower = group(upper, 0, -up, 0), foot = group(lower, 0, -lo, 0);
      this.legs.push({ upper, lower, foot, hind, s, up, lo, r, x: s * R * (hind ? 0.58 : 0.54), sole: r * 0.36 });
    }

    // Forme da fondere: [da, a, raggio, raggio, osso, quanto si fonde, larghezza]
    const fluff = b.mane || (b.tail === 'plume' || b.tail === 'curl' ? 1.06 : 1), K = R * 0.42;
    const S = [
      [[0, R * 0.04, -L * 0.36], [0, R * 0.04, -L * 0.08], R * 0.88, R * 0.84, 0, K], [[0, R * 0.04, -L * 0.08], [0, 0, L * 0.2], R * 0.84, R * 0.97 * fluff, 0, K],
      [[0, 0, L * 0.2], [0, R * 0.05, L * 0.37], R * 0.97 * fluff, R * 0.86 * fluff, 0, K],
      [[0, R * 0.3, L * 0.36], [0, R * 0.32 + Math.sin(1) * nl, L * 0.38 + Math.cos(1) * nl], R * 0.76 * (b.mane || 1), H * 0.6 * (b.mane || 1), 1, K],
    ];
    const skull = [0, R * 0.32 + head.position.y, L * 0.38 + head.position.z];
    S.push([[0, skull[1], skull[2] - H * 0.22], [0, skull[1] + H * 0.02, skull[2] - H * 0.13], H * 0.88, H * 0.88, 2, H * 0.7, 1.05]); // dietro la faccia: raccorda la nuca
    const bones = [body, neck, head], rest = [[0, 0, 0], [0, R * 0.32, L * 0.38], skull];
    for (const l of this.legs) {
      const n = bones.length, z = (l.hind ? -1 : 1) * L * 0.4, { x, r } = l;
      bones.push(l.upper, l.lower, l.foot); rest.push([x, 0, z], [x, -up, z], [x, -up - lo, z]);
      S.push([[x, l.hind ? 0 : -R * 0.08, z], [x, -up, z], r * (l.hind ? 1.12 : 0.9), r * 0.66, n, K], [[x, -up, z], [x, -up - lo * 0.92, z], r * 0.66, r * 0.54, n + 1, r * 0.35],
        [[x, -up - lo + r * 0.14, z], [x, -up - lo + r * 0.1, z + r * 0.62], r * 0.5, r * 0.46, n + 2, r * 0.3, 1.32]);
    }
    const plump = b.tail === 'plume' ? [0.9, 1.05, 1.15, 1.1, 0.9, 0.62, 0.34] : b.tail === 'curl' ? [1, 1.06, 1.08, 1.04, 0.96, 0.84, 0.68, 0.5, 0.32] : b.tail === 'stub' ? [1, 0.9, 0.6] : [1, 0.92, 0.83, 0.73, 0.62, 0.5, 0.36];
    for (let i = 0; i < TN; i++) {
      S.push([[0, i ? ty : ty * 0.8, i ? tz - i * tl : -L * 0.42], [0, ty, tz - (i + 1) * tl], tr * plump[i], tr * plump[i + 1], bones.length, i ? tr * 0.03 : R * 0.3]);
      bones.push(this.tail[i]); rest.push([0, ty, tz - i * tl]);
    }
    const look = { base: b.main, light: b.light, dark: b.dark }, sock0 = -Math.max(R * 0.95, up * 0.85), skinM = bodyCoat({
      ...look, R, L, up, lo, saddle: +!!b.saddle, mask: +!!b.mask, socks: +!!b.socks, sock0, sock1: sock0 - lo * 0.4, tailStep: tl, tailN: TN, tip: +!!b.socks, spots: b.spots || 0 }, this.dirtU);
    const hide = this.hide = new THREE.SkinnedMesh(carved(`${breed}${stage}`, () => sculpt(S, R * 0.1, R * 0.13)), skinM);
    hide.bind(new THREE.Skeleton(bones, rest.map(([x, y, z]) => new THREE.Matrix4().makeTranslation(-x, -y, -z))), new THREE.Matrix4());
    hide.castShadow = hide.receiveShadow = true; hide.frustumCulled = false; top.add(hide);
    this.shape = field(S.slice(0, 5)); this.neckRest = rest[1]; this.nl = nl;
    // Sagoma invisibile per sentire le carezze sul corpo
    const touch = mesh(body, new THREE.CapsuleGeometry(R * 0.98, L * 0.75, 4, 10), '#ffffff'); touch.rotation.x = Math.PI / 2; touch.visible = false; touch.userData.part = 'body';

    const M = H * (0.78 + muz * 0.75);
    this.mug = skin(head, [[-H * 0.7, H * 0.4, H * 0.4, 0], [-H * 0.5, H * 0.76, H * 0.72, H * 0.02], [-H * 0.12, H * 1.04, H * 0.98, H * 0.04],
      [H * 0.36, H * 0.96, H * 0.88, 0], [H * 0.66, H * 0.7, H * 0.68, -H * 0.1], [H * 0.84, H * 0.49, H * 0.44, -H * 0.2],
      [H * 0.84 + (M - H * 0.84) * 0.55, H * 0.4, H * 0.33, -H * 0.24], [M * 0.97, H * 0.32, H * 0.25, -H * 0.24]], 12,
    faceCoat({ base: b.mask ? b.dark : b.main, light: b.snout || b.light, dark: b.dark, spots: b.spots || 0, H, cheek: b.cheek || (b.mask ? 0.3 : b.blaze ? 0.68 : 0.78), blaze: +!!b.blaze, tipZ: M / H }, this.dirtU, this.gapeU)); this.mug.userData.part = 'head';
    // Naso: poggia sulla punta del muso, tutto fuori
    const nose = ball(head, H * 0.165, mat('#2b2024', { roughness: 0.3, flatShading: false }), 0, -H * 0.02, M + H * 0.075);
    nose.scale.set(1.25, 0.85, 0.75); nose.userData.part = 'head';
    // Lingua: esce dal sorriso (che è disegnato sul muso) e penzola davanti al mento
    const jaw = this.jawG = group(head, 0, -H * 0.4, M + H * 0.035); jaw.rotation.x = 0.16;
    const pink = mat('#f2788a', { flatShading: false, roughness: 0.6 }), tg = this.tongue = group(jaw);
    const lick = mesh(tg, new THREE.SphereGeometry(H * 0.1, 18, 12), pink, 0, -H * 0.075, 0); lick.scale.set(1, 1.15, 0.42); lick.castShadow = false;
    const root = mesh(tg, new THREE.SphereGeometry(H * 0.1, 18, 12), pink, 0, -H * 0.01, -H * 0.02); root.scale.set(0.98, 0.7, 0.4); root.castShadow = false;
    const fold = mesh(tg, new THREE.CapsuleGeometry(H * 0.007, H * 0.09, 3, 6), mat('#cf5a70', { flatShading: false }), 0, -H * 0.055, H * 0.041); fold.castShadow = false;
    this.mouth = group(head, 0, -H * 0.42, M * 0.92);

    // Occhi
    const er = H * 0.165 * a.eye, dark = mat(b.eye === '#4aa3df' ? '#1d2a38' : b.eye, { roughness: 0.15, flatShading: false });
    this.eyes = [-1, 1].map((s) => {
      const e = group(head, s * H * 0.43, H * 0.16, H * 0.72);
      e.rotation.y = s * 0.42;
      const open = group(e);
      const w = mesh(open, new THREE.SphereGeometry(er, 14, 10), dark); w.castShadow = false; w.scale.z = 0.62;
      if (b.eye === '#4aa3df') {
        const i = mesh(open, new THREE.SphereGeometry(er * 0.8, 14, 10), mat(b.eye, { roughness: 0.2, flatShading: false }), 0, 0, er * 0.22); i.scale.z = 0.55;
        mesh(open, new THREE.SphereGeometry(er * 0.45, 10, 8), mat('#10151c', { roughness: 0.1, flatShading: false }), 0, 0, er * 0.42).scale.z = 0.6;
      }
      const shine = new THREE.MeshBasicMaterial({ color: '#ffffff' });
      mesh(open, new THREE.SphereGeometry(er * 0.27, 8, 6), shine, -er * 0.28, er * 0.34, er * 0.52).castShadow = false;
      mesh(open, new THREE.SphereGeometry(er * 0.13, 8, 6), shine, er * 0.3, -er * 0.25, er * 0.56).castShadow = false;
      // Arco dell'occhio chiuso e contento
      const arc = mesh(e, new THREE.TorusGeometry(er * 0.8, er * 0.17, 5, 9, Math.PI), '#2b2024', 0, -er * 0.35, er * 0.2);
      arc.castShadow = false;
      const brow = ball(e, er * 0.42, b.brow || (b.mask || b.saddle || breed === 'bassotto' ? b.light : b.dark), -s * er * 0.1, er * 1.45, -er * 0.05);
      brow.scale.set(1.3, 0.6, 0.5); brow.castShadow = false;
      return { open, arc, brow, y: er * 1.45 };
    });

    // Orecchie
    const es = H * a.ear * (b.es || 1), upright = this.earsUp, earC = b.earC || (upright ? b.main : b.saddle ? b.main : b.dark);
    this.ears = [-1, 1].map((s) => {
      const e = group(head, s * H * (upright ? 0.56 : 0.82 + (b.earOut || 0)), H * (upright ? 0.6 : 0.48), -H * 0.12);
      const inner = group(e);
      if (b.ear === 'bat') { // larghe e tonde in cima
        inner.rotation.set(-Math.PI / 2 - 0.05, 0, 0);
        skin(inner, [[-es * 0.2, es * 0.36, es * 0.15], [es * 0.35, es * 0.38, es * 0.12], [es * 0.68, es * 0.3, es * 0.09], [es * 0.9, es * 0.15, es * 0.05]], 8, earC).userData.part = 'ear';
        skin(inner, [[0, es * 0.22, es * 0.05], [es * 0.35, es * 0.24, es * 0.05], [es * 0.74, es * 0.13, es * 0.03]], 8, '#f3b3a0', 0, -es * 0.1, es * 0.02).userData.part = 'ear';
        e.userData.rest = s * -0.16;
      } else if (b.ear === 'puff') {
        for (const [y, r] of [[-0.05, 0.3], [-0.45, 0.4], [-0.88, 0.44]]) puff(inner, es * r, b.dark, s * es * 0.08, y * es, 0).userData.part = 'ear';
        e.userData.rest = s * 0.1;
      } else if (b.ear === 'up') {
        inner.rotation.set(-Math.PI / 2 - 0.05, 0, 0);
        skin(inner, [[-es * 0.2, es * 0.42, es * 0.16], [es * 0.35, es * 0.36, es * 0.13], [es * 0.62, es * 0.2, es * 0.08], [es * 0.86, es * 0.05, es * 0.03]], 6, earC).userData.part = 'ear';
        skin(inner, [[0, es * 0.25, es * 0.05], [es * 0.32, es * 0.23, es * 0.05], [es * 0.68, es * 0.04, es * 0.02]], 6, '#f3b3a0', 0, -es * 0.105, es * 0.02).userData.part = 'ear';
        e.userData.rest = s * -0.22;
      } else {
        inner.rotation.set(Math.PI / 2, 0, 0);
        skin(inner, [[-es * 0.1, es * 0.07, es * 0.12], [es * 0.06, es * 0.12, es * 0.27], [es * 0.35, es * 0.13, es * 0.41], [es * 0.85, es * 0.12, es * 0.46], [es * 1.25, es * 0.07, es * 0.26]], 7, earC).userData.part = 'ear';
        e.userData.rest = s * 0.22;
      }
      e.userData.s = s;
      return e;
    });

    // Pompon: ciuffo in testa, caviglie e coda
    this.topknot = null;
    if (b.curly) {
      this.topknot = puff(head, H * 0.74, b.main, 0, H * 0.98, -H * 0.1); this.topknot.userData.part = 'head';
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
    Object.assign(this, keep); this.up = 0; this.root.position.copy(pos); this.root.rotation.y = rot;
  }

  /** Punto del mondo dove si trova la testa. */
  headAt(v = new THREE.Vector3()) { return this.head.getWorldPosition(v); }

  update(dt) {
    this.t += dt;
    const p = POSES[this.pose], k = this.k, { L, R, leg, t } = this;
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
    this.body.rotation.y = wag * 0.07 * this.joy;

    // Pancia all'aria
    this.tiltG.rotation.z = k.roll * Math.PI * 0.93;
    this.tiltG.position.y = k.roll * (cy + R) + Math.sin(k.roll * Math.PI) * R * 0.4 + this.up;
    // Capriola all'indietro: gira attorno alla pancia. `flip` va da 0 a 1, `hop` è l'altezza del salto
    const turn = this.bend - this.flip * Math.PI * 2, mid = leg * 1.05; this.tiltG.rotation.x = turn; this.tiltG.position.y += this.hop / this.size + mid * (1 - Math.cos(turn)); this.tiltG.position.z = -mid * Math.sin(turn);

    for (const l of this.legs) {
      const base = l.hind ? zr : zr + Math.cos(pitch) * span;
      const hy = l.hind ? hr : hf;
      const ph = this.gait + ((l.hind ? 1 : -1) * l.s > 0 ? 0 : Math.PI);
      const run = Math.min(1, this.speed);
      let fz = base + (l.hind ? k.rz : k.fz) * leg + Math.cos(ph) * leg * 0.55 * run;
      let fy = l.sole + Math.max(0, -Math.sin(ph)) * leg * 0.4 * run;
      const gy = land ? Math.max(under(land.step, fz), (l.hind ? gr : gf) - leg * 0.7) : 0; fy += gy;
      if (!l.hind && l.s > 0 && k.paw > 0.01) { fz += k.paw * leg * 0.95; fy += k.paw * (hy * 0.72 + Math.sin(t * 5) * leg * 0.06); }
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
    }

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
    this.neck.rotation.x = damp(this.neck.rotation.x, pitch + k.neck - Math.sin(this.gait * 2) * 0.04 * this.speed, 9, dt);
    this.neck.position.y = R * 0.32 + k.roll * Math.max(0, this.H - R * 0.75) * -1;
    this.neck.rotation.y = damp(this.neck.rotation.y, yaw * 0.4, 7, dt);
    this.head.rotation.x = damp(this.head.rotation.x, -lift - k.neck, 8, dt);
    this.head.rotation.y = damp(this.head.rotation.y, yaw * 0.6, 7, dt);
    this.head.rotation.z = damp(this.head.rotation.z, this.tilt, 6, dt);

    // Faccia
    this.yap -= dt;
    this.blink -= dt;
    if (this.blink < -0.13) this.blink = 1.5 + Math.random() * 4;
    const shut = this.pose === 'sleep' || this.shut > 0.5, sleepy = this.pose === 'sleep';
    for (const e of this.eyes) {
      e.open.visible = !shut; e.arc.visible = shut;
      e.arc.rotation.z = sleepy ? Math.PI : 0;
      e.open.scale.y = this.blink < 0 ? 0.12 : 1;
      e.brow.position.y = e.y * (1 + this.joy * 0.1);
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
      if (sleepy) g.rotation.x *= i ? 0.6 : -0.6;
      g.rotation.x += ((i ? 0 : -0.35) - g.rotation.x) * k.roll;
    });
  }
}
