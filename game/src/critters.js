// Gli animaletti della passeggiata: sbucano da una cosa annusata, fanno la loro e se ne vanno.
import * as THREE from 'three';
import { cyl, mesh, group, mat, pearl } from './shapes.js';

const soft = (c, more) => mat(c, { flatShading: false, ...more }), rnd = (a, b) => a + Math.random() * (b - a);
const eye = (g, x, y, z, r = 0.008) => pearl(g, r, soft('#2b2024', { roughness: 0.2 }), x, y, z);

/** Che cosa può sbucare da ogni oggetto. */
export const LIVES = { scatola: 'topo', cestino: 'topo', pozzanghera: 'rana', vaso: 'farfalla', cespuglio: 'farfalla', foglie: 'riccio', albero: 'uccellini', posta: 'uccellini' };
/** Che cosa dice il gioco la prima volta che lo vedi, e poi. */
export const WORDS = {
  topo: ['Un topolino! Stava lì dentro e aveva molta fretta.', 'Di nuovo il topolino. Ha sempre fretta.'],
  rana: ['Una rana! Era la sua pozzanghera.', 'Cra! La rana non ha gradito.'],
  farfalla: ['Una farfalla! Forse vuole posarsi...', 'Ecco la farfalla.'],
  riccio: ['Un riccio! Faceva un pisolino sotto le foglie.', 'Il riccio cambia mucchio di foglie.'],
  scoiattolo: ['Uno scoiattolo! Scende, controlla e scappa via.', 'Rieccolo, lo scoiattolo. Sempre di corsa.'],
  uccellini: ['Tre uccellini! Volati via.', 'Gli uccellini se ne vanno offesi.'],
};

/** Una coda folta: un tubo morbido che segue i punti, largo quanto dicono i raggi, più chiaro in punta e ai bordi. */
function brush(g, points, radii, [dark, light]) {
  const line = new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q))), N = 30, K = 16, pos = [], col = [], idx = [], A = new THREE.Color(dark), B = new THREE.Color(light), C = new THREE.Color(), p = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i <= N; i++) { const u = i / N, q = u * (radii.length - 1), n = Math.min(radii.length - 2, q | 0), f = q - n, e = f * f * (3 - 2 * f), r = radii[n] + (radii[n + 1] - radii[n]) * e; line.getPoint(u, p); line.getTangent(u, d); for (let k = 0; k <= K; k++) { const a = k / K * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), tuft = 1 + 0.05 * Math.sin(a * 5 + i * 0.9); pos.push(p.x + x * r * 0.8 * tuft, p.y + y * r * d.z * -tuft, p.z + y * r * d.y * tuft); C.copy(A).lerp(B, Math.min(1, Math.max(0, u - 0.35) * 0.8 + x * x * 0.35)); col.push(C.r, C.g, C.b); } }
  for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + K + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return mesh(g, geo, fur);
}
const fur = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });

