// La passeggiata: che cosa fa il cane al guinzaglio. Come in casa, ogni comportamento è un generatore.
import * as THREE from 'three';
import { Dog, BREEDS, angle } from './dog.js';
import { TRAITS } from './logic.js';
import { COLLARS } from './wardrobe.js';
import { box, cyl, ball, mesh, group, mat } from './shapes.js';
import { makeStreet } from './street.js';
import { makeFind } from './finds.js';
import { pickFind } from './treasures.js';
import { Battle, BEAT, RIVALS } from './battle.js';

const rnd = (a, b) => a + Math.random() * (b - a), any = (l) => l[Math.random() * l.length | 0], V = (x, y, z) => new THREE.Vector3(x, y, z);
const AHEAD = Math.PI, BACK = 0, SEG = 16;

/** Un ballerino: resta sul posto, segue il tempo e ogni tanto fa una mossa. */
export function groove(D, t, dt) {
  const d = D.dog, b = t / BEAT, u = D.move ? (t - D.at) / BEAT : 9; let y = Math.abs(Math.sin(b * Math.PI)) * 0.035, rot = D.face + Math.sin(b * Math.PI) * 0.18, pose = 'stand', tilt = Math.sin(b * Math.PI) * 0.16, x = 0;
  if (u < 0.95) {
    if (D.move === 'su') { pose = 'su'; rot = D.face + Math.sin(u * 12) * 0.3; }
    else if (D.move === 'giro') { const e = u < 0.8 ? u / 0.8 : 1; rot = D.face + e * e * (3 - 2 * e) * Math.PI * 2; }
    else if (D.move === 'salto') y = Math.sin(Math.min(1, u / 0.75) * Math.PI) * 0.42;
    else if (D.move === 'giu') { pose = 'bow'; rot = D.face + Math.sin(u * 13) * 0.25; }
    else { pose = 'sit'; tilt = 0.6; x = Math.sin(u * 30) * 0.02; }
  }
  d.pose = pose; d.tilt = tilt; d.joy = 1; d.pant = 1; d.look = null; d.root.position.set(D.x + x, y, D.z); d.root.rotation.y = rot; d.update(dt);
}

export class Walk {
  /** `io`: say, hearts(cane), sound(nome), ring(punto, quanto), praise(quanto), meet(nome), found(id), dance(battle), result(battle), changed() */
  constructor(care, io, hour) {
    const street = makeStreet(); Object.assign(this, { care, io, hour, street, scene: street.scene, me: V(0, 0, 0), v: 0, walking: false, dist: 0, sniffs: 0, found: [], danced: 0, good: null, near: 3, name: 'via', held: null, rival: null, show: null, cheer: 0, run: 0, dt: 0, step: 0, called: 99, chat: 6, tug: 0, answer: null, fed: 0, nextMeet: care.home.walks ? rnd(18, 32) : 26 });
    const d = this.dog = new Dog(care.breed, care.stage); d.wear(care.outfit); d.dirtU.value = Math.max(0, (68 - care.needs.pulito) / 68); this.scene.add(d.root); d.root.position.set(-0.1, 0, -1.25); d.root.rotation.y = AHEAD; d.joy = 0.8;
    // La prima volta succede tutto una volta sola, in ordine: così si impara
    this.plan = care.home.walks ? [] : ['guarda', 'tira', 'fermo'];
    this.rope = Array.from({ length: SEG }, () => { const m = mesh(this.scene, new THREE.CylinderGeometry(0.012, 0.012, 1, 6), mat(COLLARS[care.outfit.collar] || COLLARS.rosso)); m.receiveShadow = false; return m; });
    this.script = this.stroll(); street.update(0, hour); this.lead(); d.update(0.01);
  }
  get pos() { return this.dog.root.position; }
  get skill() { return this.care.leash / 100; }
  get size() { return 0.55 + 0.45 * this.dog.size; }

