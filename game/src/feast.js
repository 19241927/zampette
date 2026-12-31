// Quello che compare intorno al cane quando un piatto è troppo buono (o troppo cattivo): il boccone sputato, lo sbuffo.
import * as THREE from 'three';
import { mesh, group, mat } from './shapes.js';

const soft = (c, x) => mat(c, { flatShading: false, ...x }), clear = (g) => { g.removeFromParent(); g.traverse((o) => o.geometry && o.geometry.dispose()); };
/** `scene`: la stanza dove si trova; `step(dt)` muove tutto, `end()` toglie tutto subito. */
export function makeFeast(dog, scene) {
  const things = [], add = (g, step) => { things.push({ g, step, t: 0 }); return g; };
  const api = {
    step(dt) { for (let i = things.length - 1; i >= 0; i--) { const q = things[i]; q.t += dt; if (q.step(q.t, dt) === false) { clear(q.g); things.splice(i, 1); } } },
    end() { for (const q of things) clear(q.g); things.length = 0; },
    /** Il boccone sputato: parte dal muso e finisce per terra. */
    spit(color) {
      const m = dog.mouth.getWorldPosition(new THREE.Vector3()), a = dog.root.rotation.y;
      for (let i = 0; i < 10; i++) { const g = group(scene, m.x, m.y, m.z); mesh(g, new THREE.IcosahedronGeometry(0.014 + 0.016 * Math.random(), 1), soft(i % 3 ? color : '#e8a04c')); const s = 0.4 + Math.random() * 0.4, w = a + (Math.random() - 0.5) * 0.4, v = new THREE.Vector3(Math.sin(w) * s, 1.1 + Math.random() * 0.7, Math.cos(w) * s); add(g, (t, dt) => { if (g.position.y > 0.016 || v.y > 0) { v.y -= 6.5 * dt; g.position.addScaledVector(v, dt); g.rotation.x += dt * 8; if (g.position.y < 0.016) { g.position.y = 0.016; v.set(0, 0, 0); } } if (t > 5.5) g.scale.setScalar(Math.max(0.001, 1 - (t - 5.5) * 2)); if (t > 6) return false; }); }
    },
    /** La puzzetta: uno sbuffo bianco con le scie, che spunta col rumore e svanisce. */
    puff() {
      const a = dog.root.rotation.y, S = dog.size, p = dog.root.position, back = dog.L * S * 0.56, x = p.x - Math.sin(a) * back, z = p.z - Math.cos(a) * back, y = p.y + (dog.leg + dog.R * 0.7) * S, k = 0.8 + S * 0.7, g = group(scene, x, y, z), m = soft('#f6fafc', { emissive: '#cfe0ea', emissiveIntensity: 0.35 }), line = soft('#d5e3ec', { emissive: '#b9cfdd', emissiveIntensity: 0.4 });
      g.rotation.y = a + Math.PI; for (const [cy, cx, l] of [[0.045, 0, 0.13], [0, 0.02, 0.17], [-0.045, 0, 0.12]]) { const c = mesh(g, new THREE.ConeGeometry(0.013, l, 8), line, cx, cy, l / 2 + 0.01); c.rotation.x = -Math.PI / 2; }
      for (const [cx, cy, cz, r] of [[0, 0, 0.2, 0.052], [0.02, 0.055, 0.225, 0.042], [-0.02, -0.045, 0.22, 0.038], [0.03, 0.015, 0.275, 0.044], [-0.03, 0.04, 0.27, 0.034]]) mesh(g, new THREE.SphereGeometry(r, 16, 12), m, cx, cy, cz);
      add(g, (t) => { const u = t / 1, s = u < 0.18 ? u / 0.18 * 1.12 : u < 0.6 ? 1.12 - Math.min(0.12, (u - 0.18)) : 1 - (u - 0.6) / 0.4; g.scale.setScalar(Math.max(0.001, s * k)); g.position.set(x - Math.sin(a) * u * 0.07, y + u * 0.03, z - Math.cos(a) * u * 0.07); if (u >= 1) return false; });
    },
  };
  return api;
}
