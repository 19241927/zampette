// Il negozietto: bancone, cassette, scaffali, e il commesso dietro il banco (il tendone gli copre la faccia).
import * as THREE from 'three';
import { makeHouse } from './garden.js';
import { TOYS, makeToy } from './toys.js';
import { mat, mesh, group, box, cyl, ball } from './shapes.js';
import { lights, paw, COLORS, FLOORS } from './room.js';
import { foldedTowel, makeSponge } from './linen.js';
import { dress } from './wardrobe.js';
import { makeDecor, makeFeeder, makeFlap } from './decor.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), smoothMat = (c) => mat(c, { flatShading: false });
const put = (o, sx, sy, sz, rx = 0, ry = 0, rz = 0) => { o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); return o; };

/** Gli ingredienti da vicino, uno alla volta. */
const MODEL = {
  manzo(g) { put(cyl(g, 0.07, 0.074, 0.034, 14, '#f6d9c6', 0, 0.02, 0), 1.15, 1, 0.85); put(cyl(g, 0.06, 0.062, 0.036, 12, '#c4604c', 0, 0.022, 0), 1.12, 1, 0.8); box(g, 0.05, 0.004, 0.008, '#f6d9c6', 0.005, 0.041, 0.008).rotation.y = 0.5; box(g, 0.035, 0.004, 0.007, '#f6d9c6', -0.012, 0.041, -0.016).rotation.y = 0.4; },
  pollo(g) { put(ball(g, 0.052, '#e0a55c', 0, 0.05, -0.02, 1), 1, 0.9, 1.25); const b = cyl(g, 0.012, 0.018, 0.08, 7, '#fff3df', 0, 0.045, 0.06); b.rotation.x = Math.PI / 2; for (const s of [-1, 1]) ball(g, 0.015, '#fff3df', s * 0.011, 0.045, 0.1, 0); g.rotation.y = 0.35; },
  salmone(g) { put(ball(g, 0.05, '#f08c6a', 0, 0.045, 0, 2), 0.62, 0.85, 1.75); put(ball(g, 0.044, '#fbd9c8', 0, 0.034, 0.005, 1), 0.62, 0.7, 1.6); const t = cyl(g, 0.05, 0.004, 0.055, 4, '#e0755a', 0, 0.045, -0.1); put(t, 0.35, 1, 1, -Math.PI / 2, 0, 0); for (const s of [-1, 1]) ball(g, 0.008, '#43302b', s * 0.027, 0.056, 0.05, 0); g.rotation.y = 0.5; },
  uovo(g) { put(ball(g, 0.043, '#f3d9bd', 0, 0.055, 0, 2), 1, 1.28, 1, 0.1, 0, 0.1); },
  riso(g) { cyl(g, 0.045, 0.06, 0.085, 8, '#f6ecd4', 0, 0.045, 0); cyl(g, 0.018, 0.045, 0.03, 8, '#f6ecd4', 0, 0.1, 0); cyl(g, 0.021, 0.021, 0.012, 8, '#d98a70', 0, 0.116, 0); cyl(g, 0.034, 0.018, 0.026, 8, '#f6ecd4', 0, 0.132, 0); paw(g, '#d98a70', 0, 0.045, 0.058, 0.28); },
  patata(g) { put(ball(g, 0.052, '#c99a5c', 0, 0.045, 0, 1), 1.25, 0.85, 0.95, 0.2, 0.6, 0.1); for (const [x, y, z] of [[0.02, 0.075, 0.03], [-0.03, 0.06, 0.036], [0.045, 0.05, 0.025]]) ball(g, 0.006, '#8a6236', x, y, z, 0); },
  carota(g) { const q = group(g, 0, 0.032, 0); q.rotation.set(Math.PI / 2 + 0.1, 0, 0.3); cyl(q, 0.032, 0.005, 0.15, 9, '#f08a3c', 0, 0, 0).rotation.x = Math.PI; for (let i = 0; i < 4; i++) { const l = box(q, 0.012, 0.07, 0.006, i % 2 ? '#4f9a57' : '#6cb04a', (i - 1.5) * 0.013, -0.1, 0); l.rotation.z = (i - 1.5) * 0.3; } },
  piselli(g) { for (const [x, z, r] of [[-0.018, -0.02, 0.4], [0.02, 0.025, 0.2]]) { const q = group(g, x, 0.03, z); q.rotation.y = r; put(ball(q, 0.05, '#4f9a57', 0, 0, 0, 1), 1.5, 0.42, 0.45); for (let i = -1; i < 2; i++) ball(q, 0.016, '#a5dc6e', i * 0.032, 0.014, 0.004, 1); } },
  zucca(g) { for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; put(ball(g, 0.042, i % 2 ? '#e8912f' : '#dd7f24', Math.cos(a) * 0.034, 0.045, Math.sin(a) * 0.034, 1), 0.85, 1.05, 0.85); } cyl(g, 0.007, 0.012, 0.035, 6, '#4f7a45', 0, 0.1, 0).rotation.z = 0.25; },
  mela(g) { put(ball(g, 0.05, '#d2483f', 0, 0.048, 0, 2), 1.05, 0.95, 1.05); cyl(g, 0.004, 0.005, 0.03, 5, '#6b4634', 0, 0.105, 0); put(ball(g, 0.016, '#5a9e4f', 0.018, 0.112, 0, 0), 1.3, 0.35, 0.7, 0, 0, 0.3); },
};

