// A tavola: la ciotola vola via con una manata e al suo posto arriva il piatto che hai cucinato.
import * as THREE from 'three';
import { mesh, group, mat } from './shapes.js';
import { china, dishUp } from './chef.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), SIZE = 1.18, FAST = new THREE.Quaternion();
/** `bowl`: la ciotola, che sta dentro a `parent`; `sound(nome)`. */
export function makeServe(parent, bowl) {
  const seat = bowl.position.clone(), hold = group(parent, seat.x, 0, seat.z), v = V(0, 0, 0), spin = V(0, 0, 0), at = V(0, 0, 0), shards = [], from = V(0, 0, 0), away = V(0, 0, 0), turn = new THREE.Quaternion(), flat = new THREE.Quaternion();
  let mode = 'casa', t = 0, dog = null, plate = null, sway = 0, slide = V(0, 0, 0), toss = 0, bounces = 0; hold.visible = false;
  const say = (n) => api.sound && api.sound(n);
  const seatBowl = () => { if (bowl.parent !== parent) parent.add(bowl); bowl.position.copy(seat); bowl.quaternion.identity(); bowl.scale.setScalar(1); mode = 'casa'; dog = null; };
  const api = {
    sound: null, get mode() { return mode; }, get plate() { return plate; },
    /** Dove si trova la ciotola adesso, per seguirla con gli occhi. */
    where: () => bowl.getWorldPosition(at),
    /** Tutto com'era, di colpo. */
    reset() { seatBowl(); for (const s of shards) s.m.removeFromParent(); shards.length = 0; if (plate) plate.g.removeFromParent(); plate = null; hold.visible = false; toss = 0; },
    /** La manata. `how`: 'via' vola lontano, 'trottola' gira sul posto, 'cappello' finisce in testa al cane. */
    launch(dx, dy, how, who) {
      dog = who; const n = Math.hypot(dx, dy) || 1, x = dx / n, z = dy / n; mode = how; t = 0; bounces = 0; from.copy(bowl.position); turn.copy(bowl.quaternion); say('clang');
      if (how === 'via') { v.set(x * 2.3, 2.1, z * 1.3 - 0.3); spin.set(z * 11, 5, -x * 13); } else if (how === 'trottola') { v.set(x * 0.95, 1.1, z * 0.5 - 0.25); spin.set(0, 24, 0); }
    },
    /** Il piatto in mano; `u`: quanto l'hai già abbassato. */
    raise(data) { plate = { g: group(hold) }; china(plate.g); plate.food = dishUp(plate.g, data); hold.visible = true; plate.g.scale.setScalar(SIZE); slide.set(0, 0, 0); plate.g.rotation.set(0, 0, 0); this.hold(0, 0); },
    hold(u, dt) { if (!plate) return; sway += dt; plate.g.position.set(0, 0.01 + 0.52 * (1 - u), 0); plate.g.rotation.set(0.12 * (1 - u) + Math.sin(sway * 2.1) * 0.03 * (1 - u), 0, Math.sin(sway * 1.6) * 0.05 * (1 - u)); },
    eat(f) { if (plate) plate.food.eat(f); },
    /** Il piatto scappa mentre lo lecca. */
    nudge(x, z) { if (plate) { plate.g.position.x += x; plate.g.position.z += z; } },
    get plateAt() { return plate ? plate.g.getWorldPosition(V(0, 0, 0)) : null; },
    /** Finito: 'opa' vola via (verso dx, dz) e va in mille pezzi, 'su' lo riprendi tu. */
    clear(how, dx = 0.45, dz = 0.55) { if (plate) { away.set(dx, 0, dz); toss = how === 'opa' ? 1 : 2; t = 0; from.copy(plate.g.position); if (how === 'opa') say('hop'); } },
    /** La ciotola torna al suo posto con un saltello. */
    home() {
      if (mode === 'casa') return; if (bowl.parent !== parent) parent.attach(bowl); from.copy(bowl.position); turn.copy(bowl.quaternion); mode = 'torna'; t = 0;
    },
    unhat() { if (mode !== 'testa') return; parent.attach(bowl); bowl.scale.setScalar(1); v.set(1.2, 1.5, 0.6); spin.set(5, 3, -8); mode = 'via'; bounces = 0; },
    step(dt) {
      if (mode === 'casa' && !plate && !shards.length) return; t += dt;
      if (mode === 'via' || mode === 'trottola') {
        v.y -= 7 * dt; bowl.position.addScaledVector(v, dt); const s = spin.length(); if (s > 0.01) bowl.quaternion.premultiply(FAST.setFromAxisAngle(at.copy(spin).divideScalar(s), s * dt));
        const w = bowl.position; for (const [k, lo, hi] of [['x', -1.25, 1.5], ['z', -0.35, 1.75]]) if ((w[k] < lo && v[k] < 0) || (w[k] > hi && v[k] > 0)) { v[k] *= -0.55; say('clang'); }
        const up = at.set(0, 1, 0).applyQuaternion(bowl.quaternion).y, low = up > 0.5 ? 0 : up < -0.5 ? 0.14 : 0.1; // dritta, rovesciata o su un fianco
        if (w.y < low) { w.y = low; if (v.y < -0.5) { say(bounces++ ? 'cling' : 'clang'); v.y *= -0.45; v.x *= 0.72; v.z *= 0.72; spin.multiplyScalar(0.62); } else { v.y = 0; v.x *= Math.exp(-dt * 3); v.z *= Math.exp(-dt * 3); if (mode === 'via') { spin.multiplyScalar(Math.exp(-dt * 6)); flat.setFromUnitVectors(at.set(0, 1, 0).applyQuaternion(bowl.quaternion), V(0, up >= 0 ? 1 : -1, 0)).multiply(bowl.quaternion); bowl.quaternion.slerp(flat, Math.min(1, dt * 7)); } else { spin.multiplyScalar(Math.exp(-dt * 1.1)); const lean = Math.min(0.3, spin.y * 0.02); bowl.quaternion.setFromAxisAngle(V(0, 1, 0), t * 15).multiply(FAST.setFromAxisAngle(V(1, 0, 0), spin.y > 0.6 ? lean : 0)); } } }
      } else if (mode === 'cappello') { // sale, si capovolge e atterra sulla testa
        const u = Math.min(1, t / 0.85), h = parent.worldToLocal(dog.headAt().setY(dog.headAt().y + dog.H * dog.size * 0.95)); bowl.position.lerpVectors(from, h, u); bowl.position.y += Math.sin(u * Math.PI) * 0.62; bowl.quaternion.setFromAxisAngle(V(1, 0, 0), u * Math.PI * 3);
        if (u === 1) { say('bonk'); const H = dog.H, s = Math.max(0.72, Math.min(1.1, H * dog.size * 1.1 / 0.15)) / dog.size; dog.head.add(bowl); bowl.scale.setScalar(s); bowl.position.set(0, H * 0.42 + 0.14 * s, -H * 0.05); bowl.quaternion.setFromEuler(new THREE.Euler(Math.PI + 0.1, 0, 0.16)); mode = 'testa'; dog.yap = 0.25; }
      } else if (mode === 'torna') { const u = Math.min(1, t / 0.6); bowl.position.lerpVectors(from, seat, u); bowl.position.y += Math.sin(u * Math.PI) * 0.4; bowl.quaternion.copy(turn).slerp(flat.identity(), u); if (u === 1) { say('clang'); seatBowl(); } }
      if (toss && plate) {
        const g = plate.g; if (toss === 1) { const u = t / 0.95; const q = 0.22 * (1 - (1 - u) * (1 - u)); g.position.set(from.x + away.x * q, from.y + Math.max(0, 3.5 * u * (1 - u)), from.z + away.z * q); g.rotation.x = away.z * u * Math.PI * 4; g.rotation.z = -away.x * u * Math.PI * 4; if (u >= 1) smash(g.position); }
        else { const u = Math.min(1, t / 0.55); g.position.y = from.y + u * u * 0.8; g.scale.setScalar(SIZE * (1 - u * u)); if (u === 1) drop(); }
      }
      for (let i = shards.length; i--;) { const s = shards[i]; s.t += dt; s.v.y -= 6 * dt; s.m.position.addScaledVector(s.v, dt); if (s.m.position.y < 0.012) { s.m.position.y = 0.012; s.v.set(s.v.x * 0.5, -s.v.y * 0.3, s.v.z * 0.5); s.w *= 0.4; s.m.rotation.x *= 0.5; } s.m.rotation.y += s.w * dt; s.m.rotation.x += s.w * 0.6 * dt; if (s.t > 1.5) s.m.scale.setScalar(Math.max(0.001, 1 - (s.t - 1.5) * 2)); if (s.t > 2) { s.m.removeFromParent(); shards.splice(i, 1); } }
    },
  };
  function drop() { plate.g.removeFromParent(); plate = null; toss = 0; hold.visible = false; }
  function smash(p) {
    say('smash'); const white = mat('#fffdf8', { flatShading: true, side: THREE.DoubleSide }), blue = mat('#7ba0b5', { side: THREE.DoubleSide });
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 0.05 : 0.11, m = mesh(parent, new THREE.CylinderGeometry(0.035 + (i % 3) * 0.012, 0.03, 0.008, 3 + (i % 2)), i % 5 ? white : blue, seat.x + p.x + Math.cos(a) * r, 0.05, seat.z + p.z + Math.sin(a) * r); m.scale.set(1.4, 1, 0.8); shards.push({ m, t: 0, v: V(Math.cos(a) * (0.5 + Math.random()), 1.2 + Math.random() * 1.3, Math.sin(a) * (0.5 + Math.random() * 0.7)), w: 6 + Math.random() * 10 }); }
    drop();
  }
  return api;
}
