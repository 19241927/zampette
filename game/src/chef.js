// Quello che si affetta, i bocconi cotti e l'impiattamento.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mat, mesh, group, cyl } from './shapes.js';
import { FOODS, dishOf } from './kitchen.js';

export const SEG = 5;
const smooth = (c, extra) => mat(c, { flatShading: false, ...extra }), C = (h) => new THREE.Color(h), clamp = (v) => Math.max(0, Math.min(1, v)), bump = (d, w) => Math.exp(-((d / w) ** 2));
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// ——— ingredienti interi, da affettare ———
/** Superficie attorno a un centro: quanto è lontana in quella direzione. La sezione in `x` si cerca per tentativi. */
const round = (rho) => (x, c, s) => { let a = 0, b = 0.14; for (let i = 0; i < 22; i++) { const t = (a + b) / 2, y = s * t, z = c * t, d = Math.hypot(x, y, z) || 1e-6; if (d < rho(x / d, y / d, z / d)) a = t; else b = t; } return a; };
const flat = (w, h, p = 2.4) => (x, c, s) => 1 / ((Math.abs(c) / Math.max(1e-4, w(x))) ** p + (Math.abs(s) / Math.max(1e-4, h(x, s))) ** p) ** (1 / p);
const apple = (x, y) => { const t = Math.acos(Math.max(-1, Math.min(1, y))); return 0.071 * (1 - 0.42 * bump(t, 0.36) - 0.2 * bump(Math.PI - t, 0.34) + 0.07 * bump(t - 0.95, 0.5) - 0.05 * bump(t - 2.35, 0.5)); };
const pumpkin = (x, y, z) => { const t = Math.acos(Math.max(-1, Math.min(1, y))), rib = Math.abs(Math.cos(Math.atan2(z, x) * 5)); return 0.088 * (1 - 0.32 * bump(t, 0.34) - 0.16 * bump(Math.PI - t, 0.4) - 0.1 * Math.sin(t) * (1 - rib) ** 2) * (1 - 0.18 * y * y); };
const potato = (x, y, z) => 1 / Math.hypot(x / 0.094, y / 0.05, z / 0.06) * (1 + 0.05 * Math.sin(x * 4 + 1) * Math.cos(z * 3) + 0.04 * Math.sin(z * 5 + y * 4) - 0.05 * bump(x - 0.5, 0.25) * bump(z - 0.5, 0.4));
const mix = (a, b, k) => C(a).lerp(C(b), clamp(k));
const WHOLE = {
  mela: { x: 0.0725, sec: round(apple), skin: (x, y, z) => { const top = bump(Math.hypot(x, z), 0.026) * (y > 0 ? 1 : 0.8), a = Math.atan2(z, x), streak = 0.5 + 0.5 * Math.sin(a * 23 + Math.sin(a * 7) * 2); return mix('#cc2f33', '#e9b24a', top * 1.1 + streak * 0.2 * clamp(y / 0.05)).lerp(C('#8e1f2b'), clamp(-y / 0.09) * 0.4); },
    flesh: (r) => mix('#fff6d8', '#f0e2a6', bump(r - 0.93, 0.05)), extra(q, i) { if (i === 2) { const st = mesh(q, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.034, 0], [0.002, 0.055, 0.001], [0.009, 0.078, 0.003]].map((p) => new THREE.Vector3(...p))), 8, 0.0032, 8), smooth('#6b4634')); st.castShadow = false; leaf(q, 0.007, 0.066, 0.003, 0.034, '#5a9e4f', -0.5); } if (i === 1 || i === 2) for (const [y, z] of [[0.004, 0.011], [0.004, -0.011], [-0.012, 0]]) seed(q, y, z, '#5c3522'); } },
  zucca: { x: 0.086, sec: round(pumpkin), skin: (x, y, z) => mix('#a85312', '#ef8b2c', Math.abs(Math.cos(Math.atan2(z, x) * 5)) ** 0.6).lerp(C('#c96a1c'), bump(Math.hypot(x, z), 0.03) * 0.8), flesh: (r, a) => (r < 0.42 ? mix('#e08a2a', '#f3b45a', hash(Math.round(a * 9), Math.round(r * 14))) : mix('#f9bd58', '#f6a63c', (r - 0.42) * 1.8)),
    extra(q, i) { if (i === 2) { const st = mesh(q, new THREE.CylinderGeometry(0.009, 0.016, 0.034, 6), smooth('#6f8a4a'), 0.003, 0.074, 0); st.rotation.z = -0.25; } if (i > 0 && i < 4) for (const [y, z] of [[0.012, 0.014], [-0.006, 0.02], [-0.014, -0.006], [0.006, -0.018]]) seed(q, y, z, '#fbe9bd', 1.35); } },
  patata: { x: 0.0905, sec: round(potato), skin: (x, y, z) => { const n = hash(Math.round(x * 260), Math.round(z * 260)); return mix('#c39457', '#d8b077', 0.5 + 0.5 * Math.sin(x * 60 + z * 40)).lerp(C('#8a5f34'), n > 0.93 ? 0.7 : 0); }, flesh: (r) => mix('#f8e7a6', '#edd382', bump(r - 0.95, 0.06)), extra() {} },
  carota: { x: 0.155, sec: (x) => { const t = (x + 0.155) / 0.31; return (0.036 - 0.027 * t) * Math.min(1, Math.sqrt(t * 16 + 0.05)) * Math.min(1, Math.sqrt((1 - t) * 14 + 0.02)) * (1 - 0.05 * bump(((x * 40) % 1 + 1) % 1 - 0.5, 0.12)); }, skin: (x, y, z) => mix('#f08430', '#d96a1e', bump(((x * 40) % 1 + 1) % 1 - 0.5, 0.12) * (hash(Math.floor(x * 40), 3) > 0.3 ? 0.9 : 0)), flesh: (r) => (r < 0.45 ? C('#fbc070') : mix('#f59c42', '#ef8a34', r)),
    extra(q, i, end) { if (!i) for (let n = 0; n < 9; n++) { const a = (n - 4) * 0.2, L = 0.07 + hash(n, 1) * 0.035, up = 0.01 + hash(n, 2) * 0.03, s = mesh(q, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[end, 0, 0], [end - L * 0.5, up * 1.2, Math.sin(a) * L * 0.35], [end - L, up * 0.6, Math.sin(a) * L]].map((p) => new THREE.Vector3(...p))), 8, 0.0028, 6), smooth(n % 2 ? '#4f9a57' : '#6cb04a')); s.castShadow = false; for (const k of [0.55, 0.75, 0.95]) leaf(q, end - L * k, up * 0.9, Math.sin(a) * L * k * 0.9, 0.022, n % 2 ? '#57a35c' : '#77ba55', a); } } },
  pollo: { x: 0.115, sec: flat((x) => { const t = (x + 0.115) / 0.23; return 0.069 * Math.sin(Math.PI * Math.min(1, t ** 0.72 * 0.94 + 0.05)) ** 0.62; }, (x, s) => { const t = (x + 0.115) / 0.23; return (s > 0 ? 0.04 : 0.022) * Math.sin(Math.PI * Math.min(1, t ** 0.8 * 0.93 + 0.05)) ** 0.6; }, 2.1), skin: (x, y, z) => mix('#f6c1ab', '#fbdccb', 0.5 + 0.5 * Math.sin((z + x * 0.35) * 210)).lerp(C('#fff0dc'), bump(z + 0.045 - x * 0.2, 0.011) * 0.85), flesh: () => C('#fbd3c2'), extra() {} },
  salmone: { x: 0.12, sec: flat((x) => 0.064 - 0.016 * clamp((x + 0.02) / 0.14), (x, s) => (s > 0 ? 0.03 : 0.017) * (1 - 0.35 * clamp((x + 0.02) / 0.14)), 3.2), skin: (x, y, z) => { if (y < -0.004) return C('#9fb0b8'); const v = ((x * 30 + Math.abs(z) * 24) % 1 + 1) % 1; return mix('#f47f55', '#ffd9c4', bump(v - 0.5, 0.13) * 0.95).lerp(C('#ffe6d6'), bump(z, 0.004) * 0.8); }, flesh: (r) => mix('#f98f66', '#ffc3a6', bump(r - 0.6, 0.12)), extra() {} },
};
function leaf(q, x, y, z, s, c, a) { const l = mesh(q, new THREE.SphereGeometry(s / 2, 12, 8), smooth(c), x, y, z); l.scale.set(1, 0.16, 0.5); l.rotation.set(0.2, a, 0.25); l.castShadow = false; }
function seed(q, y, z, c, k = 1) { for (const s of [-1, 1]) { const o = mesh(q, new THREE.SphereGeometry(0.0042 * k, 10, 8), smooth(c), s * q.userData.half, y, z); o.scale.set(0.45, 1.5, 0.85); o.castShadow = false; } }
/** Cibo fresco: colori pieni anche con la luce calda di casa, e un po' lucido. */
const juicy = (m, k) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = max(vec3(0.0), mix(vec3(lum), diffuseColor.rgb, 1.02)); totalEmissiveRadiance += diffuseColor.rgb * ${k.toFixed(2)};`); }; m.customProgramCacheKey = () => 'juicy' + k; return m; };
const yums = {}, yum = (c, rough = 0.42) => (yums[c + rough] ??= juicy(new THREE.MeshStandardMaterial({ color: c, roughness: rough }), 0.11));
const NF = 56, skinMat = juicy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), 0.09), fleshMat = juicy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 }), 0.1);
const ringAt = (F, x) => Array.from({ length: NF }, (_, k) => { const a = k / NF * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = F.sec(x, c, s); return [r * s, r * c]; });
/** Costruisce le cinque fette dentro ai gruppi dati; restituisce la larghezza di una fetta, quanto sta alto il centro e i segni. */
export function carve(food, slices) {
  const F = WHOLE[food], W = F.x * 2 / SEG; let low = 0; const M = 11;
  slices.forEach((q, i) => {
    for (const o of [...q.children]) { q.remove(o); o.geometry.dispose(); } q.userData.half = W / 2;
    const x0 = -F.x + i * W, pos = [], col = [], idx = [], rings = [];
    for (let j = 0; j <= M; j++) { let u = j / M; if (!i) u = 1 - Math.cos(u * Math.PI / 2); else if (i === SEG - 1) u = Math.sin(u * Math.PI / 2); const x = Math.max(-F.x * 0.9995, Math.min(F.x * 0.9995, x0 + u * W)), ring = ringAt(F, x); rings.push([x, ring]); for (const [y, z] of ring) { low = Math.min(low, y); pos.push(x - x0 - W / 2, y, z); const c = F.skin(x, y, z); col.push(c.r, c.g, c.b); } }
    for (let j = 0; j < M; j++) for (let k = 0; k < NF; k++) { const a = j * NF + k, b = j * NF + (k + 1) % NF; idx.push(a, a + NF, b, b, a + NF, b + NF); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); mesh(q, g, skinMat);
    for (const e of [0, M]) { const [x, ring] = rings[e], out = (!e && !i) || (e && i === SEG - 1), P = [], K = [], I = [], R = [0, 0.25, 0.42, 0.6, 0.8, 0.93, 0.965, 1]; for (const r of R) ring.forEach(([y, z], k) => { P.push(x - x0 - W / 2, y * r, z * r); const c = out || r > 0.98 ? F.skin(x, y, z) : F.flesh(r, k / NF * 6.283).multiplyScalar(1.24); K.push(c.r, c.g, c.b); }); for (let j = 0; j < R.length - 1; j++) for (let k = 0; k < NF; k++) { const a = j * NF + k, b = j * NF + (k + 1) % NF; if (e) I.push(a, b, a + NF, b, b + NF, a + NF); else I.push(a, a + NF, b, b, a + NF, b + NF); } const c = new THREE.BufferGeometry(); c.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); c.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); c.setIndex(I); c.computeVertexNormals(); mesh(q, c, fleshMat).castShadow = false; }
    F.extra(q, i, -W / 2 + 0.004);
  });
  const marks = Array.from({ length: SEG - 1 }, (_, j) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ringAt(F, -F.x + (j + 1) * W).filter((_, k) => k % 2 === 0).map(([y, z]) => new THREE.Vector3(0, y * 1.012, z * 1.012)), true), 60, 0.0013, 5, true));
  return { W, low: -low, marks };
}

// ——— bocconi cotti ———
const geo = {}, G = (k, f) => (geo[k] ??= f()), slab = (w, h, d, r = 0.004) => G(`b${w},${h},${d}`, () => new RoundedBoxGeometry(w, h, d, 3, r)), sph = (r) => G('s' + r, () => new THREE.SphereGeometry(r, 14, 10)), disc = (r, h) => G(`d${r},${h}`, () => new THREE.CylinderGeometry(r, r, h, 18));
const BIT = {
  carota: [8, 0.017, (g, p) => { p(disc(0.021, 0.011), '#f5862c'); p(disc(0.0105, 0.0118), '#fcc16a'); }], patata: [8, 0.016, (g, p) => p(slab(0.03, 0.026, 0.028, 0.006), '#f7de8d')], mela: [8, 0.016, (g, p) => { p(slab(0.036, 0.013, 0.024), '#fef1c2'); p(slab(0.036, 0.0135, 0.005, 0.002), '#d42c32', 0, 0, 0.0115); }],
  zucca: [8, 0.017, (g, p) => { p(slab(0.031, 0.024, 0.027, 0.005), '#f5a337'); p(slab(0.031, 0.0245, 0.005, 0.002), '#cb6717', 0, 0, 0.0125); }], pollo: [7, 0.018, (g, p) => { p(slab(0.042, 0.021, 0.028, 0.007), '#f7daa3'); p(slab(0.034, 0.004, 0.021, 0.0018), '#dd9a4c', 0, 0.0098, 0); }], salmone: [7, 0.018, (g, p) => { p(slab(0.038, 0.021, 0.03, 0.005), '#f79272'); for (const x of [-0.009, 0.006]) p(slab(0.003, 0.0216, 0.0305, 0.001), '#ffdac9', x, 0, 0); }],
  manzo: [6, 0.022, (g, p) => { p(sph(0.024), '#a25439'); p(sph(0.0085), '#b76c4a', 0.01, 0.0165, 0.006); p(sph(0.007), '#874029', -0.012, 0.012, -0.01); for (const [x, z] of [[-0.004, 0.012], [0.004, -0.009], [-0.013, 0.002]]) { const h = p(sph(0.0034), '#6caa51', x, Math.sqrt(0.0245 ** 2 - x * x - z * z), z); h.scale.y = 0.5; } }], uovo: [3, 0.03, (g, p, i) => { for (const [x, z, r] of [[0, 0, 0.032], [0.02, 0.01, 0.021], [-0.018, 0.013, 0.022], [i % 2 ? 0.006 : -0.009, -0.02, 0.021]]) { const w = p(sph(r), '#fbf7ec', x, 0, z); w.scale.y = 0.0065 / r; } const o = p(sph(0.0145), '#f3b340', 0.002, 0.0045, 0); o.scale.y = 0.66; const l = p(sph(0.003), '#fff3d0', -0.004, 0.0132, 0.003); l.scale.y = 0.4; }],
  riso: [20, 0.0125, (g, p, i) => { for (let k = 0; k < 6; k++) { const o = p(sph(0.0062), k % 3 ? '#fffdf4' : '#f3ecd8', (hash(i, k) - 0.5) * 0.026, (hash(k, i) - 0.5) * 0.009, (hash(i + 5, k) - 0.5) * 0.026); o.scale.set(1.7, 0.75, 0.75); o.rotation.set(0, hash(i, k + 9) * 6, 0); } }], piselli: [16, 0.0105, (g, p, i) => p(sph(0.0115), i % 3 ? '#77bd50' : '#92d067')],
};
/** Un boccone di quell'ingrediente. `dull` lo tinge di poltiglia. */
export function bitOf(food, i, dull = 0) { const g = new THREE.Group(), [, r, make] = BIT[food]; make(g, (ge, c, x = 0, y = 0, z = 0) => { return mesh(g, ge, dull ? smooth('#' + mix(c, '#6d6a3f', dull).getHexString()) : yum(c), x, y, z); }, i); g.userData.r = r; return g; }
export const bitsFor = (keys, share = 1) => keys.flatMap((k) => Array.from({ length: Math.max(2, Math.round(BIT[k][0] * share * 2 / keys.length)) }, (_, i) => [k, i])).sort((a, b) => hash(a[1], a[0].length * 3 + a[0].charCodeAt(0)) - hash(b[1], b[0].length * 3 + b[0].charCodeAt(0)));

// ——— impiattare ———
const inside2 = (x, z, r) => Math.hypot(x, z) < r;
const RIM = 0.162, well = (d) => (d > RIM ? 0 : 0.007 + 0.021 * clamp((d - 0.098) / (RIM - 0.098)) ** 1.4);
/** Il piatto bianco con il bordo azzurro. */
export function china(dish) {
  const P = [[0.001, 0.007], [0.092, 0.007], [0.104, 0.009], [0.122, 0.0145], [0.142, 0.0215], [0.158, 0.0275], [0.162, 0.0285], [0.1635, 0.026], [0.155, 0.02], [0.11, 0.004], [0.085, 0], [0.001, 0]].map(([a, b]) => new THREE.Vector2(a, b));
  mesh(dish, new THREE.LatheGeometry(P, 56), smooth('#fffdf8', { roughness: 0.35, side: THREE.DoubleSide })).receiveShadow = false; for (const [r, y, t] of [[0.153, 0.0268, 0.0028], [0.1, 0.0092, 0.0012]]) { const q = mesh(dish, new THREE.TorusGeometry(r, t, 6, 56), smooth('#7ba0b5')); q.rotation.x = Math.PI / 2; q.position.y = y; q.scale.z = 0.5; q.castShadow = false; }
}
/** Un piatto come l'hai impiattato tu, dai dati salvati. `eat(f)`: quanto ne ha mangiato. */
export function dishUp(parent, d) {
  const g = group(parent), bad = d.s === 'poltiglia', sauce = bad ? smooth('#7d7a4c', { roughness: 0.45 }) : yum(dishOf(d.s).broth, 0.22), soup = d.s === 'vellutata';
  const blobs = d.b.map(([x, z, s]) => { const o = mesh(g, sph(0.03), sauce, x, well(Math.min(Math.hypot(x, z), 0.13)) + 0.001, z); o.castShadow = false; o.scale.set(s, soup ? 0.3 : 0.17, s); return [o, s]; });
  const bits = d.c.map(([k, i, x, y, z, a, b, c]) => { const o = bitOf(d.k[k], i, bad ? 0.62 : 0); o.position.set(x, y, z); o.rotation.set(a, b, c); g.add(o); return o; }).sort((a, b) => b.position.y - a.position.y), top = d.l ? sprig(g, ...d.l) : null;
  return { g, eat(f) { bits.forEach((o, i) => { o.visible = i >= f * bits.length; }); for (const [o, s] of blobs) { const k = Math.max(0, 1 - f); o.visible = k > 0.02; o.scale.x = o.scale.z = s * (0.35 + 0.65 * k); } if (top) top.visible = f < 0.1; } };
}
function sprig(parent, x, y, z) { const l = group(parent, x, y, z); for (const [a, s] of [[0, 1], [2.1, 0.85], [4.2, 0.85]]) { const o = mesh(l, sph(0.015), yum('#5ba653'), Math.cos(a) * 0.012, 0.002, Math.sin(a) * 0.012); o.scale.set(1.1 * s, 0.22, 0.62 * s); o.rotation.y = -a; } return l; }
/** Piatto e pentolino: dove passa il dito cade la pappa. */
export function makePlating(parent) {
  const g = group(parent), dish = group(g); china(dish); const food = group(dish);
  const pan = group(g), PR = 0.082, body = mesh(pan, new THREE.CylinderGeometry(PR, PR * 0.88, 0.085, 32, 1, true), smooth('#4f8f8a', { side: THREE.DoubleSide })); body.receiveShadow = false; cyl(pan, PR * 0.88, PR * 0.88, 0.005, 32, smooth('#f6ead2'), 0, -0.041, 0); const lip = mesh(pan, new THREE.TorusGeometry(PR, 0.0045, 8, 36), smooth('#f6ead2'), 0, 0.0425, 0); lip.rotation.x = Math.PI / 2; const grip = mesh(pan, new THREE.CapsuleGeometry(0.011, 0.11, 4, 12), smooth('#6b4634'), PR + 0.066, 0.02, 0); grip.rotation.z = Math.PI / 2;
  const inside = cyl(pan, PR * 0.96, PR * 0.96, 0.006, 32, '#ffffff', 0, 0.02, 0), stream = cyl(g, 0.008, 0.006, 1, 10, '#ffffff', 0, 0, 0); inside.castShadow = stream.castShadow = false;
  let list = [], blobs = [], sauce = null, tilt = 0, fall = 0, left = 0, quiet = 0; const at = new THREE.Vector3(), goal = new THREE.Vector3(), HOP = 1 / 90;
  const api = {
    g, dish, total: 0, out: 0,
    start(keys, kind) {
      food.clear(); const bad = kind === 'poltiglia'; sauce = bad ? smooth('#7d7a4c', { roughness: 0.45 }) : yum(dishOf(kind).broth, 0.22); inside.material = stream.material = sauce; const soup = kind === 'vellutata';
      list = bitsFor(keys, soup ? 0.45 : 1).map(([k, i]) => ({ k, i, o: bitOf(k, i, bad ? 0.62 : 0), p: new THREE.Vector3(), v: new THREE.Vector3(), r: BIT[k][1], state: 0 })); blobs = []; Object.assign(api, { total: list.length, out: 0, soup, leaf: null }); tilt = fall = left = quiet = 0; at.set(0, 0, 0); g.visible = pan.visible = true; dish.position.set(0, 0, 0); this.step(0, null);
    },
    stop() { g.visible = false; food.clear(); list = []; blobs = []; },
    /** Quanto è stato versato, da 0 a 1. */
    get done() { return api.total ? api.out / api.total : 0; }, get settled() { return api.done >= 1 && quiet > 0.7; },
    /** `spot`: punto del piatto sotto al dito, oppure niente. */
    step(dt, spot) {
      if (spot) { goal.set(Math.max(-0.17, Math.min(0.17, spot.x)), 0, Math.max(-0.15, Math.min(0.15, spot.z))); } at.lerp(goal, Math.min(1, dt * 12)); const pour = !!spot && api.done < 1; tilt += ((pour ? 1 : 0) - tilt) * Math.min(1, dt * 7);
      const th = tilt * 1.18, up = 0.16 + (1 - tilt) * 0.05 + (api.done >= 1 ? quiet * 0.5 : 0), lx = -PR * Math.cos(th) - 0.0425 * Math.sin(th), ly = -PR * Math.sin(th) + 0.0425 * Math.cos(th); pan.rotation.z = th; pan.position.set(at.x + 0.004 - lx, up - ly, at.z); inside.position.y = 0.024 - api.done * 0.055; inside.scale.setScalar(1 - api.done * 0.1); inside.rotation.z = -th * 0.45; inside.visible = api.done < 0.98;
      const flow = pour && tilt > 0.72; stream.visible = flow && api.done < 0.9; if (stream.visible) { const y0 = well(Math.hypot(at.x, at.z)); stream.position.set(at.x, (up + y0) / 2, at.z); stream.scale.set(1 + Math.sin(fall * 40) * 0.15, up - y0, 1); }
      if (flow) { fall += dt; while (api.out < api.total && api.out < fall / 2.6 * api.total) { const q = list[api.out++], a = api.out * 2.4; q.state = 1; q.p.set(at.x + Math.cos(a) * 0.012, up, at.z + Math.sin(a) * 0.02); q.v.set(-0.02 + Math.cos(a) * 0.09, -0.25, Math.sin(a) * 0.13); q.o.rotation.set(a, a * 1.7, a * 0.6); q.o.position.copy(q.p); food.add(q.o); }
        const every = api.soup ? 0.022 : 0.05; if (stream.visible && fall - (blobs.last || 0) > every && blobs.length < (api.soup ? 70 : 34)) { blobs.last = fall; const d = Math.hypot(at.x, at.z), a = blobs.length * 2.4, s = api.soup ? 0.04 : 0.018, x = at.x + Math.cos(a) * s, z = at.z + Math.sin(a) * s, dd = Math.hypot(x, z), b = mesh(food, sph(0.03), sauce, x, well(Math.min(dd, dd > RIM ? 9 : 0.13)) + 0.001, z); b.userData.to = (api.soup ? 1.35 : 0.85) + hash(blobs.length, 4) * 0.5; b.castShadow = false; b.scale.set(0.2, 0.05, 0.2); blobs.push(b); void d; } }
      for (const b of blobs) { const s = b.scale.x + (b.userData.to - b.scale.x) * Math.min(1, dt * 5); b.scale.set(s, api.soup ? 0.3 : 0.17, s); }
      left = Math.min(left + dt, HOP * 6); while (left >= HOP) { left -= HOP; physics(); } let moving = false; for (const q of list) if (q.state) { q.o.position.copy(q.p); if (q.v.lengthSq() > 0.0012) moving = true; } if (api.done >= 1) quiet += moving && quiet < 0.02 ? 0 : dt; if (api.done >= 1 && (quiet += 0) > 1.2) pan.visible = false;
    },
    /** Una fogliolina in cima, per i piatti da tre stelle. */
    garnish() { let top = 0.012, x = 0, z = 0; for (const q of list) if (q.p.y + q.r > top && Math.hypot(q.p.x, q.p.z) < 0.1) { top = q.p.y + q.r; x = q.p.x; z = q.p.z; } api.leaf = sprig(food, x, top + 0.002, z); },
    /** Per la foto: via tutto quello che è finito fuori dal piatto. */
    tidy(on) { for (const q of list) q.o.visible = !on || inside2(q.p.x, q.p.z, 0.156); for (const b of blobs) b.visible = !on || inside2(b.position.x, b.position.z, 0.128); },
    /** Com'è venuto, per rimetterlo uguale davanti al cane. */
    save(keys, kind) {
      const n = (v) => Math.round(v * 1000) / 1000, l = api.leaf && api.leaf.position; return { k: keys, s: kind, b: blobs.filter((b) => inside2(b.position.x, b.position.z, 0.128)).map((b) => [n(b.position.x), n(b.position.z), n(b.userData.to)]),
        c: list.filter((q) => inside2(q.p.x, q.p.z, 0.156)).map((q) => [keys.indexOf(q.k), q.i, n(q.p.x), n(q.p.y), n(q.p.z), n(q.o.rotation.x), n(q.o.rotation.y), n(q.o.rotation.z)]), l: l ? [n(l.x), n(l.y), n(l.z)] : 0 };
    },
    /** Impiatta da solo, in un attimo: per i piatti cucinati prima. */
    auto(keys, kind) { const { land } = api; api.land = null; api.start(keys, kind); for (let i = 0; i < 260 && !api.settled; i++) api.step(1 / 30, { x: Math.cos(i * 0.3) * 0.032, z: Math.sin(i * 0.3) * 0.032 }); const d = api.save(keys, kind); api.stop(); api.land = land; return d; },
    /** Quanto è centrato, da 0 a 1. */
    neat() { let m = 0, x = 0, z = 0; for (const q of list) { x += q.p.x; z += q.p.z; if (Math.hypot(q.p.x, q.p.z) > 0.125) m++; } const n = list.length || 1; return clamp(1 - m / n * 2 - Math.hypot(x / n, z / n) * 8); },
  };
  function physics() {
    for (const q of list) if (q.state) { q.v.y -= 5.5 * HOP; q.p.addScaledVector(q.v, HOP); const d = Math.hypot(q.p.x, q.p.z), y = well(d) + q.r * 0.72; if (q.p.y < y) { q.p.y = y; if (q.v.y < 0) q.v.y *= -0.12; q.v.x *= 0.82; q.v.z *= 0.82; if (d > 0.1 && d < RIM) { q.v.x -= q.p.x / d * 0.02; q.v.z -= q.p.z / d * 0.02; } if (q.state === 1) { q.state = 2; api.land && api.land(q); } } if (q.state === 1) { q.o.rotation.x += 0.05; q.o.rotation.z += 0.03; } }
    for (let i = 0; i < list.length; i++) { const a = list[i]; if (!a.state) continue; for (let j = i + 1; j < list.length; j++) { const b = list[j]; if (!b.state) continue; const x = b.p.x - a.p.x, y = b.p.y - a.p.y, z = b.p.z - a.p.z, r = (a.r + b.r) * 0.86, d2 = x * x + y * y + z * z; if (d2 >= r * r || d2 < 1e-9) continue; const d = Math.sqrt(d2), f = (r - d) / d * 0.42; a.p.x -= x * f; a.p.y -= y * f; a.p.z -= z * f; b.p.x += x * f; b.p.y += y * f; b.p.z += z * f; const k = 0.88; a.v.multiplyScalar(k); b.v.multiplyScalar(k); } }
  }
  api.stop(); return api;
}
void FOODS;
export { yum };