const MAKE = {
  topo(g) {
    const c = soft('#a39a98'), p = soft('#f0b3b0'), b = pearl(g, 0.055, c, 0, 0.05, 0); b.scale.set(0.8, 0.8, 1.25); const h = group(g, 0, 0.062, 0.065); pearl(h, 0.036, c, 0, 0, 0).scale.z = 1.2; pearl(h, 0.009, p, 0, -0.004, 0.045);
    for (const s of [-1, 1]) { const e = pearl(h, 0.024, c, s * 0.027, 0.032, -0.008); e.scale.z = 0.4; const i = pearl(h, 0.016, p, s * 0.027, 0.032, 0.001); i.scale.z = 0.35; eye(h, s * 0.02, 0.01, 0.03); }
    const t = mesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.04, -0.06], [0.02, 0.03, -0.11], [-0.015, 0.045, -0.16], [0.01, 0.07, -0.2]].map((q) => new THREE.Vector3(...q))), 14, 0.005, 6), p); return { t };
  },
  rana(g) {
    const c = soft('#6fb84f'), l = soft('#d9ecae'), b = pearl(g, 0.055, c, 0, 0.05, 0); b.scale.set(1.05, 0.78, 1.15); pearl(g, 0.046, l, 0, 0.038, 0.018).scale.set(1.02, 0.7, 1.1);
    for (const s of [-1, 1]) { pearl(g, 0.019, c, s * 0.03, 0.092, 0.03); eye(g, s * 0.032, 0.096, 0.043, 0.0105); const q = pearl(g, 0.03, c, s * 0.055, 0.03, -0.028); q.scale.set(0.7, 0.75, 1.4); pearl(g, 0.013, c, s * 0.048, 0.012, 0.045).scale.set(1.2, 0.6, 1.5); } return {};
  },
  farfalla(g) {
    const c = ['#f4c04f', '#6fb8c9', '#ef8fa8', '#fffaf0'][Math.random() * 4 | 0], b = cyl(g, 0.0045, 0.0045, 0.055, 6, '#43302b', 0, 0, 0); b.rotation.x = Math.PI / 2;
    const s = new THREE.Shape(); s.moveTo(0, -0.02); s.bezierCurveTo(0.05, -0.05, 0.075, -0.015, 0.03, 0); s.bezierCurveTo(0.09, 0.02, 0.07, 0.075, 0.03, 0.055); s.bezierCurveTo(0.01, 0.04, 0, 0.02, 0, 0.01);
    const geo = new THREE.ShapeGeometry(s, 10), m = soft(c, { side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.25 }), wings = [-1, 1].map((k) => { const w = group(g); const o = mesh(w, geo, m); o.rotation.x = Math.PI / 2; o.scale.set(k, 1, 1); return w; }); return { wings };
  },
  riccio(g) {
    const s = soft('#7a5a44'), f = soft('#e3c39a'), b = pearl(g, 0.08, s, 0, 0.07, -0.01); b.scale.set(1, 0.85, 1.15); const h = group(g, 0, 0.055, 0.075); pearl(h, 0.043, f, 0, 0, 0).scale.z = 1.25; pearl(h, 0.011, '#2b2024', 0, 0.004, 0.056); for (const k of [-1, 1]) { eye(h, k * 0.022, 0.018, 0.033); pearl(h, 0.013, f, k * 0.035, 0.028, 0); }
    const spike = new THREE.ConeGeometry(0.009, 0.045, 5), up = new THREE.Vector3(0, 1, 0), one = new THREE.InstancedMesh(spike, soft('#5b4030'), 70), m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(); one.frustumCulled = false;
    for (let i = 0; i < 70; i++) { const y = 1 - i / 70 * 1.15, a = i * 2.4, r = Math.sqrt(1 - y * y); v.set(Math.cos(a) * r, y, Math.sin(a) * r - 0.25).normalize(); q.setFromUnitVectors(up, v); m.compose(new THREE.Vector3(v.x * 0.085, 0.07 + v.y * 0.073, v.z * 0.095 - 0.01), q, new THREE.Vector3(1, 1, 1)); one.setMatrixAt(i, m); } g.add(one); return { h };
  },
  scoiattolo(g) {
    const c = soft('#c4622f'), l = soft('#f8e9d2'), d = soft('#8f4320'), a = group(g), b = pearl(a, 0.05, c, 0, 0.058, -0.004); b.scale.set(0.84, 1, 1.02); pearl(a, 0.038, c, 0, 0.1, 0.014).scale.set(0.84, 1.1, 0.9); pearl(a, 0.034, l, 0, 0.085, 0.024).scale.set(0.74, 1.35, 0.85);
    const h = group(a, 0, 0.15, 0.03); pearl(h, 0.036, c, 0, 0, 0).scale.set(0.95, 0.95, 1.08); pearl(h, 0.02, l, 0, -0.011, 0.026).scale.set(1.1, 0.85, 1.25); pearl(h, 0.0062, soft('#43302b'), 0, -0.003, 0.0505);
    for (const s of [-1, 1]) {
      const e = pearl(h, 0.0135, c, s * 0.021, 0.036, -0.004); e.scale.set(0.75, 1.75, 0.5); e.rotation.z = -s * 0.2; const u = mesh(h, new THREE.ConeGeometry(0.0055, 0.026, 8), d, s * 0.0255, 0.064, -0.005); u.rotation.z = -s * 0.2; pearl(h, 0.0085, l, s * 0.021, 0.034, 0.002).scale.set(0.6, 1.5, 0.4);
      eye(h, s * 0.0235, 0.007, 0.023, 0.0088); pearl(h, 0.0026, soft('#fff'), s * 0.0255, 0.0105, 0.0305); const q = pearl(a, 0.029, c, s * 0.034, 0.034, 0.004); q.scale.set(0.6, 1, 1.15); pearl(a, 0.0105, d, s * 0.03, 0.009, 0.036).scale.set(1, 0.75, 1.9); const p = pearl(a, 0.0095, c, s * 0.019, 0.096, 0.048); p.scale.set(0.9, 0.9, 1.9); p.rotation.x = 0.35;
    }
    const nut = group(a, 0, 0.097, 0.072); pearl(nut, 0.0125, soft('#c98a4a'), 0, 0, 0).scale.y = 1.2; pearl(nut, 0.0115, soft('#6b4630'), 0, 0.01, 0).scale.y = 0.6;
    const t = group(a, 0, 0.03, -0.042); brush(t, [[0, -0.004, 0.006], [0, 0.004, -0.032], [0, 0.05, -0.056], [0, 0.105, -0.046], [0, 0.15, -0.036], [0, 0.178, -0.062], [0, 0.168, -0.092]], [0.01, 0.022, 0.036, 0.041, 0.038, 0.027, 0.006], ['#c4622f', '#f0b27e']); a.scale.setScalar(1.15); return { a, t, h };
  },
  uccellini(g) {
    return { birds: [0, 1, 2].map((i) => {
      const o = group(g, rnd(-0.12, 0.12), 0.3, rnd(-0.12, 0.12)), c = soft(['#8a6a52', '#6f8fa8', '#c98a5a'][i]), b = pearl(o, 0.036, c, 0, 0, 0); b.scale.z = 1.35; pearl(o, 0.027, soft('#f3e2c8'), 0, -0.012, 0.01).scale.z = 1.3; pearl(o, 0.024, c, 0, 0.026, 0.04); const k = cyl(o, 0.0015, 0.007, 0.018, 5, '#f08a3c', 0, 0.023, 0.068); k.rotation.x = Math.PI / 2; for (const s of [-1, 1]) eye(o, s * 0.014, 0.032, 0.054, 0.005);
      const wings = [-1, 1].map((s) => { const w = group(o, s * 0.025, 0.012, 0); const q = pearl(w, 0.03, c, s * 0.035, 0, -0.005); q.scale.set(1.4, 0.18, 0.8); return w; }); return { o, wings, a: rnd(-0.5, 0.5), v: rnd(0.9, 1.3), wait: i * 0.13 };
    }) };
  },
};

