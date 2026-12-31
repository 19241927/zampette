// Il guinzaglio: una corda vera, fatta di tanti punti con un peso. Pende, si appoggia a terra e gira attorno al cane invece di attraversarlo.
import * as THREE from 'three';
import { mat, mesh, group } from './shapes.js';

const N = 26, SIDES = 6, FINE = 2, RINGS = (N - 1) * FINE + 1, THICK = 0.0115, H = 1 / 90;
const V = () => new THREE.Vector3(), a0 = V(), a1 = V(), ab = V(), q = V(), n = V(), t = V(), u = V(), w = V(), AXIS = new THREE.Vector3(0, Math.sin(1), Math.cos(1)), FRONT = new THREE.Vector3(0, -Math.cos(1), Math.sin(1));

/** Le forme semplici che riempiono un cane: busto, collo e testa. Sono in coordinate del mondo. */
export function solids(dog, out = []) {
  const s = dog.size, put = (i, bone, y0, z0, y1, z1, r) => { const c = out[i] ??= { a: V(), b: V(), r: 0 }; c.a.set(0, y0, z0); c.b.set(0, y1, z1); bone.localToWorld(c.a); bone.localToWorld(c.b); c.r = r * s; };
  const { R, L, H: K, nl } = dog; dog.root.updateMatrixWorld(true);
  put(0, dog.body, R * 0.04, -L * 0.42, R * 0.04, L * 0.36, R * 1.04); put(1, dog.neck, 0, 0, Math.sin(1) * nl, Math.cos(1) * nl, Math.min(R, K) * 0.86); put(2, dog.head, 0, -K * 0.12, -K * 0.05, K * 0.5, K * 0.98); return out;
}
/** Quanto un punto è lontano dalla superficie (negativo: dentro). In `n` resta la direzione per uscire. */
export function depth(p, c) {
  ab.subVectors(c.b, c.a); const k = Math.max(0, Math.min(1, q.subVectors(p, c.a).dot(ab) / (ab.lengthSq() || 1))); n.copy(p).sub(ab.multiplyScalar(k).add(c.a)); const d = n.length(); n.multiplyScalar(1 / (d || 1)); return d - c.r;
}