/** Le cose sul bancone. `dog` serve per le misure degli accessori. */
function goods(g, id, dog) {
  const [kind, k] = id.split(':'), wood = '#c99a66';
  if (kind === 'color') { // un barattolo di vernice aperto, con una pennellata davanti
    const c = COLORS[k]; cyl(g, 0.075, 0.075, 0.14, 16, '#e7e2d6', 0, 0.07, 0); cyl(g, 0.066, 0.066, 0.008, 16, c, 0, 0.139, 0); cyl(g, 0.0765, 0.0765, 0.07, 16, c, 0, 0.066, 0); paw(g, '#fffaf0', 0, 0.066, 0.078, 0.36);
    const b = group(g, 0.1, 0.016, 0.03); b.rotation.set(0, 0.5, Math.PI / 2 - 0.05); cyl(b, 0.009, 0.012, 0.11, 7, wood, 0, 0.03, 0); box(b, 0.034, 0.03, 0.016, '#b9bfc0', 0, -0.035, 0); box(b, 0.032, 0.036, 0.014, c, 0, -0.065, 0);
  } else if (kind === 'shape') { // un modellino della cuccia
    const s = group(g, 0, 0, 0); s.scale.setScalar(0.27);
    if (k === 'cuscino') { put(ball(s, 0.5, '#c4b199', 0, 0.12, 0, 2), 1, 0.24, 1); paw(s, '#fffaf0', 0, 0.243, 0.02, 1.2).rotation.x = -Math.PI / 2; }
    else { const basket = k === 'cesta'; cyl(s, 0.48, 0.52, 0.1, 20, basket ? '#b9824c' : '#a3937f', 0, 0.05, 0); cyl(s, 0.42, 0.42, 0.05, 20, basket ? '#c4b199' : '#fff3dd', 0, 0.105, 0); for (const y of basket ? [0.1, 0.17, 0.24] : [0.14]) { const t = mesh(s, new THREE.TorusGeometry(0.47, basket ? 0.04 : 0.1, 7, 26, Math.PI * 1.6), smoothMat(basket ? wood : '#c4b199'), 0, y, 0); t.rotation.set(-Math.PI / 2, 0, -Math.PI * 0.7); } }
    s.rotation.x = 0.28; s.position.y = 0.03;
  } else if (kind === 'floor') { for (let i = 0; i < 4; i++) { const b = box(g, 0.24, 0.02, 0.06, FLOORS[k][i], (i % 2) * 0.02 - 0.01, 0.012 + i * 0.021, (i % 2) * 0.02 - 0.01); b.rotation.y = 0.35 + (i % 2) * 0.12; }
  } else if (kind === 'decor' || kind === 'up' || kind === 'yard') { // un modellino, a misura di bancone
    const m = kind === 'yard' ? makeHouse() : kind === 'decor' ? makeDecor(k, { finds: { tennis: 1, pigna: 1, gnomo: 1 }, breed: dog.breed }, 0.5) : k === 'dispenser' ? makeFeeder() : k === 'porticina' ? makeFlap(0.5) : new THREE.Group();
    if (k === 'ciotolona') { cyl(m, 0.15, 0.19, 0.11, 24, smoothMat('#7ba0b5'), 0, 0.055, 0); cyl(m, 0.136, 0.136, 0.012, 24, smoothMat('#8fd6ea'), 0, 0.106, 0); mesh(m, new THREE.TorusGeometry(0.143, 0.017, 6, 24), '#7ba0b5', 0, 0.11, 0).rotation.x = Math.PI / 2; }
    if (k === 'casetta') m.rotation.y = 0.45; if (k === 'tappeto') m.rotation.x = 1; const q = new THREE.Box3().setFromObject(m), s = Math.min(0.27 / (q.max.x - q.min.x), 0.25 / (q.max.y - q.min.y)); m.scale.setScalar(s); m.position.set(-(q.max.x + q.min.x) / 2 * s, -q.min.y * s, 0); g.add(m);
  } else if (kind === 'towel') { const t = foldedTowel(k, 0.19); t.rotation.set(0.32, -0.35, 0); t.position.y = 0.02; g.add(t);
  } else if (kind === 'sponge') { const t = makeSponge(k).root; t.rotation.set(-0.35, 0.35, 0); t.position.y = 0.085; g.add(t); cyl(g, 0.075, 0.08, 0.014, 20, '#fffdf8', 0, 0.007, 0);
  } else if (kind === 'toy') { const s = group(g, 0, TOYS[k].y * 1.25 + (k === 'frisbee' ? 0.1 : 0), 0); s.scale.setScalar(1.25); s.add(makeToy(k)); s.rotation.set(k === 'frisbee' ? 1.1 : 0, ['papera', 'riccio'].includes(k) ? -0.7 : 0.15, 0);
  } else { // l'accessorio su un manichino di legno
    const worn = dress(dog, { collar: 'azzurro', [kind]: k }), it = worn[kind === 'head' ? 1 : 0], { H } = dog;
    cyl(g, 0.06, 0.07, 0.018, 14, wood, 0, 0.009, 0); cyl(g, 0.012, 0.012, 0.1, 8, wood, 0, 0.06, 0);
    const s = group(g, 0, 0.165, 0); s.scale.setScalar(0.088 / H); if (kind === 'neck') s.rotation.x = -0.35;
    for (const w of worn) w.removeFromParent(); it.position.set(0, 0, 0); s.add(it);
    if (kind === 'head') { put(mesh(s, new THREE.SphereGeometry(H * 0.92, 20, 14), smoothMat('#dcb585')), 1, 0.98, 0.94); worn[0].traverse((o) => o.geometry && o.geometry.dispose()); }
    else { const at = dog.nl * 0.42, post = mesh(s, new THREE.CapsuleGeometry(1, 1.6, 6, 18), smoothMat('#dcb585')); post.scale.setScalar(ringSize(it) * 0.93); post.rotation.x = Math.PI / 2 - 1; post.position.set(0, Math.sin(1) * at, Math.cos(1) * at); }
  }
}
/** Mezza larghezza del collare, per farci stare dentro il manichino. */
function ringSize(g) { const m = g.children[0]; m.geometry.computeBoundingBox(); return m.geometry.boundingBox.max.x * 0.92; }