/**
 * Fa sbucare un animaletto da qui. `step(dt, cane)` lo muove e dice falso quando se n'è andato;
 * `on` riceve 'nose' quando la farfalla si posa sul naso.
 */
export function spawn(scene, kind, x, z, on, yard) {
  const g = group(scene, x, 0, z), k = MAKE[kind](g), home = Math.sign(x) || 1; if (yard) g.scale.setScalar(1.15); let t = 0, done = false, sat = 0; g.traverse((o) => { if (o.isMesh) o.castShadow = kind !== 'farfalla'; });
  const go = {
    topo(dt) { // attraversa di corsa la strada, si ferma un attimo sul bordo del marciapiede
      const stop = t > 0.55 && t < 1.15, v = stop ? 0 : 1.9; g.rotation.y = Math.PI / 2 + (stop ? Math.sin(t * 16) * 0.5 : Math.sin(t * 9) * 0.12); g.position.x += v * dt; g.position.y = (g.position.x > 1.36 ? -0.11 : 0) + (stop ? 0 : Math.abs(Math.sin(t * 30)) * 0.012); return g.position.x < 5.5;
    },
    rana() { // tre salti verso il prato
      const n = Math.floor(t / 0.62), u = t / 0.62 - n, h = Math.min(1, u / 0.62); if (n !== k.n) { k.n = n; k.x = g.position.x; } g.rotation.y = -Math.PI / 2 - 0.25; g.position.x = k.x - 0.46 * h; g.position.y = Math.sin(h * Math.PI) * 0.24; g.scale.set(1.2, 1.2 * (1 + Math.sin(h * Math.PI) * 0.25), 1.2); return g.position.x > -2.6;
    },
    farfalla(dt, dog) {
      const a = Math.sin(t * (sat && t - sat < 1.9 ? 5 : 24)) * 0.9 + 0.25; k.wings[0].rotation.z = -a; k.wings[1].rotation.z = a; const nose = dog.mouth.getWorldPosition(new THREE.Vector3()); nose.y += dog.H * dog.size * 0.55;
      if (!sat) { const u = Math.min(1, dt * (0.8 + t * 1.3)); g.position.lerp(nose, u); g.position.x += Math.sin(t * 5) * dt * 0.5; g.position.y += Math.cos(t * 7) * dt * 0.45 + dt * 0.12; if (t > 1.2 && g.position.distanceTo(nose) < 0.07) { sat = t; on('nose'); } if (t > 7) sat = t - 2; }
      else if (t - sat < 1.9) g.position.lerp(nose, Math.min(1, dt * 16)); else { g.position.x -= dt * (0.7 + Math.sin(t * 4) * 0.5); g.position.y += dt * (0.75 + Math.cos(t * 6) * 0.5); g.position.z -= dt * 0.5; } g.rotation.y = Math.sin(t * 1.7) * 0.8; return g.position.y < 3 && t < 16;
    },
    riccio(dt) { // se ne va piano piano verso il prato, con le sue gambette
      const shy = t < 1; k.h.position.z = 0.075 - (shy ? 0.05 * (1 - t) : 0); g.rotation.y = -Math.PI / 2 + Math.sin(t * 2) * 0.12; if (!shy) g.position.x -= dt * 0.2; g.position.y = shy ? 0 : Math.abs(Math.sin(t * 9)) * 0.006; g.rotation.z = shy ? 0 : Math.sin(t * 9) * 0.05; g.scale.setScalar(1.25); return g.position.x > -2;
    },
    scoiattolo(dt, dog) { // giù dal tronco a testa in giù, uno sguardo in giro, poi via: in giardino torna sull'albero, per strada attraversa
      const down = 0.9, side = yard ? -0.24 : 0.2, far = yard ? 0.85 : 0.5, look = down + 0.7, { a } = k; k.t.rotation.x = Math.sin(t * 7) * 0.12;
      if (t < down) { const u = t / down; g.position.set(x + side, 1.25 * (1 - u), z); g.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2; a.rotation.x = Math.PI / 2 * (1 - Math.max(0, u - 0.85) / 0.15); return true; } a.rotation.x = 0;
      const hop = (v) => { g.position.y = Math.abs(Math.sin(t * 11)) * 0.075; a.rotation.x = Math.cos(t * 11) * 0.22; return v * dt; };
      if (t < look) { g.position.x += Math.sign(side) * hop(far / 0.7); if (yard) { g.position.z -= dt; g.rotation.y = -Math.PI * 0.75; } return true; }
      const near = Math.hypot(dog.root.position.x - g.position.x, dog.root.position.z - g.position.z); if (!k.go && (t > look + (yard ? 4.5 : 1.3) || (near < 0.75 && t > look + 0.6))) k.go = t;
      if (!k.go) { g.position.y = 0; k.h.rotation.y = Math.sin(t * 3) * 0.7; g.rotation.y += Math.sin(t * 1.3) * dt; return true; } k.h.rotation.y = 0;
      if (!yard) { g.rotation.y = Math.PI / 2; g.position.x += hop(1.7); return g.position.x < 5.5; }
      const dx = x + side - g.position.x, dz = z - g.position.z, d = Math.hypot(dx, dz); if (d > 0.04 && !k.up) { const m = Math.min(hop(2), d); g.rotation.y = Math.atan2(dx, dz); g.position.x += dx / d * m; g.position.z += dz / d * m; return true; } k.up = 1; g.position.y += dt * 1.7; g.rotation.y = Math.PI / 2; a.rotation.x = -Math.PI / 2; return g.position.y < 1.6;
    },
    uccellini(dt) { for (const b of k.birds) { if (t < b.wait) continue; b.o.position.y += dt * b.v * 1.3; b.o.position.x += dt * (b.a - home * 0.5); b.o.position.z -= dt * b.v; b.o.rotation.y = Math.PI + b.a; const f = Math.sin(t * 34 + b.a * 9); b.wings[0].rotation.z = -f; b.wings[1].rotation.z = f; } return t < 3.2; },
  }[kind];
  return { kind, g, step(dt, dog) { t += dt; if (!done && !go(dt, dog)) { done = true; g.removeFromParent(); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); } return !done; } };
}

