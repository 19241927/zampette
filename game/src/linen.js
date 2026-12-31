// Asciugamani e spugne: stoffa vera che si posa sul cane, col pelo di spugna, e spugne che si schiacciano.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mat, mesh, group, cyl } from './shapes.js';
import { solids, depth, exit } from './rope.js';

export const TOWELS = { azzurro: ['Azzurro', '#8ec6e6', '#ffffff'], righe: ['A righe', '#fff6e6', '#ef8d78'], zampine: ['Zampine', '#a5d6b8', '#fffaf0'], nuvola: ['Nuvola', '#f8cfd8', '#ffffff', 1.9], orsetto: ['Orsetto', '#f6e3c0', '#bf8656', 1.35] };
export const SPONGES = { classica: ['Classica', '#ffd45e', '#5fb8a8'], cuore: ['Cuore', '#f58f9c', '#ffd9de'], nuvola: ['Nuvola', '#a8d8f0', '#ffffff'], zampa: ['Zampetta', '#f6a861', '#ffe6c8'] };

let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, cache = {};
const canvas = (n, draw, extra) => { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return Object.assign(t, extra); };
const pad = (x, X, Y, s, c) => { x.fillStyle = c; x.beginPath(); x.ellipse(X, Y + s * 0.25, s * 0.5, s * 0.4, 0, 0, 7); x.fill(); for (const [a, b] of [[-0.55, -0.15], [-0.2, -0.5], [0.2, -0.5], [0.55, -0.15]]) { x.beginPath(); x.ellipse(X + a * s, Y + b * s, s * 0.17, s * 0.22, a * 0.5, 0, 7); x.fill(); } };
/** Il disegno dell'asciugamano, col bordo tessuto. */
const print = (k) => (cache['t' + k] ??= canvas(256, (x, n) => {
  const [, a, b] = TOWELS[k]; x.fillStyle = a; x.fillRect(0, 0, n, n); x.fillStyle = b;
  if (k === 'righe') for (let i = 0; i < 6; i++) x.fillRect(0, i * n / 6 + 10, n, 20); else if (k === 'zampine') for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) pad(x, (i + 0.5 + (j % 2 ? 0.25 : -0.25)) * n / 4, (j + 0.5) * n / 4, 27, b);
  else if (k === 'azzurro' || k === 'orsetto') for (const y of [n * 0.09, n * 0.15, n * 0.83, n * 0.89]) x.fillRect(0, y, n, 8);
  if (k === 'nuvola') for (let i = 0; i < 26; i++) { const X = rnd() * n, Y = rnd() * n; x.globalAlpha = 0.5; for (const [d, r] of [[-11, 8], [0, 12], [12, 9]]) { x.beginPath(); x.arc(X + d, Y, r, 0, 7); x.fill(); } x.globalAlpha = 1; }
  for (let i = 0; i < 5200; i++) { x.fillStyle = rnd() < 0.5 ? '#ffffff22' : '#5a3a2a12'; x.fillRect(rnd() * n, rnd() * n, 2, 2); } // le asole della spugna
}));
/** I ricciolini: puntini sparsi, più piccoli man mano che si sale. */
const curls = () => (cache.curls ??= canvas(128, (x, n) => { x.fillStyle = '#000'; x.fillRect(0, 0, n, n); for (let i = 0; i < 620; i++) { const X = rnd() * n, Y = rnd() * n, r = 2.2 + rnd() * 2, g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, '#fff'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); } }, { colorSpace: THREE.NoColorSpace }));
/** Uno strato di pelo: la stessa forma, un po' più in fuori e un po' più rada. */
const terry = (k, layer, dense) => (cache[`m${k}${layer}${dense}`] ??= (() => {
  const m = new THREE.MeshStandardMaterial({ map: print(k), roughness: 1, emissive: '#ffffff', emissiveMap: print(k), emissiveIntensity: 0.2 }); if (!layer) { m.color.set('#f1ecea'); return m; }
  m.color.setScalar(0.92 + layer * 0.05); m.alphaTest = 0.12 + layer * 0.16; const h = layer * 0.0019 * (TOWELS[k][3] || 1);
  m.onBeforeCompile = (s) => { s.uniforms.curls = { value: curls() }; s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${h.toFixed(5)};`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D curls;').replace('#include <map_fragment>', `#include <map_fragment>\ndiffuseColor.a = texture2D(curls, vMapUv * ${dense.toFixed(1)}).r;`); };
  m.customProgramCacheKey = () => `terry${h}${dense}`; return m;
})());
const fuzzy = (parent, g, k, dense) => [0, 1, 2, 3].map((l) => { const m = mesh(parent, g, terry(k, l, dense)); m.castShadow = !l; return m; });

/** Asciugamano piegato (per il negozio e per lo scaffale). */
export function foldedTowel(k, w = 0.17) {
  const g = new THREE.Group(); [[1, 0.026, 0], [0.985, 0.026, 0.0275], [0.96, 0.024, 0.0545]].forEach(([s, h, y], i) => { const b = new RoundedBoxGeometry(w * s, h, w * 0.74 * s, 4, h * 0.48); for (const m of fuzzy(g, b, k, 2.5)) { m.position.set(i % 2 ? 0.002 : 0, y + h / 2, 0); } });
  if (k === 'orsetto') for (const s of [-1, 1]) { const e = mesh(g, new THREE.SphereGeometry(0.02, 14, 10), mat(TOWELS.orsetto[1], { flatShading: false }), s * w * 0.32, 0.084, -w * 0.2); e.scale.set(1, 1.1, 0.6); const q = mesh(g, new THREE.SphereGeometry(0.012, 12, 8), mat(TOWELS.orsetto[2], { flatShading: false }), s * w * 0.32, 0.084, -w * 0.2 + 0.009); q.scale.z = 0.5; } return g;
}
/** Asciugamano appeso a una barra. */
export function hungTowel(k) { const g = new THREE.Group(), a = new RoundedBoxGeometry(0.34, 0.5, 0.03, 4, 0.014), b = new RoundedBoxGeometry(0.33, 0.36, 0.026, 4, 0.012); for (const m of fuzzy(g, a, k, 3)) m.position.set(0, -0.23, 0.03); for (const m of fuzzy(g, b, k, 3)) m.position.set(0, -0.16, -0.004); return g; }

const NX = 17, NY = 15, HSTEP = 1 / 60, v = () => new THREE.Vector3();
/** L'asciugamano che usi: una rete di punti che cade, si appoggia al cane e segue la mano. */
export function makeTowel(scene, k, size) {
  const W = 0.5 * size, D = 0.44 * size, n = NX * NY, at = Array.from({ length: n }, v), old = Array.from({ length: n }, v), nor = Array.from({ length: n }, v), T = 0.0065 * size, links = [], id = (i, j) => j * NX + i, dx = W / (NX - 1), dy = D / (NY - 1);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = id(i, j); if (i + 1 < NX) links.push([a, id(i + 1, j), dx, 1]); if (j + 1 < NY) links.push([a, id(i, j + 1), dy, 1]); if (i + 1 < NX && j + 1 < NY) { const d = Math.hypot(dx, dy); links.push([a, id(i + 1, j + 1), d, 0.35], [id(i + 1, j), id(i, j + 1), d, 0.35]); } if (i + 2 < NX) links.push([a, id(i + 2, j), dx * 2, 0.16]); if (j + 2 < NY) links.push([a, id(i, j + 2), dy * 2, 0.16]); }
  // Due facce e il bordo arrotondato
  const rim = []; for (let i = 0; i < NX; i++) rim.push(id(i, 0)); for (let j = 1; j < NY; j++) rim.push(id(NX - 1, j)); for (let i = NX - 2; i >= 0; i--) rim.push(id(i, NY - 1)); for (let j = NY - 2; j > 0; j--) rim.push(id(0, j));
  const total = n * 2 + rim.length, pos = new Float32Array(total * 3), nr = new Float32Array(total * 3), uv = new Float32Array(total * 2), idx = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) for (const f of [0, n]) { uv[(id(i, j) + f) * 2] = i / (NX - 1); uv[(id(i, j) + f) * 2 + 1] = j / (NY - 1); }
  rim.forEach((a, r) => { uv[(n * 2 + r) * 2] = uv[a * 2]; uv[(n * 2 + r) * 2 + 1] = uv[a * 2 + 1]; });
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = id(i, j), b = id(i + 1, j), c = id(i, j + 1), d = id(i + 1, j + 1); idx.push(a, c, b, b, c, d, a + n, b + n, c + n, b + n, d + n, c + n); }
  rim.forEach((a, r) => { const b = rim[(r + 1) % rim.length], ra = n * 2 + r, rb = n * 2 + (r + 1) % rim.length; idx.push(a, b, ra, b, rb, ra, ra, rb, a + n, rb, b + n, a + n); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  const root = group(scene); for (const m of fuzzy(root, g, k, 6)) { m.frustumCulled = false; m.receiveShadow = true; }
  const ears = k === 'orsetto' ? [3, NX - 4].map((i) => { const e = group(root); const o = mesh(e, new THREE.SphereGeometry(0.036 * size, 18, 12), mat(TOWELS.orsetto[1], { flatShading: false })); o.scale.set(1, 1, 0.55); const q = mesh(e, new THREE.SphereGeometry(0.022 * size, 14, 10), mat(TOWELS.orsetto[2], { flatShading: false }), 0, 0, 0.012 * size); q.scale.z = 0.6; return { e, a: id(i, 0), b: id(i, 1) }; }) : [];
  const t1 = v(), t2 = v(), d = v(); side = new THREE.Vector3(1, 0, 0), up = new THREE.Vector3(0, 1, 0), lap = v(), along = v(); let left = 0, shapes = null;
  function normals() { for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { t1.subVectors(at[id(Math.min(NX - 1, i + 1), j)], at[id(Math.max(0, i - 1), j)]); t2.subVectors(at[id(i, Math.min(NY - 1, j + 1))], at[id(i, Math.max(0, j - 1))]); nor[id(i, j)].crossVectors(t2, t1).normalize(); } }
  function draw() {
    normals(); const put = (o, p, m, s) => { pos[o * 3] = p.x + m.x * s; pos[o * 3 + 1] = p.y + m.y * s; pos[o * 3 + 2] = p.z + m.z * s; };
    for (let a = 0; a < n; a++) { const m = nor[a]; put(a, at[a], m, T); put(a + n, at[a], m, -T); m.toArray(nr, a * 3); nr[(a + n) * 3] = -m.x; nr[(a + n) * 3 + 1] = -m.y; nr[(a + n) * 3 + 2] = -m.z; }
    const mid = at[id(NX >> 1, NY >> 1)]; rim.forEach((a, r) => { const i = a % NX, j = Math.floor(a / NX), q = at[id(Math.max(1, Math.min(NX - 2, i)), Math.max(1, Math.min(NY - 2, j)))]; d.subVectors(at[a], q); if (d.lengthSq() < 1e-9) d.subVectors(at[a], mid); d.normalize(); put(n * 2 + r, at[a], d, T * 1.1); d.toArray(nr, (n * 2 + r) * 3); });
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    for (const { e, a, b } of ears) { t1.subVectors(at[a], at[b]).normalize(); e.position.copy(at[a]).addScaledVector(t1, 0.022 * size); e.up.copy(t1); e.lookAt(d.copy(e.position).add(nor[a])); }
  }
  return {
    root, at,
    /** Lo lascia cadere aperto da qui sopra. */
    drop(p, yaw = 0) { const c = Math.cos(yaw), s = Math.sin(yaw); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const x = (i / (NX - 1) - 0.5) * W, z = (j / (NY - 1) - 0.5) * D, a = id(i, j); at[a].set(p.x + x * c + z * s, p.y + Math.sin(i * 0.7) * 0.006 + Math.cos(j * 0.9) * 0.006, p.z - x * s + z * c); old[a].copy(at[a]); } draw(); },
    /** `hand`: dove preme il dito (o niente); `out`: da che parte sta la pelle in quel punto. */
    update(dt, dog, hand, out, tub) {
      const rest = !hand; if (rest) { out = up; hand = lap; dog.body.updateMatrixWorld(true); lap.set(0, dog.R * 1.02, dog.L * 0.02); dog.body.localToWorld(lap); dog.body.localToWorld(t1.set(0, dog.R * 1.02, dog.L * 0.3)).sub(lap).setY(0).normalize(); along.copy(t1); }
      shapes = solids(dog, shapes || []); left = Math.min(left + dt, HSTEP * 4); const pads = shapes, ci = NX >> 1, cj = NY >> 1; t1.copy(rest ? along : side).addScaledVector(out, -out.dot(rest ? along : side)).normalize(); t2.crossVectors(t1, out).normalize();
      while (left >= HSTEP) {
        left -= HSTEP; for (let a = 0; a < n; a++) { const p = at[a], o = old[a], x = p.x, y = p.y, z = p.z; p.x += (x - o.x) * 0.95; p.y += (y - o.y) * 0.95 - 5 * HSTEP * HSTEP; p.z += (z - o.z) * 0.95; o.set(x, y, z); }
        for (let it = 0; it < 8; it++) {
          // La mano lo tiene aperto: ferma al centro, sempre più libera verso i bordi
          if (hand) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const x = (i - ci) * dx, z = (j - cj) * dy, f = rest ? 0.3 * Math.exp(-(z * z) / (0.0022 * size * size)) * Math.exp(-(x * x) / (0.03 * size * size)) : Math.max(0.004, 0.38 * Math.exp(-(x * x + z * z) / (0.006 * size * size))); d.copy(hand).addScaledVector(out, T * 1.6).addScaledVector(t1, x).addScaledVector(t2, z); at[id(i, j)].lerp(d, f); }
          for (const [a, b, L, s] of links) { const p = at[a], q = at[b]; d.subVectors(q, p); const l = d.length() || 1e-6, f = (l - L) / l * 0.5 * (l > L ? Math.max(s, 0.6) : s * 0.8); p.addScaledVector(d, f); q.addScaledVector(d, -f); }
          if (it % 2) for (let a = 0; a < n; a++) { const p = at[a]; let on = false; for (const c of pads) { const e = depth(p, c) - T * 1.7 - 0.01; if (e < 0) { p.addScaledVector(exit, -e); on = true; } } if (tub) { // il bordo della vasca, l'acqua dentro e il pavimento fuori
              const X = p.x - tub[0], Z = p.z - tub[1], e = Math.hypot(X / 0.76, Z / 0.41) || 1; if (e > 0.86 && e < 1.05 && p.y < 0.572) { if (p.y > 0.5) p.y = 0.572; else { const f = (e > 0.95 ? 1.05 : 0.86) / e; p.x = tub[0] + X * f; p.z = tub[1] + Z * f; } on = true; } const low = e < 0.95 ? 0.455 : 0.015; if (p.y < low) { p.y = low; on = true; }
            } else if (p.y < 0.015) { p.y = 0.015; on = true; } if (on) old[a].lerp(p, 0.4); }
        }
      }
      draw();
    },
    drop0() { scene.remove(root); g.dispose(); for (const { e } of ears) e.traverse((o) => o.geometry && o.geometry.dispose()); },
  };
}

