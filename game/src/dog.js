// Il cane: modello low poly costruito da pochi numeri, pose e zampe che restano a terra.
import * as THREE from 'three';
import { fur as skin, pelt, bendy, smooth, mesh, group, pearl as ball, mat } from './shapes.js';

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
  belly: { r: 0.62, f: 0.62, rz: 0.2, fz: 0.25, head: 0.1, neck: 0.95, roll: 1 },
};
const KEYS = ['r', 'f', 'rz', 'fz', 'head', 'neck', 'paw', 'roll'];
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Dog {
  constructor(breed, stage) {
    this.root = new THREE.Group();
    this.pose = 'stand';
    this.k = { r: 1, f: 1, rz: 0, fz: 0, head: 0, neck: 0, paw: 0, roll: 0 };
    this.look = null; this.joy = 0.4; this.shut = 0; this.gait = 0; this.speed = 0;
    this.pant = 0; this.jaw = 0; this.tilt = 0; this.t = Math.random() * 9; this.blink = 2; this.yap = 0; this.dirt = 0;
    this.build(breed, stage);
  }

  build(breed, stage) {
    const b = BREEDS[breed], a = AGES[stage];
    if (this.tiltG) { this.root.remove(this.tiltG);
      this.tiltG.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.skeleton) o.skeleton.dispose(); if (o.material && o.material.userData.own) { o.material.map.dispose(); o.material.dispose(); } });
    }
    this.root.scale.setScalar(a.s);
    this.size = a.s;
    const L = b.L * a.L, R = b.R * a.R, H = b.H * a.H, leg = Math.max(b.leg * a.leg, R * 1.32), muz = b.muz * a.muz;
    Object.assign(this, { L, R, H, leg, spot: b.spot, fav: b.fav, earsUp: b.ear === 'up' });
    const top = this.tiltG = group(this.root), body = this.body = group(top);

    // Disegno del pelo: ogni funzione restituisce [colore, colore, sfumatura]
    const edge = (f, e = 0.035) => smooth(-e, e, f);
    const coat = (x, y, z) => {
      const u = Math.abs(x) / R, h = y / R, l = z / L;
      const pale = Math.max(edge(-h - 0.62 - u * 0.35, 0.06), edge(l - 0.35 - 0.42 * u * u - h * 0.1));
      if (pale > 0.001) return [b.saddle ? b.main : b.mask && h > 0.1 ? b.dark : b.main, b.light, pale];
      if (b.saddle) return [b.main, b.dark, edge(1 - ((l + 0.1) / 0.37) ** 2 - ((1.05 - h) / 1.3) ** 2, 0.06)];
      return [b.main, b.dark, b.mask ? smooth(0.1, 0.6, h) : 0.55 * smooth(0.3, 1, h)];
    };
    const fluff = b.tail === 'plume' || b.tail === 'curl' ? 1.08 : 1;
    skin(body, [[-L * 0.52, R * 0.62, R * 0.64, R * 0.08], [-L * 0.45, R * 0.86, R * 0.87, R * 0.03], [-L * 0.3, R * 0.96, R * 0.95],
      [-L * 0.05, R * 0.91, R * 0.89, R * 0.03], [L * 0.2, R * 1.01 * fluff, R * 1.03 * fluff, -R * 0.01], [L * 0.4, R * 0.95 * fluff, R * 1.0 * fluff, R * 0.04],
      [L * 0.5, R * 0.68, R * 0.74, R * 0.12]], 12, coat).userData.part = 'body';

    // Schizzi di fango, che si vedono quando è sporco
    this.mud = [[-0.38, 0.5], [-0.22, 2.7], [-0.05, 0.15], [0.12, 2.3], [0.26, 0.7], [-0.3, 1.7], [0.05, 3.25], [0.3, 2.95], [-0.12, 1.1]].map(([l, a], i) => {
      const nrm = new THREE.Vector3(Math.cos(a), Math.sin(a), 0), m = ball(body, R * (0.17 + (i % 3) * 0.05), '#6f4e34', nrm.x * R * 0.92, nrm.y * R * 0.92, l * L);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nrm); m.castShadow = false; return m;
    });

    // Collo e testa
    const nl = R * 0.75 + H * 0.75;
    const neck = this.neck = group(body, 0, R * 0.32, L * 0.38);
    const tube = group(neck); tube.rotation.x = -1.0;
    skin(tube, [[-R * 0.3, R * 0.78, R * 0.8], [nl * 0.5, H * 0.72, H * 0.74], [nl, H * 0.62, H * 0.62]], 8,
      (x, y) => [b.mask ? b.dark : b.main, b.light, edge(-y / H - 0.12 - Math.abs(x) / H * 0.45, 0.05)]).userData.part = 'body';
    // Collare
    const collar = skin(tube, [[nl * 0.42, H * 0.82, H * 0.84], [nl * 0.62, H * 0.78, H * 0.8]], 8, '#ff5d47');
    collar.userData.part = 'body';
    ball(tube, H * 0.15, '#ffd057', 0, -H * 0.86, nl * 0.5);
    const head = this.head = group(neck, 0, Math.sin(1) * nl + H * 0.12, Math.cos(1) * nl + H * 0.08);

    const M = H * (0.78 + muz * 0.75);
    const cheek = b.mask ? 0.3 : b.blaze ? 0.68 : 0.78;
    const face = (x, y, z) => {
      const u = Math.abs(x) / H, h = y / H, l = z / H;
      const muzzle = edge(l - h * 0.9 - u * 0.3 - cheek, 0.05);
      // Riga bianca che si apre dalla fronte al muso, uguale ai due lati
      const blaze = b.blaze && h > -0.2 ? edge((0.05 + 0.2 * smooth(-0.1, 0.85, l)) * smooth(-0.5, -0.1, l) - u, 0.022) : 0;
      return [b.mask ? b.dark : b.main, b.light, Math.max(muzzle, blaze)];
    };
    skin(head, [[-H * 0.86, H * 0.55, H * 0.55, 0], [-H * 0.6, H * 0.87, H * 0.85, H * 0.02], [-H * 0.12, H * 1.04, H * 0.98, H * 0.04],
      [H * 0.36, H * 0.96, H * 0.88, 0], [H * 0.66, H * 0.68, H * 0.66, -H * 0.1], [H * 0.84, H * 0.47, H * 0.42, -H * 0.2],
      [H * 0.84 + (M - H * 0.84) * 0.55, H * 0.4, H * 0.32, -H * 0.24], [M * 0.97, H * 0.32, H * 0.25, -H * 0.25]], 12, face).userData.part = 'head';
    // Naso: poggia sulla punta del muso, tutto fuori
    const nose = ball(head, H * 0.165, mat('#2b2024', { roughness: 0.3, flatShading: false }), 0, -H * 0.02, M + H * 0.075);
    nose.scale.set(1.25, 0.85, 0.75); nose.userData.part = 'head';
    // Bocca: due piccoli archi sotto il naso
    for (const s of [-1, 1]) {
      const arc = mesh(head, new THREE.TorusGeometry(H * 0.095, H * 0.016, 6, 12, Math.PI * 0.95), '#4a3431', s * H * 0.093, -H * 0.255, M + H * 0.105);
      arc.rotation.set(0, s * 0.5, Math.PI + s * 0.05); arc.castShadow = false;
    }

    // Bocca, con la lingua
    const jaw = this.jawG = group(head, 0, -H * 0.38, H * 0.55);
    skin(jaw, [[-H * 0.1, H * 0.32, H * 0.12], [(M - H * 0.55) * 0.6, H * 0.27, H * 0.1], [(M - H * 0.55) * 0.88, H * 0.14, H * 0.06]], 7, b.light).userData.part = 'head';
    this.tongue = skin(jaw, [[0, H * 0.17, H * 0.04], [(M - H * 0.55) * 0.75, H * 0.17, H * 0.045], [(M - H * 0.55) * 1.12, H * 0.12, H * 0.035, -H * 0.12]], 6, '#f2788a', 0, H * 0.1, 0);
    // Un po' di fango anche davanti: petto, guancia e fronte
    for (const [par, r, x, y, z] of [[body, R * 0.2, R * 0.38, -R * 0.12, L * 0.5 + R * 0.3], [body, R * 0.15, -R * 0.42, R * 0.16, L * 0.5 + R * 0.27], [head, H * 0.2, -H * 0.86, -H * 0.24, H * 0.42], [head, H * 0.15, H * 0.5, H * 0.7, H * 0.36], [head, H * 0.12, H * 0.74, -H * 0.34, H * 0.5]]) {
      const m = ball(par, r, '#6f4e34', x, y, z); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(x, y, par === body ? R * 0.9 : z).normalize()); m.castShadow = false; this.mud.unshift(m);
    }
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
      const brow = ball(e, er * 0.42, b.mask || b.saddle || breed === 'bassotto' ? b.light : b.dark, -s * er * 0.1, er * 1.45, -er * 0.05);
      brow.scale.set(1.3, 0.6, 0.5); brow.castShadow = false;
      return { open, arc, brow, y: er * 1.45 };
    });

    // Orecchie
    const es = H * a.ear;
    this.ears = [-1, 1].map((s) => {
      const e = group(head, s * H * (b.ear === 'up' ? 0.56 : 0.82), H * (b.ear === 'up' ? 0.6 : 0.48), -H * 0.12);
      const inner = group(e);
      if (b.ear === 'up') {
        inner.rotation.set(-Math.PI / 2 - 0.05, 0, 0);
        skin(inner, [[-es * 0.2, es * 0.42, es * 0.16], [es * 0.35, es * 0.36, es * 0.13], [es * 0.62, es * 0.2, es * 0.08], [es * 0.86, es * 0.05, es * 0.03]], 6, b.main).userData.part = 'ear';
        skin(inner, [[0, es * 0.25, es * 0.05], [es * 0.32, es * 0.23, es * 0.05], [es * 0.68, es * 0.04, es * 0.02]], 6, '#f3b3a0', 0, -es * 0.105, es * 0.02).userData.part = 'ear';
        e.userData.rest = s * -0.22;
      } else {
        inner.rotation.set(Math.PI / 2, 0, 0);
        skin(inner, [[-es * 0.12, es * 0.12, es * 0.3], [es * 0.3, es * 0.13, es * 0.42], [es * 0.85, es * 0.12, es * 0.46], [es * 1.25, es * 0.07, es * 0.26]], 7,
          b.saddle ? b.main : b.dark).userData.part = 'ear';
        e.userData.rest = s * 0.22;
      }
      e.userData.s = s;
      return e;
    });

    // Coda: un pezzo solo, che si piega su più ossa
    const T = { stub: [1, 0.07, 0.075, 0], thin: [5, 0.08, 0.03, 0.12], up: [5, 0.08, 0.036, 0.2], plume: [5, 0.095, 0.062, 0.06], curl: [6, 0.08, 0.066, 0.6] }[b.tail];
    const tl = T[1] * a.L, TN = T[0], tr = T[2] * a.R;
    let at = group(body, 0, R * 0.5, -L * 0.5);
    this.tail = [at]; this.tailBend = T[3];
    for (let i = 1; i < TN; i++) this.tail.push(at = group(at, 0, 0, -tl));
    const fat = b.tail === 'plume' ? [0.75, 0.95, 1.15, 1.2, 0.95, 0.4] : b.tail === 'curl' ? [0.8, 1, 1.05, 1, 0.85, 0.6, 0.3] : b.tail === 'stub' ? [1, 0.75] : [1, 0.9, 0.78, 0.64, 0.5, 0.3];
    const tailRings = [[tr * 0.6, tr * fat[0], tr * fat[0]], ...fat.map((f, i) => [-i * tl - (i ? 0 : tr * 0.1), tr * f, tr * f])].reverse();
    const top2 = b.saddle ? b.dark : b.mask ? b.dark : b.main;
    bendy(body, pelt(tailRings, 7, (x, y, z) => [top2, b.light, b.socks ? edge(-z / tl - TN + (b.tail === 'stub' ? 0.6 : 1.3), 0.15) : b.tail === 'plume' ? 0.7 * smooth(0.2, -0.9, y / tr) : 0]),
      this.tail, this.tail.map((_, i) => [0, 0, -i * tl]), (x, y, z) => { const s = Math.max(0, -z / tl), i = Math.min(TN - 1, Math.round(s)); return i ? [i - 1, i, smooth(-0.5, 0.5, s - i)] : [0, 0, 0]; });

    // Zampe: un pezzo solo dalla spalla al piede, con il ginocchio che si piega
    this.legs = [];
    for (const hind of [true, false]) for (const s of [-1, 1]) {
      const r = R * (hind ? 0.42 : 0.38), up = leg * 0.6, lo = leg * 0.56;
      const upper = group(top), lower = group(upper, 0, -up, 0), foot = group(lower, 0, -lo, 0);
      const parts = pelt([hind ? [-r * 0.55, r * 0.9, r * 1.25] : [-r * 0.1, r * 0.7, r * 0.8], hind ? [up * 0.1, r * 1.04, r * 1.5] : [up * 0.25, r * 0.92, r * 1.02], [up * 0.55, r * 0.88, r * (hind ? 1.14 : 0.95)], [up * 0.95, r * 0.66, r * 0.74],
        [up + lo * 0.4, r * 0.56, r * 0.58], [up + lo * 0.95, r * 0.6, r * 0.62]], 7,
      (x, y, z) => [b.main, b.light, b.socks ? smooth(up * 0.55, up + lo * 0.15, z) : smooth(up + lo * 0.35, up + lo * 0.95, z)]);
      parts[0].rotateX(Math.PI / 2);
      bendy(top, parts, [upper, lower], [[0, 0, 0], [0, -up, 0]], (x, y) => [0, 1, smooth(up * 0.65, up + lo * 0.35, -y)]);
      skin(foot, [[-r * 0.5, r * 0.56, r * 0.4, r * 0.16], [r * 0.05, r * 0.76, r * 0.52, r * 0.16], [r * 0.7, r * 0.74, r * 0.44, r * 0.1], [r * 0.98, r * 0.5, r * 0.3, r * 0.02]], 7, b.light);
      this.legs.push({ upper, lower, foot, hind, s, up, lo, x: s * R * (hind ? 0.58 : 0.54), sole: r * 0.36 });
    }
    this.parts = [];
    top.traverse((o) => { if (o.userData.part) this.parts.push(o); });
    this.fit();
  }

  /** Prova ogni posa e misura quanto alzare il corpo perché niente attraversi il pavimento. */
  fit() {
    const keep = { pose: this.pose, k: { ...this.k }, t: this.t, look: this.look }, pos = this.root.position.clone(), rot = this.root.rotation.y;
    this.lift = {}; this.up = 0; this.eatNeck = 1; this.look = null; this.root.position.set(0, 0, 0); this.root.rotation.y = 0;
    const lowest = (pose) => {
      this.pose = pose; this.update(9); this.root.updateMatrixWorld(true);
      let m = 9; const v = new THREE.Vector3();
      this.tiltG.traverse((o) => { if (!o.isMesh || !o.visible) return; const n = o.geometry.attributes.position.count; for (let i = 0; i < n; i += 5) m = Math.min(m, o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).y); });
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
    const breathe = Math.sin(t * (this.pant > 0.3 ? 9 : this.pose === 'sleep' ? 1.6 : 2.6)) * 0.006;
    const bounce = Math.abs(Math.sin(this.gait)) * Math.min(1, this.speed) * leg * 0.16;
    const low = R * 1.06 / leg; // la pancia non attraversa il pavimento
    const hr = Math.max(low, k.r) * leg + bounce, hf = Math.max(low, k.f) * leg + bounce;
    const span = L * 0.8, pitch = Math.asin(Math.max(-0.75, Math.min(0.85, (hf - hr) / span)));
    const zr = -L * 0.4, cy = (hr + hf) / 2, cz = zr + Math.cos(pitch) * span / 2;
    this.body.position.set(0, cy + breathe, cz);
    this.body.rotation.x = -pitch;
    const wag = Math.sin(t * (6 + this.joy * 13)) * (this.pose === 'sleep' ? 0.04 : 0.12 + this.joy * 0.62);
    this.body.rotation.y = wag * 0.07 * this.joy;

    // Pancia all'aria
    this.tiltG.rotation.z = k.roll * Math.PI * 0.93;
    this.tiltG.position.y = k.roll * (cy + R) + Math.sin(k.roll * Math.PI) * R * 0.4 + this.up;

    for (const l of this.legs) {
      const base = l.hind ? zr : zr + Math.cos(pitch) * span;
      const hy = l.hind ? hr : hf;
      const ph = this.gait + ((l.hind ? 1 : -1) * l.s > 0 ? 0 : Math.PI);
      const run = Math.min(1, this.speed);
      let fz = base + (l.hind ? k.rz : k.fz) * leg + Math.cos(ph) * leg * 0.55 * run;
      let fy = l.sole + Math.max(0, -Math.sin(ph)) * leg * 0.4 * run;
      if (!l.hind && l.s > 0 && k.paw > 0.01) { fz += k.paw * leg * 0.95; fy += k.paw * (hy * 0.72 + Math.sin(t * 5) * leg * 0.06); }
      if (k.roll > 0.01) {
        const kick = Math.sin(t * 7 + ph) * leg * 0.12 * this.joy;
        fy = fy + (hy * 0.35 + kick - fy) * k.roll; fz += k.roll * leg * (l.hind ? 0.1 : 0.2);
      }
      const dy = hy - fy, dz = fz - base, d = Math.min((l.up + l.lo) * 0.999, Math.max(Math.abs(l.up - l.lo) + 0.01, Math.hypot(dy, dz)));
      const th = Math.atan2(dz, dy), al = Math.acos(Math.max(-1, Math.min(1, (l.up ** 2 + d * d - l.lo ** 2) / (2 * l.up * d))));
      let a1 = th + (l.hind ? al : -al), ky = hy - Math.cos(a1) * l.up, kz = base + Math.sin(a1) * l.up;
      const floor = l.sole * 2.6; // gomiti e ginocchia non vanno sotto il pavimento
      if (ky < floor && k.roll < 0.01 && hy > floor) {
        ky = floor; a1 = Math.sign(a1 || -1) * Math.acos(Math.min(1, (hy - ky) / l.up)); kz = base + Math.sin(a1) * l.up;
        fz = kz + Math.sqrt(Math.max(0, l.lo ** 2 - (ky - fy) ** 2));
      }
      const a2 = Math.atan2(fz - kz, ky - fy);
      l.upper.position.set(l.x, hy, base);
      l.upper.rotation.x = -a1; l.lower.rotation.x = a1 - a2;
      l.foot.rotation.x = a2 * (1 - k.roll * 0.6) - (!l.hind && l.s > 0 ? k.paw * 0.6 : 0);
    }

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

    // Fango
    this.mud.forEach((m, i) => { const u = Math.max(0, Math.min(1, this.dirt * 1.5 - i * 0.06)); m.visible = u > 0.02; m.scale.set(u, u, u * 0.35); });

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
    this.jawG.rotation.x = damp(this.jawG.rotation.x, open * 0.55, 18, dt);
    this.tongue.visible = this.pant > 0.25;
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