/** Gli schizzi delle pozzanghere: gocce che saltano e ricadono. */
export function makeSplash(scene, [one1, two] = ['#8a6a4e', '#9fcadb']) {
  const N = 46, one = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.016, 1), new THREE.MeshStandardMaterial({ roughness: 0.3 }), N), bits = Array.from({ length: N }, () => ({ t: 0, p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), s: 1 })), m = new THREE.Matrix4(), c = new THREE.Color(); one.frustumCulled = false; one.visible = false; scene.add(one); for (let i = 0; i < N; i++) one.setColorAt(i, c.set(i % 3 ? one1 : two)); let live = false;
  return {
    burst(x, z, n = 22, k = 1) { live = one.visible = true; for (const b of bits) { if (b.t > 0) continue; if (n-- <= 0) return; const a = Math.random() * 6.3, r = rnd(0.35, 1.1) * k; b.t = 1; b.s = rnd(0.5, 1.5); b.p.set(x + Math.cos(a) * 0.08, 0.03, z + Math.sin(a) * 0.08); b.v.set(Math.cos(a) * r, rnd(1, 2.3) * Math.sqrt(k), Math.sin(a) * r); } },
    step(dt) { if (!live) return; live = false; bits.forEach((b, i) => { if (b.t > 0) { live = true; b.v.y -= 7 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < 0.01) b.t = 0; } m.makeScale(b.s, b.s, b.s).setPosition(b.p); if (b.t <= 0) m.makeScale(0, 0, 0); one.setMatrixAt(i, m); }); one.instanceMatrix.needsUpdate = true; if (!live) one.visible = false; },
  };
}
