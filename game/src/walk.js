// La passeggiata: che cosa fa il cane al guinzaglio. Come in casa, ogni comportamento è un generatore.
import * as THREE from 'three';
import { Dog, BREEDS, angle } from './dog.js';
import { TRAITS } from './logic.js';
import { COLLARS } from './wardrobe.js';
import { box, cyl, ball, mesh, group, mat, melt } from './shapes.js';
import { makeRope, makeHandle, solids } from './rope.js';
import { makeStreet } from './street.js';
import { perform, strike, relax } from './moves.js';
import { makeOwner } from './people.js';
import { makeFind } from './finds.js';
import { pickFind } from './treasures.js';
import { LIVES, WORDS, spawn, makeSplash } from './critters.js';
import { Battle, BEAT, RIVALS, chemistry } from './battle.js';
import { makeStain } from './stain.js';

const rnd = (a, b) => a + Math.random() * (b - a), any = (l) => l[Math.random() * l.length | 0], V = (x, y, z) => new THREE.Vector3(x, y, z);
const AHEAD = Math.PI, BACK = 0, M4 = new THREE.Matrix4(), S3 = V(1, 1, 1);
const STAR = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.022 : 0.052, a = i * Math.PI / 5 + Math.PI / 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(s); })();

/** Un ballerino: resta sul posto, segue il tempo e ogni tanto fa una mossa. */
export function groove(D, t, dt) {
  const d = D.dog, b = t / BEAT, u = D.move ? (t - D.at) / BEAT : 9; let y = Math.abs(Math.sin(b * Math.PI)) * 0.035, rot = D.face + Math.sin(b * Math.PI) * 0.18, pose = 'stand', tilt = Math.sin(b * Math.PI) * 0.16, x = 0, flip = 0;
  if (u < (D.move === 'super' ? 4 : 0.95)) {
    if (D.move === 'su') { pose = 'su'; rot = D.face + Math.sin(u * 12) * 0.3; }
    else if (D.move === 'giro') { const e = u < 0.8 ? u / 0.8 : 1; rot = D.face + e * e * (3 - 2 * e) * Math.PI * 2; }
    else if (D.move === 'salto') { const e = Math.min(1, u / 0.78); y = Math.sin(e * Math.PI) * 0.45; flip = e * e * (3 - 2 * e); rot = D.face + 0.7 * Math.sin(e * Math.PI) * Math.sign(D.x || 1) * -1; }
    else if (D.move === 'super') { // si carica, fa la sua mossa speciale e chiude con il botto
      const k = u / 4; if (k < 0.12) { pose = 'bow'; x = Math.sin(t * 60) * 0.012; rot = D.face; } else if (k < 0.75) { const p = perform(D.trick, (k - 0.12) / 0.63, 4); d.root.position.set(D.x + (p.x || 0), 0, D.z); strike(d, p, D.face, dt); d.pant = 1; d.update(dt); return; } else { pose = k < 0.85 ? 'bow' : 'su'; rot = D.face; }
    } else if (D.move === 'giu') { pose = 'bow'; rot = D.face + Math.sin(u * 13) * 0.25; }
    else { pose = 'sit'; tilt = 0.6; x = Math.sin(u * 30) * 0.02; }
  }
  relax(d); if (D.awe && u >= 0.95) { pose = 'sit'; rot = D.face - Math.sign(D.x) * 0.55; tilt = Math.sin(b * Math.PI / 2) * 0.3; y = 0; } if (D.ouch) { pose = 'sit'; tilt = Math.sin(D.ouch * 40) * 0.45; x += Math.sign(D.x) * Math.min(0.14, D.ouch * 0.35); }
  d.flip = flip; d.pose = pose; d.tilt = tilt; d.joy = 1; d.pant = 1; d.look = null; d.root.position.set(D.x + x, y, D.z); d.root.rotation.y = rot; d.update(dt);
}

/** Quanto è larga ogni cosa da annusare, all'altezza del muso. */
const GIRTH = { lampione: 0.11, idrante: 0.16, albero: 0.15, cestino: 0.18, cespuglio: 0.2, foglie: 0.12, scatola: 0.31, vaso: 0.18, posta: 0.17 };

export class Walk {
  /** `io`: say, hearts(quanti), sound(nome), ring(punto, quanto), versus(nome, razza), meet(nome, razza), found(id), battle(regole, nome), result(regole), changed() */
  constructor(care, io, hour) {
    const street = makeStreet(); Object.assign(this, { care, io, hour, street, scene: street.scene, me: V(0, 0, 0), v: 0, guests: [], grip: { x: 0, y: 0 }, down: 0, lock: false, far: 0, dist: 0, sniffs: 0, found: [], danced: 0, good: null, near: 3, name: 'via', held: null, rival: null, show: null, cheer: 0, run: 0, dt: 0, step: 0, called: 99, chat: 6, tug: 0, notice: 0, answer: null, fed: 0, nextMeet: care.home.walks ? rnd(20, 34) : 28 });
    const d = this.dog = new Dog(care.breed, care.stage, care.coat); d.wear(care.outfit); d.dirtU.value = Math.max(0, (68 - care.needs.pulito) / 68); this.scene.add(d.root); d.root.position.set(-0.1, 0, -1.3); d.root.rotation.y = AHEAD; d.joy = 0.8;
    // La prima volta succede tutto una volta sola, in ordine: così si impara
    this.plan = care.home.walks ? [] : ['guarda', 'tira', 'fermo'];
    const tint = COLLARS[care.outfit.collar] || COLLARS.rosso; this.hand = V(0.2, 0.9, 0.5); this.rope = makeRope(this.scene, tint); this.handle = makeHandle(this.scene, tint); this.tense = 0; this.lately = 0; this.coolT = 0;
    this.wild = []; this.drops = makeSplash(this.scene); this.floor = this.makeFloor(); this.script = this.stroll(); street.update(0, hour); this.lead(); d.update(0.01);
  }
  get pos() { return this.dog.root.position; }
  get skill() { return this.care.leash / 100; }
  get size() { return 0.55 + 0.45 * this.dog.size; }
  /** Il guinzaglio in mano: su si va avanti, al centro si sta fermi, giù lo richiami. */
  hold(x, y) { this.grip.x = x; this.grip.y = y; }
  get onward() { return this.grip.y > 0.15 && !this.lock; }
  get walking() { return this.onward && this.v > 0.1; }
  /** C'è spazio per andare avanti, o il cane ti sta davanti fermo? */
  get room() { return this.me.z - this.pos.z > 0.95; }