  // ——— i tuoi pulsanti ———
  toggle() {
    if (this.show || this.rival) return;
    if (this.name === 'fermo') { this.io.say('Non si muove. Prova a chiamarlo con «Qui!».'); return; }
    if (this.name === 'porta') return; this.walking = !this.walking; this.good = this.good && this.good.kind === 'calma' ? this.good : null;
    if (this.walking && (this.name === 'annusa' || this.name === 'qui')) { this.io.ring(null); this.act('via', this.stroll()); }
  }
  bravo() {
    const { io, care } = this, g = this.good, name = care.name; if (this.show || this.rival) return;
    if (g) {
      this.good = null; const [n, text] = { calma: [9, `${name} ha capito: se tira ci si ferma, se si calma si riparte.`], guarda: [6, `Ti ha guardato e tu l'hai premiato. Starà più attento a te.`], qui: [this.called > 12 ? 7 : 2, `Bravo ${name}, è venuto subito da te!`] }[g.kind];
      this.cheer = 1; io.hearts(2); io.sound('yip'); care.give('coccole', 5); this.learn(n, text);
    } else if (this.name === 'tira') { this.learn(-3, 'Se glielo dici mentre tira, pensa che tirare vada bene!'); io.huh(); }
    else if (this.name === 'via' && this.walking && this.near <= 0) { this.near = 7; this.cheer = 0.5; io.hearts(1); this.learn(2); }
    else { this.dog.joy = 1; io.sound('tap'); }
  }
  qui() {
    const { io } = this; if (this.show || this.rival || this.name === 'qui' || this.name === 'porta') return; io.sound('whistle'); io.ring(null); this.good = null;
    if (Math.random() < 0.6 + 0.4 * this.skill || this.name === 'fermo' && this.tries++ > 0) { this.act('qui', this.come()); return; }
    io.huh(); io.say(`${this.care.name} fa finta di non sentire. Riprova.`);
  }
  learn(n, text) { const was = this.care.leash; this.care.train(n); if (n > 0 && was < 100 && this.care.leash >= 100) this.io.say(`${this.care.name} ha imparato ad andare al guinzaglio!`); else if (text) this.io.say(text); this.io.changed(); }
  /** Apre il momento giusto per dire «Bravo!». */
  open(kind, secs) { this.good = { kind, t: secs, all: secs }; }
  act(name, script) { this.name = name; this.script = script; Object.assign(this.dog, { pose: 'stand', look: null, tilt: 0, pant: 0 }); if (this.held) { this.scene.remove(this.held); this.held = null; this.dog.jaw = 0; } }