// ——— spugne ———
const pores = (k) => (cache['p' + k] ??= canvas(256, (x, n) => { const c = new THREE.Color(SPONGES[k][1]); x.fillStyle = SPONGES[k][1]; x.fillRect(0, 0, n, n); const dark = '#' + c.clone().multiplyScalar(0.72).getHexString(), lit = '#' + c.clone().lerp(new THREE.Color('#fff'), 0.35).getHexString(); for (let i = 0; i < 230; i++) { const X = rnd() * n, Y = rnd() * n, r = 1.5 + rnd() ** 3 * 8; for (const ox of [0, X < 12 ? n : X > n - 12 ? -n : 0]) for (const oy of [0, Y < 12 ? n : Y > n - 12 ? -n : 0]) { x.fillStyle = lit; x.beginPath(); x.ellipse(X + ox, Y + oy + 1.6, r * 1.05, r * 0.9, i, 0, 7); x.fill(); x.fillStyle = dark; x.beginPath(); x.ellipse(X + ox, Y + oy, r, r * 0.82, i, 0, 7); x.fill(); } } }));
const outline = {
  classica(s) { const w = 0.078, h = 0.052, r = 0.02; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); },
  cuore(s) { s.moveTo(0, -0.066); s.bezierCurveTo(-0.03, -0.045, -0.082, -0.01, -0.078, 0.028); s.bezierCurveTo(-0.074, 0.07, -0.018, 0.074, 0, 0.036); s.bezierCurveTo(0.018, 0.074, 0.074, 0.07, 0.078, 0.028); s.bezierCurveTo(0.082, -0.01, 0.03, -0.045, 0, -0.066); },
  nuvola(s) { s.moveTo(-0.05, -0.045); s.lineTo(0.052, -0.045); s.bezierCurveTo(0.1, -0.045, 0.1, 0.018, 0.058, 0.018); s.bezierCurveTo(0.055, 0.05, 0.028, 0.052, 0.022, 0.044); s.bezierCurveTo(0.006, 0.08, -0.052, 0.068, -0.046, 0.026); s.bezierCurveTo(-0.098, 0.03, -0.1, -0.045, -0.05, -0.045); },
};
/** Una spugna morbida; `squash` da 0 a 1 la schiaccia lungo z. */
export function makeSponge(k) {
  const root = new THREE.Group(), g = group(root), m = new THREE.MeshStandardMaterial({ map: pores(k), roughness: 0.95, emissive: '#ffffff', emissiveMap: pores(k), emissiveIntensity: 0.18 }), soft = mat(SPONGES[k][2], { flatShading: false });
  const cut = (draw, depth, bevel, material, z, scale = 1) => { const s = new THREE.Shape(); draw(s); const e = new THREE.ExtrudeGeometry(s, { depth, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 5, curveSegments: 18 }); const uv = e.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6.5, uv.getY(i) * 6.5); const o = mesh(g, e, material, 0, 0, z); o.scale.set(scale, scale, 1); return o; };
  if (k === 'classica') { cut(outline.classica, 0.022, 0.012, m, 0.012); cut(outline.classica, 0.004, 0.006, soft, -0.012, 0.985); }
  else if (k === 'zampa') { const el = (x, y, a, b, r) => (s) => s.absellipse(x, y, a, b, 0, 7, false, r); cut((s) => s.absellipse(0, -0.018, 0.058, 0.046, 0, Math.PI * 2, false, 0), 0.02, 0.013, m, 0); for (const [x, y, r] of [[-0.062, 0.028, 0.35], [-0.023, 0.052, 0.1], [0.023, 0.052, -0.1], [0.062, 0.028, -0.35]]) cut((s) => s.absellipse(x, y, 0.02, 0.026, 0, Math.PI * 2, false, r), 0.014, 0.01, m, 0.003); void el; }
  else { cut(outline[k], 0.022, 0.014, m, 0); }
  // Un po' di schiuma sui bordi
  const foam = group(root), white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, emissive: '#cfe6ee', emissiveIntensity: 0.2 }), sph = new THREE.SphereGeometry(1, 12, 9); for (let i = 0; i < 15; i++) { const a = i / 15 * Math.PI * 2 + rnd() * 0.3, b = mesh(foam, sph, white, Math.cos(a) * 0.075, Math.sin(a) * 0.052, -0.006 + rnd() * 0.01); b.scale.setScalar(0.009 + rnd() * 0.013); b.castShadow = false; } foam.visible = false;
  return { root, foam, squash(s, lean = 0) { g.scale.set(1 + s * 0.13, 1 + s * 0.13, 1 - s * 0.48); g.rotation.set(0, 0, lean); } };
}
/** La doccetta, con i fili d'acqua. */
export function makeShower() {
  const root = new THREE.Group(), steel = mat('#dfe6e8', { flatShading: false, roughness: 0.25, metalness: 0.35 }), h = cyl(root, 0.055, 0.03, 0.035, 24, steel, 0, 0, 0); void h; cyl(root, 0.052, 0.052, 0.008, 24, mat('#8fa3a8', { flatShading: false }), 0, 0.0, 0).position.y = -0.0; const face = cyl(root, 0.05, 0.05, 0.006, 24, mat('#b9c7ca', { flatShading: false }), 0, -0.019, 0); void face; const arm = cyl(root, 0.014, 0.017, 0.2, 12, steel, 0.03, 0.045, 0.09); arm.rotation.x = 1.15; h.rotation.x = Math.PI;
  const wet = new THREE.MeshBasicMaterial({ color: '#bfe8f7', transparent: true, opacity: 0.75, depthWrite: false }), drops = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.0028, 0.035, 3, 6), wet, 34); drops.frustumCulled = false; root.add(drops); const m = new THREE.Matrix4(), P = Array.from({ length: 34 }, (_, i) => [Math.sqrt(rnd()) * 0.045, i * 2.4, rnd()]);
  return { root, foam: null, squash() {}, flow(t, long) { P.forEach(([r, a, p], i) => { const f = (t * 2.6 + p) % 1, w = 1 + f * 0.7; m.makeTranslation(Math.cos(a) * r * w, -0.03 - f * long, Math.sin(a) * r * w); drops.setMatrixAt(i, m); }); drops.instanceMatrix.needsUpdate = true; } };
}
