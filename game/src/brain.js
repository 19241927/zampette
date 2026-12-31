// Che cosa fa il cane nella stanza. Ogni comportamento è un generatore: a ogni `yield` passa un fotogramma.
import * as THREE from 'three';
import { AREA, YARD, SPOTS, SOLID, DOOR, PLACES, rise, LAND } from './room.js';
import { TREE, HOUSE, FACE } from './garden.js';
import { BITTEN } from './logic.js';
import { wetSize } from './stain.js';
import { angle } from './dog.js';
import { dishOf } from './kitchen.js';
import { makeFeast } from './feast.js';
import { TOYS } from './toys.js';
import { ALL, perform, strike, relax } from './moves.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export class Brain {
  /** `io`: camera, care, room, say(testo), sound(nome), hearts(quanti), changed() */
  constructor(dog, io) {
    Object.assign(this, { dog, io, name: 'idle', thirst: rnd(25, 60), held: null, busy: false, close: false, ball: null, awake: 0, hold: 0, chat: 8, pour: null, outside: false, yard: false, recall: false, call: null, flop: false, room: 'sotto', lift: null, climbing: false, naughty: null, table: false, party: false, scared: false });
    this.script = this.idle(); this.dt = 0;
  }

  get pos() { return this.dog.root.position; }

  start(name, script, busy = false) {
    this.atTop = false;
    this.putDown(); this.dog.low = false; if (this.slip) { this.slip = this.flap = false; this.io.room.push(0); this.pos.set(DOOR.x - 0.8, 0, SPOTS.door[1]); } if (this.snack) { this.snack = false; this.io.room.bowl(null, 0); }
    if (this.climbing) { this.climbing = false; if (this.room === 'sotto') this.pos.set(-1.9, 0, -0.2); }
    Object.assign(this, { name, script, busy, naughty: null, lift: null }); this.dog.root.visible = true;
    Object.assign(relax(this.dog), { pose: 'stand', jaw: 0, shut: 0 });
    if (this.pour) { this.pour = null; this.io.room.bag(null); this.io.room.bowl(null, 0); }
    if (this.table) this.io.room.serve.reset(); this.table = this.party = this.scared = false; this.run = 0;
    if (this.feast) { this.feast.end(); this.feast = null; } this.dog.moodU.value.set(0, 0); this.focus = this.dog.cross = 0;
  }

  update(dt) {
    const d = this.dog;
    this.dt = dt; this.run = 0; this.awake -= dt; this.life(dt);
    const r = this.script.next();
    if (r.done) { if (this.close) this.start('near', this.near()); else this.start('idle', this.idle()); }
    if (this.feast) this.feast.step(dt);
    d.speed += (this.run - d.speed) * Math.min(1, dt * 9);
    d.land = this.climbing ? LAND[this.room] : null; d.update(dt);
    this.physics(dt);
    this.ground();
    if (this.held) { const p = d.mouth.getWorldPosition(V()); this.held.position.copy(p); this.held.rotation.set(0, d.root.rotation.y, 0); }
  }
  /** A che altezza cammina. */
  ground() {
    if (this.lift !== null) { this.pos.y = this.lift; return; }
    if (this.room !== 'sotto') { this.pos.y = 0; return; }
    // Sale sul cuscino della cuccia
    const near = Math.hypot(this.pos.x - SPOTS.bed[0], this.pos.z - SPOTS.bed[1]);
    this.pos.y = (this.pos.x > DOOR.x + 0.05 ? -0.025 : 0) + 0.13 * Math.max(0, Math.min(1, (0.62 - near) / 0.2));
  }

  /** È di sopra e da solo non sa scendere. */
  get trapped() { return this.room !== 'sotto' && !this.io.care.stairs; }
  /** Fermo in cima alle scale: aspetta che tu lo porti giù. */
  get waiting() { return this.atTop && this.trapped && !this.asleep && this.name !== 'accident'; }
  get needy() { return this.io.care.needsOut && !this.io.care.free && !this.slip && !this.outside && !this.asleep && this.name !== 'accident'; }

  /** Ha voglia di uscire, senza urgenza. */
  get wish() { return this.io.care.wantsOut && !this.io.care.free && !this.slip && !this.needy && !this.outside && !this.asleep && !this.io.night(); }

  /** Cose che vanno avanti qualunque cosa stia facendo: vocine e pipì. */
  life(dt) {
    const { care } = this.io; this.thirst -= dt;
    if (this.needy) {
      if (!this.hold) this.oops = Math.random() < care.oops; this.hold += dt;
      if (this.hold > (this.oops ? 4 : care.patience) && !this.busy) this.start('accident', this.accident(), true);
    } else this.hold = 0;
    if ((this.chat -= dt) < 0) {
      this.chat = rnd(9, 22) * [0.8, 1, 1.5][care.stage];
      if (!this.asleep && !this.held && !this.pour && this.dog.pose !== 'eat') this.io.sound(Math.random() < 0.6 ? 'yip' : 'wuf');
    }
  }

  /** Dove si può stare adesso: in casa o in giardino. */
  get zone() { return this.outside || this.slip ? YARD : PLACES[this.room].area; }
  /** Sposta un punto fuori dalle cose solide. */
  avoid(p, m, solid = PLACES[this.room].solid) {
    for (const [x, z, r] of solid) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 0.01, k = r + m - d; if (k > 0) { p.x += (dx / d + dz / d * 0.3) * k; p.z += (dz / d - dx / d * 0.3) * k; } }
    return p;
  }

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

  /** Da qui a lì in linea retta tocca qualcosa? */
  clear(a, b, m) {
    for (const [x, z, r] of PLACES[this.room].solid) { const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz || 1e-6, u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l)); if (Math.hypot(a.x + dx * u - x, a.z + dz * u - z) < r + m - 0.015) return false; }
    return true;
  }
  /** I punti da toccare per arrivarci girando attorno alle cose: cerca la strada più corta su una griglia. */
  route(x, z, m) {
    const from = { x: this.pos.x, z: this.pos.z }, goal = { x, z }; if (this.outside || this.slip || this.lift !== null || this.clear(from, goal, m)) return [goal];
    const A = PLACES[this.room].area, S = 0.11, x0 = Math.min(A.x0 - 0.15, x, from.x), z0 = Math.min(A.z0, z, from.z), W = Math.ceil((Math.max(A.x1 + 0.15, x, from.x) - x0) / S) + 1, H = Math.ceil((Math.max(A.z1, z, from.z) - z0) / S) + 1, at = (i) => ({ x: x0 + (i % W) * S, z: z0 + Math.floor(i / W) * S });
    const free = Array.from({ length: W * H }, (_, i) => { const p = at(i); return this.clear(p, p, m + 0.02); }), near = (q) => { let best = -1, d = 9; for (let i = 0; i < free.length; i++) if (free[i]) { const p = at(i), k = Math.hypot(p.x - q.x, p.z - q.z); if (k < d) { d = k; best = i; } } return best; };
    const s = near(from), g = near(goal); if (s < 0 || g < 0) return [goal]; const cost = new Float32Array(W * H).fill(1e9), prev = new Int32Array(W * H).fill(-1), open = [s], shut = new Uint8Array(W * H), end = at(g); cost[s] = 0;
    while (open.length) {
      let k = 0, low = 1e9; for (let i = 0; i < open.length; i++) { const p = at(open[i]), f = cost[open[i]] + Math.hypot(p.x - end.x, p.z - end.z); if (f < low) { low = f; k = i; } } const c = open.splice(k, 1)[0]; if (c === g) break; if (shut[c]) continue; shut[c] = 1; const cx = c % W, cz = Math.floor(c / W);
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const nx = cx + i, nz = cz + j, n = nz * W + nx; if ((!i && !j) || nx < 0 || nz < 0 || nx >= W || nz >= H || !free[n] || shut[n]) continue; const w = cost[c] + S * Math.hypot(i, j); if (w < cost[n] - 1e-6) { cost[n] = w; prev[n] = c; open.push(n); } }
    }
    if (g !== s && prev[g] < 0) return [goal]; const cells = []; for (let i = g; i >= 0; i = prev[i]) cells.unshift(at(i)); const all = [from, ...cells, goal], out = [];
    for (let i = 0; i < all.length - 1;) { let j = all.length - 1; while (j > i + 1 && !this.clear(all[i], all[j], m)) j--; out.push(all[j]); i = j; } return out;
  }
  *go(x, z, v = 0.75, near = 0.05, free = false) {
    const A = this.zone, body = 0.14 * this.dog.size;
    if (!free) ({ x, z } = this.avoid({ x: Math.max(A.x0 - 0.12, Math.min(A.x1 + 0.15, x)), z: Math.max(A.z0, Math.min(A.z1, z)) }, body));
    for (let tries = 0; tries < 3; tries++) { const way = this.route(x, z, body); let ok = true; for (let i = 0; i < way.length && ok; i++) ok = yield* this.walk(way[i].x, way[i].z, v, i < way.length - 1 ? 0.09 : near, i < way.length - 1); if (ok) return; }
  }
  /** Cammina dritto fino a un punto. Falso se qualcosa lo ferma. */
  *walk(x, z, v, near, pass) {
    const d = this.dog, body = 0.14 * d.size; d.pose = 'stand'; let best = 99, idle = 0;
    const size = (0.55 + 0.45 * d.size) * (this.io.care.trait.speed || 1);
    for (let t = 0; t < 9; t += this.dt) {
      const dx = x - this.pos.x, dz = z - this.pos.z, dist = Math.hypot(dx, dz);
      if (dist < near) return true; if (dist < best - 0.02) { best = dist; idle = 0; } else if ((idle += this.dt) > 1.3) return false;
      const a = angle(Math.atan2(dx, dz) - d.root.rotation.y);
      d.root.rotation.y += Math.sign(a) * Math.min(Math.abs(a), (4 + v * 2.5) * this.dt);
      const s = v * size * Math.max(0.08, Math.cos(Math.min(Math.abs(a), 1.5))) * (pass ? Math.min(1, 0.6 + dist * 2.2) : Math.min(1, 0.35 + dist * 2.2));
      const m = Math.min(dist, s * this.dt);
      this.pos.x += Math.sin(d.root.rotation.y) * m; this.pos.z += Math.cos(d.root.rotation.y) * m;
      if (dist < 0.25) { this.pos.x += dx * Math.min(1, this.dt * 4); this.pos.z += dz * Math.min(1, this.dt * 4); }
      this.avoid(this.pos, body);
      d.gait += this.dt * s / (d.leg * d.size) * 2.6; this.run = Math.min(1, 0.45 + v * 0.32);
      yield;
    }
    return false;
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
    o.position.y = o.userData.toy ? TOYS[o.userData.toy].y + (this.lift || 0) : 0.02; if (o.userData.toy && this.climbing) { o.position.set(-1.4, TOYS[o.userData.toy].y, 0.1); if (this.room === 'corridoio') o.position.set(0, o.position.y, 0); }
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
    if (this.needy && !this.trapped) return yield* this.askOut();
    if (this.trapped && (this.needy || this.wish || this.thirst < 0 || (care.feeds && care.needs.fame < 45))) return yield* this.stuck();
    if (care.free && !this.trapped && (care.needsOut || (care.wantsOut && !io.night()))) return yield* this.slipOut();
    if (care.feeds && care.needs.fame < 45) return yield* this.munch();
    if (this.wish) return yield* this.askYard();
    if (this.asked !== want && want) { this.asked = want; yield* this.ask(want); return; }
    this.asked = want;
    const home = this.room === 'sotto', A = this.zone;
    if (this.thirst < 0) return yield* this.drink();
    if (Math.random() < 0.09) { const m = care.moves; if (m.length && Math.random() < 0.4) return yield* this.special(m[Math.random() * m.length | 0]); return yield* this.odd(); }
    if (Math.random() < care.temptation) { const id = io.toChew(this.room); if (id) return yield* this.chew(id); }
    if (Math.random() < (home ? 0.09 : care.stairs ? 0.2 : 0.07)) { // gira per la casa
      if (!care.stairs) { if (!home) return yield* this.to('sotto'); if (!this.shy || Math.random() < 0.3) { this.shy = 1; return yield* this.fear(); } }
      else { const all = Object.keys(PLACES).filter((k) => k !== this.room && care.reach(k, this.room)); return yield* this.to(all[Math.random() * all.length | 0]); }
    }
    if (Math.random() < [0.13, 0.1, 0.05][care.stage]) return yield* this.playToy();
    if (!home && this.room !== 'corridoio' && Math.random() < 0.25) return yield* (this.room === 'camera' ? this.onBed() : this.tubSniff());
    if (home && care.stage === 1 && !this.sockOut && Math.random() < 0.22) return yield* this.steal();
    if (Math.random() < 0.26 && (home || !['food', 'guard', 'bark', 'play', 'nap', undefined].includes(care.trait.habit))) return yield* this.habit(care.trait.habit);
    const r = Math.random(), calm = care.stage === 2 ? 0.16 : 0;
    if (r < 0.34 - calm) {
      yield* this.go(rnd(A.x0, A.x1), rnd(A.z0, A.z1), rnd(0.5, 0.9));
      yield* this.wait(rnd(0.4, 1.4));
    } else if (r < 0.52) {
      yield* this.go(rnd(-0.55, 0.15), rnd(0.2, 1) + (home ? 0.4 : 0), 0.7);
      yield* this.turn(this.eye().x, this.eye().z);
      dog.pose = 'sit'; dog.look = this.eye(); dog.pant = care.mood > 45 ? 1 : 0;
      yield* this.wait(1.5); dog.tilt = Math.random() < 0.5 ? 0.3 : -0.3; yield* this.wait(1.6); dog.tilt = 0; yield* this.wait(rnd(1, 3));
    } else if (r < 0.64 + calm) {
      dog.pose = 'lie'; dog.look = this.eye(); yield* this.wait(rnd(4, 8));
    } else if (r < 0.76) yield* this.sniff();
    else if (r < 0.86 && care.stage < 2) yield* this.chaseTail();
    else if (!home) { dog.pose = 'lie'; yield* this.wait(5); }
    else if (r < (care.stage === 0 ? 0.92 : 0.97)) yield* this.playAlone();
    else yield* this.sleep();
  }

  /** Le abitudini della sua razza. */
  *habit(kind) {
    const { dog, io } = this, toYou = function* (b, v = 0.8) { yield* b.go(SPOTS.front[0] + rnd(-0.3, 0.2), SPOTS.front[1], v); yield* b.turn(b.eye().x, b.eye().z); dog.look = b.eye(); };
    if (kind === 'nap' || kind === 'snore') {
      if (kind === 'nap') return yield* this.sleep();
      dog.pose = 'sleep'; for (let i = 0; i < 4; i++) { yield* this.wait(1.7); io.sound('snore'); io.zzz(dog.headAt()); } yield* this.wait(1);
    } else if (kind === 'howl') {
      yield* this.go(rnd(-0.5, 0.1), rnd(0.2, 0.8), 0.7); yield* this.turn(this.eye().x - 1.5, this.eye().z); dog.pose = 'sit'; yield* this.wait(0.6);
      for (let i = 0; i < 2; i++) { dog.look = V(this.pos.x - 0.6, 3.4, this.pos.z + 1); yield* this.wait(0.3); io.sound('howl'); for (let t = 0; t < 1.3; t += this.dt) { dog.jaw = 0.45; yield; } dog.jaw = 0; yield* this.wait(0.5); }
      dog.look = this.eye(); yield* this.wait(1.4);
    } else if (kind === 'zoom') {
      dog.joy = 1; io.sound('bark'); for (const [x, z] of [[AREA.x0, 0.6], [0.1, 1], [0.1, -0.2], [AREA.x0, 0.7], [0, 0.9]]) yield* this.go(x, z, 1.9, 0.15); dog.pose = 'bow'; dog.pant = 1; yield* this.wait(1.6);
    } else if (kind === 'dance') {
      yield* toYou(this); dog.joy = 1; const y0 = dog.root.rotation.y; for (let t = 0; t < 2.8; t += this.dt) { dog.root.rotation.y = y0 + Math.sin(t * 9) * 0.35; dog.gait += this.dt * 12; this.run = 0.5; yield; } dog.pose = 'sit'; dog.pant = 1; yield* this.wait(1.4);
    } else if (kind === 'food') {
      yield* this.reach(SPOTS.bowl[0], SPOTS.bowl[1], 0.9); dog.pose = 'eat'; yield* this.wait(1.2); dog.pose = 'sit'; dog.look = this.eye(); dog.tilt = 0.3; yield* this.wait(2.2); dog.tilt = 0;
    } else if (kind === 'guard') {
      yield* this.go(-1.0, -1.6, 0.8); yield* this.turn(-1.14, -2.9); dog.pose = 'sit'; yield* this.wait(3); io.sound('wuf'); yield* this.wait(1.5);
    } else if (kind === 'bark') {
      yield* this.go(-1.0, -1.6, 1.2); yield* this.turn(-1.14, -2.9); for (let i = 0; i < 3; i++) { io.sound('bark'); yield* this.wait(0.55); } yield* this.turn(this.eye().x, this.eye().z); dog.pose = 'sit'; yield* this.wait(1.2);
    } else if (kind === 'pose') {
      yield* toYou(this, 0.65); dog.pose = 'sit'; for (const a of [0.28, -0.28]) { dog.tilt = a; yield* this.wait(1.3); } dog.tilt = 0; yield* this.wait(1.5);
    } else if (kind === 'shed') {
      yield* toYou(this); const y0 = dog.root.rotation.y; for (let t = 0, n = 0; t < 1.3; t += this.dt) { dog.root.rotation.y = y0 + Math.sin(t * 26) * 0.16; if (t > n * 0.25) { n++; io.tuft(); } yield; } dog.root.rotation.y = y0; dog.pose = 'sit'; yield* this.wait(1.6);
    } else if (kind === 'lean') { yield* toYou(this, 0.6); dog.pose = 'lie'; dog.shut = 1; yield* this.wait(5); dog.shut = 0; }
    else if (kind === 'beg') { yield* toYou(this); dog.pose = 'paw'; dog.pant = 1; yield* this.wait(3); }
    else if (kind === 'play') yield* this.playAlone();
    else { yield* this.sniff(); yield* this.sniff(); }
  }

  /** Ti fa capire di che cosa ha bisogno. */
  *ask(want) {
    const { dog, io } = this, me = io.care.name;
    if (want === 'fame') {
      yield* this.to('sotto');
      yield* this.reach(SPOTS.bowl[0], SPOTS.bowl[1], 0.9); dog.pose = 'sit'; dog.look = this.eye();
      io.say(`${me} guarda la ciotola, poi guarda te. Ha fame.`);
    } else {
      yield* this.go(SPOTS.front[0], SPOTS.front[1], 0.9); yield* this.turn(this.eye().x, this.eye().z);
      dog.look = this.eye(); dog.pose = want === 'gioco' ? 'bow' : 'paw';
      io.say(want === 'gioco' ? `${me} ha voglia di giocare!` : want === 'pulito' ? `${me} è tutto sporco. Serve una spazzolata!` : `${me} vuole le coccole. Tocca il cane per avvicinarti.`);
    }
    yield* this.wait(0.5); io.sound(want === 'gioco' ? 'bark' : 'whine'); yield* this.wait(4);
  }

  /** Gli scappa: all'inizio gira in tondo e basta, poi impara ad andare alla porta. */
  *askOut() {
    const { dog, io } = this, me = io.care.name, first = this.hold < 3; yield* this.to('sotto');
    dog.look = null; dog.pant = 0; dog.joy = 0.3;
    if (io.care.toilet < 28) {
      if (first) io.say(`${me} annusa e gira in tondo. Che gli scappi la pipì?`);
      yield* this.sniff();
      for (let t = 0; t < 1.6; t += this.dt) { dog.root.rotation.y += this.dt * 4.2; dog.gait += this.dt * 11; this.run = 0.6; yield; }
    } else {
      yield* this.toDoor(1.2);
      if (first) io.say(`${me} si è messo davanti alla porta: deve uscire!`);
      yield* this.wait(1.6); dog.look = this.eye(); io.sound('whine'); yield* this.wait(2);
    }
  }

  *toDoor(v) { yield* this.go(DOOR.x - 0.55 - this.dog.size * 0.2, SPOTS.door[1], v, 0.08); yield* this.turn(DOOR.x + 1, SPOTS.door[1]); this.dog.pose = 'sit'; }

  /** Vuole solo fare un giro in giardino: chiede un paio di volte, poi ci rinuncia per un po'. */
  *askYard() {
    const { dog, io } = this, { care } = io; yield* this.to('sotto'); dog.look = null; dog.joy = 0.8;
    yield* this.toDoor(1.1); if (!this.asks) io.say(`${care.name} guarda il giardino e scodinzola. Uscite un po'?`);
    yield* this.wait(1.4); dog.look = this.eye(); io.sound('whine'); yield* this.wait(6);
    if ((this.asks = (this.asks || 0) + 1) > 3) { this.asks = 0; care.outing = 45; }
  }

  *accident() {
    const { dog, io } = this, { puddle } = io.room; this.oops = null; this.naughty = { kind: 'pee' }; io.changed();
    yield* this.go(rnd(-0.55, 0.05), rnd(0.1, 0.8), 0.9); dog.look = null; for (let t = 0; t < 1.7; t += this.dt) { dog.root.rotation.y += this.dt * 4.2; dog.gait += this.dt * 11; this.run = 0.6; yield; } dog.joy = 0; dog.pose = 'pee'; io.wet(this.room);
    const big = wetSize(dog.size); io.room.pee.scale.set(big, 1, big); puddle.position.set(this.pos.x, 0.003, this.pos.z); puddle.visible = true;
    io.sound('pee');
    for (let t = 0; t < 2; t += this.dt) { puddle.scale.setScalar(0.1 + 0.9 * t / 2); yield; }
    puddle.scale.setScalar(1); this.naughty = null; io.care.relieve(false); io.care.puddle = [this.pos.x, this.pos.z, this.room, +big.toFixed(2)]; io.changed();
    yield* this.go(this.pos.x + (this.pos.x > 0 ? -0.6 : 0.6), this.pos.z + 0.25, 1); yield* this.turn(this.eye().x, this.eye().z);
    dog.pose = 'lie'; dog.look = V(this.pos.x, 0, this.pos.z + 0.6); io.sound('whine');
    io.say('Ops, non ha resistito. Strofina la pozzanghera per pulire. La prossima volta aprigli prima!');
    this.busy = false; yield* this.wait(4);
  }

  /** Uscite insieme: la fa, gironzola quanto vuole e rientra quando rientri tu. */
  *goOut() {
    const { dog, io } = this, { room, care } = io, me = care.name, [dx, dz] = SPOTS.door;
    yield* this.to('sotto'); this.outside = true; this.recall = false; this.asks = 0; care.outing = 0; this.awake = Math.max(this.awake, 60);
    dog.joy = 1; dog.look = null; dog.pant = 0; room.doorOpen = true; io.sound('door');
    yield* this.go(dx - 0.7, dz, 1.5, 0.12, true); yield* this.go(dx + 0.7, dz, 1.5, 0.12, true);
    yield* this.go(SPOTS.garden[0], SPOTS.garden[1], 1.7, 0.12); yield* this.turn(SPOTS.garden[0], SPOTS.garden[1] + 3, 0.2);
    if (care.relieve(true)) {
      dog.joy = 0.4; yield* this.pee();
      dog.joy = 1; dog.pose = 'bow'; io.sound('bark'); io.hearts(5);
      io.say(care.toilet >= 100 ? `${me} ha imparato: la pipì si fa fuori. Ora ti aspetta sempre!` : care.toilet >= 28 && care.toilet < 42 ? `Bravissimo! Da ora ${me} ti avviserà mettendosi davanti alla porta.` : `Pipì in giardino! ${me} sta imparando.`);
      yield* this.wait(0.8);
    } else io.say(`${me} è felicissimo di stare fuori. Quando vuoi, rientrate insieme.`);
    this.yard = true; io.changed();
    let act = null, mode = '';
    while (!this.recall) { // se ti avvicini viene da te; se tocchi l'albero o la cuccia ci va
      const next = this.close ? (this.flop ? 'belly' : 'near') : this.call || 'roam';
      if (!act || next !== mode) { if (act) { relax(dog); dog.jaw = dog.shut = 0; dog.look = null; dog.pose = 'stand'; } mode = this.name = next; act = { near: () => this.near(), belly: () => this.bellyUp(), roam: () => this.roam(), albero: () => this.toTree(true), casetta: () => this.toHouse() }[next](); }
      if (act.next().done) { act = null; this.flop = false; if (mode === this.call) this.call = null; }
      care.give('gioco', this.dt * 0.35); yield;
    }
    relax(dog); this.call = null; this.flop = false; this.name = 'out'; this.yard = false; dog.pose = 'stand'; dog.look = null; dog.jaw = 0; dog.joy = 1; io.sound('bark');
    yield* this.go(dx + 0.7, dz, 2, 0.12, true); yield* this.go(dx - 0.6, dz, 1.7, 0.12, true);
    room.doorOpen = false; io.sound('door'); this.outside = false; care.outing = 0; io.changed();
    yield* this.go(rnd(-0.5, 0), 0.8, 1.3); this.busy = false; yield* this.turn(this.eye().x, this.eye().z); dog.pose = 'sit'; dog.look = this.eye(); dog.pant = 1; yield* this.wait(2);
  }

  /** Pipì in giardino: sotto di lui si allarga una macchia gialla, che il prato si beve. */
  *pee() { const { dog, io } = this, { damp } = io.room; dog.pose = 'pee'; yield* this.wait(0.4); io.sound('pee'); damp.under(dog); for (let t = 0; t < 2.1; t += this.dt) { damp.grow(t / 1.9); yield; } yield* this.wait(0.2); }
  /** Passa dalla porticina: `dir` 1 esce, -1 rientra. */
  *through(dir) {
    const { dog, io } = this, z = io.room.flapZ, r = 0.5 + dog.L * dog.size * 0.6; yield* this.go(DOOR.x - dir * r, z, 1.2, 0.03, true); yield* this.turn(DOOR.x + dir * 2, z, 0.03); yield* this.under(dir);
  }
  /** Abbassa testa e coda, lo sportellino resta alzato e si richiude solo quando la coda è lontana. */
  /** Sei salito di livello: salta, gira su se stesso e abbaia. */
  *festa() {
    const { dog, io } = this; dog.look = null; dog.joy = 1; dog.pant = 1; yield* this.turn(this.eye().x, this.eye().z);
    for (let i = 0; i < 3; i++) { const y = dog.root.rotation.y; io.sound(i === 1 ? 'bark' : 'hop'); for (let t = 0; t < 0.62; t += this.dt) { const u = t / 0.62; dog.hop = Math.sin(u * Math.PI) * 0.28 * dog.size; if (i === 1) dog.root.rotation.y = y + u * Math.PI * 2; yield; } dog.hop = 0; dog.root.rotation.y = y; yield* this.wait(0.16); }
    dog.pose = 'sit'; io.hearts(3); yield* this.wait(1.6); dog.pose = 'stand';
  }
  *under(dir) {
    const { dog, io } = this, room = io.room; dog.look = null; dog.low = true; room.push(dir); io.sound('flutter'); yield* this.wait(0.45);
    yield* this.go(DOOR.x + dir * (room.flap.tall + dog.L * dog.size * 0.8 + 0.1), room.flapZ, 1.3, 0.05, true); room.push(0); io.sound('hop'); yield* this.wait(0.35); dog.low = false;
  }
  /** Sa già come si fa: esce, fa quello che deve e torna. Tu non devi fare niente. */
  *slipOut() {
    const { dog, io } = this, { care } = io, pee = care.needsOut; if (this.room !== 'sotto') yield* this.to('sotto'); if (this.room !== 'sotto') return;
    this.busy = true; dog.look = null; dog.joy = 0.8; yield* this.go(DOOR.x - 0.7, io.room.flapZ, 1.2, 0.1, true); this.slip = true; yield* this.through(1);
    yield* this.go(SPOTS.garden[0], SPOTS.garden[1], 1.6, 0.12); if (pee) { yield* this.pee(); care.relieve(true); dog.pose = 'stand'; }
    if (!pee || Math.random() < 0.5) { const act = this.roam(); for (let t = 0; t < 14 && !act.next().done; t += this.dt) { care.give('gioco', this.dt * 0.35); yield; } dog.pose = 'stand'; dog.look = null; dog.jaw = 0; } care.outing = 0;
    yield* this.through(-1); this.slip = false; this.busy = false; io.changed(); if ((care.home.alone = (care.home.alone || 0) + 1) < 4) io.tell(`${care.name} è uscito e rientrato da solo dalla porticina. Che grande!`);
    yield* this.go(rnd(-0.5, 0.3), 1, 1.1); dog.joy = 1; yield* this.wait(1);
  }
  nose(room) {
    const { dog } = this, v = this.tip = this.tip || dog.headAt(), need = (r) => { const x = v.x - DOOR.x, y = room.flap.tall - v.y, d = Math.hypot(x, y); return d <= r ? 1.55 : Math.atan2(x, y) + Math.asin(r / d); };
    const a = need((dog.mouth.getWorldPosition(v), 0.05 + 0.05 * dog.size)), b = need((dog.headAt(v), dog.H * dog.size * 1.2)); return Math.max(0, Math.min(1, Math.max(a, b) / 1.55));
  }
  /** Lezione della porticina: tu lo incoraggi con il dito, lui prende coraggio. `flap` è vero finché ci prova. */
  *learnFlap() { // il muso spinge lo sportellino: `nose` dice di quanto
    const { dog, io } = this, { care, room } = io, me = care.name, z = room.flapZ, r = 0.42 + dog.L * dog.size * 0.55; yield* this.to('sotto'); this.asks = 0; this.courage = 0; this.slip = this.flap = true; dog.look = null; io.changed();
    yield* this.go(DOOR.x - r - 0.12, z, 1.2, 0.06, true); yield* this.turn(DOOR.x + 1, z, 0.05); io.say(['Che cos\'è questa porticina? Accarezza lo schermo verso destra per fargli coraggio.', `${me} la annusa ancora un po'. Dagli una spintarella con il dito.`, `Ultima lezione: ${me} ci crede quasi!`][care.flap]);
    let bonk = care.flap < 2, idle = 0; dog.pose = 'stand'; const x0 = DOOR.x - r - 0.12, reach = 0.12 + r - dog.L * dog.size * 0.62 - 0.04;
    while (this.courage < 1) {
      idle += this.dt; if (idle > 12) this.courage += this.dt * 0.06; const c = this.courage, x = x0 + c * reach; this.pos.x += (x - this.pos.x) * Math.min(1, this.dt * 6); dog.gait += Math.abs(x - this.pos.x) * this.dt * 60; dog.low = c > 0.25; room.push(dog.low ? this.nose(room) : 0); dog.joy = 0.3 + c * 0.5; dog.look = c < 0.3 && Math.sin(idle * 1.3) > 0.3 ? this.eye() : null;
      if (bonk && c > 0.55) { bonk = false; room.push(-0.35); io.sound('squeak'); io.sound('yip'); this.courage = 0.15; for (let t = 0; t < 0.6; t += this.dt) { this.pos.x += (x0 - 0.12 - this.pos.x) * Math.min(1, this.dt * 9); dog.shut = t < 0.25 ? 1 : 0; dog.tilt = 0.3; yield; } dog.tilt = 0; dog.shut = 0; io.tell('Lo sportellino gli ha fatto il solletico sul naso! Riprova.'); }
      yield;
    }
    this.flap = false; io.hearts(3); yield* this.under(1); this.outside = true; this.recall = false; this.slip = false;
    yield* this.go(SPOTS.garden[0], SPOTS.garden[1], 1.7, 0.12); yield* this.turn(SPOTS.garden[0], SPOTS.garden[1] + 3, 0.2); if (care.relieve(true)) yield* this.pee(); dog.pose = 'bow'; dog.joy = 1; io.sound('bark'); yield* this.wait(0.8); dog.pose = 'stand'; care.outing = 0;
    care.flap++; care.gain(care.flap >= 3 ? 60 : 20); io.say(care.flap >= 3 ? `${me} ha imparato! Da ora esce e rientra da solo quando gli scappa.` : `Bravissimo! ${care.flap === 1 ? 'Ancora due lezioni' : 'Ancora una lezione'} e farà tutto da solo.`); io.hearts(5);
    this.outside = false; this.slip = true; yield* this.through(-1); this.slip = false; this.busy = false; io.changed(); yield* this.go(rnd(-0.5, 0), 0.8, 1.2); yield* this.turn(this.eye().x, this.eye().z); dog.pose = 'sit'; yield* this.wait(1.5);
  }
  /** Il distributore lascia cadere due crocchette: arriva di corsa e mangia. */
  *munch() {
    const { dog, io } = this, { room, care } = io, [bx, bz] = SPOTS.bowl, ux = -0.88, uz = 0.47, r = (dog.L * 0.45 + dog.H * 1.5) * dog.size + 0.05; if (this.room !== 'sotto') yield* this.to('sotto'); if (this.room !== 'sotto') return;
    this.busy = this.snack = true; dog.look = V(bx, 0.3, bz); dog.joy = 1; const run = this.go(bx + ux * r, bz + uz * r, 1.3); let there = false, m = 0; io.sound('pour');
    for (let t = 0; t < 1.6 || !there; t += this.dt) { room.bowl('crocchette', Math.min(0.6, t * 0.45), this.dt); if (!there && run.next().done) there = true; if (t > 9) break; yield; }
    yield* this.turn(bx, bz, 0.08); dog.pose = 'eat'; dog.look = null; for (let t = 0; t < 4; t += this.dt) { dog.jaw = 0.4 + Math.sin(t * 15) * 0.4; room.bowl('crocchette', 0.6 * (1 - Math.max(0, t - 0.5) / 3.5), this.dt); care.needs.fame = Math.min(100, care.needs.fame + this.dt * 7.5); if ((m -= this.dt) < 0) { m = 0.32; io.sound('munch'); } yield; }
    room.bowl(null, 0); this.snack = this.busy = false; care.bladder = Math.min(95, care.bladder + 12); dog.jaw = 0; dog.pose = 'stand'; io.changed(); yield* this.wait(0.6);
  }

  /** Una cosa da fare in giardino. */
  *roam() {
    const { dog, io } = this, s = Math.random(), r = Math.random(), any = () => [rnd(YARD.x0, YARD.x1), rnd(YARD.z0, YARD.z1)];
    dog.look = null; dog.pant = 0; dog.joy = 0.9;
    if (s < 0.3) return yield* this.outdoors(io.care.trait.yard);
    if (s < 0.44) return yield* this.toTree(Math.random() < 0.5);
    if (s < 0.54 && io.room.kennel) return yield* this.toHouse();
    if (r < 0.3) { yield* this.go(...any(), 0.8); yield* this.sniff(); }
    else if (r < 0.55) for (let i = 0; i < 4; i++) yield* this.go(...any(), 2.3, 0.2);
    else if (r < 0.7) { yield* this.go(YARD.x0 + 0.2, SPOTS.door[1] + rnd(-0.1, 0.5), 1.6); yield* this.turn(this.eye().x, this.eye().z); dog.look = this.eye(); dog.pose = 'bow'; dog.pant = 1; io.sound('bark'); yield* this.wait(2.2); }
    else if (r < 0.8) yield* this.chaseTail();
    else if (r < 0.9) { yield* this.go(...any(), 0.8); dog.pose = 'lie'; yield* this.wait(0.8); dog.pose = 'belly'; yield* this.wait(3); dog.pose = 'lie'; yield* this.wait(0.8); }
    else { yield* this.go(...any(), 0.8); dog.pose = 'lie'; dog.look = this.eye(); dog.pant = 1; yield* this.wait(4); }
  }

  /** Va all'albero ad annusare. `luck`: può scendere lo scoiattolo. */
  *toTree(luck) {
    const { dog, io } = this, r = 0.3 + (dog.L * 0.5 + dog.H * 1.3) * dog.size; yield* this.go(TREE[0] - r - 0.45, TREE[1] - 0.25, 1.2, 0.12); yield* this.turn(TREE[0], TREE[1]);
    if (luck && Math.random() < 0.6 && io.critter('scoiattolo', TREE[0], TREE[1])) return yield* this.watchUp();
    yield* this.go(TREE[0] - r, TREE[1] - 0.05, 0.8, 0.06, true); yield* this.turn(TREE[0], TREE[1]); dog.pose = 'eat'; for (let i = 0; i < 3; i++) { io.sound('sniff'); yield* this.wait(0.7); } dog.pose = 'sit'; dog.look = V(TREE[0], 2.2, TREE[1]); yield* this.wait(1.6); dog.look = null; dog.pose = 'stand';
  }
  /** Lo scoiattolo! Lo guarda, gli corre dietro e resta sotto l'albero ad abbaiare. */
  *watchUp() {
    const { dog, io } = this, w = io.wild(); if (!w) return; dog.joy = 1; let bark = 0.5, t = 0, ran = false; dog.look = V();
    while (w.g.parent && t < 9) {
      t += this.dt; dog.look = w.g.position.clone().setY(w.g.position.y + 0.1); const a = angle(Math.atan2(w.g.position.x - this.pos.x, w.g.position.z - this.pos.z) - dog.root.rotation.y); if (Math.abs(a) > 0.15) { dog.root.rotation.y += a * Math.min(1, this.dt * 5); }
      if (t > 1.8 && t < 2.6) dog.pose = 'bow'; else if (t >= 2.6 && !ran) { ran = true; dog.pose = 'stand'; yield* this.go(w.g.position.x - 0.35, w.g.position.z, 2, 0.15); } if (t > bark) { bark += 1.5; io.sound('bark'); } yield;
    }
    dog.pose = 'sit'; dog.look = V(TREE[0], 2.1, TREE[1]); for (let i = 0; i < 2; i++) { io.sound('bark'); yield* this.wait(0.8); } dog.tilt = 0.3; yield* this.wait(1.4); dog.tilt = 0; dog.look = null; dog.pose = 'stand';
  }
  /** Nella sua cuccia di legno: ci entra all'indietro e resta con il muso fuori. */
  *toHouse() {
    const { dog, io } = this, k = 0.5 + 0.56 * dog.size, fx = Math.sin(FACE), fz = Math.cos(FACE), out = 0.46 * k + 0.62 * dog.L * dog.size + 0.12, inn = 0.46 * k - 0.36 * dog.L * dog.size, at = (d) => [HOUSE[0] + fx * d, HOUSE[1] + fz * d];
    yield* this.go(...at(out + 0.3), 1.3, 0.1); const [x, z] = at(out); yield* this.go(x, z, 0.8, 0.05, true); yield* this.turn(x + fx * 2, z + fz * 2, 0.05); dog.joy = 1;
    for (let u = 0; u < 1; u += this.dt / 1.3) { [this.pos.x, this.pos.z] = at(out + (inn - out) * u); dog.gait -= this.dt * 7; this.run = 0.4; dog.root.rotation.y += angle(FACE - dog.root.rotation.y) * Math.min(1, this.dt * 8); yield; }
    dog.pose = 'lie'; dog.look = this.eye(); dog.pant = 1; io.sound('yip'); yield* this.wait(4); if (this.close) return; if (Math.random() < 0.5) { dog.pose = 'sleep'; dog.look = null; dog.pant = 0; for (let i = 0; i < 4; i++) { io.zzz(dog.headAt()); yield* this.wait(1.6); } }
    dog.pose = 'stand'; dog.look = null; dog.pant = 0; yield* this.go(...at(out + 0.2), 1, 0.08, true);
  }
  /** La specialità della sua razza, in giardino. */
  *outdoors(kind) {
    const { dog, io } = this, mid = [3.9, SPOTS.door[1]], { care } = io; if (!(care.home.quirks ??= {})[care.breed]) { care.home.quirks[care.breed] = 1; io.tell(`È proprio un ${care.trait.breed}: in giardino ${care.trait.out}!`); }
    if (kind === 'rotola') { yield* this.go(...mid, 0.9); dog.pose = 'lie'; yield* this.wait(0.5); dog.pose = 'belly'; dog.pant = 1; const y0 = dog.root.rotation.y; for (let t = 0, n = 0; t < 4; t += this.dt) { dog.root.rotation.y = y0 + Math.sin(t * 7) * 0.22; if (care.trait.habit === 'shed' && t > n) { n += 0.7; io.tuft(); } yield; } dog.root.rotation.y = y0; dog.pose = 'lie'; yield* this.wait(0.6); }
    else if (kind === 'scava') { yield* this.go(mid[0] + 0.2, mid[1] + rnd(-0.5, 0.5), 1); yield* this.turn(this.pos.x + 1, this.pos.z + 1); dog.pose = 'eat'; const y0 = dog.root.rotation.y, d = (dog.L * 0.5 + dog.H) * dog.size; for (let t = 0, n = 0; t < 4.5; t += this.dt) { dog.gait += this.dt * 15; this.run = 0.35; dog.root.rotation.y = y0 + Math.sin(t * 12) * 0.05; if (t > n) { n += 0.3; io.dig(this.pos.x + Math.sin(y0) * d, this.pos.z + Math.cos(y0) * d); } yield; } dog.pose = 'sit'; yield* this.turn(this.eye().x, this.eye().z); dog.look = this.eye(); dog.tilt = 0.3; yield* this.wait(2); dog.tilt = 0; }
    else if (kind === 'ulula') { yield* this.go(...mid, 0.8); yield* this.turn(this.eye().x, this.eye().z + 1.5); dog.pose = 'sit'; for (let i = 0; i < 2; i++) { dog.look = V(this.pos.x - 1, 3.4, this.pos.z + 0.8); yield* this.wait(0.4); io.sound('howl'); for (let t = 0; t < 1.3; t += this.dt) { dog.jaw = 0.45; yield; } dog.jaw = 0; yield* this.wait(0.6); } }
    else if (kind === 'corri') { dog.joy = 1; io.sound('bark'); for (let i = 0; i < 9; i++) { const a = i * 1.05; yield* this.go(mid[0] + Math.cos(a) * 0.75, mid[1] + Math.sin(a) * 0.8, 2.4, 0.3); } dog.pose = 'bow'; dog.pant = 1; yield* this.wait(1.5); }
    else if (kind === 'sole') { yield* this.go(mid[0], mid[1] + rnd(-0.4, 0.4), 0.6); yield* this.turn(this.eye().x, this.eye().z + 2); dog.pose = 'lie'; yield* this.wait(1.2); dog.pose = 'sleep'; for (let i = 0; i < 4; i++) { if (care.trait.habit === 'snore') io.sound('snore'); io.zzz(dog.headAt()); yield* this.wait(1.6); } dog.pose = 'lie'; dog.look = this.eye(); yield* this.wait(1); }
    else if (kind === 'balla') { yield* this.go(mid[0] - 0.5, mid[1], 1); yield* this.turn(this.eye().x, this.eye().z); dog.look = this.eye(); dog.joy = 1; const y0 = dog.root.rotation.y; for (let t = 0; t < 3; t += this.dt) { dog.root.rotation.y = y0 + Math.sin(t * 9) * 0.35; dog.gait += this.dt * 12; this.run = 0.5; yield; } dog.pose = 'sit'; dog.pant = 1; yield* this.wait(1.4); }
    else if (kind === 'posa') { yield* this.go(mid[0] + 0.5, mid[1] - 0.2, 0.7); yield* this.turn(this.eye().x, this.eye().z); dog.pose = 'sit'; dog.look = this.eye(); for (const a of [0.28, -0.28]) { dog.tilt = a; yield* this.wait(1.3); } dog.tilt = 0; yield* this.wait(1.5); }
    else if (kind === 'guardia') { const loud = care.trait.habit === 'bark'; for (const z of [0.3, 2]) { yield* this.go(5.1, z, loud ? 1.6 : 1); yield* this.turn(8, z); dog.pose = 'sit'; yield* this.wait(1); for (let i = 0; i < (loud ? 4 : 1); i++) { io.sound(loud ? 'bark' : 'wuf'); yield* this.wait(0.5); } dog.pose = 'stand'; } yield* this.go(...mid, 1.2); }
    else if (kind === 'mela') { yield* this.toTree(false); dog.pose = 'sit'; dog.look = V(TREE[0] - 0.7, 1.9, TREE[1]); for (let i = 0; i < 2; i++) { io.sound('whine'); yield* this.wait(1.2); } io.drops(); yield* this.wait(0.6); dog.pose = 'eat'; dog.look = null; for (let t = 0, n = 0; t < 2.2; t += this.dt) { dog.jaw = 0.4 + Math.sin(t * 15) * 0.4; if (t > n) { n += 0.32; io.sound('munch'); } yield; } dog.jaw = 0; }
    else { dog.pose = 'eat'; for (const [x, z] of [[3, 0.6], [3.7, 2], [4.4, 1.5]]) { yield* this.go(x, z, 0.8); dog.pose = 'eat'; io.sound('sniff'); yield* this.wait(0.8); } yield* this.toTree(true); }
    dog.pose = 'stand'; dog.look = null; dog.pant = 0;
  }

  // ——— da una stanza all'altra ———
  /** Lo mette in una stanza, senza farlo camminare. */
  place(room, x = -0.1, z = 0.55) { this.start('idle', this.idle()); this.asleep = false; this.room = room; this.pos.set(x, 0, z); this.dog.root.rotation.y = 0.2; this.dog.look = null; this.io.moved(); }

  /** Va in un'altra stanza passando dalle scale. */
  *to(goal, keep) {
    const { care } = this.io; if (!care.reach(goal, this.room)) return; if (!keep) this.putDown(); if (goal === 'sotto' && this.room !== 'sotto' && !care.stairs) return yield* this.stuck();
    while (this.room !== goal) yield* this.pass(this.room === 'corridoio' ? goal : 'corridoio');
  }
  /** Vorrebbe scendere ma non sa: va in cima alle scale, guarda giù e piange finché non lo prendi in braccio. */
  *stuck() {
    const { dog, io } = this, me = io.care.name; if (this.room !== 'corridoio') yield* this.pass('corridoio'); const [x, z] = PLACES.corridoio.top, down = V(x, -1.1, z + 1.7);
    yield* this.go(x, z, 0.9, 0.08, true); yield* this.turn(x, z + 2, 0.1); this.atTop = true; dog.joy = 0; dog.pant = 0; io.sound('whine'); io.tell(`${me} vorrebbe scendere, ma le scale gli fanno ancora paura. Tocca il punto esclamativo.`);
    for (let t = 0, cry = 4, n = 0; t < 42; t += this.dt) {
      const u = t % 7; dog.pose = u < 4.6 ? 'sit' : 'stand'; dog.look = u < 2.4 || u > 4.6 ? down : this.eye(); dog.tilt = u > 2.4 && u < 4.6 ? 0.22 : 0;
      if (u > 4.6 && u < 5.8) { const s = u < 5.2 ? 1 : -1; this.pos.z += s * 0.12 * this.dt; dog.gait += this.dt * 6; this.run = 0.3; } // ci prova con una zampa e torna indietro
      if ((cry -= this.dt) < 0) { cry = rnd(5, 8); io.sound('whine'); if (n++ % 2 === 0) io.far('whine'); } yield;
    }
    // Nessuno è venuto: lascia perdere e più tardi ci riprova
    dog.tilt = 0; dog.look = null; this.atTop = false; this.thirst = Math.max(this.thirst, 110); this.start('idle', this.quit()); yield;
  }
  *quit() { const A = this.zone; yield* this.go(rnd(A.x0, A.x1), rnd(A.z0, A.z1), 0.7); this.dog.pose = 'lie'; yield* this.wait(14); }
  /** Il pezzo di pianerottolo tra le scale e il corridoio: 1 se ne va, -1 arriva. */
  *landing(dir) {
    const d = this.dog, x1 = dir > 0 ? -1.05 : -1.95, z1 = -3.72; d.pose = 'stand'; this.lift = rise(-9); this.climbing = true;
    while (Math.abs(this.pos.x - x1) > 0.03) { const s = Math.sign(x1 - this.pos.x), a = angle(s * Math.PI / 2 - d.root.rotation.y); d.root.rotation.y += Math.sign(a) * Math.min(Math.abs(a), 7 * this.dt); this.pos.x += s * Math.min(Math.abs(x1 - this.pos.x), 0.95 * this.dt * Math.max(0.2, Math.cos(a))); this.pos.z += (z1 - this.pos.z) * Math.min(1, this.dt * 4); d.gait += this.dt * 12; this.run = 0.7; yield; }
  }
  /** Un passaggio solo: il corridoio sta in mezzo a tutto. */
  *pass(room) {
    const { dog, io } = this, from = this.room, out = PLACES[from], [wx, wz] = out.way || out.ways[room][1]; dog.look = null; dog.pant = 0; if (out.ways) yield* this.go(...out.ways[room][0], 1.2, 0.1, true);
    yield* this.go(wx, wz, 1.2, 0.1, true); if (this.room === 'sotto') { yield* this.turn(wx, -3); yield* this.climb(1); yield* this.landing(1); } else if (room === 'sotto') { yield* this.turn(wx, 1); this.climbing = true; for (let t = 0; t < 1; t += this.dt) { this.pos.z += this.dt * 0.95; this.lift = LAND.corridoio.line(this.pos.z); dog.gait += this.dt * 13; this.run = 0.7; yield; } }
    dog.root.visible = false; yield* this.wait(0.5); this.room = room; const next = PLACES[room], [x, z] = next.way || next.ways[from][1];
    if (room === 'sotto') { this.climbing = true; this.lift = rise(-9); this.pos.set(-1.05, this.lift, -3.72); } else { this.climbing = false; this.lift = null; this.pos.set(x, 0, z); }
    dog.root.rotation.y = room === 'sotto' ? -Math.PI / 2 : from === 'sotto' ? Math.PI / 2 : from === 'bagno' && next.ways ? -Math.PI / 2 : 0; io.moved(); dog.root.visible = true;
    if (room === 'sotto') { yield* this.landing(-1); yield* this.turn(-1.95, 3, 0.1); yield* this.climb(-1); yield* this.go(-1.35, 1.0, 1.1, 0.15, true); } else if (next.ways) { const [a, b] = next.ways[from][0]; yield* this.go(a, b + (from === 'sotto' ? 0 : 0.5), 1.1, 0.15, true); } else yield* this.go(-0.6, 0.3, 1.1, 0.15, true);
  }
  /** Su (1) o giù (-1) per le scale, fino a `end`. */
  *climb(dir, end = dir > 0 ? -3.6 : PLACES.sotto.way[1], v = 0.8) {
    this.climbing = true; const d = this.dog; d.pose = 'stand';
    while ((end - this.pos.z) * -dir > 0) { this.pos.z -= dir * v * this.dt; this.pos.x += (-1.95 - this.pos.x) * Math.min(1, this.dt * 4); this.lift = rise(this.pos.z); d.gait += this.dt * 11 * v / 0.8; this.run = 0.7; yield; }
    if (dir < 0) { this.climbing = false; this.lift = null; }
  }
  /** Non ha mai fatto le scale: si avvicina, guarda su, prova uno scalino e torna giù. */
  *fear(called) {
    const { dog, io } = this, me = io.care.name, [x, z] = PLACES.sotto.way; dog.look = null;
    yield* this.go(x, z, called ? 1.3 : 0.7, 0.08, true); yield* this.turn(x, -3); dog.pose = 'sit'; dog.joy = 0; dog.look = V(x, 2.2, -2.6); io.sound('whine'); yield* this.wait(1.2);
    if (called) io.say(io.care.stage ? `${me} ha paura delle scale e piange. Scendi e fagli coraggio!` : `${me} è ancora troppo piccolo per le scale. Scendi tu da lui!`); else if (io.sees()) io.say(io.care.stage ? `${me} guarda le scale. Non le ha ancora imparate e ha un po' paura.` : `${me} guarda le scale, ma le zampine non ci arrivano.`);
    yield* this.climb(1, -0.85, 0.3); yield* this.wait(0.5); io.sound('yip'); yield* this.climb(-1, z, 0.9); this.dog.pose = 'sit'; dog.look = this.eye(); io.sound('whine'); yield* this.wait(called ? 5 : 2); yield* this.go(-1.2, 1.1, 0.8, 0.15, true);
  }
  /**
   * Lezione di scale: sale finché gli fai coraggio (`courage` da 0 a 1). Ogni tanto si blocca e trema: lì bisogna aspettarlo.
   * Tre lezioni, ogni volta un po' più in alto; alla terza arriva in cima.
   */
  *lesson() {
    const { dog, io } = this, { care } = io, [x, z] = PLACES.sotto.way, top = -3.1, goalAt = [0.4, 0.72, 1][care.nerve]; this.courage = 0; this.push = 0; this.scared = false;
    yield* this.go(x, z, 1.4, 0.06, true); yield* this.turn(x, -3); this.climbing = true; let cry = 2, mood = rnd(2.6, 3.6);
    while (this.courage < goalAt) {
      if ((mood -= this.dt) < 0) { this.scared = !this.scared && this.courage > 0.08; mood = this.scared ? rnd(1.4, 2.1) : rnd(2, 3.4); if (this.scared) { io.sound('whine'); this.push = 0; } }
      const goal = z + (top - z) * this.courage, d = goal - this.pos.z; this.push = Math.max(0, this.push - this.dt);
      if (!this.push && !this.scared) this.courage = Math.max(0, this.courage - this.dt * 0.05);
      const s = this.scared ? 0 : Math.sign(d) * Math.min(Math.abs(d), 0.7 * this.dt); this.pos.z += s; this.pos.x += (-1.95 - this.pos.x) * Math.min(1, this.dt * 4); this.lift = rise(this.pos.z); const moving = Math.abs(s) > 0.0005;
      dog.pose = 'stand'; dog.joy = this.scared ? 0 : this.push ? 0.7 : 0.2; dog.look = this.scared ? this.eye() : moving ? null : V(x, this.lift + 1.4, this.pos.z - 2); dog.tilt = this.scared ? Math.sin(performance.now() / 28) * 0.07 : 0; if (moving) { dog.gait += this.dt * 10; this.run = 0.6; }
      if ((cry -= this.dt) < 0) { cry = rnd(2.5, 4); if (!this.push && !this.scared) io.sound('whine'); } yield;
    }
    dog.tilt = 0; this.scared = false; if (goalAt === 1) { yield* this.climb(1); io.brave(); return; }
    dog.joy = 1; dog.look = this.eye(); dog.pant = 1; io.sound('bark'); io.hearts(6); yield* this.wait(1.3); dog.look = null; dog.pant = 0; yield* this.turn(x, 3, 0.1); yield* this.climb(-1); yield* this.go(-1.35, 0.9, 1.1, 0.15, true); yield* this.turn(this.eye().x, this.eye().z); dog.pose = 'sit'; dog.pant = 1; io.lesson(); yield* this.wait(3);
  }
  /** Hai fischiato: arriva dove sei. */
  *come(room) {
    const { dog, io } = this; dog.joy = 1; dog.look = null; io.sound('yip');
    if (room !== this.room) { if (!io.care.reach(room, this.room)) { yield* this.fear(true); return; } yield* this.to(room); }
    yield* this.go(SPOTS.front[0], SPOTS.front[1] - 0.15, 1.6); yield* this.turn(this.eye().x, this.eye().z); dog.pose = 'sit'; dog.look = this.eye(); dog.pant = 1; io.sound('bark'); yield* this.wait(5);
  }

  // ——— le cose intorno ———
  /** Un salto fino a un punto più alto o più basso. */
  *hop(x, z, y) {
    yield* this.turn(x, z, 0.25); const a = this.pos.clone(), y0 = this.lift || 0;
    for (let t = 0; t < 0.5; t += this.dt) { const u = Math.min(1, t / 0.5); this.pos.x = a.x + (x - a.x) * u; this.pos.z = a.z + (z - a.z) * u; this.lift = y0 + (y - y0) * u + Math.sin(u * Math.PI) * 0.2; this.run = 0.8; this.dog.gait += this.dt * 14; yield; }
    this.pos.x = x; this.pos.z = z; this.lift = y || null;
  }
  *onBed() {
    const { dog } = this, [x, z, y] = PLACES.camera.bed; yield* this.go(0.45, -0.1, 0.9, 0.1, true); yield* this.hop(x, z, y); for (let t = 0; t < 1; t += this.dt) { dog.root.rotation.y += this.dt * 6.28; dog.gait += this.dt * 12; this.run = 0.4; yield; }
    this.io.sound('cloth'); dog.root.rotation.y = -0.6; dog.pose = 'lie'; dog.look = this.eye(); yield* this.wait(3); dog.look = null; dog.pose = 'sleep'; for (let i = 0; i < 4; i++) { this.io.zzz(dog.headAt()); yield* this.wait(1.8); } dog.pose = 'stand'; yield* this.wait(0.4); yield* this.hop(0.2, 0.15, 0);
  }
  /** Hai toccato qualcosa più volte: si gira a guardare, e a volte va a controllare. */
  *notice(p, near) {
    const { dog, io } = this; dog.pose = 'stand'; dog.look = p; const a = Math.abs(angle(Math.atan2(p.x - this.pos.x, p.z - this.pos.z) - dog.root.rotation.y)); yield* this.wait(0.35); if (a > 1) yield* this.turn(p.x, p.z, 0.7);
    dog.tilt = Math.random() < 0.5 ? 0.32 : -0.32; yield* this.wait(1.1); dog.tilt = 0;
    if (near ?? Math.random() < 0.3) { dog.look = null; const { x, z } = this.pos, d = Math.hypot(p.x - x, p.z - z) || 1, r = (dog.L * 0.5 + dog.H * 1.6) * dog.size + 0.12, u = Math.max(0, 1 - r / d); yield* this.go(x + (p.x - x) * u, z + (p.z - z) * u, 1); yield* this.turn(p.x, p.z, 0.15); if (p.y < 0.5) dog.pose = 'eat'; else dog.look = p; io.sound('sniff'); yield* this.wait(1.3); dog.pose = 'stand'; }
    dog.look = this.eye(); yield* this.wait(1); dog.look = null;
  }
  /** Hai battuto sulla cuccia: arriva e si accoccola un momento. */
  *tryBed() { const { dog, io } = this; yield* this.go(SPOTS.bed[0], SPOTS.bed[1] - 0.05, 1.1, 0.08); for (let t = 0; t < 1; t += this.dt) { dog.root.rotation.y += this.dt * 6.28; dog.gait += this.dt * 12; this.run = 0.4; yield; } yield* this.turn(this.eye().x, this.eye().z); dog.pose = 'lie'; dog.look = this.eye(); dog.pant = 1; io.sound('yip'); yield* this.wait(4.5); }
  /** Davanti all'armadio, girato verso di te, aspetta di essere vestito. */
  *dressUp() { const { dog } = this; dog.look = null; yield* this.go(0.5, 0.62, 1.2, 0.08); yield* this.turn(this.eye().x, this.eye().z, 0.08); dog.pose = 'sit'; dog.pant = 1; while (true) { dog.look = this.eye(); if (Math.random() < this.dt * 0.15) dog.tilt = rnd(-0.25, 0.25); yield; } }
  *tubSniff() { const { dog } = this; yield* this.go(0.3, -0.75, 0.8, 0.08, true); yield* this.turn(...PLACES.bagno.tub); dog.look = V(PLACES.bagno.tub[0], 0.5, PLACES.bagno.tub[1]); yield* this.wait(1.4); dog.tilt = 0.35; yield* this.wait(1.6); dog.tilt = 0; dog.look = null; }

  /** Mordicchia il tuo letto o la sua cuccia. Finché dura `naughty` lo puoi beccare. */
  *chew(id) {
    const { dog, io } = this, bed = id === 'letto', r = (dog.L * 0.45 + dog.H * 1.2) * dog.size; this.name = 'chew'; dog.look = null; dog.pant = 0; yield* this.to(BITTEN[id].place); if (this.room !== BITTEN[id].place) return; this.name = 'chew';
    const x = bed ? 0.1 : SPOTS.bed[0] - 0.4 * io.room.parts.bed.scale.x, z = bed ? -0.66 : SPOTS.bed[1] + 0.06; if (bed) yield* this.go(x - r - 0.05, 0.1, 1.1, 0.1); yield* this.go(x - r, z, 1, 0.07, true); yield* this.turn(x + 1, z, 0.08);
    this.naughty = { kind: 'chew', id }; dog.joy = 1; io.changed(); const y0 = dog.root.rotation.y, x0 = this.pos.x, end = io.sees() ? 9 : 17, tall = dog.leg * dog.size > 0.2; dog.pose = bed ? (tall ? 'stand' : 'bow') : 'eat';
    for (let t = 0, n = 0; t < end; t += this.dt) { const tug = t % 2.4 < 1.2; dog.look = bed ? V(x + 0.05, 0.36, z) : null; dog.jaw = tug ? 0.12 : 0.3 + Math.sin(t * 13) * 0.3; dog.root.rotation.y = y0 + (tug ? Math.sin(t * 17) * 0.13 : 0); this.pos.x = x0 - (tug ? 0.05 * Math.abs(Math.sin(t * 6)) : 0); if (t > n) { n += 1.1; io.sound('rip'); io.tuft(); } yield; }
    dog.root.rotation.y = y0; dog.jaw = 0; dog.look = null; this.naughty = null; io.broke(id); dog.pose = 'sit'; dog.look = this.eye(); dog.tilt = 0.3; yield* this.wait(2.5); dog.tilt = 0;
  }
  /** Beccato: orecchie basse e aria colpevole. */
  *sorry() { const { dog, io } = this; dog.jaw = 0; dog.joy = 0; dog.pant = 0; yield* this.turn(this.eye().x, this.eye().z); dog.pose = 'lie'; dog.look = V(this.pos.x + 0.3, 0, this.pos.z + 0.8); io.sound('whine'); yield* this.wait(3); dog.look = this.eye(); yield* this.wait(1.5); }

  /** Dormite insieme: si acciambella in fondo al tuo letto finché non è mattina. */
  *night() {
    const { dog, io } = this, [x, z, y] = PLACES.camera.bed; this.morning = false; dog.look = null; yield* this.go(0.45, -0.1, 1.2, 0.1, true); yield* this.hop(x, z, y); dog.root.rotation.y = -0.6; dog.pose = 'lie'; yield* this.wait(0.7); dog.pose = 'sleep'; this.asleep = true;
    for (let n = 0; !this.morning; n -= this.dt) { if (n < 0) { n = 1.6; io.zzz(dog.headAt()); } yield; }
    this.asleep = false; dog.pose = 'bow'; dog.jaw = 1; yield* this.wait(1.1); dog.jaw = 0; dog.pose = 'stand'; yield* this.hop(0, 0.3, 0); yield* this.turn(this.eye().x, this.eye().z); dog.pose = 'sit'; dog.look = this.eye(); dog.joy = 1; dog.pant = 1; io.sound('bark'); io.hearts(4); this.busy = false; yield* this.wait(3);
  }
  /** Sta nella vasca finché non hai finito. */
  *bathe() {
    const { dog, io } = this, [x, z] = PLACES.bagno.tub, side = dog.L * dog.size > 0.64 ? 1.38 : 1.05; this.washed = this.getOut = this.onMat = false; this.wet = 0; dog.look = null; yield* this.go(x - 0.2, -0.6, 1.2, 0.1, true); yield* this.hop(x, z, Math.max(0.17 + 0.16 * Math.max(0, dog.size - 0.9), 0.47 - dog.leg * dog.size)); io.sound('splash');
    while (Math.abs(angle(side - dog.root.rotation.y)) > 0.05) { dog.root.rotation.y += angle(side - dog.root.rotation.y) * Math.min(1, this.dt * 6); yield; } this.inTub = true;
    while (!this.washed && !this.getOut) { this.wet = Math.max(0, this.wet - this.dt); dog.look = this.eye(); dog.shut = this.wet ? 1 : 0; dog.joy = 0.6; if (Math.random() < this.dt * 0.12) dog.tilt = rnd(-0.3, 0.3); yield; }
    this.inTub = false; io.sound('hop'); dog.shut = 0; dog.tilt = 0; dog.look = null; yield* this.hop(0.3, -0.68, 0); yield* this.turn(this.eye().x, this.eye().z); const y0 = dog.root.rotation.y; for (let t = 0, n = 0; t < 1.4; t += this.dt) { dog.root.rotation.y = y0 + Math.sin(t * 27) * 0.17; if (t > n) { n += 0.14; io.drop(); } yield; } dog.root.rotation.y = y0;
    if (!this.washed) { // sul tappetino, di fianco, aspetta l'asciugamano
      io.sound('drops'); yield* this.turn(this.pos.x + Math.sin(1.05), this.pos.z + Math.cos(1.05)); dog.pose = 'stand'; this.onMat = true; while (!this.washed) { dog.look = this.eye(); dog.joy = 0.8; if (Math.random() < this.dt * 0.12) dog.tilt = rnd(-0.3, 0.3); yield; } this.onMat = false; dog.tilt = 0; yield* this.turn(this.eye().x, this.eye().z);
    }
    dog.pose = 'sit'; dog.look = this.eye(); dog.joy = 1; dog.pant = 1; io.sound('bark'); this.busy = false; yield* this.wait(3);
  }

  *sniff() {
    this.dog.pose = 'eat';
    for (let i = 0; i < 3; i++) { const a = this.dog.root.rotation.y + rnd(-0.6, 0.6); yield* this.wait(0.7); yield* this.go(this.pos.x + Math.sin(a) * 0.25, this.pos.z + Math.cos(a) * 0.25, 0.4); this.dog.pose = 'eat'; }
    yield* this.wait(0.6); this.dog.pose = 'stand';
  }

  /** Una mossa speciale imparata in battaglia; `asked`: gliel'hai chiesta tu. */
  *special(id, asked) {
    const { dog, io } = this, mid = PLACES[this.room].area; if (!asked) yield* this.go((mid.x0 + mid.x1) / 2 + rnd(-0.2, 0.2), rnd(0.5, 0.9), 0.9); yield* this.turn(this.eye().x, this.eye().z); dog.pose = 'bow'; yield* this.wait(0.4); const face = dog.root.rotation.y, x = this.pos.x, z = this.pos.z; io.groove(); if (!asked) io.tell(`${ALL[id].name}!`);
    for (let t = 0, n = 0; t < 1; t += this.dt / 3.8) { const p = perform(id, t, 6); this.pos.x = x + (p.x || 0) * Math.cos(face); this.pos.z = z - (p.x || 0) * Math.sin(face); strike(dog, p, face, this.dt); this.run = p.run || 0; dog.pant = 1; if (id === 'idrante' && t * 24 > n) { n++; io.sound('spray'); } yield; }
    relax(dog); dog.root.rotation.y = face; io.sound(asked ? 'yip' : 'land'); if (asked) { io.hearts(2); io.care.give('gioco', 10); io.changed(); } dog.pose = 'sit'; dog.look = this.eye(); yield* this.wait(1.8);
  }
  /** Cose strane, senza motivo. */
  *odd(kind = ['ballo', 'gambero', 'fantasma', 'starnuto', 'statua', 'trottola', 'backflip'][Math.random() * 7 | 0]) {
    const { dog, io } = this, name = io.care.name, mid = PLACES[this.room].area, x = (mid.x0 + mid.x1) / 2, tell = (t) => { if (Math.random() < 0.6) io.tell(t); }, you = () => Math.atan2(this.eye().x - this.pos.x, this.eye().z - this.pos.z); dog.look = null;
    if (kind === 'ballo') { // si alza e balla su due zampe
      yield* this.go(x + rnd(-0.3, 0.3), rnd(0.4, 1), 0.8); yield* this.turn(this.eye().x, this.eye().z); io.sound('yip'); const a = dog.root.rotation.y; dog.joy = dog.pant = 1; dog.pose = 'su'; tell(`Nessuno ha insegnato a ${name} a fare questa cosa.`);
      for (let t = 0; t < 4.2; t += this.dt) { dog.root.rotation.y = a + Math.sin(t * 5) * 0.35 + (t > 2 && t < 2.9 ? (t - 2) / 0.9 * Math.PI * 2 : 0); yield; } dog.pose = 'sit'; yield* this.wait(1.4);
    } else if (kind === 'backflip') { // prende la mira, salta all'indietro e fa finta di niente
      yield* this.go(x + rnd(-0.2, 0.2), rnd(0.5, 0.9), 0.9); yield* this.turn(this.eye().x - 2.4, this.eye().z - 1.2); const times = Math.random() < 0.3 ? 2 : 1; dog.joy = 1;
      for (let i = 0; i < times; i++) { dog.pose = 'bow'; yield* this.wait(0.55); dog.pose = 'stand'; io.sound('hop'); for (let t = 0; t < 1; t += this.dt / 0.72) { dog.hop = Math.sin(t * Math.PI) * 0.62; dog.flip = t * t * (3 - 2 * t); yield; } dog.hop = dog.flip = 0; io.sound('land'); dog.pose = 'sit'; yield* this.wait(0.35); }
      tell(times > 1 ? `Due backflip di fila. ${name}, ma chi sei?` : `${name} ha appena fatto un backflip. Così, dal nulla.`); yield* this.turn(this.eye().x, this.eye().z); dog.pose = 'sit'; dog.look = this.eye(); dog.pant = 1; yield* this.wait(1.8);
    } else if (kind === 'gambero') { // cammina all'indietro
      yield* this.go(x, mid.z0 + 0.9, 0.9); yield* this.turn(this.pos.x, this.pos.z - 2); tell(`${name} cammina al contrario. Meglio non chiedere.`);
      for (let t = 0; t < 2.6 && this.pos.z < 1.6; t += this.dt) { this.pos.z += this.dt * 0.42; this.avoid(this.pos, 0.14 * dog.size); dog.gait -= this.dt * 7; this.run = 0.6; yield; } dog.pose = 'sit'; yield* this.wait(0.9); yield* this.turn(this.eye().x, this.eye().z); dog.look = this.eye(); yield* this.wait(1.6);
    } else if (kind === 'fantasma') { // fissa un punto dove non c'è niente
      const a = rnd(-0.9, 0.9) + Math.PI; yield* this.turn(this.pos.x + Math.sin(a), this.pos.z + Math.cos(a)); const p = V(this.pos.x + Math.sin(a) * 1.4, 1.7, this.pos.z + Math.cos(a) * 1.4); dog.look = p; dog.joy = 0; tell(`${name} fissa un punto nel vuoto. Lì non c'è niente. Vero?`);
      yield* this.wait(2.4); dog.tilt = 0.35; yield* this.wait(1.6); dog.tilt = 0; io.sound('wuf'); for (let t = 0; t < 1.6; t += this.dt) { p.x += this.dt * 0.8; yield; } dog.pose = 'lie'; dog.look = this.eye(); yield* this.wait(2.4);
    } else if (kind === 'starnuto') { // si spaventa del suo starnuto
      yield* this.turn(this.eye().x, this.eye().z); for (let i = 0; i < 2; i++) { dog.look = V(this.pos.x, 2.2, this.pos.z + 1); dog.jaw = 0.5; yield* this.wait(0.35); dog.jaw = 0; yield* this.wait(0.25); } io.sound('sneeze'); dog.pose = 'bow'; const a = you(); for (let t = 0; t < 0.4; t += this.dt) { this.pos.x -= Math.sin(a) * this.dt * 0.7; this.pos.z -= Math.cos(a) * this.dt * 0.7; this.avoid(this.pos, 0.14 * dog.size); yield; }
      dog.pose = 'stand'; tell(`${name} si è spaventato del suo stesso starnuto.`); for (const s of [1.1, -1.1]) { dog.look = V(this.pos.x + s * 2, 0.4, this.pos.z + 0.6); yield* this.wait(0.6); } io.sound('bark'); yield* this.wait(1.2); dog.look = this.eye(); dog.pose = 'sit'; yield* this.wait(1.2);
    } else if (kind === 'statua') { // si blocca a metà di un passo
      const a = dog.root.rotation.y; for (let t = 0; t < 0.6; t += this.dt) { dog.gait += this.dt * 9; this.run = 0.7; yield; } const g = dog.gait; dog.joy = 0; tell(`${name} si è bloccato. Forse sta caricando.`); for (let t = 0; t < 4.5; t += this.dt) { dog.gait = g; this.run = 0.75; dog.speed = 0.75; dog.root.rotation.y = a; yield; } dog.joy = 0.8; io.sound('yip'); dog.pose = 'sit'; yield* this.wait(0.8);
    } else { // gira come una trottola sulla schiena
      yield* this.go(x, rnd(0.5, 0.9), 0.8); dog.pose = 'lie'; yield* this.wait(0.5); dog.pose = 'belly'; yield* this.wait(0.9); tell(`${name} fa la trottola. Tutto normale.`); for (let t = 0, v = 0; t < 3.4; t += this.dt) { v += ((t < 2.6 ? 24 : 0) - v) * Math.min(1, this.dt * (t < 2.6 ? 1.6 : 4)); dog.root.rotation.y += v * this.dt; dog.joy = 1; yield; } dog.pose = 'lie'; yield* this.wait(0.8); dog.tilt = 0.4; yield* this.wait(1); dog.tilt = 0;
    }
  }

  *chaseTail() {
    const { dog } = this; dog.joy = 1;
    for (let t = 0; t < 2.2; t += this.dt) { dog.root.rotation.y += this.dt * 7; dog.gait += this.dt * 17; this.run = 0.9; dog.look = null; yield; }
    dog.pose = 'sit'; dog.tilt = 0.35; yield* this.wait(1.6);
  }

  *playAlone() {
    const b = this.io.room.toy.ball; this.dog.joy = 0.9; if (this.io.toy('palla').where !== 'sotto') return yield* this.playToy();
    for (let i = 0; i < 3; i++) {
      yield* this.reach(b.position.x, b.position.z, 1.3); this.dog.pose = 'bow'; yield* this.wait(0.5);
      const a = this.dog.root.rotation.y + rnd(-0.5, 0.5); this.ball = { v: V(Math.sin(a) * 1.3, 1, Math.cos(a) * 1.3) }; this.dog.pose = 'stand'; yield* this.wait(0.5);
    }
  }

  /** Prende un gioco (dalla scatola o da terra), lo porta in giro e lo lascia lì. */
  *playToy(id) {
    const { dog, io } = this, list = io.toysIn(this.room).filter((t) => (id ? t.id === id : true)); if (!list.length) return; const t = list[Math.random() * list.length | 0], boxed = t.where === 'box'; dog.look = null; dog.joy = 0.9; dog.pant = 0;
    const [x, z] = boxed ? SPOTS.crate : [t.g.position.x, t.g.position.z]; yield* this.reach(x, z, 1.2); dog.pose = 'eat'; yield* this.wait(0.5);
    if (!io.toysIn(this.room).includes(t) || (t.where === 'box') !== boxed) return; // l'hai preso tu nel frattempo
    if (t.id === 'palla') this.ball = null; io.grab(t); this.pick(t.g); dog.pose = 'stand'; io.sound(TOYS[t.id].squeak ? 'squeak' : 'yip');
    const all = id ? [] : Object.keys(PLACES).filter((k) => k !== this.room && io.care.reach(k, this.room)); if (all.length && Math.random() < 0.35) yield* this.to(all[Math.random() * all.length | 0], true);
    const A = this.zone; if (this.room === 'sotto' && !id) yield* this.go(rnd(-1.1, 0.7), rnd(-0.4, 1.3), 1.4); else yield* this.go(rnd(Math.max(-0.6, A.x0), Math.min(0.5, A.x1)), rnd(0.2, 1), 1.4);
    dog.pose = 'lie'; for (let q = 0, n = 0.6; q < 5; q += this.dt) { dog.jaw = 0.35 + Math.sin(q * 9) * 0.2; dog.tilt = Math.sin(q * 6) * 0.13; if (TOYS[t.id].squeak && q > n) { n += rnd(0.5, 1.1); io.sound('squeak'); } yield; }
    dog.tilt = 0; this.putDown(); if (id) { io.care.give('gioco', 12); dog.pose = 'bow'; dog.look = this.eye(); dog.pant = 1; io.sound('bark'); io.hearts(3); io.changed(); } yield* this.wait(1.2);
  }

  /** Di notte dorme fino al mattino; di giorno è solo un pisolino. `there`: è già a letto. */
  *sleep(there) {
    const { dog, io } = this;
    this.name = 'sleep'; dog.look = null; dog.pant = 0;
    const up = !there && this.trapped; if (!there && !up) yield* this.to('sotto'); this.name = 'sleep';
    if (there) { this.pos.set(SPOTS.bed[0], 0, SPOTS.bed[1]); dog.root.rotation.y = -0.4; }
    else {
      if (io.night()) { dog.pose = 'sit'; dog.jaw = 1; yield* this.wait(1); dog.jaw = 0; io.say(`${io.care.name} va a dormire. Buonanotte!`); }
      if (!up) yield* this.go(SPOTS.bed[0], SPOTS.bed[1], 0.6, 0.08); yield* this.turn(0, 1.6, 0.2);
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
    yield* this.reach(SPOTS.crate[0], SPOTS.crate[1], 1.2); dog.pose = 'eat'; yield* this.wait(0.6);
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
  /** Riempi tu la ciotola scuotendo la scatola; lui aspetta (quasi) paziente, poi mangia. */
  *eat(kind) {
    if (kind !== 'crocchette') return yield* this.dine(kind);
    const { dog, io } = this, { room, care } = io;
    const [bx, bz] = SPOTS.bowl, ux = -0.88, uz = 0.47, r = (dog.L * 0.45 + dog.H * 1.5) * dog.size + 0.05;
    const p = this.pour = { level: 0, lift: 0, to: 0, stop: false };
    dog.joy = 1; dog.look = V(bx, 0.4, bz); room.bowl(kind, 0); room.bag(kind);
    const run = this.go(bx + ux * (r + 0.25), bz + uz * (r + 0.25), 1.5);
    for (let there = false, idle = 0; p.level < 1 && !p.stop;) {
      p.lift += (p.to - p.lift) * Math.min(1, this.dt * 18);
      room.bag(kind, p.lift, (p.to - p.lift) * 1.6); room.bowl(kind, p.level, this.dt);
      if (!there && run.next().done) there = true;
      if (there) { dog.pose = 'sit'; if ((idle += this.dt) > 5) { idle = 0; io.sound('whine'); } }
      yield;
    }
    this.pour = null; room.bag(null);
    if (p.level < 0.12) { room.bowl(null, 0); dog.joy = 0.3; dog.tilt = 0.35; yield* this.wait(1); return; }
    care.serve(kind); io.changed();
    for (let t = 0; t < 0.35; t += this.dt) { room.bowl(kind, p.level, this.dt); yield; }
    yield* this.go(bx + ux * r, bz + uz * r, 0.8); yield* this.turn(bx, bz, 0.08); dog.pose = 'eat'; dog.look = null;
    const E = 2 + 3.5 * p.level;
    for (let t = 0, m = 0; t < E; t += this.dt * pace) {
      dog.jaw = 0.4 + Math.sin(t * 15) * 0.4; room.bowl(kind, p.level * (1 - Math.max(0, t - 0.5) / (E - 0.5)), this.dt); care.give('fame', this.dt * pace * 50 * p.level / E);
      if ((m -= this.dt * (pace > 1 ? 2.4 : 1)) < 0) { m = 0.32; io.sound('munch'); }
      yield;
    }
    room.bowl(null, 0); care.bladder = Math.min(95, care.bladder + 25 * p.level);
    dog.jaw = 0; dog.pose = 'stand'; yield* this.turn(this.eye().x, this.eye().z);
    dog.look = this.eye(); dog.jaw = 0; yield* this.react(kind); io.changed();
  }

  /** Ogni tanto va a bere da solo; se non c'è più acqua te lo fa capire. */
  *drink() {
    const { dog, io } = this, { care } = io, r = (dog.L * 0.45 + dog.H * 1.5) * dog.size + 0.05, x = SPOTS.bowl[0] + 0.44, z = SPOTS.bowl[1]; this.thirst = rnd(110, 210); if (this.room !== 'sotto') yield* this.to('sotto');
    dog.look = null; yield* this.go(x + 0.76 * r, z + 0.65 * r, 0.9); yield* this.turn(x, z, 0.08);
    if (care.home.water < 2) { dog.pose = 'eat'; io.sound('sniff'); yield* this.wait(1.2); dog.pose = 'sit'; yield* this.turn(this.eye().x, this.eye().z); dog.look = this.eye(); dog.tilt = 0.3; io.sound('whine'); io.tell(`${care.name} ha sete, ma la ciotola è vuota.`); yield* this.wait(3); dog.tilt = 0; return; }
    dog.pose = 'eat'; yield* this.wait(0.5); const E = rnd(3, 4.6), all = rnd(10, 15); this.lapping = true;
    for (let t = 0, m = 0; t < E && care.home.water > 0; t += this.dt) { care.sip(all * this.dt / E); dog.jaw = 0.25 + Math.sin(t * 19) * 0.25; if ((m -= this.dt * (pace > 1 ? 2.4 : 1)) < 0) { m = 0.33; io.sound('lap'); } yield; }
    this.lapping = false; dog.jaw = 0; dog.pose = 'stand'; io.changed(); yield* this.turn(this.eye().x, this.eye().z); dog.look = this.eye(); dog.pant = 1; yield* this.wait(1.6); dog.pant = 0;
  }

  /** Una pappa cucinata da te: via la ciotola con una manata, giù il piatto, e poi si vede che cosa ne pensa. */
  *dine(kind) {
    const { dog, io } = this, { room, care } = io, T = room.serve, [bx, bz] = SPOTS.bowl, ux = -0.88, uz = 0.47, r = (dog.L * 0.45 + dog.H * 1.5) * dog.size + 0.05, p = this.pour = { plate: true, dx: 0, dy: 0, drop: 0, stop: false, step: 0 }, bowlAt = V(0, 0, 0);
    this.table = true; T.reset(); room.bowl(null, 0); dog.joy = 1; dog.look = V(bx, 0.3, bz); const run = this.go(bx + ux * (r + 0.3), bz + uz * (r + 0.3), 1.5); let there = false, idle = 0;
    const settle = () => { if (!there && run.next().done) there = true; if (there) { dog.pose = 'sit'; if ((idle += this.dt) > 5) { idle = 0; io.sound('whine'); } } };
    while (!p.stop && Math.hypot(p.dx, p.dy) < 42) { const k = Math.exp(-this.dt * 1.5); p.dx *= k; p.dy *= k; settle(); yield; }
    if (p.stop) { this.pour = null; this.table = false; dog.look = null; dog.tilt = 0.3; yield* this.wait(1); dog.tilt = 0; return; }
    const how = care.home.plated ? ['via', 'via', 'trottola', 'cappello'][Math.random() * 4 | 0] : 'via'; care.home.plated = (care.home.plated || 0) + 1; T.launch(p.dx, p.dy, how, dog); p.step = 1; dog.yap = 0.2;
    for (let t = 0; t < 1; t += this.dt) { settle(); dog.look = bowlAt.copy(T.where()); if (how === 'cappello' && t > 0.86) { dog.look = this.eye(); dog.joy = 0; } yield; }
    if (how === 'cappello') { io.say(`Cappello nuovo per ${care.name}!`); dog.tilt = 0.3; yield* this.wait(0.9); dog.tilt = 0; }
    T.raise(io.plate(kind)); io.say('Ora posa il piatto: portalo giù con il dito.'); p.step = 2; dog.joy = 1; let low = 0;
    while (p.drop < 1 && !p.stop) { low += (p.drop - low) * Math.min(1, this.dt * 14); T.hold(low, this.dt); settle(); dog.look = bowlAt.copy(T.plateAt).setY(0.1 + 0.5 * (1 - low)); yield; }
    for (; low < 0.995; low = Math.min(1, low + this.dt * 5)) { T.hold(low, this.dt); yield; } T.hold(1, 0); io.sound('clink'); this.pour = null; care.serve(kind); io.changed();
    const bad = kind === 'poltiglia' && care.trait.habit !== 'food', name = care.name;
    yield* this.go(bx + ux * r, bz + uz * r, 0.8); yield* this.turn(bx, bz, 0.08); dog.look = null; dog.pose = 'eat';
    if (bad) { // annusa, ci ripensa, assaggia e ne lascia metà
      dog.jaw = 0; for (let i = 0; i < 2; i++) { io.sound('sniff'); yield* this.wait(0.6); } dog.pose = 'stand'; yield* this.turn(this.eye().x, this.eye().z); dog.look = this.eye(); dog.joy = 0; dog.tilt = 0.4; io.sound('whine'); io.say(`${name} annusa la poltiglia e ti guarda perplesso.`); yield* this.wait(2);
      dog.tilt = 0; dog.look = null; yield* this.turn(bx, bz, 0.08); dog.pose = 'eat'; yield* this.wait(0.5);
    }
    this.plateOf = kind; const sour = this.sour = care.taste(kind) === 'no' ? this.pick('meh', 3) : -1, half = bad || sour === 0 || sour === 2, E = half ? 2.4 : 5, eats = half ? 0.5 : 1; let pace = 1; const rush = care.taste(kind) === 'si'; let awe = !bad && kind !== 'poltiglia'; const hate = care.trait.hates === kind;
    for (let t = 0, m = 0; t < E; t += this.dt * pace) {
      dog.jaw = 0.4 + Math.sin(t * 15) * 0.4; T.eat(eats * Math.max(0, t - 0.4) / (E - 0.4)); care.give('fame', this.dt * pace * 50 * eats / E); if ((m -= this.dt * (pace > 1 ? 2.4 : 1)) < 0) { m = 0.32; io.sound('munch'); }
      if (pace > 2) { T.nudge(Math.sin(t * 19) * this.dt * 0.12, Math.cos(t * 23) * this.dt * 0.12); dog.joy = 1; }
      if (awe && t > 1.3) { awe = false; yield* this.suspense(bx, bz); if (hate) break; if (rush) { io.sound('bark'); pace = 3; } else if (sour === 1) { dog.joy = 0; pace = 1.9; } dog.jaw = 0; dog.pose = 'eat'; }
      yield;
    }
    if (!hate) T.eat(eats); care.bladder = Math.min(95, care.bladder + 25); dog.jaw = 0; yield* this.react(kind); io.changed();
  }

  /** Il primo boccone: si blocca e ti guarda. Com'è andata si capisce solo dopo. */
  *suspense(bx, bz) {
    const { dog, io } = this, eye = this.eye(); dog.jaw = 0; dog.pose = 'stand'; dog.joy = 0.3; this.focus = 1; yield* this.turn(eye.x, eye.z); dog.look = eye;
    for (let t = 0, m = 0; t < 1.1; t += this.dt) { dog.jaw = 0.12 + Math.sin(t * 13) * 0.12; if ((m -= this.dt) < 0) { m = 0.3; io.sound('munch'); } yield; } dog.jaw = 0;
    io.say('...'); for (let t = 0; t < 1.7; t += this.dt) { dog.tilt = t < 0.8 ? 0 : 0.28; yield; } dog.tilt = 0; dog.look = null; if (this.io.care.trait.hates !== this.plateOf) { this.focus = 0; dog.joy = 1; yield* this.turn(bx, bz, 0.1); }
  }

  /** Che cosa ne pensa di quello che ha mangiato: conta il piatto e conta com'è venuto. */
  *react(kind) {
    const { dog, io } = this, { care } = io, name = care.name, stars = care.home.tasty[kind] || 1, T = io.room.serve, you = function* (b) { dog.pose = 'stand'; dog.jaw = 0; yield* b.turn(b.eye().x, b.eye().z); dog.look = b.eye(); };
    if (kind === 'crocchette') { yield* you(this); dog.pose = 'sit'; dog.pant = 1; io.hearts(2); yield* this.wait(1.6); return; }
    const tidy = function* (b, how) { T.clear(how); T.unhat(); yield* b.wait(how === 'opa' ? 1.3 : 0.7); T.home(); yield* b.wait(0.8); b.table = false; };
    if (kind === 'poltiglia') {
      if (care.trait.habit === 'food') { yield* you(this); dog.pose = 'sit'; dog.pant = 1; io.hearts(3); io.say(`Poltiglia? ${name} ha pulito il piatto lo stesso. È proprio un golosone.`); yield* this.wait(1.4); io.sound('burp'); dog.jaw = 1; yield* this.wait(0.6); dog.jaw = 0; yield* tidy(this, 'su'); return; }
      // Le dà le spalle e prova a sotterrarla
      dog.pose = 'stand'; dog.joy = 0; const y0 = dog.root.rotation.y; for (let t = 0; t < 0.8; t += this.dt) { dog.root.rotation.y = y0 + Math.sin(t * 24) * 0.14; yield; } dog.root.rotation.y = y0; yield* this.turn(this.pos.x * 2 - SPOTS.bowl[0], this.pos.z * 2 - SPOTS.bowl[1]);
      io.say(`${name} prova a sotterrarla. Forse questi ingredienti non vanno insieme.`); const y1 = dog.root.rotation.y; for (let t = 0, n = 0; t < 2.2; t += this.dt) { dog.gait += this.dt * 26; this.run = 0.9; dog.root.rotation.y = y1 + Math.sin(t * 16) * 0.05; if (t > n) { n += 0.28; io.sound('brush'); } T.nudge(this.dt * 0.13, -this.dt * 0.05); yield; }
      yield* you(this); dog.pose = 'sit'; io.sound('whine'); yield* this.wait(1.4); yield* tidy(this, 'su'); return;
    }
    if (care.trait.hates === kind) { const first = !care.loathed; care.loathed = true; dog.joy = 0; yield* this.yuck(dishOf(kind).name.toLowerCase(), first); yield* tidy(this, 'su'); dog.pose = 'sit'; dog.pant = 1; yield* this.wait(1.2); return; }
    const love = care.trait.loves === kind, first = love && !care.loved, what = dishOf(kind).name.toLowerCase(); if (love) care.loved = true;
    care.give('coccole', [4, 10, 18][stars - 1] * (love ? 2 : 1)); dog.joy = 0.4 + stars * 0.2;
    if (love) { yield* you(this); io.hearts(12); io.say(first ? `Hai scoperto il piatto preferito di ${name}: ${what}!` : `Il suo piatto preferito! ${name} è al settimo cielo.`); yield* this.bliss(); yield* tidy(this, 'opa'); io.say('Opa! Per un piatto così si festeggia.'); dog.pose = 'sit'; dog.pant = 1; yield* this.wait(1.6); return; }
    const taste = care.taste(kind);
    if (taste === 'no') { yield* this.meh(name); if (this.sour !== 1) { io.say('Gli avanzi si buttano. La prossima volta andrà meglio.'); T.clear('su'); yield* this.wait(1.6); } }
    else if (taste === 'si') yield* this.yum();
    else if (stars === 3) { // lo lecca così tanto che il piatto scappa
      for (let t = 0, m = 0; t < 2.6; t += this.dt) { dog.pose = 'eat'; dog.jaw = 0.25 + Math.sin(t * 17) * 0.25; if ((m -= this.dt) < 0) { m = 0.24; io.sound('lap'); } if (t > 0.6 && t < 2) { const a = dog.root.rotation.y, d = this.dt * 0.12; T.nudge(Math.sin(a) * d, Math.cos(a) * d); this.pos.x += Math.sin(a) * d; this.pos.z += Math.cos(a) * d; dog.gait += this.dt * 6; this.run = 0.3; } yield; }
      yield* you(this); io.hearts(10); io.say(`${name} ha leccato il piatto fino a farlo brillare!`); io.sound('bark'); for (let t = 0; t < 1.4; t += this.dt) { dog.pose = Math.floor(t * 4) % 2 ? 'bow' : 'stand'; yield; }
    } else if (stars === 2) { yield* you(this); dog.pose = 'sit'; yield* this.wait(0.8); io.sound('burp'); dog.look = V(this.pos.x, 2, this.pos.z + 1.4); dog.jaw = 1; yield* this.wait(0.55); dog.jaw = 0; dog.look = this.eye(); io.hearts(6); io.say(`A ${name} è piaciuto. Direi che si è sentito.`); yield* this.wait(1.2);
    } else { yield* you(this); dog.pose = 'sit'; io.hearts(3); io.say(`${name} ha mangiato, ma si può fare di meglio.`); for (const a of [0.35, -0.3]) { dog.tilt = a; yield* this.wait(0.8); } dog.tilt = 0; }
    const clue = care.hint(kind);
    if (clue) { yield* this.wait(1.2); dog.look = this.eye(); io.sound(clue === 'si' ? 'alert' : 'whine'); dog.tilt = 0.4; io.say(clue === 'si' ? `Wow, a ${name} piace un sacco! Però... manca qualcosa.` : `Uhm. Qui dentro c'è qualcosa che a ${name} non va giù.`); yield* this.wait(2.4); dog.tilt = 0; }
    yield* tidy(this, 'su'); dog.pose = 'sit'; dog.pant = 1; yield* this.wait(1.4);
  }

  /** Il piatto preferito: una festa diversa ogni volta. */
  *bliss() {
    const { dog, io } = this, name = io.care.name, kind = this.pick('bliss', 4), x0 = this.pos.x, z0 = this.pos.z; dog.pant = 1; dog.joy = 1; yield* this.wait(1.3); this.party = true;
    if (kind === 0) { // sviene
      io.sound('howl'); dog.look = V(this.pos.x, 3, this.pos.z + 0.6); dog.pose = 'sit'; yield* this.wait(1.3); dog.pose = 'lie'; dog.shut = 1; yield* this.wait(0.35); io.sound('land'); dog.pose = 'belly'; dog.joy = 0; dog.pant = 0; yield* this.wait(1.2); io.say(`${name} è svenuto dalla bontà.`); yield* this.wait(1.8); for (let i = 0; i < 3; i++) { io.hearts(3); yield* this.wait(0.5); } dog.shut = 0; dog.joy = 1; dog.pose = 'lie'; yield* this.wait(0.4); io.sound('bark');
    } else if (kind === 1) { // parte a razzo
      dog.look = null; dog.pant = 0; io.sound('bark'); io.say(`${name} è partito a razzo!`); for (const [x, z] of [[-1.3, 1.5], [0.1, 1.3], [-0.5, 1.9], [-1.4, 0.8], [-0.6, 1.2]]) yield* this.go(x, z, 2.5, 0.2);
      yield* this.turn(this.eye().x - 2, this.eye().z); for (let i = 0; i < 2; i++) { dog.pose = 'bow'; yield* this.wait(0.3); dog.pose = 'stand'; io.sound('hop'); for (let t = 0; t < 1; t += this.dt / 0.7) { dog.hop = Math.sin(t * Math.PI) * 0.62; dog.flip = t * t * (3 - 2 * t); yield; } dog.hop = dog.flip = 0; io.sound('land'); } yield* this.go(x0, z0, 1.6);
    } else if (kind === 3) { yield* this.flips(name);
    } else { // balla in piedi
      dog.pose = 'su'; io.groove(); io.say(`${name} balla per te. O per il cuoco. Che poi sei tu.`); const a = dog.root.rotation.y; for (let t = 0, n = 0; t < 4.2; t += this.dt) { dog.root.rotation.y = a + Math.sin(t * 6) * 0.4 + (t > 1.6 && t < 2.5 ? (t - 1.6) / 0.9 * Math.PI * 2 : 0); if (t > n) { n += 0.9; io.hearts(2); } yield; }
    }
    this.party = false; dog.look = this.eye(); yield* this.turn(this.eye().x, this.eye().z);
  }
  /** A caso, ma mai due volte di fila la stessa. La prima volta tocca all'ultima dell'elenco. */
  pick(what, n) { const h = this.io.care.home, was = (h.last ||= {})[what]; let k = was === undefined ? n - 1 : was; while (was !== undefined && k === was) k = Math.random() * n | 0; h.last[what] = k; return k; }

  /** Non gli piace, ma non è terribile: ne lascia metà e ti guarda male o sposta il piatto con la zampa, oppure lo finisce e ci fa sopra una puzzetta (`sour`, vedi `dine`). */
  *meh(name) {
    const { dog, io } = this, T = io.room.serve, [bx, bz] = SPOTS.bowl, eye = this.eye(); dog.joy = 0; dog.jaw = 0; dog.look = null;
    if (this.sour === 0) { // l'occhiataccia
      dog.pose = 'stand'; yield* this.turn(eye.x, eye.z); dog.look = eye; this.focus = 2; yield* this.wait(0.7); dog.cross = 1; io.sound('grumble'); io.say(`${name} ne ha lasciato metà. E ti guarda male.`); yield* this.wait(2.2);
      this.focus = 1; dog.look = V(bx, 0, bz); yield* this.wait(0.9); dog.look = eye; yield* this.wait(1.4); this.focus = 0; dog.look = null; io.sound('grumble'); yield* this.turn(this.pos.x * 2 - bx, this.pos.z * 2 - bz, 0.1); dog.pose = 'sit'; yield* this.wait(1.3); dog.cross = 0;
    } else if (this.sour === 2) { // si mette dietro al piatto e te lo rispinge con la zampa, un colpetto alla volta
      const r = dog.L * dog.size * 0.5 + 0.3, a = 0.16, w = 0.3 + dog.R * dog.size; dog.pose = 'stand'; yield* this.go(bx - w, bz - 0.1, 0.9, 0.12); yield* this.go(bx - Math.sin(a) * r, bz - Math.cos(a) * r, 0.9); yield* this.turn(bx, bz, 0.05); this.focus = 4; dog.cross = 0.6; dog.look = V(bx, 0, bz); yield* this.wait(0.7);
      for (const far of [0.07, 0.07, 0.16]) {
        dog.look = eye; yield* this.wait(0.75); dog.pose = 'zampa'; yield* this.wait(0.16); io.sound('slide'); for (let t = 0; t < 0.3; t += this.dt) { const d = far * this.dt / 0.3; T.nudge(Math.sin(a) * d, Math.cos(a) * d); yield; }
        yield* this.wait(0.12); dog.pose = 'stand'; if (far < 0.1) for (let t = 0; t < 0.25; t += this.dt) { const d = far * this.dt / 0.25; this.pos.x += Math.sin(a) * d; this.pos.z += Math.cos(a) * d; dog.gait += this.dt * 7; this.run = 0.3; yield; }
      }
      io.say(`No, grazie. ${name} ti ridà il piatto.`); yield* this.wait(1.5); dog.cross = 0; dog.pose = 'sit'; dog.look = eye; yield* this.wait(0.5);
    } else { // la puzzetta
      const F = this.feast = makeFeast(dog, io.room.scene), r = (dog.L * 0.45 + dog.H * 1.5) * dog.size + 0.05, long = (dog.L * 0.5 + dog.H * 1.4) * dog.size, ux = long > 0.62 ? 0.25 : 0.7, uz = -Math.sqrt(1 - ux * ux), over = dog.L * dog.size * 0.5 + 0.27, w = 0.27 + dog.R * dog.size; dog.pose = 'stand'; this.focus = 3;
      // gira intorno al piatto, senza metterci le zampe, e si ferma appena oltre
      yield* this.go(bx - 0.714 * w, bz - 0.7 * w, 0.85, 0.12); yield* this.go(bx + ux * over, bz + uz * over, 0.75); yield* this.turn(this.pos.x + ux, this.pos.z + uz, 0.06);
      dog.look = eye; yield* this.wait(0.6); dog.shut = 1; for (let t = 0; t < 0.5; t += this.dt) { dog.tilt = Math.sin(t * 40) * 0.05; yield; }
      io.sound('toot'); F.puff(); for (let t = 0; t < 0.7; t += this.dt) { dog.tilt = Math.sin(t * 60) * 0.04; yield; }
      dog.tilt = 0; dog.shut = 0; dog.joy = 0.8; yield* this.wait(0.4); dog.pant = 1; io.say(`Ecco che cosa ne pensa ${name}.`); yield* this.wait(1.5); this.focus = 0; dog.look = null; dog.pant = 0; yield* this.go(bx - 0.88 * r, bz + 0.47 * r, 1); yield* this.turn(eye.x, eye.z); dog.look = eye; dog.pose = 'sit';
    }
  }
  /** Gli piace, anche se non è il preferito: dopo il primo boccone l'ha divorato in un lampo (`rush`, vedi `dine`). */
  *yum() {
    const { dog, io } = this, eye = this.eye(); dog.jaw = 0; dog.joy = 1; dog.look = null; dog.pose = 'stand'; yield* this.turn(eye.x, eye.z, 0.1); dog.look = eye; io.hearts(6); io.say('Divorato in un lampo!'); dog.pant = 1; yield* this.wait(0.9);
    dog.pant = 0; io.sound('burp'); dog.jaw = 1; yield* this.wait(0.5); dog.jaw = 0; dog.pose = 'sit'; dog.pant = 1; yield* this.wait(1);
  }
  /** Due capriole all'indietro dalla felicità. */
  *flips(name) {
    const { dog, io } = this, [bx, bz] = SPOTS.bowl, eye = this.eye(), r = (dog.L * 0.45 + dog.H * 1.5) * dog.size + 0.4, x0 = this.pos.x, z0 = this.pos.z; dog.look = null; dog.pant = 0; dog.pose = 'stand';
    yield* this.go(bx - 0.88 * r, bz + 0.47 * r, 1.4); yield* this.turn(eye.x - 1.6, eye.z, 0.1); dog.look = eye; io.sound('bark'); io.say(`${name} fa i salti di gioia!`); yield* this.wait(0.5); dog.look = null;
    for (let i = 0; i < 2; i++) { dog.pose = 'bow'; yield* this.wait(0.3); dog.pose = 'stand'; io.sound('hop'); for (let t = 0; t < 1; t += this.dt / 0.7) { dog.hop = Math.sin(t * Math.PI) * 0.62; dog.flip = t * t * (3 - 2 * t); yield; } dog.hop = dog.flip = 0; io.sound('land'); io.hearts(3); }
    yield* this.go(x0, z0, 1.4); yield* this.turn(eye.x, eye.z); dog.look = eye; dog.pose = 'sit'; dog.pant = 1; yield* this.wait(0.6);
  }

  /** Il piatto che detesta: tiene il boccone in bocca, diventa viola, e alla fine lo sputa. Non gli succede niente. */
  *yuck(what, first) {
    const { dog, io } = this, name = io.care.name, mood = dog.moodU.value, F = this.feast = makeFeast(dog, io.room.scene), eye = this.eye(); io.sound('gulp'); this.focus = 2;
    for (let t = 0; t < 0.45; t += this.dt) { mood.y = Math.min(1, t / 0.4); yield; } mood.y = 1; dog.look = eye; yield* this.wait(1.1); io.sound('gloom');
    const tint = function* (b, len, to) { const from = mood.x; for (let t = 0; t < len; t += b.dt) { mood.x = from + (to - from) * t / len; yield; } mood.x = to; };
    for (const dx of [-1.6, 1.6]) { dog.look = V(eye.x + dx, 0.75, eye.z); yield* tint(this, 0.75, mood.x + 0.3); } dog.look = eye; yield* tint(this, 0.8, 0.85); io.say(`${name} fa finta di niente.`); yield* tint(this, 1.5, 1);
    for (let t = 0; t < 1; t += this.dt) { mood.y = 1.05 + Math.sin(t * 30) * 0.1; dog.tilt = Math.sin(t * 34) * 0.05; yield; } dog.tilt = 0; dog.look = null; this.focus = 1; yield* this.turn(this.pos.x - 0.32, this.pos.z + 1, 0.1); yield* this.wait(0.4);
    dog.look = V(this.pos.x - 0.32, 0.35, this.pos.z + 1); mood.y = 1.25; yield* this.wait(0.25); mood.y = 0; dog.jaw = 1; io.sound('spit'); F.spit(dishOf(this.plateOf).broth); yield* tint(this, 0.45, 0); dog.jaw = 0; yield* this.wait(0.9);
    dog.look = eye; yield* this.turn(eye.x, eye.z); dog.pose = 'sit'; dog.pant = 1; this.focus = 0; io.say(first ? `Hai scoperto il piatto che ${name} detesta: ${what}.` : `${what[0].toUpperCase() + what.slice(1)}: a ${name} proprio non piace.`); yield* this.wait(2.4);
  }

  /** Non ha capito: inclina la testa da una parte e dall'altra. */
  *puzzled() {
    const { dog, io } = this; yield* this.turn(this.eye().x, this.eye().z, 0.1); dog.look = this.eye(); dog.pose = 'sit'; dog.pant = 0; io.huh(); io.sound('yip');
    for (const a of [0.45, -0.45, 0.3]) { dog.tilt = a; yield* this.wait(0.75); } dog.tilt = 0; yield* this.wait(0.3);
  }

  /** Movimento del dito sulla scatola: su e giù fa cadere le crocchette. */
  shake(dy, dx = 0) {
    const p = this.pour; if (!p) return;
    if (p.plate) { if (p.step === 0) { p.dx += dx; p.dy += dy; } else if (p.step === 2) p.drop = Math.max(0, Math.min(1, p.drop + dy * 0.0052)); return; }
    p.to = Math.max(-0.14, Math.min(0.2, p.to - dy * 0.0022)); p.level = Math.min(1, p.level + Math.abs(dy) * 0.00045);
    if ((p.noise = (p.noise || 0) + Math.abs(dy)) > 55) { p.noise = 0; this.io.sound('shake'); }
  }

  throwBall(x, z) {
    const b = this.io.room.toy.ball, T = 0.75, from = V(-0.2, 0.85, 3.6); this.putDown(); this.io.grab(this.io.toy('palla'), 'sotto'); b.position.copy(from);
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
    yield* this.go(rnd(-0.5, 0.1), 1.45, 1.9, 0.08); yield* this.turn(this.eye().x, this.eye().z);
    this.putDown(); this.ball = { v: V(0, 0.3, 0.35) }; dog.pose = 'bow'; dog.look = this.eye(); dog.pant = 1; io.sound('bark'); io.hearts(2);
    io.care.give('gioco', 16); io.changed(); this.busy = false; yield* this.wait(3.5);
  }

  physics(dt) {
    const s = this.ball, b = this.io.room.toy.ball;
    if (!s || this.held === b) return;
    s.v.y -= 6 * dt; b.position.addScaledVector(s.v, dt);
    b.rotation.x += s.v.z * dt * 9; b.rotation.z -= s.v.x * dt * 9;
    const g = 0.075; this.avoid(b.position, 0.06, SOLID);
    if (b.position.y < g) { b.position.y = g; if (s.v.y < -0.7) this.io.sound('bounce'); s.v.y = Math.abs(s.v.y) > 0.5 ? -s.v.y * 0.5 : 0; const f = Math.exp(-dt * 2.2); s.v.x *= f; s.v.z *= f; if (s.live) { s.v.x *= 0.5; s.v.z *= 0.5; s.live = false; } }
    for (const [k, lo, hi] of [['x', AREA.x0 - 0.05, AREA.x1 + 0.2], ['z', AREA.z0 - 0.1, AREA.z1 + 0.05]]) {
      if (b.position[k] < lo && s.v[k] < 0 || b.position[k] > hi && s.v[k] > 0 && !(k === 'z' && s.live)) s.v[k] *= -0.4;
    }
  }

  /** Da vicino: si siede davanti a te e si gode le attenzioni. */
  *near() {
    const { dog } = this;
    dog.look = this.eye(); dog.joy = 0.7; dog.pose = 'stand';
    if (this.yard) yield* this.go(Math.max(YARD.x0 + 0.45, Math.min(YARD.x0 + 1.1, this.pos.x)), Math.max(SPOTS.door[1] - 0.6, Math.min(SPOTS.door[1] + 0.6, this.pos.z)), 1.4);
    else if (this.pos.x < -0.75 || this.pos.x > 0.3 || this.pos.z < -0.3) yield* this.go(Math.max(-0.5, Math.min(0.1, this.pos.x)), Math.max(0.1, this.pos.z), 1);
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

  /** Esegue un comando; con `did` nullo ti guarda senza aver capito. */
  *trick(did, done) {
    const { dog, io } = this;
    yield* this.turn(this.eye().x, this.eye().z, 0.1);
    dog.pose = 'stand'; dog.look = this.eye(); dog.pant = 0; yield* this.wait(0.35); dog.joy = 0.8;
    if (!did) { done(); yield* this.puzzled(); return; }
    if (did === 'parla') { dog.pose = 'sit'; for (let i = 0; i < 3; i++) { io.sound('bark'); yield* this.wait(0.6); } done(); yield* this.wait(1.6); }
    else if (did === 'gira') {
      dog.look = null; for (let t = 0; t < 1.7; t += this.dt) { dog.root.rotation.y += this.dt * Math.PI * 4 / 1.7; dog.gait += this.dt * 16; this.run = 0.8; yield; }
      dog.look = this.eye(); dog.pose = 'sit'; done(); yield* this.wait(2);
    } else if (did === 'bang') {
      dog.pose = 'lie'; const y0 = dog.root.rotation.y; for (let t = 0; t < 0.35; t += this.dt) { dog.root.rotation.y = y0 + 1.3 * t / 0.35; yield; }
      dog.pose = 'belly'; dog.shut = 1; dog.joy = 0; yield* this.wait(1.1); done(); yield* this.wait(2.4); dog.shut = 0; dog.joy = 1; dog.pose = 'lie'; yield* this.wait(0.5); yield* this.turn(this.eye().x, this.eye().z); dog.pose = 'sit'; yield* this.wait(0.8);
    } else if (did === 'rotola') {
      dog.pose = 'lie'; const y0 = dog.root.rotation.y;
      for (let t = 0; t < 0.45; t += this.dt) { dog.root.rotation.y = y0 + 1.3 * t / 0.45; yield; }
      dog.pose = 'belly'; yield* this.wait(1); done(); yield* this.wait(0.8); dog.pose = 'lie'; yield* this.wait(0.6); dog.pose = 'stand'; yield* this.turn(this.eye().x, this.eye().z); dog.pose = 'sit'; yield* this.wait(1.6);
    } else { dog.pose = { seduto: 'sit', zampa: 'paw', giu: 'lie' }[did]; yield* this.wait(0.6); done(); yield* this.wait(2.4); }
    dog.shut = 0;
  }
}