function sign(text) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 220; const x = c.getContext('2d');
  x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 1024, 220); x.fillStyle = '#b8432f'; x.font = "800 170px 'Baloo 2', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 512, 122);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

const bar = (p, r1, r2, c) => cyl(p, r1, r2, 1, 9, c, 0, 0, 0), UP = V(0, 1, 0), D = V(0, 0, 0);
/** Mette un cilindro lungo 1 tra due punti. */
function span(m, a, b) { D.subVectors(b, a); const l = D.length(); m.scale.y = l; m.position.copy(a).addScaledVector(D, 0.5); m.quaternion.setFromUnitVectors(UP, D.divideScalar(l)); }

function keeper(scene) {
  const g = group(scene, 0, -0.15, -0.76), SK = '#eab890', SH = '#f0c465', AP = '#4f8a6b', DARK = '#3f7359';
  const body = group(g, 0, 0.8, 0), torso = cyl(body, 0.205, 0.225, 0.6, 10, SH, 0, 0.27, 0); torso.scale.z = 0.72; const sh = ball(body, 0.21, SH, 0, 0.555, 0, 2); sh.scale.set(1.08, 0.42, 0.74);
  cyl(body, 0.068, 0.08, 0.14, 9, SK, 0, 0.66, 0.005); const chin = mesh(body, new THREE.SphereGeometry(0.135, 28, 20), smoothMat(SK), 0, 0.835, 0.03); chin.scale.set(0.94, 1, 0.92);
  const hair = smoothMat('#7a4a34'); put(mesh(body, new THREE.SphereGeometry(0.165, 24, 16), hair, 0, 0.88, -0.045), 1.08, 1.1, 0.85); for (const s of [-1, 1]) { mesh(chin, new THREE.SphereGeometry(0.027, 14, 10), smoothMat('#e59a80'), s * 0.077, 0.012, 0.093).scale.z = 0.35; }
  const smile = mesh(chin, new THREE.TorusGeometry(0.05, 0.0065, 6, 16, Math.PI * 0.7), '#a5452f', 0, -0.012, 0.127); smile.rotation.z = -Math.PI * 0.85; smile.castShadow = false;
  for (const s of [-1, 1]) { const c = box(body, 0.1, 0.05, 0.03, '#fffaf0', s * 0.055, 0.615, 0.098); c.rotation.set(-0.5, 0, s * 0.55); }
  // Grembiule con le bretelle, la tasca e la zampetta
  const bib = cyl(body, 0.213, 0.236, 0.46, 10, AP, 0, 0.19, 0.006); bib.geometry.dispose(); bib.geometry = new THREE.CylinderGeometry(0.214, 0.238, 0.46, 10, 1, true, -1.05, 2.1); bib.scale.z = 0.76; bib.material = mat(AP, { side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const q = box(body, 0.04, 0.22, 0.014, DARK, s * 0.115, 0.5, 0.135); q.rotation.x = -0.32; ball(body, 0.017, '#ffd057', s * 0.115, 0.4, 0.17, 1); }
  paw(body, '#fffaf0', 0, 0.36, 0.168, 0.62); box(body, 0.2, 0.012, 0.012, DARK, 0, 0.2, 0.175);
  const arms = [-1, 1].map((s) => ({ s, up: bar(g, 0.062, 0.072, SH), low: bar(g, 0.04, 0.052, SK), cuff: ball(g, 0.062, '#fffaf0', 0, 0, 0, 1), hand: ball(g, 0.056, SK, 0, 0, 0, 1), at: V(s * 0.24, 1.135, 0.4), to: V(s * 0.24, 1.135, 0.4) }));
  let t = 0, wave = 0, nod = 0;
  return {
    wave() { wave = 1.7; }, nod() { nod = 1; },
    /** `talk`: sta parlando; `point`: punto del mondo da indicare. */
    update(dt, talk, point) {
      t += dt; wave = Math.max(0, wave - dt); nod = Math.max(0, nod - dt * 1.4);
      body.position.y = 0.8 + Math.sin(t * 1.7) * 0.004 - Math.sin(nod * Math.PI) * 0.02; body.rotation.z = Math.sin(t * 0.8) * 0.012 + (talk ? Math.sin(t * 5) * 0.018 : 0); body.rotation.x = Math.sin(nod * Math.PI) * 0.09; chin.position.y = 0.835 + (talk ? Math.abs(Math.sin(t * 13)) * 0.007 : 0);
      const side = point && (point.x < 0 ? -1 : 1);
      for (const a of arms) {
        a.to.set(a.s * 0.24, 1.135 + (talk && !point ? Math.max(0, Math.sin(t * 4.2 + a.s)) * 0.05 : 0), 0.4);
        if (wave > 0 && a.s > 0) a.to.set(0.4 + Math.sin(t * 13) * 0.055, 1.5, 0.2); else if (point && a.s === side) a.to.set(point.x * 0.72, 1.24, 0.42);
        a.at.lerp(a.to, 1 - Math.exp(-dt * 9)); const h = a.at, sh2 = V(a.s * 0.215, 1.34 + body.position.y - 0.8, 0), el = sh2.clone().add(h).multiplyScalar(0.5).add(V(a.s * 0.1, -0.09, -0.04));
        span(a.up, el, sh2); span(a.low, h, el); a.cuff.position.copy(el); a.hand.position.copy(h);
      }
    },
  };
}

/** `stock`: la merce di oggi; `have(id)`: quella già comprata; `dog`: il tuo cane, che viene con te. */
export function makeMarket(stock, have, dog) {
  const scene = new THREE.Scene(), l = lights(scene); scene.background = new THREE.Color('#e6cfa8'); l.hemi.intensity = 2.1; l.sun.intensity = 2;
  const flat = (...a) => { const m = box(scene, ...a); m.castShadow = false; return m; }, things = {};
  for (let i = -4; i < 5; i++) for (let j = -2; j < 6; j++) flat(0.497, 0.04, 0.497, (i + j) % 2 ? '#d9b98c' : '#ead2a8', i * 0.5, -0.02, j * 0.5 - 0.6);
  flat(5, 3.6, 0.1, '#8fb8a4', 0, 1.8, -1.55); flat(5, 0.9, 0.12, '#6f9d89', 0, 0.45, -1.54);
  // Scaffali con barattoli e scatole
  const tone = ['#d98a70', '#ecbd5a', '#7ba0b5', '#fffaf0', '#a68fbd', '#7fa377'];
  for (const [n, y] of [1.02, 1.36, 1.7].entries()) {
    flat(3.4, 0.035, 0.24, '#b9824c', 0, y, -1.38);
    for (let i = 0; i < 17; i++) {
      const x = -1.5 + i * 0.185 + ((i * 7 + n) % 3) * 0.012, c = tone[(i * 5 + n * 2) % 6], k = (i * 3 + n) % 4, s = group(scene, x, y + 0.018, -1.37); if ((i + n * 2) % 7 === 3) continue;
      if (k === 0) { cyl(s, 0.052, 0.052, 0.13, 10, c, 0, 0.065, 0); cyl(s, 0.056, 0.056, 0.024, 10, '#8d5a44', 0, 0.14, 0); } else if (k === 1) { box(s, 0.12, 0.19, 0.09, c, 0, 0.095, 0); box(s, 0.08, 0.07, 0.092, '#fffaf0', 0, 0.1, 0); } else if (k === 2) { cyl(s, 0.05, 0.05, 0.1, 12, '#cfd6d4', 0, 0.05, 0); cyl(s, 0.0515, 0.0515, 0.065, 12, c, 0, 0.05, 0); } else { ball(s, 0.05, c, 0, 0.05, 0, 1); cyl(s, 0.02, 0.03, 0.06, 8, c, 0, 0.11, 0); }
    }
  }
  // Bancone
  const W = 1.86; box(scene, W, 0.88, 0.5, '#d9a066', 0, 0.44, -0.3); for (let i = 0; i < 9; i++) flat(0.012, 0.86, 0.01, '#b9824c', -W / 2 + 0.11 + i * 0.205, 0.43, -0.046); box(scene, W + 0.08, 0.05, 0.62, '#f3e3c3', 0, 0.905, -0.28); flat(W, 0.09, 0.02, '#b97a50', 0, 0.045, -0.04);
  // Tendone a righe, con la scritta sopra
  const S = 13, sw = 2.21 / S; for (let i = 0; i < S; i++) {
    const c = i % 2 ? '#fffaf0' : '#e8674f', x = (i - (S - 1) / 2) * sw, r = flat(sw, 0.022, 0.52, c, x, 1.84, -0.06); r.rotation.x = 0.62; flat(sw, 0.1, 0.022, c, x, 1.645, 0.155);
    const o = mesh(scene, new THREE.CircleGeometry(sw / 2, 18, Math.PI, Math.PI), mat(c, { side: THREE.DoubleSide }), x, 1.596, 0.166); o.castShadow = false;
  }
  flat(1.1, 0.26, 0.04, '#b97a50', 0, 1.99, 0.06); const plate = mesh(scene, new THREE.PlaneGeometry(1.05, 0.21), new THREE.MeshStandardMaterial({ map: sign('Negozietto'), roughness: 0.9 }), 0, 1.99, 0.082); plate.castShadow = false;
  for (const x of [-0.98, 0.98]) { box(scene, 0.06, 1.82, 0.06, '#b9824c', x, 0.91, 0.1); }
  for (const x of [-0.72, 0.72]) { cyl(scene, 0.006, 0.006, 0.7, 5, '#6b5a4c', x, 2.55, 0).castShadow = false; ball(scene, 0.055, mat('#ffe2a0', { emissive: '#ffd070', emissiveIntensity: 0.9 }), x, 2.17, 0, 2).castShadow = false; }

  const clerk = keeper(scene);
  // Ingredienti: tre cassette inclinate davanti al bancone
  stock.food.forEach((id, n) => {
    const g = group(scene, (n - 1) * 0.46, 0.6, 0.13); g.rotation.x = 0.42; const C = '#c98f55', E = '#e0ac70';
    box(g, 0.43, 0.02, 0.27, C, 0, 0, 0); for (const s of [-1, 1]) { box(g, 0.43, 0.075, 0.016, E, 0, 0.04, s * 0.135); box(g, 0.016, 0.075, 0.27, E, s * 0.21, 0.04, 0); } box(g, 0.4, 0.02, 0.24, '#f0dca6', 0, 0.02, 0).castShadow = false; for (const s of [-1, 1]) box(scene, 0.03, 0.5, 0.03, '#b9824c', g.position.x + s * 0.17, 0.3, 0.02);
    const all = [0, 1, 2].map((i) => { const p = group(g, (i - 1) * 0.132, 0.03, i === 1 ? -0.025 : 0.03), m = group(p); MODEL[id](m); m.scale.setScalar(1.12); p.home = p.position.clone(); p.visible = i < stock.left[id]; return p; });
    things[id] = { id, g, food: true, get item() { return all.filter((p) => p.visible && !p.gone).pop(); }, tag: V((n - 1) * 0.46, 0.5, 0.31), box: new THREE.Box3(V((n - 1) * 0.46 - 0.225, 0.5, 0), V((n - 1) * 0.46 + 0.225, 0.8, 0.32)) };
  });
  stock.goods.forEach((id, n) => {
    if (have(id)) return; const x = (n - 1) * 0.52, g = group(scene, x, 0.93, -0.14), it = group(g); goods(it, id, dog); it.home = it.position.clone();
    things[id] = { id, g, item: it, tag: V(x, 0.93, 0.05), box: new THREE.Box3(V(x - 0.15, 0.93, -0.3), V(x + 0.15, 1.24, 0.05)) };
  });

  // La tua borsa della spesa
  const bag = group(scene, 0.4, 0, 0.78); bag.rotation.y = -0.25; const bm = mat('#e8674f', { side: THREE.DoubleSide }); const tub = mesh(bag, new THREE.CylinderGeometry(0.15, 0.115, 0.24, 10, 1, true), bm, 0, 0.12, 0); tub.scale.z = 0.7; put(cyl(bag, 0.13, 0.115, 0.01, 10, '#b8432f', 0, 0.02, 0), 1, 1, 0.7); paw(bag, '#fffaf0', 0, 0.12, 0.099, 0.6);
  for (const s of [-1, 1]) { const h = mesh(bag, new THREE.TorusGeometry(0.07, 0.009, 6, 16, Math.PI), '#b8432f', 0, 0.235, s * 0.085); h.castShadow = false; }
  scene.add(dog.root);

  const fly = []; let hop = 0; const show = V(0, 1.2, 0.42), q = V(0, 0, 0);
  return {
    scene, things, clerk,
    /** Mette nella borsa: la cosa vola in arco e la borsa sobbalza. */
    take(t) { const o = t.item; if (!o) return; scene.attach(o); o.gone = true; fly.push({ o, from: o.position.clone(), s: o.scale.x, t: 0 }); if (!t.food) delete things[t.id]; },
    update(dt, picked) {
      for (const id in things) {
        const t = things[id], o = t.item; if (!o) continue; const on = t === picked && !id.startsWith('head') && !id.startsWith('neck');
        o.lift = (o.lift || 0) + ((on ? 1 : 0) - (o.lift || 0)) * (1 - Math.exp(-dt * 8)); const u = o.lift < 0.004 ? 0 : o.lift;
        t.g.updateWorldMatrix(true, false); t.g.worldToLocal(q.copy(show)); o.position.lerpVectors(o.home, q, u); o.scale.setScalar(1 + u * 0.45); o.rotation.y = u ? o.rotation.y + dt * 1.6 * u : 0; if (t.food) o.rotation.x = -t.g.rotation.x * u;
        if (t === picked && !on) o.position.y = o.home.y + Math.abs(Math.sin(performance.now() / 160)) * 0.018;
      }
      for (const f of [...fly]) {
        f.t += dt * 1.7; const u = Math.min(1, f.t); f.o.position.lerpVectors(f.from, q.set(bag.position.x, 0.14, bag.position.z), u); f.o.position.y += Math.sin(u * Math.PI) * 0.35; f.o.scale.setScalar(f.s + (0.55 - f.s) * u); f.o.rotation.y += dt * 7;
        if (u >= 1) { fly.splice(fly.indexOf(f), 1); f.o.visible = false; hop = 1; }
      }
      hop = Math.max(0, hop - dt * 3); const b = Math.sin(hop * Math.PI); bag.scale.set(1 + b * 0.09, 1 - b * 0.12, 1 + b * 0.09);
    },
  };
}
