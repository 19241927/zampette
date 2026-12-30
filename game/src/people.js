// I padroni degli altri cani: persone low poly che camminano, tengono il guinzaglio e battono il tempo.
import * as THREE from 'three';
import { box, cyl, ball, mesh, group } from './shapes.js';

const any = (l) => l[Math.random() * l.length | 0];
export function makeOwner() {
  const g = new THREE.Group(), skin = any(['#f1c7a3', '#d9a077', '#a56f4a', '#7d5136']), hair = any(['#43302b', '#7a4a2c', '#d9a24a', '#c9c4bd', '#a5432f']), top = any(['#e8674f', '#f4c04f', '#6d9f8f', '#4a90c4', '#8b67b0', '#ef8fa8']), low = any(['#4a5a7a', '#5b4a43', '#6b7a5e', '#37505c']), shoe = any(['#fffaf0', '#b8432f', '#43302b']);
  const body = group(g, 0, 0.8, 0), legs = [-1, 1].map((s) => { const l = group(g, s * 0.085, 0.8, 0); cyl(l, 0.075, 0.06, 0.72, 7, low, 0, -0.36, 0); box(l, 0.1, 0.08, 0.22, shoe, 0, -0.75, 0.045); return l; });
  const t = cyl(body, 0.155, 0.135, 0.52, 8, top, 0, 0.27, 0); t.scale.z = 0.72; if (Math.random() < 0.4) { const k = cyl(body, 0.14, 0.24, 0.3, 9, top, 0, -0.08, 0); k.scale.z = 0.8; }
  cyl(body, 0.05, 0.05, 0.1, 7, skin, 0, 0.56, 0); const head = group(body, 0, 0.72, 0); const f = ball(head, 0.13, skin, 0, 0, 0, 2); f.scale.y = 1.12; ball(head, 0.022, skin, 0, -0.01, 0.13, 0); for (const s of [-1, 1]) ball(head, 0.016, '#43302b', s * 0.045, 0.02, 0.118, 1);
  const h = ball(head, 0.142, hair, 0, 0.035, -0.028, 1); h.scale.set(1.02, 1.05, 0.98); const style = Math.random(); if (style < 0.3) ball(head, 0.07, hair, 0, 0.17, -0.06, 1); else if (style < 0.55) box(head, 0.24, 0.26, 0.08, hair, 0, -0.1, -0.1); else if (style < 0.8) { cyl(head, 0.13, 0.145, 0.08, 10, any(['#3f8577', '#e2503c', '#f4c04f']), 0, 0.115, 0); box(head, 0.18, 0.02, 0.12, '#43302b', 0, 0.09, 0.15); }
  const arms = [-1, 1].map((s) => { const a = group(body, s * 0.18, 0.48, 0); cyl(a, 0.048, 0.042, 0.26, 7, top, 0, -0.12, 0); const b = group(a, 0, -0.25, 0); cyl(b, 0.04, 0.034, 0.24, 7, skin, 0, -0.11, 0); ball(b, 0.045, skin, 0, -0.24, 0, 1); return { a, b, hand: group(b, 0, -0.25, 0) }; });
  let step = 0, go = 0; g.scale.setScalar(0.97 + Math.random() * 0.08);
  return {
    g, hand: arms[0].hand,
    /** `v`: a che velocità cammina; `beat`: battuta della musica, se sta guardando la battaglia; `glad`: esulta. */
    update(dt, v, beat = null, glad = 0) {
      step += v * dt * 5.4; go += (Math.min(1, v) - go) * Math.min(1, dt * 7); const s = Math.sin(step) * 0.5 * go; legs[0].rotation.x = s; legs[1].rotation.x = -s; body.position.y = 0.8 - Math.abs(s) * 0.03;
      const [L, R] = arms; L.a.rotation.x = -0.45 - s * 0.1; L.b.rotation.x = -0.75; R.a.rotation.set(s * 0.9, 0, 0); R.b.rotation.x = -0.25; g.position.y = 0; body.rotation.z = 0; head.rotation.x = 0.12;
      if (beat !== null) { const w = Math.sin(beat * Math.PI); body.rotation.z = w * 0.07; body.position.y = 0.8 + Math.abs(w) * 0.015; head.rotation.x = Math.abs(w) * 0.16; R.a.rotation.set(glad ? -2.7 + w * 0.25 : -0.9, 0, glad ? 0.3 : 0); R.b.rotation.x = glad ? -0.2 : -0.7 + w * 0.4; if (glad) g.position.y = Math.abs(w) * 0.09; }
    },
  };
}
