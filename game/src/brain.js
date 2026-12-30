// Che cosa fa il cane nella stanza. Ogni comportamento è un generatore: a ogni `yield` passa un fotogramma.
import * as THREE from 'three';
import { AREA, SPOTS, RUG } from './room.js';
import { angle } from './dog.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export class Brain {
  /** `io`: camera, care, room, say(testo), sound(nome), hearts(quanti), changed() */
  constructor(dog, io) {
    Object.assign(this, { dog, io, name: 'idle', held: null, busy: false, close: false, ball: null, awake: 0 });
    this.script = this.idle(); this.dt = 0;
  }

  get pos() { return this.dog.root.position; }

  start(name, script, busy = false) {
    this.putDown();
    Object.assign(this, { name, script, busy });
    Object.assign(this.dog, { pose: 'stand', jaw: 0, shut: 0, tilt: 0 });
    this.run = 0;
  }

  update(dt) {
    const d = this.dog;
    this.dt = dt; this.run = 0; this.awake -= dt;
    const r = this.script.next();
    if (r.done) { if (this.close) this.start('near', this.near()); else this.start('idle', this.idle()); }
    d.speed += (this.run - d.speed) * Math.min(1, dt * 9);
    d.update(dt);
    this.physics(dt);
    // Sale sul cuscino della cuccia
    const near = Math.hypot(this.pos.x - SPOTS.bed[0], this.pos.z - SPOTS.bed[1]);
    this.pos.y = Math.max(0.13 * Math.max(0, Math.min(1, (0.62 - near) / 0.2)), this.ground(this.pos.x, this.pos.z, 0.28 * d.size));
    if (this.held) { const p = d.mouth.getWorldPosition(V()); this.held.position.copy(p); this.held.rotation.set(0, d.root.rotation.y, 0); }
  }

  /** Altezza del pavimento: il tappeto è un po' più alto. `m`: margine per tutto il corpo. */
  ground(x, z, m = 0) { return RUG.y * Math.max(0, Math.min(1, (RUG.r + m + 0.08 - Math.hypot(x - RUG.x, z - RUG.z)) / 0.08)); }

  // ——— mattoncini ———
  *wait(s) { while ((s -= this.dt) > 0) yield; }

  *turn(x, z, tol = 0.12) {
    for (let guard = 0; guard < 240; guard++) {
      const a = angle(Math.atan2(x - this.pos.x, z - this.pos.z) - this.dog.root.rotation.y);
      if (Math.abs(a) < tol) return;
      const step = Math.min(Math.abs(a), 4.2 * this.dt);
      this.dog.root.rotation.y += Math.sign(a) * step; this.run = 0.45; this.dog.gait += this.dt * 8;
      yield;
    }
  }

  *go(x, z, v = 0.75, near = 0.05) {
    x = Math.max(AREA.x0 - 0.12, Math.min(AREA.x1 + 0.3, x)); z = Math.max(AREA.z0, Math.min(AREA.z1, z));
    const d = this.dog; d.pose = 'stand';
    const size = 0.55 + 0.45 * d.size;
    for (let t = 0; t < 9; t += this.dt) {
      const dx = x - this.pos.x, dz = z - this.pos.z, dist = Math.hypot(dx, dz);
      if (dist < near) return;
      const a = angle(Math.atan2(dx, dz) - d.root.rotation.y);
      d.root.rotation.y += Math.sign(a) * Math.min(Math.abs(a), (4 + v * 2.5) * this.dt);
      const s = v * size * Math.max(0.08, Math.cos(Math.min(Math.abs(a), 1.5))) * Math.min(1, 0.35 + dist * 2.2);
      const m = Math.min(dist, s * this.dt);
      this.pos.x += Math.sin(d.root.rotation.y) * m; this.pos.z += Math.cos(d.root.rotation.y) * m;
      if (dist < 0.25) { this.pos.x += dx * Math.min(1, this.dt * 4); this.pos.z += dz * Math.min(1, this.dt * 4); }
      d.gait += this.dt * s / (d.leg * d.size) * 2.6; this.run = Math.min(1, 0.45 + v * 0.32);
      yield;
    }
  }

  /** Va in un punto fermandosi con il muso sopra, invece che con la pancia. */
  *reach(x, z, v) {
    const r = (this.dog.L * 0.5 + this.dog.H * 1.3) * this.dog.size, d = Math.hypot(x - this.pos.x, z - this.pos.z) || 1;
    const u = Math.max(0, 1 - r / d);
    yield* this.go(this.pos.x + (x - this.pos.x) * u, this.pos.z + (z - this.pos.z) * u, v);
    yield* this.turn(x, z);
  }

  pick(o) { o.visible = true; this.held = o; this.dog.jaw = 0.5; }
  putDown() {
    const o = this.held; if (!o) return;
    this.held = null; this.dog.jaw = 0;
    const t = this.io.room.toy;
    o.position.y = this.ground(o.position.x, o.position.z) + (o === t.ball ? 0.075 : 0.02);
    this.sockOut = false;
  }
  eye() { return this.io.camera.position; }

  // ——— comportamenti spontanei ———
  *idle() {
    const { dog, io } = this, care = io.care;
    dog.look = null; dog.pant = 0;
    const want = care.want;
    dog.joy = 0.25 + care.mood / 160;
    if (io.night() && this.awake <= 0) return yield* this.sleep();
    if (this.asked !== want && want) { this.asked = want; yield* this.ask(want); return; }
    this.asked = want;
    if (care.stage === 1 && !this.sockOut && Math.random() < 0.22) return yield* this.steal();
    const r = Math.random(), calm = care.stage === 2 ? 0.16 : 0;
    if (r < 0.34 - calm) {
      yield* this.go(rnd(AREA.x0, AREA.x1), rnd(AREA.z0, AREA.z1), rnd(0.5, 0.9));
      yield* this.wait(rnd(0.4, 1.4));
    } else if (r < 0.52) {
      yield* this.go(rnd(-0.5, 0.6), rnd(0.1, 1), 0.7);
      yield* this.turn(this.eye().x, this.eye().z);
      dog.pose = 'sit'; dog.look = this.eye(); dog.pant = care.mood > 45 ? 1 : 0;
      yield* this.wait(1.5); dog.tilt = Math.random() < 0.5 ? 0.3 : -0.3; yield* this.wait(1.6); dog.tilt = 0; yield* this.wait(rnd(1, 3));
    } else if (r < 0.64 + calm) {
      dog.pose = 'lie'; dog.look = this.eye(); yield* this.wait(rnd(4, 8));
    } else if (r < 0.76) yield* this.sniff();
    else if (r < 0.86 && care.stage < 2) yield* this.chaseTail();
    else if (r < (care.stage === 0 ? 0.92 : 0.97)) yield* this.playAlone();
    else yield* this.sleep();
  }

  /** Ti fa capire di che cosa ha bisogno. */
  *ask(want) {
    const { dog, io } = this, me = io.care.name;
    if (want === 'fame') {
      yield* this.reach(SPOTS.bowl[0] - 0.3, SPOTS.bowl[1], 0.9); dog.pose = 'sit'; dog.look = this.eye();
      io.say(`${me} guarda la ciotola, poi guarda te. Ha fame.`);
    } else {
      yield* this.go(SPOTS.front[0], SPOTS.front[1], 0.9); yield* this.turn(this.eye().x, this.eye().z);
      dog.look = this.eye(); dog.pose = want === 'gioco' ? 'bow' : 'paw';
      io.say(want === 'gioco' ? `${me} ha voglia di giocare!` : `${me} vuole le coccole. Tocca il cane per avvicinarti.`);
    }
    yield* this.wait(0.5); io.sound(want === 'gioco' ? 'bark' : 'whine'); yield* this.wait(4);
  }

  *sniff() {
    this.dog.pose = 'eat';
    for (let i = 0; i < 3; i++) { const a = this.dog.root.rotation.y + rnd(-0.6, 0.6); yield* this.wait(0.7); yield* this.go(this.pos.x + Math.sin(a) * 0.25, this.pos.z + Math.cos(a) * 0.25, 0.4); this.dog.pose = 'eat'; }
    yield* this.wait(0.6); this.dog.pose = 'stand';
  }

  *chaseTail() {
    const { dog } = this; dog.joy = 1;
    for (let t = 0; t < 2.2; t += this.dt) { dog.root.rotation.y += this.dt * 7; dog.gait += this.dt * 17; this.run = 0.9; dog.look = null; yield; }
    dog.pose = 'sit'; dog.tilt = 0.35; yield* this.wait(1.6);
  }

  *playAlone() {
    const b = this.io.room.toy.ball; this.dog.joy = 0.9;
    if (!b.visible) { b.visible = true; b.position.set(rnd(-0.6, 0.8), 0.075, rnd(-0.8, 0.6)); this.ball = { v: V(0, 0, 0) }; }
    for (let i = 0; i < 3; i++) {
      yield* this.reach(b.position.x, b.position.z, 1.3); this.dog.pose = 'bow'; yield* this.wait(0.5);
      const a = this.dog.root.rotation.y + rnd(-0.5, 0.5); this.ball = { v: V(Math.sin(a) * 1.3, 1, Math.cos(a) * 1.3) }; this.dog.pose = 'stand'; yield* this.wait(0.5);
    }
  }

  /** Di notte dorme fino al mattino; di giorno è solo un pisolino. `there`: è già a letto. */
  *sleep(there) {
    const { dog, io } = this;
    this.name = 'sleep'; dog.look = null; dog.pant = 0;
    if (there) { this.pos.set(SPOTS.bed[0], 0, SPOTS.bed[1]); dog.root.rotation.y = -0.4; }
    else {
      if (io.night()) { dog.pose = 'sit'; dog.jaw = 1; yield* this.wait(1); dog.jaw = 0; io.say(`${io.care.name} va a dormire. Buonanotte!`); }
      yield* this.go(SPOTS.bed[0], SPOTS.bed[1], 0.6, 0.08); yield* this.turn(0, 1.6, 0.2);
      for (let t = 0; t < 1; t += this.dt) { dog.root.rotation.y += this.dt * 6.28; dog.gait += this.dt * 12; this.run = 0.4; yield; }
      dog.pose = 'lie'; yield* this.wait(1.2);
    }
    dog.pose = 'sleep'; this.asleep = true;
    const end = rnd(12, 22);
    for (let t = 0, z = 0; t < end || (io.night() && this.awake <= 0); t += this.dt) {
      if ((z -= this.dt) < 0) { z = 1.8; io.zzz(dog.headAt()); }
      yield;
    }
    this.asleep = false; dog.pose = 'bow'; dog.jaw = 1; yield* this.wait(1.2); dog.jaw = 0; dog.pose = 'stand'; io.changed();
  }

  /** Lo svegli tu: di notte resta sveglio qualche minuto, poi torna a letto. */
  wake() { this.asleep = false; this.awake = 240; }

  *steal() {
    const { dog, io } = this, sock = io.room.toy.sock;
    yield* this.go(AREA.x0, -0.7, 1.2); dog.pose = 'eat'; yield* this.wait(0.6);
    this.name = 'sock'; this.sockOut = true; this.pick(sock); dog.joy = 1; io.say(`${io.care.name} ti ha rubato un calzino! Toccalo per riprenderlo.`);
    for (let i = 0; i < 7; i++) yield* this.go(rnd(AREA.x0, AREA.x1), rnd(-0.6, AREA.z1), 1.9, 0.15);
    dog.pose = 'lie'; yield* this.wait(5); this.putDown(); sock.visible = false;
  }

  *giveSock() {
    const { dog, io } = this;
    io.room.toy.sock.visible = false; dog.look = this.eye(); dog.joy = 1; yield* this.turn(this.eye().x, this.eye().z);
    dog.pose = 'bow'; io.sound('bark'); io.care.give('gioco', 12); io.hearts(3); io.say('Calzino recuperato. Per lui è stato un gioco bellissimo.'); io.changed(); yield* this.wait(1.6);
  }

  // ——— cose che gli chiedi tu ———
  *eat(kind) {
    const { dog, io } = this, bowl = io.room.bowl, P = 1.9;
    const bx = SPOTS.bowl[0] - 0.32, bz = SPOTS.bowl[1] - 0.18, r = (dog.L * 0.45 + dog.H * 1.5) * dog.size + 0.05;
    dog.joy = 1; dog.look = V(bx, 0.3, bz); io.sound('pour');
    // Mentre la ciotola si riempie, lui arriva di corsa e aspetta
    const run = this.go(bx + r + 0.3, bz + 0.1, 1.5);
    let there = false;
    for (let t = 0, s = 0.45; t < P || !there; t += this.dt) {
      bowl(kind, Math.min(1, t / P), t < P);
      if (t < P && (s -= this.dt) < 0) { s = 0.45; io.sound('pour'); }
      if (!there && run.next().done) { there = true; }
      if (there) dog.pose = 'sit';
      yield;
    }
    bowl(kind, 1); yield* this.go(bx + r, bz + 0.02, 0.8); yield* this.turn(bx, bz, 0.08); dog.pose = 'eat';
    const E = 5.5;
    for (let t = 0, m = 0; t < E; t += this.dt) {
      dog.jaw = 0.4 + Math.sin(t * 15) * 0.4; bowl(kind, 1 - Math.max(0, t - 0.5) / (E - 0.5)); io.care.give('fame', this.dt * 9);
      if ((m -= this.dt) < 0) { m = 0.32; io.sound('munch'); }
      yield;
    }
    bowl(null, 0); dog.jaw = 0; dog.pose = 'stand'; yield* this.turn(this.eye().x, this.eye().z);
    dog.pose = 'sit'; dog.look = this.eye(); dog.jaw = 0.7; dog.pant = 1;
    const fav = kind === dog.fav;
    if (fav) { io.care.give('coccole', 8); io.sound('bark'); io.say(`È il cibo preferito di ${io.care.name}!`); }
    io.hearts(fav ? 7 : 3); io.changed(); yield* this.wait(fav ? 2.4 : 1.6);
  }

  throwBall(x, z) {
    const b = this.io.room.toy.ball, T = 0.75, from = V(0.25, 0.85, 2.2);
    b.visible = true; b.position.copy(from);
    this.ball = { v: V((x - from.x) / T, (0.075 - from.y) / T + 0.5 * 6 * T, (z - from.z) / T) };
    this.start('fetch', this.fetch(), true);
    this.ball.live = true;
  }

  *fetch() {
    const { dog, io } = this, b = io.room.toy.ball;
    dog.joy = 1; dog.look = b.position; yield* this.wait(0.45);
    for (let i = 0; i < 6; i++) {
      yield* this.reach(b.position.x, b.position.z, 2.4);
      if (Math.hypot(b.position.x - this.pos.x, b.position.z - this.pos.z) < (dog.L * 0.5 + dog.H * 1.3) * dog.size + 0.25) break;
    }
    dog.pose = 'eat'; yield* this.wait(0.3); dog.pose = 'stand'; this.ball = null; this.pick(b); dog.look = null;
    yield* this.go(rnd(-0.25, 0.25), 1.0, 1.9, 0.08); yield* this.turn(this.eye().x, this.eye().z);
    this.putDown(); this.ball = { v: V(0, 0.3, 0.35) }; dog.pose = 'bow'; dog.look = this.eye(); dog.pant = 1; io.sound('bark'); io.hearts(2);
    io.care.give('gioco', 16); io.changed(); this.busy = false; yield* this.wait(3.5);
  }

  physics(dt) {
    const s = this.ball, b = this.io.room.toy.ball;
    if (!s || this.held === b) return;
    s.v.y -= 6 * dt; b.position.addScaledVector(s.v, dt);
    b.rotation.x += s.v.z * dt * 9; b.rotation.z -= s.v.x * dt * 9;
    const g = this.ground(b.position.x, b.position.z) + 0.075;
    if (b.position.y < g) { b.position.y = g; if (s.v.y < -0.7) this.io.sound('bounce'); s.v.y = Math.abs(s.v.y) > 0.5 ? -s.v.y * 0.5 : 0; const f = Math.exp(-dt * 2.2); s.v.x *= f; s.v.z *= f; if (s.live) { s.v.x *= 0.5; s.v.z *= 0.5; s.live = false; } }
    for (const [k, lo, hi] of [['x', AREA.x0 - 0.05, AREA.x1 + 0.2], ['z', AREA.z0 - 0.1, AREA.z1 + 0.05]]) {
      if (b.position[k] < lo && s.v[k] < 0 || b.position[k] > hi && s.v[k] > 0 && !(k === 'z' && s.live)) s.v[k] *= -0.4;
    }
  }

  /** Da vicino: si siede davanti a te e si gode le attenzioni. */
  *near() {
    const { dog } = this;
    dog.look = this.eye(); dog.joy = 0.7; dog.pose = 'stand';
    if (this.pos.x < -0.7 || this.pos.x > 0.8 || this.pos.z < -0.6) yield* this.go(Math.max(-0.5, Math.min(0.6, this.pos.x)), Math.max(-0.2, this.pos.z), 1);
    yield* this.turn(this.eye().x, this.eye().z, 0.06);
    dog.pose = 'sit';
    while (true) {
      const a = angle(Math.atan2(this.eye().x - this.pos.x, this.eye().z - this.pos.z) - dog.root.rotation.y);
      dog.root.rotation.y += a * Math.min(1, this.dt * 3);
      dog.pant = dog.shut > 0.5 ? 0 : 0.8;
      if (Math.random() < this.dt * 0.15) dog.tilt = rnd(-0.3, 0.3);
      yield;
    }
  }

  *bellyUp() {
    const { dog, io } = this;
    dog.look = this.eye(); dog.joy = 1; dog.pose = 'lie'; yield* this.wait(0.35);
    const y0 = dog.root.rotation.y; for (let t = 0; t < 0.5; t += this.dt) { dog.root.rotation.y = y0 + 1.15 * t / 0.5; yield; }
    dog.pose = 'belly'; dog.pant = 1; this.rest = 5;
    while ((this.rest -= this.dt) > 0) yield;
    dog.pose = 'lie'; yield* this.wait(0.6); io.changed();
  }

  /** Esegue un comando (o quello che ha capito). */
  *trick(asked, did, done) {
    const { dog, io } = this;
    yield* this.turn(this.eye().x, this.eye().z, 0.1);
    dog.pose = 'stand'; dog.look = this.eye(); dog.pant = 0; dog.tilt = asked === did ? 0 : 0.35; yield* this.wait(0.7); dog.tilt = 0; dog.joy = 0.8;
    if (did === 'rotola') {
      dog.pose = 'lie'; const y0 = dog.root.rotation.y;
      for (let t = 0; t < 0.45; t += this.dt) { dog.root.rotation.y = y0 + 1.3 * t / 0.45; yield; }
      dog.pose = 'belly'; yield* this.wait(1); done(); yield* this.wait(0.8); dog.pose = 'lie'; yield* this.wait(0.6); dog.pose = 'stand'; yield* this.turn(this.eye().x, this.eye().z); dog.pose = 'sit'; yield* this.wait(1.6);
    } else { dog.pose = { seduto: 'sit', zampa: 'paw', giu: 'lie' }[did]; yield* this.wait(0.6); done(); yield* this.wait(3.6); }
  }

  *cheer(ok) {
    const { dog, io } = this; dog.look = this.eye(); dog.joy = ok ? 1 : 0.5; dog.pant = 1;
    if (ok) { io.sound('bark'); for (let t = 0; t < 1.1; t += this.dt) { dog.pose = Math.floor(t * 5) % 2 ? 'bow' : 'stand'; yield; } }
    else { dog.pose = 'sit'; dog.tilt = -0.4; yield* this.wait(1.2); dog.tilt = 0; }
  }
}
