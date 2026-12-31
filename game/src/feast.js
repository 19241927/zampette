// Quello che compare intorno al cane quando un piatto è troppo buono (o troppo cattivo): il piatto che torna su, la polvere.
import * as THREE from 'three';
import { mesh, group, mat } from './shapes.js';

const soft = (c, x) => mat(c, { flatShading: false, ...x }), clear = (g) => { g.removeFromParent(); g.traverse((o) => o.geometry && o.geometry.dispose()); };
/** `scene`: la stanza dove si trova; `step(dt)` muove tutto, `end()` toglie tutto subito. */
export function makeFeast(dog, scene) {
  const things = [], add = (g, step) => { things.push({ g, step, t: 0 }); return g; };
  const api = {
    step(dt) { for (let i = things.length - 1; i >= 0; i--) { const q = things[i]; q.t += dt; if (q.step(q.t, dt) === false) { clear(q.g); things.splice(i, 1); } } },
    end() { for (const q of things) clear(q.g); things.length = 0; },
    /** Un pezzetto del piatto che torna su: dalla bocca al punto (x, z) sul pavimento. */
    pour(x, z, color) {
      const m = dog.mouth.getWorldPosition(new THREE.Vector3()), r = () => (Math.random() - 0.5) * 0.12, tx = x + r(), tz = z + r(), g = group(scene, m.x, m.y, m.z); mesh(g, new THREE.IcosahedronGeometry(0.022 + 0.01 * Math.random(), 1), soft(['#cdbf6a', '#cdbf6a', color][Math.random() * 3 | 0]));
      add(g, (t) => { const u = t / 0.28; if (u >= 1) return false; g.position.set(m.x + (tx - m.x) * u, m.y * (1 - u * u), m.z + (tz - m.z) * u); });
    },
    /** Sbuffi di polvere per terra, quando corre e quando atterra. */
    dust(x, z, n) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.random(), g = group(scene, x, 0.03, z), far = 0.08 + 0.16 * Math.random(); mesh(g, new THREE.SphereGeometry(0.024 + 0.016 * Math.random(), 8, 6), soft('#fff6e4')); add(g, (t) => { const u = t / 0.5; g.position.set(x + Math.cos(a) * far * u, 0.03 + u * 0.06, z + Math.sin(a) * far * u); g.scale.setScalar(Math.max(0.001, 1 - u)); if (u >= 1) return false; }); } },
  };
  return api;
}