export { n as exit };
export function makeRope(scene, color) {
  const at = Array.from({ length: N }, V), old = Array.from({ length: N }, V), pos = new Float32Array(RINGS * SIDES * 3), nor = new Float32Array(RINGS * SIDES * 3), idx = [];
  for (let i = 0; i < RINGS - 1; i++) for (let j = 0; j < SIDES; j++) { const a = i * SIDES + j, b = i * SIDES + (j + 1) % SIDES; idx.push(a, b, a + SIDES, b, b + SIDES, a + SIDES); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
  const m = mesh(scene, g, mat(color, { flatShading: false, roughness: 0.75 })); m.frustumCulled = false; m.receiveShadow = false;
  const hook = mesh(scene, new THREE.TorusGeometry(0.017, 0.005, 6, 14), mat('#e9d9a8', { metalness: 0.5, roughness: 0.35, flatShading: false })); hook.castShadow = false;
  let ready = false, long = 1, left = 0, ang = null, girth = null;

  /** Dove si aggancia: l'anello scorre attorno al collare e guarda sempre verso la mano. */
  function clip(dog, hand, dt, out) {
    if (!girth || girth.dog !== dog || girth.size !== dog.size) { // quanto è largo il collo, da tutti i lati
      const along = dog.nl * 0.42, [, ny, nz] = dog.neckRest, r = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; let r = dog.R * 0.2; for (let k = 0; k < 40; k++) { const x = Math.sin(a) * r, y = AXIS.y * along + FRONT.y * Math.cos(a) * r, z = AXIS.z * along + FRONT.z * Math.cos(a) * r, d = dog.shape(x, y + ny, z + nz); if (d > -0.0005) break; r += Math.max(0.0008, -d * 0.7); } return r + dog.H * 0.1; });
      girth = { dog, size: dog.size, along, r };
    }
    w.copy(hand); dog.neck.worldToLocal(w); w.addScaledVector(AXIS, -girth.along); const want = Math.atan2(w.x, w.dot(FRONT)); if (ang === null) ang = want; const d = Math.atan2(Math.sin(want - ang), Math.cos(want - ang)); ang += d * Math.min(1, dt * 7);
    const f = ((ang / (Math.PI * 2)) % 1 + 1) % 1 * 16, i = Math.floor(f) % 16, r = girth.r[i] + (girth.r[(i + 1) % 16] - girth.r[i]) * (f % 1);
    out.copy(AXIS).multiplyScalar(girth.along).addScaledVector(FRONT, Math.cos(ang) * r); out.x += Math.sin(ang) * r; return dog.neck.localToWorld(out);
  }
  function draw() {
    // Curva morbida tra i punti, con un anello di vertici ogni mezzo segmento
    let k = 0; u.set(0, 1, 0);
    for (let i = 0; i < RINGS; i++) {
      const s = Math.min(N - 2, Math.floor(i / FINE)), f = i / FINE - s, A = at[Math.max(0, s - 1)], B = at[s], C = at[s + 1], D = at[Math.min(N - 1, s + 2)], f2 = f * f, f3 = f2 * f;
      const c0 = -0.5 * f3 + f2 - 0.5 * f, c1 = 1.5 * f3 - 2.5 * f2 + 1, c2 = -1.5 * f3 + 2 * f2 + 0.5 * f, c3 = 0.5 * f3 - 0.5 * f2; q.set(0, 0, 0).addScaledVector(A, c0).addScaledVector(B, c1).addScaledVector(C, c2).addScaledVector(D, c3);
      t.copy(C).sub(B); if (f < 0.01) t.add(B).sub(A); t.normalize(); u.addScaledVector(t, -u.dot(t)); if (u.lengthSq() < 1e-6) u.set(1, 0, 0).addScaledVector(t, -t.x); u.normalize(); w.crossVectors(t, u);
      for (let j = 0; j < SIDES; j++, k += 3) { const a = j / SIDES * Math.PI * 2, x = Math.cos(a), y = Math.sin(a); for (let e = 0; e < 3; e++) { const c = u.getComponent(e) * x + w.getComponent(e) * y; nor[k + e] = c; pos[k + e] = q.getComponent(e) + c * THICK; } }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  }
  return {
    at, m,
    /** `hand`: dove la tieni; `max`: lunghezza massima; `taut`: 0–1, quanto è tesa; `avoid`: forme da non attraversare. */
    update(dt, dog, hand, max, taut, avoid, on) {
      m.visible = hook.visible = on; if (!on) { ready = false; return; } clip(dog, hand, dt || 1, a1); a0.copy(hand); const far = a0.distanceTo(a1), want = Math.min(max, far * (1.16 - taut * 0.15) + 0.06 * (1 - taut));
      hook.position.copy(a1); hook.lookAt(hand); hook.rotateY(Math.PI / 2);
      if (!ready || at[0].distanceTo(a0) > 1.2 || at[N - 1].distanceTo(a1) > 1.2) { ready = true; long = want; for (let i = 0; i < N; i++) { at[i].copy(a0).lerp(a1, i / (N - 1)); at[i].y += Math.sin(i / (N - 1) * Math.PI) * 0.05; old[i].copy(at[i]); } }
      long += (want - long) * Math.min(1, dt * 9); long = Math.max(long, far * 1.005); left = Math.min(left + dt, H * 5); const rest = long / (N - 1);
      const b0 = at[0].clone(), b1 = at[N - 1].clone(), steps = Math.floor(left / H); left -= steps * H;
      for (let s = 1; s <= steps; s++) {
        for (let i = 1; i < N - 1; i++) { const p = at[i], o = old[i], x = p.x, y = p.y, z = p.z, k = p.y < 0.03 ? 0.8 : 0.965; p.x += (x - o.x) * k; p.y += (y - o.y) * k - 6.5 * H * H; p.z += (z - o.z) * k; o.set(x, y, z); }
        at[0].copy(b0).lerp(a0, s / steps); at[N - 1].copy(b1).lerp(a1, s / steps);
        for (let it = 0; it < 14; it++) {
          for (let e = 0; e < N - 1; e++) { const i = it % 2 ? N - 2 - e : e, p = at[i], r = at[i + 1]; ab.subVectors(r, p); const d = ab.length() || 1e-6, c = (d > rest ? d - rest : (d - rest) * 0.04) / d, wa = i === 0 ? 0 : 1, wb = i === N - 2 ? 0 : 1, sum = wa + wb || 1; p.addScaledVector(ab, c * wa / sum); r.addScaledVector(ab, -c * wb / sum); }
          if (it % 2) for (let i = 1; i < N - 1; i++) { const p = at[i]; q.copy(at[i - 1]).add(at[i + 1]).multiplyScalar(0.5).sub(p); p.addScaledVector(q, 0.16); } // un po' di rigidità: niente pieghe a zigzag
          if (it % 3 === 1 || it === 13) for (let i = 1; i < N - 1; i++) { const p = at[i]; if (p.y < 0.016) p.y = 0.016; for (const c of avoid) { if (c.neck && i > N - 4) continue; const d = depth(p, c) - THICK * 1.5; if (d < 0) { if (c.over) p.y -= d; else p.addScaledVector(n, -d); } } }
        }
      }
      if (!steps) { at[0].copy(a0); at[N - 1].copy(a1); } draw();
    },
    drop() { scene.remove(m, hook); g.dispose(); hook.geometry.dispose(); },
  };
}

/** La maniglia che hai in mano: un'asola di stoffa, con la cucitura. */
export function makeHandle(scene, color) {
  const g = group(scene); g.scale.setScalar(0.78); const c = mat(color, { flatShading: false, roughness: 0.75 }), pts = [[0, 0], [0.016, 0.022], [0.04, 0.06], [0.044, 0.1], [0.022, 0.132], [0, 0.138], [-0.022, 0.132], [-0.044, 0.1], [-0.04, 0.06], [-0.016, 0.022]].map(([x, y]) => new THREE.Vector3(x, y, 0));
  const loop = mesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 48, 0.0085, 8, true), c); loop.scale.z = 1.7; const knot = mesh(g, new THREE.CylinderGeometry(0.0135, 0.0125, 0.04, 12), mat('#fffaf0', { flatShading: false }), 0, -0.004, 0); loop.castShadow = knot.castShadow = false; return g;
}