  // ——— ogni fotogramma ———
  update(dt) {
    const { dog, me } = this; this.dt = dt; this.run = 0; this.called += dt; this.cheer = Math.max(0, this.cheer - dt); if (this.good && (this.good.t -= dt) <= 0) this.good = null;
    if (this.show) this.party(dt);
    else {
      const free = me.z - this.pos.z > 0.95, want = this.walking && free ? (this.name === 'tira' ? 1.45 : 0.95) : 0; this.v += (want - this.v) * Math.min(1, dt * 5);
      const m = this.v * dt; me.z -= m; this.dist += m; if (this.walking) this.near -= dt; this.step += m * 5.2; this.fed += m; if (this.fed > 8) { this.fed = 0; this.care.give('gioco', 7); this.io.changed(); }
      if (this.script.next().done) this.act('via', this.stroll());
      dog.speed += (this.run - dog.speed) * Math.min(1, dt * 9); this.pos.y = this.cheer ? Math.abs(Math.sin(this.cheer * 9.4)) * 0.07 : 0; dog.joy += ((this.cheer ? 1 : 0.65) - dog.joy) * Math.min(1, dt * 2); dog.update(dt);
      if (this.held) { this.held.position.copy(dog.mouth.getWorldPosition(V())); this.held.rotation.set(0, dog.root.rotation.y, 0); }
      if (this.rival) this.other(dt);
      if ((this.chat -= dt) < 0) { this.chat = rnd(10, 22); if (!this.held && dog.pose === 'stand') this.io.sound(any(['yip', 'wuf'])); }
    }
    this.party01 = (this.party01 || 0) + ((this.show ? 1 : 0) - (this.party01 || 0)) * Math.min(1, dt * 3); this.street.update(me.z, this.hour, this.party01); this.lead(dt);
  }
  /** Il guinzaglio: molle quando è vicino, teso quando tira. */
  lead(dt = 0) {
    const a = V(0.27, 0.85, this.me.z + 0.7), b = this.dog.neck.getWorldPosition(V()), long = 2.95, sag = this.show ? 0 : Math.sqrt(Math.max(0, long * long - a.distanceToSquared(b))) * 0.38; this.tug = this.name === 'tira' && !this.show ? 1 : 0;
    let p = a; for (let i = 0; i < SEG; i++) { const u = (i + 1) / SEG, q = a.clone().lerp(b, u); q.y = Math.max(0.02, q.y - Math.sin(u * Math.PI) * sag); if (this.tug) q.y += Math.sin(this.step * 9 + u * 9) * 0.006; const m = this.rope[i], l = p.distanceTo(q); m.visible = !this.show; m.position.copy(p).lerp(q, 0.5); m.scale.y = l * 1.04; m.quaternion.setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize()); p = q; }
  }

  // ——— mattoncini ———
  *wait(s) { while ((s -= this.dt) > 0) yield; }
  face(a, k = 4.5) { const d = this.dog.root, q = angle(a - d.rotation.y), s = Math.min(Math.abs(q), k * this.dt); d.rotation.y += Math.sign(q) * s; if (Math.abs(q) > 0.1) { this.run = Math.max(this.run, 0.4); this.dog.gait += this.dt * 8; } return Math.abs(q) < 0.12; }
  *turn(a) { for (let i = 0; i < 200 && !this.face(a); i++) yield; }
  *go(x, z, v = 0.9, near = 0.05) {
    this.dog.pose = 'stand'; for (let t = 0; t < 8; t += this.dt) { const dx = x - this.pos.x, dz = z - this.pos.z, d = Math.hypot(dx, dz); if (d < near) return; this.face(Math.atan2(dx, dz), 6); const m = Math.min(d, v * this.dt * Math.min(1, 0.3 + d * 2.5)); this.pos.x += dx / d * m; this.pos.z += dz / d * m; this.pace(m); yield; }
  }
  pace(m) { this.dog.gait += m / (this.dog.leg * this.dog.size) * 2.6; this.run = Math.max(this.run, Math.min(1, m / Math.max(this.dt, 0.001) * 0.75)); }
  /** Cammina davanti a te, a questa distanza. */
  follow(lead, top = 2.1) {
    const p = this.pos, tz = this.me.z - lead, gap = p.z - tz, v = Math.max(0, Math.min(top, this.v + gap * 2.2)), m = v * this.dt, tx = -0.12 + Math.sin(this.dist * 0.7) * 0.13, dx = (tx - p.x) * Math.min(1, m * 1.6);
    if (v > 0.07) { p.z -= m; p.x += dx; this.pace(m); this.face(AHEAD + Math.max(-0.4, Math.min(0.4, -dx / Math.max(m, 0.001)))); }
    return v;
  }
  eye() { return V(this.me.x, 1.7, this.me.z + 1); }
  back() { return Math.atan2(this.me.x - this.pos.x, this.me.z + 0.6 - this.pos.z); }

  // ——— che cosa fa ———
  *stroll() {
    const from = this.dist, far = this.plan.length ? 3 : rnd(3.5, 6.5), luck = (this.care.trait.habit === 'sniff' ? 0.8 : 0.5); let still = 0, seen = false; const known = new Set(this.street.spots.filter((s) => s.z > this.pos.z - 0.8));
    while (true) {
      this.follow(1.3); const { dog } = this;
      if (!this.walking) {
        if ((still += this.dt) > 1.3) { if (!seen) { yield* this.turn(this.back()); dog.look = this.eye(); if (still > 1.3 && this.dist > 2 && this.near < 2) { this.near = 6; this.open('guarda', 2.6); } seen = true; } dog.pose = 'sit'; dog.tilt = Math.sin(still * 0.8) * 0.2; }
        yield; continue;
      }
      if (still) { still = 0; seen = false; dog.look = null; dog.pose = 'stand'; dog.tilt = 0; }
      if (this.dist > this.nextMeet) { this.name = 'incontro'; return yield* this.meet(); }
      for (const s of this.street.spots) if (!s.used && !known.has(s) && s.z > this.pos.z - 1.1 && s.z < this.pos.z) { known.add(s); if (Math.random() < luck || (!this.sniffs && this.dist > 3)) { this.name = 'annusa'; return yield* this.sniff(s); } }
      if (this.dist - from > far) {
        const s = this.skill, bag = [['tira', 0.62 * (1 - s) + 0.05], ['fermo', 0.2 * (1 - s * 0.8)], ['guarda', 0.25 + s * 0.5]]; let r = Math.random() * bag.reduce((a, b) => a + b[1], 0), k = this.plan.shift(); if (!k) for (const [q, w] of bag) if ((r -= w) < 0) { k = q; break; } this.name = k || 'guarda';
        return yield* this[{ tira: 'pull', fermo: 'stuck', guarda: 'glance' }[this.name]]();
      }
      yield;
    }
  }
  /** Mentre cammina si volta a guardarti. */
  *glance() {
    const { dog } = this; if (!this.care.home.walks) this.io.say(`${this.care.name} ti guarda: è il momento di dirgli «Bravo!».`); this.open('guarda', 2.4); dog.pant = 1;
    for (let t = 0; t < 2.6; t += this.dt) { this.follow(1.15); dog.look = this.eye(); dog.root.rotation.y += (AHEAD - 0.75 - dog.root.rotation.y) * Math.min(1, this.dt * 6) * (this.good ? 1 : 0); yield; } dog.look = null; dog.pant = 0;
  }
  *pull() {
    const { dog, io, care } = this, name = care.name; let pushed = 0, still = 0; const need = rnd(0.9, 1.6) * (1.3 - this.skill * 0.6); io.sound('wuf'); io.say(`${name} tira! Fermati e aspetta che si calmi.`); dog.pant = 1;
    while (true) {
      this.follow(1.95, 2.4); if (!this.walking) { dog.gait += this.dt * 7; this.run = 0.5; this.face(AHEAD); if ((still += this.dt) > need) break; } else if ((pushed += this.dt) > 6) { this.learn(-3, 'Tirando è arrivato dove voleva lui. La prossima volta prova a fermarti.'); dog.pant = 0; return; } yield;
    }
    this.name = 'calma'; yield* this.turn(this.back()); dog.look = this.eye(); dog.tilt = 0.3; this.open('calma', 3); io.say('Si è girato verso di te. Digli «Bravo!»');
    while (this.good) yield; dog.tilt = 0; if (this.cheer) { yield* this.go(-0.1, this.me.z - 1.05, 1.1, 0.12); yield* this.turn(this.back()); dog.pose = 'sit'; dog.look = this.eye(); while (!this.walking) yield; } dog.look = null;
  }
  *stuck() {
    const { dog, io, care } = this; this.tries = 0; this.walking = false; io.say(any([`${care.name} si è impuntato. Chiamalo con «Qui!».`, `${care.name} ha deciso che la passeggiata finisce qui. Chiamalo!`])); dog.pose = any(['lie', 'sit', 'belly']); yield* this.wait(0.5); io.sound('whine');
    for (let t = 0; t < 14; t += this.dt) { if (dog.pose !== 'belly') dog.look = V(this.pos.x + 2, 0.6, this.pos.z - 2); yield; } dog.look = null; io.say('Va bene, ha cambiato idea da solo.');
  }
  *come() {
    const { dog, io } = this; this.walking = false; yield* this.go(-0.05, this.me.z - 0.98, 1.5, 0.08); yield* this.turn(this.back()); dog.pose = 'sit'; dog.look = this.eye(); dog.pant = 1; this.open('qui', 2.8); while (this.good) yield; this.called = 0; dog.pant = 0; while (!this.walking) { dog.tilt = Math.sin(this.called * 0.8) * 0.2; yield; }
  }
  *sniff(s) {
    const { dog, io, care } = this; s.used = true; const reach = (dog.L * 0.5 + dog.H * 1.1) * dog.size, side = Math.sign(s.x) || 1; yield* this.go(s.x - side * (reach * 0.75 + 0.14), s.z + reach * 0.5, 1.1, 0.06); this.walking = false; yield* this.turn(Math.atan2(s.x - this.pos.x, s.z - this.pos.z)); dog.pose = 'eat'; const top = V(s.x, 0.5, s.z);
    if (!care.home.walks && !this.sniffs) io.say('Ha sentito un odore. Lascialo annusare finché il cerchio è pieno.');
    for (let t = 0, n = 0; t < 3; t += this.dt) { io.ring(top, t / 3); if (t > n * 0.55) { n++; io.sound('sniff'); } yield; } io.ring(null); this.sniffs++; care.gain(3); care.give('gioco', 9); io.changed();
    if (s.pee && care.bladder >= 35) { dog.pose = 'stand'; yield* this.turn(AHEAD); dog.pose = 'pee'; yield* this.wait(0.4); io.sound('pee'); yield* this.wait(2); care.relieve(true); io.changed(); dog.pose = 'stand'; io.hearts(1); }
    if (this.found.length < 4 && Math.random() < (this.sniffs === 2 && !care.home.walks ? 1 : care.trait.habit === 'sniff' ? 0.5 : 0.32)) return yield* this.bring();
    io.hearts(1); dog.pose = 'stand'; yield* this.turn(AHEAD); if (this.sniffs < 3 && !care.home.walks) io.say('Contento lui! Quando vuoi riparti.'); this.walking = true;
  }
  /** Ha trovato qualcosa: te lo porta. */
  *bring() {
    const { dog, io, care } = this, id = pickFind(care.home.finds); this.name = 'porta'; dog.pose = 'stand'; this.held = makeFind(id); this.held.scale.setScalar(0.45 + 0.45 * dog.size); this.scene.add(this.held); dog.jaw = 0.5; io.sound('yip'); yield* this.wait(0.3);
    yield* this.go(-0.05, this.me.z - 0.98, 1.2, 0.08); yield* this.turn(this.back()); dog.pose = 'sit'; dog.look = this.eye(); yield* this.wait(1.1); const fresh = care.find(id); this.found.push(id); this.answer = null; io.found(id, fresh); while (!this.answer) yield;
    this.scene.remove(this.held); this.held = null; dog.jaw = 0; this.cheer = 1; io.hearts(2); io.sound('yip'); yield* this.wait(1.1); dog.look = null; this.walking = true;
  }

  // ——— altri cani ———
  *meet() {
    const { dog, io, care } = this, breed = any(Object.keys(BREEDS).filter((b) => b !== care.breed)), r = new Dog(breed, care.stage === 0 ? 1 : 2), name = any(RIVALS); r.wear({ collar: any(Object.keys(COLLARS)), head: any(['occhiali', 'cilindro', 'corona', 'berretto', 'orecchie', undefined]), neck: any(['papillon', 'sciarpa', undefined]) });
    this.walking = true; this.scene.add(r.root); r.root.position.set(0.3, 0, this.pos.z - 7); this.rival = { dog: r, name, to: null, v: 0.8, out: false }; r.joy = 1; r.pose = 'sit';
    while (this.pos.z - r.root.position.z > 1.75 * this.size + 0.3) { this.follow(1.3); r.look = dog.headAt(); if (this.pos.z - r.root.position.z < 4) dog.look = r.headAt(); yield; }
    this.walking = false; r.pose = 'stand'; io.sound('bark'); yield* this.wait(0.7); this.answer = null; io.meet(name, TRAITS[breed].breed); while (!this.answer) { this.face(AHEAD); yield; }
    if (this.answer === 'ballo') { yield* this.dance(name); }
    else if (this.answer === 'ciao') {
      const z = (this.pos.z + r.root.position.z) / 2, R = 0.5 * this.size; this.rival.spin = 1; for (let t = 0; t < 3.4; t += this.dt) { const a = t * 1.9; for (const [d, q] of [[dog, a], [r, a + Math.PI]]) { const x = Math.sin(q) * R - 0.05, tz = z + Math.cos(q) * R, p = d.root.position; p.x += (x - p.x) * Math.min(1, this.dt * 5); p.z += (tz - p.z) * Math.min(1, this.dt * 5); d.root.rotation.y = q + Math.PI / 2 + 0.35; } this.pace(this.dt * 0.9); r.gait += this.dt * 9; r.speed = 0.6; dog.joy = 1; if (Math.random() < this.dt * 1.4) io.sound('sniff'); yield; }
      this.rival.spin = 0; io.hearts(3); care.give('gioco', 16); care.gain(6); io.changed(); io.say(`${care.name} e ${name} si sono annusati per bene. Amici!`);
    }
    dog.look = null; Object.assign(this.rival, { to: V(0.62, 0, this.me.z + 3.5), out: true }); r.look = null; r.pose = 'stand'; yield* this.wait(0.8); this.nextMeet = this.dist + rnd(28, 45); yield* this.turn(AHEAD);
    while (this.rival) yield; this.walking = true;
  }
  other(dt) {
    const q = this.rival, d = q.dog; let run = q.spin ? 0.6 : 0; if (q.to) { const p = d.root.position, dx = q.to.x - p.x, dz = q.to.z - p.z, l = Math.hypot(dx, dz); if (l < 0.15) { this.scene.remove(d.root); d.root.traverse((o) => o.geometry && o.geometry.dispose()); this.rival = null; return; } const s = Math.min(l, 1.5 * dt); p.x += dx / l * s * (Math.abs(dx) > 0.02 ? 2 * Math.min(1, Math.abs(dz)) : 0) * 0.6; p.z += dz / l * s; if (Math.abs(dx) < 0.03) p.x = q.to.x; const a = angle(Math.atan2(dx, dz) - d.root.rotation.y); d.root.rotation.y += Math.sign(a) * Math.min(Math.abs(a), 5 * dt); d.gait += s / (d.leg * d.size) * 2.6; run = 1; }
    d.speed += (run - d.speed) * Math.min(1, dt * 9); d.update(dt);
  }

  // ——— gara di ballo ———
  *dance(name) {
    const { io, care } = this, z = this.me.z - 2.3, battle = new Battle(care.home.wins || 0), stage = group(this.scene, 0, 0, z), lit = [], tint = ['#ef8fa8', '#f4c04f', '#6fb8c9', '#a68fd0', '#e8674f', '#8fd08a'];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const m = box(stage, 0.33, 0.03, 0.33, new THREE.MeshStandardMaterial({ color: tint[0], emissive: tint[0], roughness: 0.6 }), (i - 2.5) * 0.35, 0.012, (j - 1.7) * 0.35); m.castShadow = false; lit.push(m); }
    // Una radio e una palla da discoteca arrivate chissà da dove
    const radio = group(stage, 0, 0.03, -0.95); box(radio, 0.52, 0.3, 0.16, '#43302b', 0, 0.15, 0); box(radio, 0.4, 0.03, 0.03, '#d8d2c8', 0, 0.36, 0); for (const x of [-0.17, 0.17]) { box(radio, 0.03, 0.08, 0.03, '#d8d2c8', x * 1.1, 0.33, 0); const c = cyl(radio, 0.1, 0.1, 0.03, 18, '#f4c04f', x, 0.14, 0.08); c.rotation.x = Math.PI / 2; const k = cyl(radio, 0.045, 0.045, 0.04, 14, '#43302b', x, 0.14, 0.085); k.rotation.x = Math.PI / 2; } box(radio, 0.1, 0.06, 0.02, '#e8674f', 0, 0.22, 0.08);
    const globe = group(stage, 0, 1.52, -0.3); mesh(globe, new THREE.IcosahedronGeometry(0.17, 2), mat('#e9eef5', { metalness: 0.55, roughness: 0.22, emissive: '#8896b8', emissiveIntensity: 0.35 })); cyl(globe, 0.006, 0.006, 2, 5, '#43302b', 0, 1.1, 0);
    const spots = [0, 1].map((i) => { const p = new THREE.PointLight(tint[i], 3.2, 5, 1.6); p.position.set(i ? 1.1 : -1.1, 1.5, 0.7); stage.add(p); return p; });
    const gap = 0.5, mine = { dog: this.dog, x: -gap, z: z + 0.1, face: BACK + 0.25, move: null, at: 0 }, his = { dog: this.rival.dog, x: gap, z: z + 0.1, face: BACK - 0.25, move: null, at: 0 }; this.dog.look = null;
    const seat = (D) => { D.dog.root.position.set(D.x, 0, D.z); D.dog.root.rotation.y = D.face; }; seat(mine); seat(his); this.show = { battle, t: 0, stage, lit, tint, radio, globe, spots, mine, his, z, last: -1, beat: -1, end: 0, name }; this.danced++; io.dance(battle, name);
    while (this.show) yield;
  }
  move(k) {
    const s = this.show; if (!s || s.end) return; const hit = s.battle.tap(k, s.t - 0.03); if (!hit) { if (s.mine.move === null || s.t - s.mine.at > BEAT) Object.assign(s.mine, { move: k, at: s.t }); return; }
    Object.assign(s.mine, { move: hit.how === 'sbagliato' ? 'ops' : k, at: s.t }); this.io.hit(hit); this.io.sound(hit.how === 'sbagliato' ? 'splat' : 'tap');
  }
  party(dt) {
    const s = this.show; s.t += dt; const b = s.battle, w = b.at(s.t), beat = Math.floor(s.t / BEAT), half = Math.floor(s.t / BEAT * 2);
    if (half !== s.last && !s.quiet) { s.last = half; this.io.beat(half, w.turn); }
    if (beat !== s.beat) { s.beat = beat; if (w.turn === 'lui') Object.assign(s.his, { move: b.rounds[w.r][w.i], at: s.t }); s.lit.forEach((m, i) => { const c = s.tint[(i * 7 + beat * 5 + (i % 4) * beat) % 6]; m.material.color.set(c); m.material.emissive.set(c); }); s.spots.forEach((p, i) => p.color.set(s.tint[(beat + i * 3) % 6])); }
    const pulse = 1 - (s.t / BEAT % 1); s.lit.forEach((m) => { m.material.emissiveIntensity = 0.15 + pulse * 0.4; }); s.radio.scale.set(1 + pulse * 0.06, 1 + pulse * 0.1, 1); s.globe.rotation.y += dt * 1.3;
    if (w.turn === 'fine' && !s.end) { s.end = s.t; this.care.dance(b.won); this.io.sound(b.won ? 'grow' : 'yip'); this.io.changed(); }
    for (const [D, won] of [[s.mine, b.won], [s.his, !b.won]]) {
      if (s.end) { const d = D.dog; if (won) { if (s.t - D.at > BEAT) Object.assign(D, { move: 'su', at: s.t }); groove(D, s.t, dt); } else { d.pose = 'belly'; d.tilt = 0; d.joy = 0.6; d.root.position.set(D.x, 0, D.z); d.update(dt); } } else groove(D, s.t, dt);
    }
    this.io.stage(b, w, s); if (s.end && s.t - s.end > 2.6 && !s.told) { s.told = s.quiet = true; this.io.result(b, s.name); }
  }
  endDance() {
    const s = this.show; if (!s) return; this.scene.remove(s.stage); s.stage.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); s.lit.forEach((m) => m.material.dispose()); this.show = null; for (const D of [s.mine, s.his]) Object.assign(D.dog, { pose: 'stand', tilt: 0, pant: 0 }); this.dog.root.position.y = 0;
  }
}