  /** Una strattonatina all'indietro. Se si è impuntato ne serve più di una: bisogna insistere. */
  yank() {
    if (this.lock || this.show || this.coolT > 0) return; this.coolT = 0.35; this.tense = 1; const { dog, io } = this; this.pulls = this.name === 'fermo' ? (this.pulls || 0) + 1 : 9; io.sound('tap');
    if (this.name === 'litiga') { this.down = 1; return; } if (this.name === 'fermo' && this.pulls < 2 + (this.skill < 0.5)) { this.cheer = 0.12; dog.tilt = this.pulls % 2 ? 0.35 : -0.35; io.sound('whine'); if (this.pulls === 1) io.say('Insisti! Un\'altra strattonatina.'); return; }
    if (['annusa', 'fermo', 'tira', 'via', 'guarda'].includes(this.name) && !this.held) { const was = this.name; this.pulls = 0; this.act('qui', this.come(was)); }
  }
  bravo() {
    const { io, care } = this, g = this.good, name = care.name; if (this.show || this.lock) return;
    if (g) {
      this.good = null; const [n, text] = { calma: [9, `${name} ha capito: se tira ci si ferma, se si calma si riparte.`], guarda: [6, `Ti ha guardato e tu l'hai premiato. Starà più attento a te.`], qui: [this.called > 12 ? 7 : 2, `Bravo ${name}, è venuto subito da te!`], pace: [8, `Ha lasciato perdere ed è venuto da te. ${name}, che signore!`] }[g.kind];
      this.cheer = 1; io.hearts(2); io.sound('yip'); care.give('coccole', 5); this.learn(n, text);
    } else if (this.name === 'tira') { this.learn(-3, 'Se glielo dici mentre tira, pensa che tirare vada bene!'); io.huh(); }
    else if (this.name === 'via' && this.lately > 0 && this.near <= 0) { this.near = 7; this.cheer = 0.5; io.hearts(1); this.learn(2); }
    else { this.dog.joy = 1; io.sound('tap'); }
  }
  learn(n, text) { const was = this.care.leash; this.care.train(n); if (n > 0 && was < 100 && this.care.leash >= 100) this.io.say(`${this.care.name} ha imparato ad andare al guinzaglio!`); else if (text) this.io.say(text); this.io.changed(); }
  /** Apre il momento giusto per dire «Bravo!». */
  open(kind, secs) { this.good = { kind, t: secs, all: secs }; }
  act(name, script) { this.name = name; this.script = script; this.io.ring(null); Object.assign(this.dog, { pose: 'stand', look: null, tilt: 0, pant: 0 }); if (this.held) { this.scene.remove(this.held); this.held = null; this.dog.jaw = 0; } }

  // ——— ogni fotogramma ———
  update(dt) {
    const { dog, me, grip } = this; this.dt = dt; this.run = 0; this.called += dt; this.lately = this.walking ? 1.2 : this.lately - dt; this.coolT -= dt; if (this.name !== 'fermo') this.pulls = 0; this.cheer = Math.max(0, this.cheer - dt); this.notice = Math.max(0, this.notice - dt); if (this.good && (this.good.t -= dt) <= 0) this.good = null;
    if (this.show) this.party(dt);
    else {
      const want = this.lock ? 0 : this.onward ? (this.room ? (0.4 + 0.75 * grip.y) * (this.name === 'tira' ? 1.4 : 1) : 0) : grip.y < -0.15 && me.z < this.far + 1.6 ? 0.55 * grip.y : 0; this.v += (want - this.v) * Math.min(1, dt * 7);
      const m = this.v * dt; me.z -= m; if (me.z < this.far) { const k = this.far - me.z; this.far = me.z; this.dist += k; this.fed += k; } if (this.walking) this.near -= dt; this.step += m * 5.2; if (this.fed > 8) { this.fed = 0; this.care.give('gioco', 7); this.io.changed(); }
      // Tirarlo verso di te lo richiama, qualunque cosa stia facendo
      this.down = grip.y < -0.35 && !this.lock ? this.down + dt : 0; if (this.down > (this.name === 'fermo' ? 0.8 : 0.45) && ['annusa', 'fermo', 'tira'].includes(this.name)) { const was = this.name; this.act('qui', this.come(was)); }
      if (this.script.next().done) this.act('via', this.stroll());
      dog.speed += (this.run - dog.speed) * Math.min(1, dt * 9); this.pos.y = this.cheer ? Math.abs(Math.sin(this.cheer * 9.4)) * 0.07 : 0; dog.blob.position.y = 0.008 - this.pos.y / dog.size; dog.joy += ((this.cheer ? 1 : 0.65) - dog.joy) * Math.min(1, dt * 2); dog.update(dt);
      if (this.held) { this.held.position.copy(dog.mouth.getWorldPosition(V())); this.held.rotation.set(0, dog.root.rotation.y, 0); }
      if (this.rival) this.other(dt);
      if ((this.chat -= dt) < 0) { this.chat = rnd(10, 22); if (!this.held && dog.pose === 'stand') this.io.sound(any(['yip', 'wuf'])); }
    }
    this.drops.step(dt); this.wild = this.wild.filter((w) => w.step(dt, dog)); const dirt = Math.max(0, (68 - this.care.needs.pulito) / 68); dog.dirtU.value += (dirt - dog.dirtU.value) * Math.min(1, dt * 5);
    this.disco = (this.disco || 0) + ((this.show ? 1 : 0) - (this.disco || 0)) * Math.min(1, dt * 3); this.street.update(this.far, this.hour, this.disco); this.lead();
  }
  /** I guinzagli: molli quando il cane è vicino, tesi quando tira. `hand` è la tua mano, sullo schermo. */
  lead() {
    this.tug = ['tira', 'litiga'].includes(this.name) && !this.show ? 1 : 0; const mine = this.mine = solids(this.dog, this.mine), q = this.rival, avoid = [...mine]; mine[1].neck = true;
    if (q) { const his = q.solid = solids(q.dog, q.solid); his[1].neck = true; for (const c of his) c.over = !!q.spin; if (!this.show) avoid.push(...his); q.rope.update(this.dt, q.dog, q.owner.hand.getWorldPosition(V()), 1.9, 0, his, true); }
    this.tense += (this.tug - this.tense) * Math.min(1, this.dt * 6); this.handle.visible = !this.show; this.rope.update(this.dt, this.dog, this.hand, 3.4, this.tense, avoid, !this.show);
  }

  // ——— mattoncini ———
  *wait(s) { while ((s -= this.dt) > 0) yield; }
  face(a, k = 4.5) { const d = this.dog.root, q = angle(a - d.rotation.y), s = Math.min(Math.abs(q), k * this.dt); d.rotation.y += Math.sign(q) * s; if (Math.abs(q) > 0.1) { this.run = Math.max(this.run, 0.4); this.dog.gait += this.dt * 8; } return Math.abs(q) < 0.12; }
  *turn(a) { for (let i = 0; i < 200 && !this.face(a); i++) yield; }
  *go(x, z, v = 0.9, near = 0.05) {
    this.dog.pose = 'stand'; for (let t = 0; t < 8; t += this.dt) { const dx = x - this.pos.x, dz = z - this.pos.z, d = Math.hypot(dx, dz); if (d < near) return; this.face(Math.atan2(dx, dz), 6); const m = Math.min(d, v * this.dt * Math.min(1, 0.3 + d * 2.5)); this.pos.x += dx / d * m; this.pos.z += dz / d * m; this.pace(m); yield; }
  }
  pace(m) { this.dog.gait += m / (this.dog.leg * this.dog.size) * 2.6; this.run = Math.max(this.run, Math.min(1, m / Math.max(this.dt, 0.001) * 0.75)); }
  /** Cammina davanti a te, a questa distanza; se torni indietro ti viene dietro. */
  follow(lead, top = 2.1) {
    const p = this.pos, tz = this.me.z - lead, gap = p.z - tz;
    if (this.v < -0.05 || gap < -0.45) { const m = Math.min(1.1, Math.max(0, -gap * 2.4)) * this.dt; if (m > 0.0005) { p.z += m; this.pace(m); this.face(this.back()); } return; }
    const v = Math.max(0, Math.min(top, this.v + gap * 2.2)), m = v * this.dt, tx = -0.08 + this.grip.x * 0.3 + Math.sin(this.dist * 0.7) * 0.1, dx = (tx - p.x) * Math.min(1, m * 1.8);
    if (v > 0.07) { p.z -= m; p.x += dx; this.pace(m); this.face(AHEAD + Math.max(-0.4, Math.min(0.4, -dx / Math.max(m, 0.001)))); }
  }
  eye() { return V(this.me.x, 1.7, this.me.z + 1); }
  back() { return Math.atan2(this.me.x - this.pos.x, this.me.z + 0.6 - this.pos.z); }

  // ——— che cosa fa ———
  *stroll() {
    const from = this.dist, far = this.plan.length ? 3 : rnd(4, 7.5), luck = this.care.trait.habit === 'sniff' ? 0.5 : 0.28, known = new Set(this.street.spots.filter((s) => s.z > this.pos.z - 1.4)); let still = 0, seen = false;
    while (true) {
      this.follow(1.35); const { dog } = this;
      if (!this.onward) {
        if (Math.abs(this.v) < 0.1 && (still += this.dt) > 1.5) { if (!seen) { yield* this.turn(this.back()); if (this.onward) continue; dog.look = this.eye(); if (this.dist > 2 && this.near < 2) { this.near = 6; this.open('guarda', 2.6); } seen = true; } dog.pose = 'sit'; dog.tilt = Math.sin(still * 0.8) * 0.2; }
        yield; continue;
      }
      if (still) { still = 0; seen = false; dog.look = null; dog.pose = 'stand'; dog.tilt = 0; }
      if (this.dist > this.nextMeet) { this.name = 'incontro'; return yield* this.meet(); }
      const wet = this.street.spots.find((s) => s.kind === 'pozzanghera' && !s.wet && Math.abs(s.z - this.pos.z) < 0.2 && Math.abs(s.x - this.pos.x) < 0.34); if (wet) { wet.wet = wet.used = true; this.splash(wet, 1); this.rouse(wet, 0.3); }
      for (const s of this.street.spots) if (!s.used && !known.has(s) && s.z > this.pos.z - 2.1 && s.z < this.pos.z - 0.8) { known.add(s); if (this.rested) { this.rested = false; continue; } if (s.kind !== 'pozzanghera' && Math.random() < 0.1 && this.rouse(s, 1)) { s.used = this.rested = true; this.name = 'guarda'; return yield* this.watch(); } if (Math.random() < luck || (!this.sniffs && this.dist > 3)) { this.rested = true; this.name = 'annusa'; return yield* this.sniff(s); } }
      if (this.dist - from > far) {
        const s = this.skill, bag = [['tira', 0.62 * (1 - s) + 0.05], ['fermo', 0.2 * (1 - s * 0.8)], ['guarda', 0.25 + s * 0.5]]; let r = Math.random() * bag.reduce((a, b) => a + b[1], 0), k = this.plan.shift(); if (!k) for (const [q, w] of bag) if ((r -= w) < 0) { k = q; break; } this.name = k || 'guarda';
        return yield* this[{ tira: 'pull', fermo: 'stuck', guarda: 'glance' }[this.name]]();
      }
      yield;
    }
  }
  /** Mentre cammina si volta a guardarti. */
  *glance() {
    const { dog } = this; if (!this.care.home.walks) this.io.say(`${this.care.name} ti guarda: toccalo per dirgli «Bravo!».`); this.open('guarda', 2.4); dog.pant = 1;
    for (let t = 0; t < 2.6; t += this.dt) { this.follow(1.15); dog.look = this.eye(); dog.root.rotation.y += (AHEAD - 0.75 - dog.root.rotation.y) * Math.min(1, this.dt * 6) * (this.good ? 1 : 0); yield; } dog.look = null; dog.pant = 0;
  }
  *pull() {
    const { dog, io, care } = this, name = care.name; let pushed = 0, still = 0; const need = rnd(0.9, 1.6) * (1.3 - this.skill * 0.6); io.sound('wuf'); io.say(`${name} tira! Fermati e aspetta che si calmi.`); dog.pant = 1;
    while (true) {
      this.follow(2.05, 2.5); if (!this.onward) { dog.gait += this.dt * 7; this.run = 0.5; this.face(AHEAD); if ((still += this.dt) > need) break; } else if ((pushed += this.dt) > 6) { this.learn(-3, 'Tirando è arrivato dove voleva lui. La prossima volta prova a fermarti.'); dog.pant = 0; return; } yield;
    }
    yield* this.calm('calma', 'Si è girato verso di te. Toccalo per dirgli «Bravo!»');
  }
  /** Si gira, ti guarda e aspetta un «Bravo!»; poi ti sta vicino finché non riparti. */
  *calm(kind, text) {
    const { dog, io } = this; this.name = 'calma'; dog.pant = 0; yield* this.turn(this.back()); dog.look = this.eye(); dog.tilt = 0.3; this.open(kind, 3); if (text) io.say(text);
    while (this.good) yield; dog.tilt = 0; if (this.cheer) { yield* this.go(-0.1, this.me.z - 1.05, 1.1, 0.12); yield* this.turn(this.back()); } dog.pose = 'sit'; dog.look = this.eye(); while (!this.onward) yield; dog.look = null; dog.pose = 'stand';
  }
  *stuck() {
    const { dog, io, care } = this; io.say(any([`${care.name} si è impuntato. Dai qualche strattonatina indietro!`, `${care.name} ha deciso che la passeggiata finisce qui. Dai una strattonatina, e insisti!`])); dog.pose = any(['lie', 'sit', 'belly']); yield* this.wait(0.5); io.sound('whine');
    for (let t = 0; t < 14; t += this.dt) { if (dog.pose !== 'belly') dog.look = V(this.pos.x + 2, 0.6, this.pos.z - 2); yield; } dog.look = null; io.say('Va bene, ha cambiato idea da solo.');
  }
  *come(was) { if (this.pos.z < this.me.z - 1.1) yield* this.go(-0.05, this.me.z - 1.0, 1.5, 0.1); const fresh = this.called; yield* this.calm(was === 'tira' ? 'calma' : 'qui', was === 'annusa' ? '' : null); this.called = was === 'annusa' || fresh < 12 ? 0 : this.called; }
  /** Vede una cosa interessante, ci va e annusa. Sta a te fermarti: se tiri dritto, la lascia perdere. */
  *sniff(s) {
    const { dog, io, care } = this, first = !care.home.walks && !this.sniffs, top = V(s.x, 0.5, s.z); s.used = true; this.notice = 1.7; io.sound('alert'); dog.look = V(s.x, 0.2, s.z); if (first) io.say('Ha visto qualcosa! Quando ci arriva, fermati.');
    const wide = GIRTH[s.kind] ?? 0.2, reach = s.kind === 'pozzanghera' ? 0.3 : (dog.L * 0.5 + dog.H * 1.75) * dog.size + wide + 0.04, side = Math.sign(s.x) || 1, x = s.x - side * reach * 0.86, z = s.z + reach * 0.51; let push = 0, t = 0, n = 0; const bored = () => { push = this.onward && !this.room ? push + this.dt : Math.max(0, push - this.dt); return push > 0.75; };
    for (let g = 0; g < 12; g += this.dt) {
      const dx = x - this.pos.x, dz = z - this.pos.z, d = Math.hypot(dx, dz); if (d < 0.07) break; if (g > 0.35 && this.me.z - this.pos.z < 2.3) { const m = Math.min(d, 1.15 * this.dt * Math.min(1, 0.3 + d * 2)); this.face(Math.atan2(dx, dz), 5); this.pos.x += dx / d * m; this.pos.z += dz / d * m; this.pace(m); } if (bored()) break; yield;
    }
    if (s.kind === 'pozzanghera' && push <= 0.75) return yield* this.paddle(s);
    if (push <= 0.75) { yield* this.turn(Math.atan2(s.x - this.pos.x, s.z - this.pos.z)); dog.look = null; dog.pose = 'eat'; }
    while (t < 2.8) {
      if (dog.pose === 'eat') this.nose(s, wide);
      if (bored()) { io.ring(null); dog.pose = 'stand'; dog.look = null; dog.joy = 0.2; io.sound('whine'); if (!this.hinted) { this.hinted = 1; io.say(`${care.name} voleva annusare. Se ti fermi, è più contento.`); } return; }
      if (Math.abs(this.v) < 0.12) t += this.dt; io.ring(top, t / 2.8); if (t > n * 0.55) { n++; io.sound('sniff'); } yield;
    }
    io.ring(null); this.sniffs++; care.gain(3); care.give('gioco', 9); io.changed();
    if (this.rouse(s, 0.4)) { yield* this.watch(); if (care.lucky()) return yield* this.bring(); return; }
    if (s.pee && (care.bladder >= 35 || (s.kind === 'idrante' && Math.random() < 0.6))) { dog.pose = 'stand'; yield* this.go(s.x - side * (wide + 0.1 + dog.R * dog.size * 1.5), s.z + 0.12, 0.8, 0.06); yield* this.turn(AHEAD); dog.pose = 'pee'; yield* this.wait(0.4); io.sound('pee'); const w = this.wetSpot(); for (let p = 0; p < 2.2; p += this.dt) { w.grow(p / 2); yield; } care.relieve(true); io.changed(); dog.pose = 'stand'; }
    if (care.lucky()) return yield* this.bring(); io.hearts(1); dog.pose = 'stand'; yield* this.turn(AHEAD);
  }
  /** Il naso si ferma davanti alla cosa, senza entrarci: chi è troppo vicino indietreggia, chi è lontano si allunga. */
  nose(s, wide) {
    const p = this.dog.mouth.localToWorld(V(0, 0, this.dog.H * 0.34)), dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz) || 0.01, k = Math.max(-0.4, Math.min(0.4, wide + 0.025 - d)) * Math.min(1, this.dt * 7), a = this.dog.root.rotation.y; this.pos.x -= Math.sin(a) * k; this.pos.z -= Math.cos(a) * k;
  }
  /** Una macchia nuova sotto al cane; dopo quattro si riusano le più vecchie. */
  wetSpot() { const l = this.stains ??= [], w = l.length < 4 ? makeStain(this.scene) : l.shift(); l.push(w); w.under(this.dog); return w; }
  /** Schizza e si infanga: `k` 1 passandoci sopra, di più se ci salta. */
  splash(s, k = 1) { const { care, io } = this; this.drops.burst(this.pos.x, this.pos.z - 0.1, 14 + 8 * k, 0.8 + 0.2 * k); io.sound('splash'); care.soil(3 + 2 * k); io.changed(); }
  /** Una pozzanghera! Ci salta dentro due o tre volte, felicissimo. */
  *paddle(s) {
    const { dog, io, care } = this; s.wet = true; dog.look = null; yield* this.go(s.x, s.z + 0.05, 1, 0.08); yield* this.turn(this.back()); dog.pose = 'bow'; dog.joy = 1; io.sound('yip'); yield* this.wait(0.55); const n = 2 + (Math.random() * 2 | 0), a = dog.root.rotation.y;
    for (let i = 0; i < n; i++) { dog.pose = 'stand'; this.cheer = 0.333; for (let t = 0; t < 0.33; t += this.dt) { dog.root.rotation.y = a + Math.sin(t * 9) * 0.35; dog.joy = 1; yield; } this.splash(s, 2); yield* this.wait(0.2); }
    this.sniffs++; care.give('gioco', 12); if (!care.home.puddled) { care.home.puddled = 1; io.say(`${care.name} adora le pozzanghere. Il fango un po' meno tu: a casa ci vuole un bagnetto!`); } io.changed();
    if (this.rouse(s, 0.4)) yield* this.watch(); if (care.lucky()) return yield* this.bring(); dog.pose = 'stand'; yield* this.turn(AHEAD);
  }
  /** Forse da lì sbuca qualcuno. Mai due insieme. */
  rouse(s, odds) {
    const kind = s.kind === 'albero' && Math.random() < 0.55 ? 'scoiattolo' : LIVES[s.kind]; if (!kind || this.wild.length || Math.random() > odds * (kind === 'topo' || kind === 'rana' ? 0.5 : 1)) return false; const { io, care } = this, met = care.home.met ??= {}, new1 = !met[kind]; met[kind] = (met[kind] || 0) + 1;
    this.wild.push(spawn(this.scene, kind, s.x, s.z + (kind === 'uccellini' ? 0 : 0.05), () => { io.sound('flutter'); io.hearts(1); care.gain(12); io.changed(); io.say(`Si è posata sul naso di ${care.name}!`); this.landed = 1.9; })); if (kind === 'uccellini') this.wild[0].g.position.y = s.kind === 'albero' ? 1.1 : 0.55; if (kind === 'farfalla') this.wild[0].g.position.y = 0.4;
    io.sound({ topo: 'mouse', rana: 'croak', uccellini: 'tweet', farfalla: 'flutter', riccio: 'sniff', scoiattolo: 'mouse' }[kind]); if (new1 || Math.random() < 0.4) io.say(WORDS[kind][new1 ? 0 : 1]); if (new1 && kind !== 'rana') care.gain(6); return true;
  }
  /** Il cane si stupisce: un saltello indietro, poi lo segue con gli occhi. */
  *watch() {
    const { dog, io } = this, w = this.wild[0]; if (!w) return; dog.pose = 'stand'; dog.tilt = 0; this.landed = 0; const calm = w.kind === 'farfalla', p = w.g.position; let t = 0, bark = calm ? 9 : 0.45, still = 0;
    if (!calm) { this.cheer = 0.333; for (let q = 0; q < 0.3; q += this.dt) { this.pos.z += Math.min(this.dt * 0.6, Math.max(0, this.me.z - 0.9 - this.pos.z)); this.run = 0.6; yield; } }
    while (w.g.parent && t < 5.5) {
      t += this.dt; dog.look = calm && this.landed > 0 ? null : p.clone(); if (!(this.landed > 0)) this.face(Math.atan2(p.x - this.pos.x, p.z - this.pos.z), 3.4); else { this.landed -= this.dt; dog.tilt = 0.12; dog.joy = 0.3; } if (t > bark) { bark += 1.6; if (w.kind !== 'riccio') io.sound(any(['bark', 'wuf'])); else dog.tilt = dog.tilt > 0 ? -0.35 : 0.35; }
      if (this.onward && !this.room) still += this.dt; if (still > 1.4) break; if (Math.abs(p.x - this.pos.x) > 3.6) break; yield;
    }
    dog.look = null; dog.tilt = 0; yield* this.turn(AHEAD);
  }
  /** Ha trovato qualcosa: te lo porta. */
  *bring() {
    const { dog, io, care } = this, id = pickFind(care.home.finds); this.name = 'porta'; this.lock = true; dog.pose = 'stand'; this.held = makeFind(id); this.held.scale.setScalar(0.45 + 0.45 * dog.size); this.scene.add(this.held); dog.jaw = 0.5; io.sound('yip'); yield* this.wait(0.3);
    yield* this.go(-0.05, this.me.z - 0.98, 1.2, 0.08); yield* this.turn(this.back()); dog.pose = 'sit'; dog.look = this.eye(); yield* this.wait(1.1); const fresh = care.find(id); this.found.push(id); this.answer = null; io.found(id, fresh); while (!this.answer) yield;
    this.scene.remove(this.held); this.held = null; dog.jaw = 0; this.cheer = 1; io.hearts(2); io.sound('yip'); yield* this.wait(1.1); dog.look = null; this.lock = false;
  }

  // ——— altri cani ———
  /** Un cane che si potrà incontrare. Crearlo costa: si fa durante la schermata di partenza. */
  guest() { const used = [this.care.breed, ...this.guests.map((g) => g.breed)], breed = any(Object.keys(BREEDS).filter((b) => !used.includes(b))), dog = new Dog(breed, this.care.stage === 0 ? 1 : 2); dog.wear({ collar: 'rosso' }); dog.root.visible = false; this.scene.add(dog.root); return { breed, dog, mood: chemistry(Math.random()) }; }
  /** Prepara tutto quello che servirà dopo e lo fa disegnare una volta di nascosto, così poi non ci sono scatti. */
  warm(draw) {
    const f = this.floor, z = this.me.z - 2.3; f.stage.visible = f.rays.visible = f.wave.visible = true; f.stage.position.z = z; for (const g of this.guests) { g.dog.root.visible = true; g.dog.root.position.set(0.3, 0, z); g.dog.update(0.01); } draw(); f.stage.visible = f.rays.visible = f.wave.visible = false; for (const g of this.guests) g.dog.root.visible = false;
  }
  *meet() {
    const { dog, io, care } = this, { breed, dog: r, mood } = this.guests.shift() || this.guest(), name = any(RIVALS), foe = mood === 'litiga' && Math.random() < 0.5, duel = !care.home.walks || Math.random() < 0.5, collar = any(Object.keys(COLLARS)), owner = makeOwner(); r.wear({ collar, head: duel ? any(['occhiali', 'cilindro', 'corona', 'berretto']) : undefined, neck: any(['papillon', 'sciarpa', 'bandana', undefined]) });
    this.scene.add(r.root, owner.g); r.root.visible = true; r.pose = 'stand'; const z0 = this.pos.z - 10; r.root.position.set(0.34, 0, z0); owner.g.position.set(0.82, 0, z0 - 0.75); r.joy = 0.9; const q = this.rival = { dog: r, owner, name, breed, mood, collar, rope: makeRope(this.scene, COLLARS[collar]), go: 0.75, pass: 0, gap: 0.75, beat: null };
    const close = 1.7 * this.size + 0.35, away = () => this.pos.z - r.root.position.z; let met = false;
    while (away() > close) { this.follow(1.35); if (away() < 5) { if (!met) { met = true; this.notice = 1.6; io.sound('alert'); io.sound(foe ? 'growl' : 'bark'); } dog.look = r.headAt(); r.look = dog.headAt(); } yield; }
    q.go = 0; yield* this.turn(Math.atan2(r.root.position.x - this.pos.x, r.root.position.z - this.pos.z));
    if (duel) {
      this.lock = true; io.sound('bark'); yield* this.wait(0.5); this.answer = null; io.meet(name, TRAITS[breed].breed); while (!this.answer) yield;
      if (this.answer === 'ballo') { io.versus(name, breed); yield* this.wait(2.1); yield* this.dance(name); } else yield* this.greet(); this.lock = false;
    } else if (foe) yield* this.clash(); // a volte si detestano a prima vista
    else { // vuole solo salutare: se ti fermi si annusano, se tiri dritto passa oltre
      io.say(`${name} vuole salutare ${care.name}. Fermati un attimo!`); let still = 0, push = 0; for (let t = 0; t < 5 && still < 0.5 && push < 0.8; t += this.dt) { if (!this.onward) still += this.dt; else if (!this.room) push += this.dt; yield; } if (still >= 0.5) { this.lock = true; yield* this.greet(); this.lock = false; }
    }
    dog.look = null; r.look = null; r.pose = 'stand'; r.tilt = dog.tilt = 0; Object.assign(q, { go: 0.95, pass: 1, beat: null }); this.nextMeet = this.dist + rnd(30, 48); if (q.calm) yield* this.calm('pace', 'Ti ha ascoltato! Toccalo per dirgli «Bravo!»'); else yield* this.wait(1.5); yield* this.turn(AHEAD); this.name = 'via'; while (this.rival) { this.follow(1.35); yield; }
  }
  *greet() {
    const { dog, io, care } = this, q = this.rival, r = q.dog, z = (this.pos.z + r.root.position.z) / 2, R = 0.5 * this.size; q.spin = 1;
    for (let t = 0; t < 3.4; t += this.dt) { const a = t * 1.9; for (const [d, w] of [[dog, a], [r, a + Math.PI]]) { const p = d.root.position; p.x += (Math.sin(w) * R - 0.05 - p.x) * Math.min(1, this.dt * 5); p.z += (z + Math.cos(w) * R - p.z) * Math.min(1, this.dt * 5); d.root.rotation.y = w + Math.PI / 2 + 0.35; } this.pace(this.dt * 0.9); r.gait += this.dt * 9; dog.joy = 1; if (Math.random() < this.dt * 1.4) io.sound('sniff'); yield; }
    q.spin = 0; care.gain(6); io.changed(); if (q.mood === 'litiga' || q.mood === 'offeso') return yield* this.clash();
    if (q.mood === 'amico') return yield* this.frolic();
    care.give('gioco', 8); for (const d of [dog, r]) d.joy = 0.2; io.huh(); io.say(`${care.name} e ${q.name} si sono annusati. Niente di che.`); yield* this.wait(1.2);
  }
  /** Si mettono di sbieco, uno di fronte all'altro, così si vedono bene tutti e due. `k`: -1 si danno le spalle; `a`, `b`: scatti in avanti. */
  pair(k = 1, a = 0, b = 0) {
    const { dog } = this, q = this.rival, r = q.dog, D = 0.4 * (1.7 * this.size + 0.35), u = Math.min(1, this.dt * 4.5), w = Math.atan2(0.8, -0.6); q.mid ??= (this.pos.z + r.root.position.z) / 2;
    for (const [d, e, j] of [[dog, -1, a], [r, 1, b]]) {
      const p = d.root.position, m = D - Math.sin(j * Math.PI) * 0.12, x = 0.04 + e * 0.8 * m, z = q.mid - e * 0.6 * m, go = Math.hypot(x - p.x, z - p.z); p.x += (x - p.x) * u; p.z += (z - p.z) * u; d.gait += go * u * 9; if (d === dog && go > 0.1) this.run = 0.6;
      d.root.rotation.y += angle(w + (e > 0 ? Math.PI : 0) + (k < 0 ? Math.PI : 0) - d.root.rotation.y) * Math.min(1, this.dt * 7);
    }
  }
  /** Si stanno simpatici: si invitano a giocare con l'inchino e si rincorrono in tondo. */
  *frolic() {
    const { dog, io, care } = this, q = this.rival, r = q.dog, p = r.root.position, z = (this.pos.z + p.z) / 2, R = 0.52 * this.size; io.say(any([`${care.name} e ${q.name} si stanno simpatici. Amici!`, `${care.name} e ${q.name} si sono piaciuti subito!`]));
    dog.look = r.headAt(); r.look = dog.headAt(); for (let t = 0; t < 1.5; t += this.dt) { this.pair(); dog.pose = t < 0.9 ? 'bow' : 'stand'; r.pose = t > 0.45 && t < 1.35 ? 'bow' : 'stand'; dog.joy = r.joy = 1; if (t < this.dt) io.sound('yip'); if (t > 0.6 && t - this.dt <= 0.6) io.their('yip'); yield; }
    dog.look = r.look = null; dog.pose = r.pose = 'stand'; io.hearts(5); const w0 = Math.atan2(this.pos.x + 0.05, this.pos.z - z); let n = 1;
    for (let t = 0; t < 3; t += this.dt) { const a = w0 + t * 4.6; for (const [d, w] of [[dog, a], [r, a + Math.PI]]) { const o = d.root.position; o.x += (Math.sin(w) * R - 0.05 - o.x) * Math.min(1, this.dt * 9); o.z += (z + Math.cos(w) * R - o.z) * Math.min(1, this.dt * 9); d.root.rotation.y += angle(w + Math.PI / 2 - d.root.rotation.y) * Math.min(1, this.dt * 12); d.gait += this.dt * 17; d.joy = 1; } this.run = 1; q.spin = 1.6; if (t > n * 0.8) { n++; n % 2 ? io.sound('yip') : io.their('yip'); } yield; }
    q.spin = 0; care.give('gioco', 22); io.changed(); this.cheer = 0.8; yield* this.wait(0.4);
  }
  /** Non si sopportano: o si abbaiano contro, e tocca a te richiamarlo, o si voltano le spalle offesi. */
  *clash() {
    const { dog, io, care } = this, q = this.rival, r = q.dog, name = care.name; this.lock = false;
    if (q.mood === 'offeso') { io.say(`Non si piacciono. ${name} e ${q.name} si voltano le spalle, offesissimi.`); io.sound('sneeze'); for (let t = 0; t < 3.6; t += this.dt) { this.pair(-1); if (t > 0.7) { dog.pose = r.pose = 'sit'; dog.look = this.pos.clone().add(V(Math.sin(dog.root.rotation.y), 1.6, Math.cos(dog.root.rotation.y))); r.look = r.root.position.clone().add(V(Math.sin(r.root.rotation.y), 1.6, Math.cos(r.root.rotation.y))); } dog.joy = r.joy = 0; yield; } dog.pose = 'stand'; dog.look = null; return; }
    this.name = 'litiga'; this.down = 0; io.say(`${name} e ${q.name} non si sopportano! Strattona indietro per richiamarlo.`); io.sound('growl'); io.grr(dog);
    let push = 0, next = 0.8, turn = 0, a = 0, b = 0;
    for (let t = 0; t < 7 && this.down < 0.4 && push < 1; t += this.dt) {
      this.pair(1, a, b); dog.look = r.headAt(); r.look = dog.headAt(); dog.joy = r.joy = 0; dog.pose = r.pose = 'stand'; if (this.onward && !this.room) push += this.dt; a = Math.max(0, a - this.dt * 3.5); b = Math.max(0, b - this.dt * 3.5);
      if ((next -= this.dt) < 0) { next = rnd(0.4, 0.75); if (turn++ % 2) { b = 1; io.their('bark'); if (turn % 4 === 0) io.grr(r); } else { a = 1; io.sound('bark'); if (turn % 4 === 3) io.grr(dog); } }
      yield;
    }
    dog.look = null; q.calm = this.down >= 0.4; this.name = 'incontro';
    if (!q.calm) io.say(`${q.name} se ne va brontolando.`);
  }
  /** Il cane e il padrone che vi vengono incontro. */
  other(dt) {
    const q = this.rival, d = q.dog, p = d.root.position, o = q.owner.g; let run = q.spin > 1 ? 1 : q.spin ? 0.6 : 0;
    if (q.go) { const x = q.pass ? 0.6 : 0.34, m = q.go * dt; p.z += m; p.x += (x - p.x) * Math.min(1, dt * 2.5); const a = angle(-d.root.rotation.y); d.root.rotation.y += Math.sign(a) * Math.min(Math.abs(a), 4 * dt); d.gait += m / (d.leg * d.size) * 2.6; run = 0.75; }
    const tz = p.z - (q.pass ? 0.5 : 0.75), k = q.spin ? 0 : Math.max(0, Math.min(1.3, (tz - o.position.z) * 2.5 + q.go)); o.position.z += k * dt; o.position.x += ((q.pass ? 1.02 : 0.82) - o.position.x) * Math.min(1, dt * 1.5); o.rotation.y += angle((q.go ? 0 : -0.35) - o.rotation.y) * Math.min(1, dt * 4); q.owner.update(dt, k);
    d.speed += (run - d.speed) * Math.min(1, dt * 9); d.update(dt); if (p.z > this.me.z + 4) { q.rope.drop(); d.root.visible = false; this.guests.push({ breed: q.breed, dog: d, mood: chemistry(Math.random()) }); this.scene.remove(o); o.traverse((e) => e.geometry && e.geometry.dispose()); this.rival = null; }
  }

  // ——— battaglia di ballo ———
  /** La pista: si costruisce una volta e resta nascosta finché non serve. */
  makeFloor() {
    const stage = group(this.scene), tint = ['#ef8fa8', '#f4c04f', '#6fb8c9', '#a68fd0', '#e8674f', '#8fd08a'], T = tint.map((c) => new THREE.Color(c)), at = new THREE.Matrix4(); stage.visible = false;
    const lit = new THREE.InstancedMesh(new THREE.BoxGeometry(0.33, 0.03, 0.33), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 24); lit.receiveShadow = true; lit.frustumCulled = false; for (let i = 0; i < 24; i++) { lit.setMatrixAt(i, at.makeTranslation(((i / 4 | 0) - 2.5) * 0.35, 0.012, (i % 4 - 1.7) * 0.35)); lit.setColorAt(i, T[i % 6]); } stage.add(lit);
    // Una radio e una palla da discoteca arrivate chissà da dove
    const radio = group(stage, 0, 0.03, -0.95); box(radio, 0.52, 0.3, 0.16, '#43302b', 0, 0.15, 0); box(radio, 0.4, 0.03, 0.03, '#d8d2c8', 0, 0.36, 0); for (const x of [-0.17, 0.17]) { box(radio, 0.03, 0.08, 0.03, '#d8d2c8', x * 1.1, 0.33, 0); const c = cyl(radio, 0.1, 0.1, 0.03, 18, '#f4c04f', x, 0.14, 0.08); c.rotation.x = Math.PI / 2; const k = cyl(radio, 0.045, 0.045, 0.04, 14, '#43302b', x, 0.14, 0.085); k.rotation.x = Math.PI / 2; } box(radio, 0.1, 0.06, 0.02, '#e8674f', 0, 0.22, 0.08); melt(radio);
    const globe = group(stage, -0.1, 1.62, -0.3); mesh(globe, new THREE.IcosahedronGeometry(0.17, 2), mat('#e9eef5', { metalness: 0.55, roughness: 0.22, emissive: '#8896b8', emissiveIntensity: 0.35 })).castShadow = false; cyl(globe, 0.006, 0.006, 2, 5, '#43302b', 0, 1.1, 0).castShadow = false;
    const see = (color, more) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, ...more }), add = (g, m, ...p) => { const o = mesh(stage, g, m, ...p); o.castShadow = o.receiveShadow = false; return o; };
    const stars = new THREE.InstancedMesh(STAR, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 70); stars.frustumCulled = false; stage.add(stars); const bits = Array.from({ length: 70 }, (_, i) => { stars.setColorAt(i, T[i % 6]); return { p: V(0, -5, 0), v: V(0, 0, 0), s: 1, a: 0, t: 0 }; });
    const wave = add(new THREE.RingGeometry(0.8, 1, 40), see('#fff3b8'), 0, 0.04, 0), beam = add(new THREE.CylinderGeometry(0.1, 0.52, 2.3, 28, 1, true), see('#fff0b0'), 0, 1.17, 0.1), pool = add(new THREE.CircleGeometry(0.5, 32), see('#fff3bf'), 0, 0.034, 0.1); wave.rotation.x = pool.rotation.x = -Math.PI / 2; wave.visible = false;
    // I raggi dietro alla super mossa
    const fan = []; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, b = a + 0.2; fan.push(0, 0, 0, Math.cos(a) * 5, Math.sin(a) * 5, 0, Math.cos(b) * 5, Math.sin(b) * 5, 0); } const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(fan, 3)); const rays = add(rg, see('#f4c04f', { fog: false }), -0.5, 0.75, -1.3); rays.visible = false; rays.frustumCulled = false;
    // Le casse ai lati e due fari colorati che spazzano la pista
    const boxes = [-1.06, 1.06].map((x) => { const g = group(stage, x, 0, -1.02), cones = group(g, 0, 0, 0.17); for (const y of [0.24, 0.72]) { box(g, 0.42, 0.46, 0.32, y < 0.5 ? '#43302b' : '#54403a', 0, y, 0); } melt(g, cones); for (const [y, r, c] of [[0.2, 0.15, '#f4c04f'], [0.67, 0.12, '#e8674f'], [0.88, 0.045, '#6fb8c9']]) { for (const [k, d] of [[1, c], [0.55, '#2c2020']]) { const q = cyl(cones, r * k, r * k, 0.03, 20, d, 0, y, k < 1 ? 0.012 : 0); q.rotation.x = Math.PI / 2; q.castShadow = false; } } return cones; });
    const spots = [[-0.8, '#ff7fae'], [0.8, '#59c8ff']].map(([x, c]) => { const g = group(stage, x, 2.5, -0.7), m = mesh(g, new THREE.CylinderGeometry(0.05, 0.4, 2.7, 24, 1, true), see(c, { opacity: 0.2, blending: THREE.AdditiveBlending, fog: false }), 0, -1.35, 0); m.castShadow = m.receiveShadow = false; return g; });
    return { boxes, spots, stage, tint, T, lit, radio, globe, stars, bits, wave, beam, pool, rays };
  }
  *dance(name) {
    const { io, care } = this, z = this.me.z - 2.3, battle = new Battle(care.home.wins || 0), floor = this.floor, { stage } = floor; stage.position.z = z; stage.visible = true;
    const gap = 0.5, mine = { dog: this.dog, x: -gap, z: z + 0.1, face: BACK + 0.25, move: null, at: 0 }, his = { dog: this.rival.dog, x: gap, z: z + 0.1, face: BACK - 0.25, move: null, at: 0 }; this.dog.look = null; for (const D of [mine, his]) { D.dog.root.position.set(D.x, 0, D.z); D.dog.root.rotation.y = D.face; } this.rival.owner.g.position.set(1.02, 0, z - 0.75); this.rival.owner.g.rotation.y = -0.3;
    this.show = { ...floor, battle, t: 0, notes: [], mine, his, z, next: 0, beat: -1, end: 0, name, shake: 0, zoom: 0, hp: [100, 100], waveT: 9, side: 0 }; io.deck.start(); this.danced++; io.battle(battle, name);
    // Alberi, scatole e cestini si fanno da parte finché si balla
    const aside = this.street.spots.filter((q) => q.z > z - 1.7 && q.z < z + 2.7); for (const q of aside) q.o.visible = false; while (this.show) yield; for (const q of aside) q.o.visible = true;
  }
  /** Una manciata di stelle che esplode da un punto della pista. */
  burst(x, y, n, k = 1) { const s = this.show; for (const b of s.bits) { if (b.t > 0) continue; if (n-- <= 0) return; const a = Math.random() * 6.28; b.t = rnd(0.5, 1); b.p.set(x, y, 0.35); b.v.set(Math.cos(a) * rnd(0.5, 1.7) * k, rnd(0.6, 2.4) * k, Math.sin(a) * 0.8 * k); b.s = rnd(0.6, 1.3); } }
  /** La mossa riuscita diventa una nota che vola addosso all'altro. */
  shoot(from, to, big, land) { const s = this.show, g = group(s.stage, from.x, 0.55, 0.3), c = big ? '#f4c04f' : any(s.tint), k = big ? 1.7 : 1; ball(g, 0.055 * k, c, 0, 0, 0).scale.set(1.25, 0.9, 0.8); box(g, 0.018 * k, 0.2 * k, 0.018 * k, c, 0.05 * k, 0.1 * k, 0); box(g, 0.09 * k, 0.03 * k, 0.018 * k, c, 0.09 * k, 0.19 * k, 0); s.notes.push({ g, a: from.x, b: to.x, t: 0, land }); }
  move(k) {
    const s = this.show; if (!s || s.end) return; const t = this.io.deck.now() ?? s.t, hit = s.battle.tap(k, t), { mine, his } = s; if (!hit) { if (mine.move === null || s.t - mine.at > BEAT) Object.assign(mine, { move: k, at: s.t }); return; }
    const bad = hit.how === 'sbagliato'; Object.assign(mine, { move: bad ? 'ops' : k, at: s.t }); this.io.hit(hit, -0.5); if (bad) this.io.sound('splat'); else if (hit.late < 0.05) this.io.deck.hit(k, t - hit.late, 0.7); if (bad) { this.struck(0, 8); return; }
    const top = hit.how === 'perfetto'; this.burst(mine.x, 0.45, top ? 12 : 5, top ? 1 : 0.7); if (top) s.zoom = Math.max(s.zoom, 0.35); this.shoot(mine, his, false, () => this.struck(1, top ? 9 : 4));
  }
  /** Qualcuno prende il colpo: 0 noi, 1 lui. */
  struck(who, n) { const s = this.show, D = who ? s.his : s.mine, b = s.battle; s.hp = [who ? s.hp[0] : b.mine, who ? b.his : s.hp[1]]; this.burst(D.x, 0.4, n, 0.8); s.shake = Math.min(1, s.shake + n / 22); D.ouch = 0.35; }
  /** Prenota una battuta di musica, con i suoi tamburi: prima li fa lui, poi tocca a noi rispondere uguale. */
  play(t) {
    const { deck } = this.io, b = this.show.battle, w = b.at(t + 0.01), hits = (vol) => b.times[w.r].forEach((q, i) => deck.hit(b.rounds[w.r][i], t + q * BEAT, vol));
    deck.bar(t, w.turn === 'via' ? 'via' : w.turn === 'cambio' && w.to === 'noi' ? 'stacco' : w.turn === 'noi' ? 'noi' : 'giro');
    if (w.turn === 'lui') hits(0.8); else if (w.turn === 'noi') hits(0.5); else if (w.turn === 'cambio' && w.to === 'noi') for (let i = 0; i < 4; i++) deck.hit('conta', t + i * BEAT, 0.6); else if (w.turn === 'sua') deck.hit('piatto', t, 0.5);
  }
  party(dt) {
    const s = this.show, b = s.battle, { io } = this; s.t += dt; const heard = s.quiet ? null : io.deck.now(); if (heard !== null) { const d = heard - s.t; s.t = Math.max(0, s.t + (Math.abs(d) > 0.12 ? d : d * Math.min(1, dt * 14))); } // comanda la musica che si sente, non i fotogrammi
    const beat = Math.floor(s.t / BEAT); for (const e of b.step(s.t)) {
      if (e.how === 'perso') { Object.assign(s.mine, { move: 'ops', at: s.t }); io.hit(e, -0.5); this.shoot(s.his, s.mine, false, () => this.struck(0, 7)); } else if (e.how === 'super') s.super = 1;
    }
    const w = b.at(s.t); while (!s.quiet && s.next * BEAT * 4 < s.t + 0.6) this.play(s.next++ * BEAT * 4);
    if (w.turn === 'super' && s.super === 1) { s.super = 2; Object.assign(s.mine, { move: 'super', at: s.t, trick: this.care.star }); io.super(s.mine.trick); io.sound('rise'); }
    if (s.super === 2 && (w.u >= 0.75 || w.turn !== 'super')) { s.super = 0; s.shake = 1; s.waveT = 0; s.wave.position.x = s.mine.x; this.burst(s.mine.x, 0.2, 34, 1.5); io.sound('boom'); this.shoot(s.mine, s.his, true, () => { this.struck(1, 16); s.his.ouch = 0.8; }); }
    // Lui mostra la sua: non fa male, ma fa scena
    if (w.turn === 'sua' && s.shown !== w.r) { s.shown = w.r; s.boom = 1; Object.assign(s.his, { move: 'super', at: s.t, trick: b.tricks[w.r] }); io.super(s.his.trick); io.sound('rise'); }
    if (s.boom && (w.u >= 0.75 || w.turn !== 'sua')) { s.boom = 0; s.shake = 0.6; s.waveT = 0; s.wave.position.x = s.his.x; this.burst(s.his.x, 0.2, 24, 1.2); io.sound('boom'); }
    s.mine.awe = w.turn === 'sua'; s.his.awe = w.turn === 'super';
    if (w.turn === 'lui' && s.step !== `${w.r}.${w.i}`) { s.step = `${w.r}.${w.i}`; { Object.assign(s.his, { move: b.rounds[w.r][w.i], at: s.t }); this.burst(s.his.x, 0.4, 3, 0.6); } }
    if (beat !== s.beat) { s.beat = beat; for (let i = 0; i < 24; i++) s.lit.setColorAt(i, s.T[(i * 7 + beat * 5 + (i % 4) * beat) % 6]); s.lit.instanceColor.needsUpdate = true; }
    const pulse = 1 - (s.t / BEAT % 1); s.lit.material.color.setScalar(1 + pulse * 0.55); s.radio.scale.set(1 + pulse * 0.06, 1 + pulse * 0.1, 1); s.globe.rotation.y += dt * 1.3;
    for (const c of s.boxes) c.scale.set(1 + pulse * 0.07, 1 + pulse * 0.03, 1 + pulse * 1.4); s.spots.forEach((g, i) => { const k = i ? -1 : 1; g.rotation.z = k * (0.22 + Math.sin(s.t / BEAT * Math.PI / 4 + i) * 0.3); g.children[0].material.opacity = 0.1 + pulse * 0.13; });
    s.rays.visible = s.zoom > 0.4; if (s.rays.visible) { s.rays.rotation.z += dt * 0.5; s.rays.position.x = s.side * 0.5; s.rays.material.opacity = (s.zoom - 0.4) * 0.6; }
    s.shake = Math.max(0, s.shake - dt * 2.6); const big = w.turn === 'super' || w.turn === 'sua'; s.zoom += ((big ? 1 : 0) - s.zoom) * Math.min(1, dt * (big ? 5 : 3)); s.side += ((w.to === 'super' || w.to === 'noi' ? -1 : w.to === 'lui' ? 1 : 0) - s.side) * Math.min(1, dt * 6); // il faro sta su chi balla
    s.beam.position.x = s.pool.position.x = s.side * 0.5; s.beam.material.opacity = Math.abs(s.side) * 0.2; s.pool.material.opacity = Math.abs(s.side) * 0.5; if (w.turn === 'cambio' && s.said !== `${w.r}${w.to}`) { s.said = `${w.r}${w.to}`; }
    s.bits.forEach((q, i) => { if (q.t > 0) { q.t -= dt; q.v.y -= 4.6 * dt; q.p.addScaledVector(q.v, dt); q.a += dt * 6; } const k = q.t > 0 ? q.s * Math.min(1, q.t * 4) : 0; s.stars.setMatrixAt(i, M4.makeRotationZ(q.a).scale(S3.set(k, k, k)).setPosition(q.p)); }); s.stars.instanceMatrix.needsUpdate = true;
    s.notes = s.notes.filter((n) => { n.t += dt / 0.34; const u = Math.min(1, n.t); n.g.position.set(n.a + (n.b - n.a) * u, 0.5 + Math.sin(u * Math.PI) * 0.35, 0.35); n.g.rotation.z = -u * 5; if (u < 1) return true; s.stage.remove(n.g); n.g.traverse((o) => o.geometry && o.geometry.dispose()); n.land(); return false; });
    s.waveT += dt; s.wave.visible = s.waveT < 0.6; s.wave.scale.setScalar(0.2 + s.waveT * 4); s.wave.material.opacity = Math.max(0, 1 - s.waveT / 0.6);
    if (w.turn === 'fine' && !s.end && !s.notes.length) { s.end = s.t; s.hp = [b.mine, b.his]; s.prize = this.care.dance(b.won, b.supers, b.mine, Math.random, b.tricks); if (s.prize.learned) { io.learned(s.prize.learned); this.burst(s.mine.x, 0.6, 30, 1.4); } io.sound(b.won ? 'grow' : 'yip'); io.changed(); s.shake = 0.6; }
    if (s.end && b.won && Math.random() < dt * 14) this.burst(rnd(-0.9, 0.2), rnd(0.6, 1.2), 2, 0.8);
    for (const [D, won] of [[s.mine, b.won], [s.his, !b.won]]) {
      D.ouch = Math.max(0, (D.ouch || 0) - dt); if (!s.end) { groove(D, s.t, dt); continue; } const d = D.dog, e = s.t - s.end;
      if (won) { const show = D === s.mine && s.prize.learned; if (s.t - D.at > (show ? BEAT * 4 : BEAT) || (show && D.trick !== show)) Object.assign(D, show ? { move: 'super', trick: show, at: s.t } : { move: 'su', at: s.t }); groove(D, s.t, dt); } else { relax(d); d.joy = 0.6; d.pant = 0; if (e < 1.1) { d.pose = 'sit'; d.tilt = Math.sin(e * 14) * 0.5; d.root.rotation.y = D.face + Math.sin(e * 9) * 0.5; } else { d.pose = 'belly'; d.root.rotation.y = D.face; } d.root.position.set(D.x, 0, D.z); d.update(dt); }
    }
    this.rival.owner.update(dt, 0, s.t / BEAT, s.end && !b.won ? 1 : 0); io.stage(b, w, s); if (s.end && s.t - s.end > (s.prize.learned ? 4.2 : 3) && !s.told) { s.told = s.quiet = true; io.deck.stop(); io.result(b, s.name, s.prize); }
  }
  endDance() {
    const s = this.show; if (!s) return; s.stage.visible = false; for (const n of s.notes) s.stage.remove(n.g); for (const q of s.bits) q.t = 0; this.show = null; for (const D of [s.mine, s.his]) Object.assign(relax(D.dog), { pose: 'stand', pant: 0 }); this.dog.root.position.y = 0; s.his.dog.root.position.y = 0;
  }
}
