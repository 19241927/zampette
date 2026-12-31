// La casa (salotto con cucina), il giardino e il canile.
import * as THREE from 'three';
import { box, cyl, ball, mesh, group, mat, melt } from './shapes.js';
import { FOODS, RECIPES, dishOf } from './kitchen.js';
import { makeServe } from './serve.js';
import { makeFeeder, makeFlap } from './decor.js';
import { makeStain } from './stain.js';
import { makeTree, makeHouse, TREE, HOUSE, FACE } from './garden.js';
import { carve, bitOf, bitsFor, makePlating, SEG, yum } from './chef.js';

// Misure della stanza: mezza larghezza, parete di fondo, altezza, e la portafinestra sulla parete destra.
const WX = 1.6, XL = -2.4, B = -2.9, TOP = 2.75, DZ = 1.42, DW = 1.3, DH = 2.1;
export const DOOR = { x: WX, z0: DZ - DW / 2, z1: DZ + DW / 2, h: DH };
// Dove può camminare il cane, dentro e fuori, e dove sono le sue cose.
export const AREA = { x0: -1.55, x1: 1.05, z0: -0.7, z1: 2.7 };
export const YARD = { x0: WX + 0.9, x1: WX + 3.6, z0: DZ - 1.5, z1: DZ + 1.4 };
export const SPOTS = { bowl: [-0.4, 0.02], bed: [0.32, 2.25], crate: [-2.09, 2.05], door: [WX, DZ], garden: [WX + 1.9, DZ + 0.2], front: [-0.4, 1.7] };
/** Cose da aggirare: [x, z, raggio]. */
export const SOLID = [[...SPOTS.crate, 0.4], [0.62, -0.5, 0.42], [1.2, -0.5, 0.42], [0.66, 0, 0.17], [1.24, 0, 0.17], [-0.4, 0.02, 0.15], [0.04, 0.02, 0.15], [-0.4, -0.31, 0.1], [...TREE, 0.36]];
/** Le stanze: dove si cammina, che cosa si aggira, da dove si entra. */
export const PLACES = {
  sotto: { name: 'Soggiorno', where: 'in soggiorno', area: AREA, solid: SOLID, way: [-1.95, -0.3] },
  // `ways`: per ogni stanza vicina, da dove si passa e dove si sparisce
  corridoio: { name: 'Corridoio', where: 'nel corridoio', top: [-0.6, -1.3], area: { x0: -0.4, x1: 0.95, z0: -1.6, z1: 1.3 }, solid: [], ways: { sotto: [[-0.3, -1.25], [-1.03, -1.2]], camera: [[-0.5, -1.9], [-0.5, -2.8]], bagno: [[0.7, -1.5], [1.8, -1.5]] } },
  camera: { name: 'Camera', where: 'in camera', area: { x0: -1.1, x1: 0.85, z0: -0.15, z1: 1.35 }, solid: [[1.35, 0.42, 0.42]], way: [-1.14, -2.05], bed: [0.72, -0.75, 0.5] },
  bagno: { name: 'Bagno', where: 'in bagno', area: { x0: -0.8, x1: 0.95, z0: -0.5, z1: 1.35 }, solid: [[1.25, 0.6, 0.35], [-1.4, 0.4, 0.35]], way: [-1.14, -2.05], tub: [0.45, -1.62] },
};
export const RUGS_AT = { scendiletto: [-0.3, 0.3], tappetino: [0.3, -0.72] };
/** Altezza delle scale: salgono verso il fondo, uno scalino ogni venti centimetri. */
export const rise = (z) => Math.max(0, Math.min(2.62, -0.48 - z));
/** Il terreno sotto le zampe sulle scale: `line` segue i bordi degli scalini, `step` è lo scalino vero. */
export const LAND = {
  sotto: { line: rise, step: (z) => (z > -0.7 ? 0 : Math.min(13, Math.floor((-0.7 - z) / 0.2) + 1) * 0.2 + 0.02) },
  corridoio: { line: (z) => Math.min(0, -0.93 - z), step: (z) => (z < -0.95 ? 0 : -(Math.floor((z + 0.95) / 0.2) + 1) * 0.2 + 0.02) },
};
/** Cose da toccare: [zona a cui ti avvicini con due tocchi, angolo minimo, angolo massimo]. */
export const THINGS = {
  porta: ['porta', [-1.54, 0, B - 0.1], [-0.75, 2.06, B + 0.12]], fornelli: ['cucina', [-0.74, 0, B], [0.92, 1.4, B + 0.62]], frigo: ['cucina', [0.92, 0, B], [1.6, 1.82, B + 0.72]],
  bancone: ['cucina', [0.3, 0, -0.88], [1.6, 1.08, 0.18]], ciotola: ['ciotola', [-0.62, 0, -0.2], [0.26, 0.24, 0.24]], giochi: ['giochi', [-2.4, 0, 1.7], [-1.86, 0.62, 2.4]],
  cuccia: [null, [-0.22, 0, 1.71], [0.86, 0.28, 2.79]], finestra: ['finestra', [WX - 0.12, 0, DOOR.z0], [WX + 0.1, DH, DOOR.z1]],
  scale: ['scale', [-2.36, 0, -3.1], [-1.56, 2.6, -0.55]],
  armadio: ['armadio', [1.08, 0, -0.1], [1.6, 2.05, 0.94], 'camera'], comodino: [null, [-0.4, 0, -2.4], [0.06, 0.88, -1.93], 'camera'], tende: [null, [-0.04, 1.05, -2.4], [1.48, 2.26, -2.2], 'camera'],
  water: [null, [0.95, 0, 0.32], [1.6, 0.88, 0.88], 'bagno'], lavandino: [null, [-1.6, 0, 0.1], [-1.1, 1.1, 0.72], 'bagno'], telo: [null, [-0.74, 0.95, -2.4], [-0.3, 1.62, -2.2], 'bagno'], lampadari: [null, [0.5, 1.8, -0.72], [1.46, 2.12, -0.28]],
  letto: ['letto', [0.08, 0, -2.4], [1.36, 1, -0.45], 'camera'], uscita: ['uscita', [-1.52, 0, -2.5], [-0.76, 2.06, -2.28], 'camera'],
  vasca: ['vasca', [-0.33, 0, -2.05], [1.22, 0.62, -1.18], 'bagno'], uscita2: ['uscita', [-1.52, 0, -2.5], [-0.76, 2.06, -2.28], 'bagno'],
  versoCamera: ['versoCamera', [-1.06, 0, -2.5], [-0.18, 2.06, -2.3], 'corridoio'], versoBagno: ['versoBagno', [1.2, 0, -2.0], [1.5, 2.06, -1.0], 'corridoio'], giu: ['giu', [-1.35, -0.3, -1.0], [-0.66, 0.95, 0.8], 'corridoio'],
};
/** Da dove si guarda una zona: occhio, punto guardato, larghezza in gradi. */
export const ZOOM = {
  cucina: [[0.3, 2.0, 0.95], [0.42, 0.72, -2.6], 48], pentola: [[0.2, 1.72, -1.75], [0.22, 0.98, -2.58], 34], tagliere: [[-0.44, 1.72, -2.0], [-0.44, 0.86, -2.6], 33], tuffo: [[0.23, 1.86, -1.55], [0.23, 1.13, -2.62], 33], piatto: [[-0.44, 1.66, -2.0], [-0.42, 0.9, -2.58], 35], ciotola: [[-0.06, 1.05, 1.72], [-0.2, -0.2, 0.02], 34],
  cuccia: [[0.12, 1.3, 3.98], [0.3, -0.28, 2.25], 40], porta: [[-0.8, 1.45, -0.4], [-1.14, 0.95, -2.9], 34], giochi: [[-1.12, 1.15, 2.5], [-2.14, 0.16, 2.03], 38],
  versoCamera: [[-0.4, 1.5, -0.5], [-0.56, 1.0, -2.8], 38], versoBagno: [[0.05, 1.5, 0.1], [1.75, 0.95, -2.1], 38], giu: [[-0.75, 1.6, -1.9], [-1.03, -0.5, 0.2], 40],
  armadio: [[-0.55, 1.35, 1.95], [0.95, 0.62, 0.35], 46],
  scale: [[-1.35, 1.5, 2.1], [-1.93, 1.25, -1.7], 36], uscita: [[-0.8, 1.45, 0.3], [-1.14, 0.95, -2.4], 36], letto: [[-0.15, 1.75, 1.35], [0.62, 0.4, -1.3], 46], vasca: [[0.4, 1.4, 0.75], [0.45, 0.42, -1.62], 38],
};
export const COLORS = { corallo: '#d98a70', sole: '#ecbd5a', bosco: '#7fa377', mare: '#7ba0b5', lavanda: '#a68fbd', sabbia: '#c4b199', menta: '#8fc7b0', rosa: '#e3a0b2', notte: '#56618a' };
export const SHAPES = { ciambella: 'Ciambella', cuscino: 'Cuscino', cesta: 'Cesta' };
/** Da dove guardi: in casa e affacciato sul giardino. */
export const EYE = { sotto: [-0.45, 2.12, 4.8], corridoio: [-0.35, 1.72, 2.75], camera: [-0.2, 1.85, 3.75], bagno: [-0.2, 1.85, 3.75], yard: [WX + 0.12, 1.62, DZ] };
export const SUN = new THREE.Vector3(-1.7, 3.9, 4.2);

// I colori di casa, un gruppo per ogni cosa: qui si aggancerà «Decora».
export const STYLE = {
  walls: '#e9e4d6', trim: '#fffaf0', floor: ['#dcb98d', '#e0be93', '#d8b487', '#debb90'],
  counter: { body: '#f7f0e2', panel: '#eee4d0', top: '#c99a66' }, fridge: { body: '#a9c5bf', edge: '#94b3ac', handle: '#fffaf0' },
  stools: { seat: '#d98a70', leg: '#b9824c' }, bed: { rim: '#c4b199', base: '#b9a58c', pillow: '#fff3dd' },
  bowls: { food: '#d98a70', foodIn: '#a8604a', water: '#7ba0b5', waterIn: '#8fd6ea' }, crate: { wood: '#d9a066', dark: '#b9824c' }, stove: { body: '#f7f0e2', panel: '#eee4d0', top: '#c99a66', oven: '#5b6668', hob: '#3d4448', pot: '#d98a70' }, front: { wood: '#c98a5e', panel: '#b97a50' }, lamp: '#ffd98a',
};

const glow = (c, i = 1) => mat(c, { emissive: c, emissiveIntensity: i });

export function lights(scene) {
  const hemi = new THREE.HemisphereLight('#fff6e8', '#b07a56', 1.7);
  const sun = new THREE.DirectionalLight('#ffe9c9', 2.4);
  sun.position.copy(SUN);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 4.4, bottom: -3.2, near: 0.5, far: 13 });
  sun.shadow.radius = 4; sun.shadow.normalBias = 0.02;
  scene.add(hemi, sun, sun.target);
  return { hemi, sun };
}

export function planks(p, x0, x1, z0, z1, w, colors) {
  let i = 0;
  for (let x = x0; x < x1; x += w) {
    let z = z0 - ((i * 7) % 5) * 0.28, j = 0;
    while (z < z1) {
      const l = 1.5, a = Math.max(z, z0), b = Math.min(z + l, z1); // tagliate a misura: niente assi che spuntano di là
      if (b - a > 0.02) box(p, w - 0.012, 0.04, b - a - 0.012, colors[(i * 3 + j * 2) % colors.length], x + w / 2, -0.02, (a + b) / 2).castShadow = false; z += l; j++;
    }
    i++;
  }
}

const PAW = [[0, -0.05, 0.1, 0.085], [-0.12, 0.06, 0.042, 0.055], [-0.045, 0.12, 0.042, 0.058], [0.045, 0.12, 0.042, 0.058], [0.12, 0.06, 0.042, 0.055]];
export function paw(p, color, x, y, z, s = 1) {
  const g = group(p, x, y, z); g.scale.setScalar(s);
  for (const [a, b, rx, ry] of PAW) { const m = mesh(g, new THREE.CircleGeometry(1, 9), color, a, b, 0); m.scale.set(rx, ry, 1); m.castShadow = false; }
  return g;
}

/** I due colori di un piatto pronto. */
const looks = (dish) => { const r = RECIPES[dish]; return r ? r.sets[0].map((k) => FOODS[k].color) : ['#6d6a3f', '#8f8a58']; };
/** I materiali delle pareti di una stanza, che si possono ridipingere. */
export function paintable(base) {
  const WM = new THREE.MeshStandardMaterial({ color: base, flatShading: true, roughness: 0.9 }), WL = new THREE.MeshStandardMaterial({ color: base, emissive: base, emissiveIntensity: 0.12, flatShading: true, roughness: 0.9 });
  return { WM, WL, paint(c) { WM.color.set(c || base); WL.color.set(c || base); WL.emissive.set(c || base); } };
}
export const FLOORS = { noce: ['#9a6b46', '#a0714b', '#926441', '#9d6e48'], grigio: ['#c3bcb0', '#cac3b7', '#bcb5a9', '#c7c0b4'], ciliegio: ['#b5714f', '#bc7855', '#ad6a49', '#b97552'] };
/** Un pavimento di assi che si può cambiare: ogni volta si rifà e si fonde in un pezzo solo. Solo la faccia sopra: i fianchi bucavano i tappeti. */
export function flooring(scene, areas, base) {
  let g = null, now;
  const set = (k) => { if (g && now === k) return; now = k; if (g) { g.traverse((o) => o.geometry && o.geometry.dispose()); g.removeFromParent(); } g = group(scene); for (const a of areas) planks(g, ...a, FLOORS[k] || base); for (const o of g.children) o.geometry.setIndex([...o.geometry.index.array.slice(12, 18)]); melt(g); };
  set(null); return set;
}

const FIXED = SOLID.length;
export function makeRoom(style = STYLE) {
  SOLID.length = FIXED;
  const scene = new THREE.Scene(), l = lights(scene), parts = {};
  scene.background = new THREE.Color('#9ddcf0');
  const flatOn = (p, ...a) => { const m = box(p, ...a); m.castShadow = false; return m; }, flat = (...a) => flatOn(scene, ...a);
  const { paint, WM, WL } = paintable(style.walls), seats = new THREE.MeshStandardMaterial({ color: style.stools.seat, flatShading: true, roughness: 0.9 });
  const Z1 = 5.6, wall = (z0, z1, y0, y1) => flat(0.12, y1 - y0, z1 - z0, WM, WX + 0.06, (y0 + y1) / 2, (z0 + z1) / 2);

  // Pavimento, pareti e soffitto
  const RW = WX - XL, MX = (WX + XL) / 2; flat(RW, 0.02, Z1 - B, '#8a5c36', MX, -0.05, (Z1 + B) / 2);
  const setFloor = flooring(scene, [[XL, WX - 0.01, B, Z1, RW / 15]], style.floor);
  flat(0.1, TOP, Z1 - B, WL, XL - 0.05, TOP / 2, (Z1 + B) / 2); flat(WX + 1.56, TOP, 0.12, WM, (WX - 1.56) / 2, TOP / 2, B - 0.06);
  // Il soffitto è aperto sopra le scale: guardando su si vede il piano di sopra
  const cm = new THREE.MeshStandardMaterial({ color: '#fbf6ea', emissive: '#fbf1de' }), HX = -1.53, HZ = -0.75, ceil = flat(WX + 0.15 - HX, 0.1, Z1 - B, cm, (WX + 0.15 + HX) / 2, TOP + 0.05, (Z1 + B) / 2); flat(HX - XL + 0.12, 0.1, Z1 - HZ, cm, (HX + XL - 0.08) / 2, TOP + 0.05, (Z1 + HZ) / 2);
  { const U = 2.6, UT = 4.9, ZB = -4.5, XR = 0.4, w = mat('#efe4cc', { emissive: '#efe4cc', emissiveIntensity: 0.2 }), cx = (XL + XR) / 2; flat(0.1, UT - TOP, HZ - ZB, w, XL - 0.05, (UT + TOP) / 2, (HZ + ZB) / 2); flat(XR - XL, UT - U, 0.1, w, cx, (UT + U) / 2, ZB - 0.05); flat(0.1, UT - TOP - 0.08, HZ - ZB, w, XR + 0.05, (UT + TOP + 0.08) / 2, (HZ + ZB) / 2); flat(XR - XL + 0.2, 0.1, HZ - ZB + 0.2, cm, cx, UT + 0.05, (HZ + ZB) / 2);
    flat(XR - XL, 0.1, -3.3 - ZB, '#cfa680', cx, U - 0.05, (ZB - 3.3) / 2); flat(XR - XL, 0.12, 0.03, style.trim, cx, U + 0.06, ZB + 0.015); flat(0.03, 0.17, HZ - B, style.trim, HX, TOP + 0.03, (HZ + B) / 2); flat(HX - XL, 0.17, 0.03, style.trim, (HX + XL) / 2, TOP + 0.03, HZ);
    for (let i = 0; i < 9; i++) flat(0.03, 0.66, 0.03, '#fffaf0', HX + 0.05, TOP + 0.4, -1.0 - i * 0.23); flat(0.06, 0.05, 2.1, '#c99a66', HX + 0.05, TOP + 0.75, -1.9);
    flat(0.86, 1.92, 0.06, style.trim, -1.78, U + 0.96, ZB + 0.02); flat(0.74, 1.86, 0.05, '#c98a5e', -1.78, U + 0.93, ZB + 0.045); for (const [y, h] of [[0.5, 0.6], [1.35, 0.76]]) flat(0.48, h, 0.012, '#b97a50', -1.78, U + y, ZB + 0.075); ball(scene, 0.03, '#f0c04f', -1.48, U + 0.95, ZB + 0.1);
    flat(0.4, 0.48, 0.03, '#b98457', -1.02, U + 1.25, ZB + 0.02); flat(0.32, 0.4, 0.01, '#fffaf0', -1.02, U + 1.25, ZB + 0.04); paw(scene, '#7ba0b5', -1.02, U + 1.25, ZB + 0.048, 1);
    const cone = cyl(scene, 0.05, 0.15, 0.13, 16, mat(style.lamp, { emissive: style.lamp, emissiveIntensity: 0.8 }), -1.9, UT - 0.42, -3.6); cone.castShadow = false; flat(0.012, 0.36, 0.012, '#8d5a44', -1.9, UT - 0.18, -3.6); }
  wall(B, DOOR.z0, 0, TOP); wall(DOOR.z1, Z1, 0, TOP); wall(DOOR.z0, DOOR.z1, DH, TOP);
  flat(WX + 1.56, 0.12, 0.03, style.trim, (WX - 1.56) / 2, 0.06, B + 0.015); flat(0.03, 0.12, Z1 + 0.6, style.trim, XL + 0.015, 0.06, (Z1 - 0.6) / 2);
  // Scale verso il piano di sopra: attraversano la parete di fondo
  const SX = (XL - 1.56) / 2, SW2 = -1.56 - XL; for (let i = 0; i < 13; i++) { const z = -0.72 - i * 0.2, y = 0.2 * (i + 1); const f = box(scene, SW2 - 0.02, y, 0.2, '#fbf3e2', SX, y / 2, z - 0.1); f.castShadow = i < 9; box(scene, SW2, 0.035, 0.235, '#c99a66', SX, y, z - 0.09); flat(SW2 * 0.56, 0.012, 0.2, '#b8604a', SX, y + 0.02, z - 0.085); flat(SW2 * 0.56, 0.17, 0.012, '#a5523d', SX, y - 0.1, z + 0.004); }
  flat(0.06, 2.55, 1.6, WM, -1.53, 1.275, B - 0.8); flat(0.06, 2.75, 1.6, WM, XL - 0.03, 1.375, B - 0.8);
  for (let i = 0; i < 10; i++) { const z = -0.82 - i * 0.2, y = 0.2 * (i + 1); cyl(scene, 0.016, 0.016, 0.62, 8, '#fffaf0', -1.6, y + 0.31, z); } { const rail = box(scene, 0.055, 0.05, 2.8, '#c99a66', -1.6, 1.79, -1.82); rail.rotation.x = Math.PI / 4; box(scene, 0.085, 0.95, 0.085, '#c99a66', -1.6, 0.475, -0.66); ball(scene, 0.06, '#c99a66', -1.6, 0.99, -0.66, 2); }
  for (const [a, b] of [[B, DOOR.z0], [DOOR.z1, Z1]]) flat(0.03, 0.12, b - a, style.trim, WX - 0.015, 0.06, (a + b) / 2);

  // Portafinestra: disegnata di fronte e poi girata sulla parete destra, insieme al giardino
  const door = parts.door = group(scene, WX, 0, DZ); door.rotation.y = -Math.PI / 2;
  for (const s of [-1, 1]) box(door, 0.08, DH, 0.18, style.trim, s * DW / 2, DH / 2, -0.04);
  box(door, DW + 0.08, 0.09, 0.18, style.trim, 0, DH, -0.04); flatOn(door, DW, 0.03, 0.2, '#e9d5b4', 0, 0.012, -0.06);
  const glass = new THREE.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: 0.16 });
  const leaves = [1, -1].map((s) => {
    const g = group(door, -s * (DW / 2 - 0.04), 0, -0.04), w = DW / 2 - 0.045, h = DH - 0.06;
    for (const x of [0.03, w - 0.03]) box(g, 0.06, h, 0.045, style.trim, s * x, h / 2 + 0.02, 0);
    for (const [y, t] of [[1.02, 0.045], [h, 0.06]]) box(g, w, t, 0.045, style.trim, s * w / 2, y, 0); g.userData.foot = box(g, w, 0.22, 0.045, style.trim, s * w / 2, 0.12, 0); // lo zoccolo si toglie per la porticina
    const p = g.userData.pane = mesh(g, new THREE.PlaneGeometry(w - 0.1, 1), glass, s * w / 2, 0, 0); p.castShadow = p.receiveShadow = false; g.userData.from = (y) => { p.scale.y = h - y; p.position.y = (h + y) / 2; }; g.userData.from(0.23);
    box(g, 0.02, 0.12, 0.09, '#c98f3f', s * (w - 0.035), 1.02, 0); return g;
  });

  // Giardino recintato: prato libero, l'albero e lo spazio per la cuccia li mette garden.js
  const B0 = -2.6, g = group(door, -0.72, 0, 2.6), grass = flatOn(g, 22, 0.1, 11, new THREE.MeshStandardMaterial({ color: '#86c06b', roughness: 0.9 }), 0.7, -0.075, B0 - 5.6);
  for (const [x, z, c] of [[-1.5, -6.9, 0], [-1.25, -7.1, 1], [-1.7, -7.2, 2], [3.1, -7.1, 1], [3.35, -6.9, 0]]) { cyl(g, 0.01, 0.01, 0.16, 4, '#4f8a4a', x, 0.05, z); ball(g, 0.05, ['#f4c04f', '#f58d9c', '#ffffff'][c], x, 0.15, z, 0); }
  const fence = (x, z, len, turn) => { const f = group(g, x, 0, z); f.rotation.y = turn; const n = Math.round(len / 0.42); for (let i = 0; i <= n; i++) box(f, 0.26, 0.95, 0.05, '#fffaf0', (i - n / 2) * 0.42, 0.42, 0); for (const y of [0.25, 0.68]) box(f, len, 0.09, 0.05, '#efe4cf', 0, y, 0.04); };
  fence(0.72, -7.9, 9.2, 0); fence(-3.9, -5.3, 5.2, Math.PI / 2); fence(5.34, -5.3, 5.2, -Math.PI / 2);
  for (const [x, z, h] of [[-3.2, -10.6, 2.6], [-0.6, -11, 2.2], [3.6, -10.8, 2.7], [-5.6, -7.4, 2.6], [6.6, -7, 2.6]]) { cyl(g, 0.12, 0.16, 1, 6, '#8a5c36', x, 0.4, z); ball(g, h * 0.4, '#5c9f5e', x, h * 0.72, z); }
  const sunOrb = mesh(g, new THREE.CircleGeometry(0.7, 20), new THREE.MeshBasicMaterial({ color: '#fff3b8' }), -2.2, 6.2, -14); sunOrb.castShadow = false;

  // Bancone della cucina
  const cw = 1.2, cx = 0.98, cz = -0.55, cn = parts.counter = group(scene, cx, 0, cz), C = style.counter;
  cn.scale.y = 0.95; box(cn, cw, 0.84, 0.42, C.body, 0, 0.45, -0.03); flatOn(cn, cw - 0.06, 0.06, 0.36, '#8d7a66', 0, 0.03, -0.03);
  for (let i = 0; i < 3; i++) flatOn(cn, cw / 3 - 0.06, 0.66, 0.02, C.panel, (i - 1) * cw / 3, 0.46, 0.185);
  box(cn, cw + 0.1, 0.06, 0.62, C.top, 0, 0.9, 0.03);
  cyl(cn, 0.15, 0.09, 0.08, 16, '#fffaf0', -0.42, 0.97, 0); ball(cn, 0.06, '#e2705a', -0.46, 1.03, 0.02); ball(cn, 0.06, '#f0b64a', -0.37, 1.03, -0.02); ball(cn, 0.055, '#8bb95e', -0.42, 1.04, 0.07);
  // Sgabelli
  parts.stools = [-0.32, 0.26].map((x) => {
    const st = group(scene, cx + x, 0, cz + 0.52); cyl(st, 0.16, 0.15, 0.06, 20, seats, 0, 0.62, 0);
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, k = cyl(st, 0.016, 0.018, 0.61, 8, style.stools.leg, Math.cos(a) * 0.12, 0.3, Math.sin(a) * 0.12); k.rotation.set(Math.sin(a) * -0.09, 0, Math.cos(a) * 0.09); }
    mesh(st, new THREE.TorusGeometry(0.135, 0.009, 6, 24), style.stools.leg, 0, 0.22, 0).rotation.x = Math.PI / 2; return st;
  });
  // Frigo
  const fr = parts.fridge = group(scene, WX - 0.34, 0, B + 0.34), F = style.fridge;
  box(fr, 0.66, 1.72, 0.6, F.edge, 0, 0.9, 0); for (const [y, h] of [[0.6, 1.02], [1.44, 0.6]]) { box(fr, 0.64, h, 0.05, F.body, 0, y, 0.32); box(fr, 0.03, 0.24, 0.04, F.handle, -0.25, y > 1 ? 1.32 : 0.9, 0.36); }
  paw(fr, '#d98a70', 0.13, 1.5, 0.348, 0.45);

  // Mobiletto tra i fornelli e il frigo
  { const m = group(scene, 0.665, 0, B + 0.3), S = style.stove; box(m, 0.52, 0.82, 0.52, S.body, 0, 0.45, 0); box(m, 0.54, 0.05, 0.58, S.top, 0, 0.885, 0.01); for (const [y, h] of [[0.68, 0.18], [0.35, 0.42]]) { flatOn(m, 0.45, h, 0.02, S.panel, 0, y, 0.265); box(m, 0.14, 0.02, 0.03, S.top, 0, y + h / 2 - 0.06, 0.285); } flatOn(m, 0.54, 0.42, 0.015, '#dfe7df', 0, 1.12, -0.285); for (const x of [-0.14, 0.08]) flatOn(m, 0.008, 0.42, 0.004, '#cdd8ce', x, 1.12, -0.276); flatOn(m, 0.54, 0.008, 0.004, '#cdd8ce', 0, 1.12, -0.276); cyl(m, 0.055, 0.045, 0.1, 12, '#d98a70', 0.06, 0.96, -0.08); for (let i = 0; i < 6; i++) ball(m, 0.034, i % 2 ? '#6fae5c' : '#86c06b', 0.06 + Math.cos(i * 1.05) * 0.04, 1.04 + (i % 3) * 0.02, -0.08 + Math.sin(i * 1.05) * 0.04); }

  // Cucinetta accanto al frigo: due moduli, uno con il forno e i fornelli
  const kt = parts.stove = group(scene, -0.16, 0, B + 0.3), S = style.stove;
  box(kt, 1.12, 0.82, 0.52, S.body, 0, 0.45, 0); box(kt, 1.14, 0.05, 0.58, S.top, 0, 0.885, 0.01);
  flatOn(kt, 0.5, 0.68, 0.02, S.oven, 0.28, 0.45, 0.265); flatOn(kt, 0.38, 0.26, 0.02, '#2f3739', 0.28, 0.4, 0.275); box(kt, 0.38, 0.025, 0.03, S.panel, 0.28, 0.6, 0.29);
  for (let i = 0; i < 3; i++) { const k = cyl(kt, 0.022, 0.022, 0.03, 12, '#fffaf0', 0.16 + i * 0.12, 0.71, 0.285); k.rotation.x = Math.PI / 2; }
  for (const [y, h] of [[0.68, 0.18], [0.35, 0.42]]) { flatOn(kt, 0.48, h, 0.02, S.panel, -0.28, y, 0.265); box(kt, 0.14, 0.02, 0.03, S.top, -0.28, y + h / 2 - 0.06, 0.285); }
  flatOn(kt, 0.46, 0.012, 0.42, S.hob, 0.28, 0.915, 0); for (const x of [0.18, 0.39]) { const h = mesh(kt, new THREE.TorusGeometry(0.06, 0.008, 6, 20), '#7d878a', x, 0.924, 0.02); h.rotation.x = Math.PI / 2; h.castShadow = false; }
  const PX = 0.39, PZ = 0.02, enamel = mat('#4f8f8a', { flatShading: false, roughness: 0.28, side: THREE.DoubleSide }), cream = mat('#f6ead2', { flatShading: false, roughness: 0.4, side: THREE.DoubleSide }), lathe = (g, P, m, y) => mesh(g, new THREE.LatheGeometry(P.map((p) => new THREE.Vector2(...p)), 40), m, PX, y, PZ);
  // La casseruola: smalto fuori, crema dentro, bordo tondo e due manici veri
  const wallPot = lathe(kt, [[0, 0], [0.088, 0], [0.1, 0.006], [0.113, 0.03], [0.119, 0.062], [0.12, 0.092], [0.12, 0.112]], enamel, 0.93); wallPot.receiveShadow = false; lathe(kt, [[0.112, 0.112], [0.112, 0.08], [0.108, 0.04], [0.09, 0.012], [0, 0.01]], cream, 0.93).castShadow = false; { const rim = mesh(kt, new THREE.TorusGeometry(0.116, 0.0055, 10, 44), cream, PX, 1.043, PZ); rim.rotation.x = Math.PI / 2; }
  const lidPot = group(kt, PX, 1.048, PZ); { const d = mesh(lidPot, new THREE.LatheGeometry([[0.121, 0], [0.119, 0.008], [0.09, 0.024], [0.045, 0.034], [0, 0.036]].map((p) => new THREE.Vector2(...p)), 40), enamel); void d; cyl(lidPot, 0.012, 0.015, 0.014, 16, mat('#c99a66', { flatShading: false }), 0, 0.04, 0); const n = mesh(lidPot, new THREE.SphereGeometry(0.02, 18, 12), mat('#c99a66', { flatShading: false }), 0, 0.054, 0); n.scale.y = 0.7; }
  const stew = group(kt, PX, 1.015, PZ), broth = cyl(stew, 0.109, 0.109, 0.008, 24, '#ffffff', 0, 0, 0); let inside = '', bits = []; broth.castShadow = false;
  /** I bocconi che galleggiano: quelli degli ingredienti già messi. */
  function float(keys, dull) { const id = keys.join() + dull; if (id === inside) return; inside = id; for (const o of bits) stew.remove(o); const all = bitsFor(keys, 0.62); bits = all.map(([k, i], n) => { const o = bitOf(k, i, dull), a = n * 2.4, d = 0.09 * Math.sqrt((n + 0.6) / all.length); o.position.set(Math.cos(a) * d, 0.004, Math.sin(a) * d); o.rotation.set((n % 5 - 2) * 0.2, a, (n % 3 - 1) * 0.25); o.traverse((q) => { q.castShadow = false; }); stew.add(o); return o; }); }
  const ladle = group(kt, PX, 1.02, PZ); { const q = cyl(ladle, 0.009, 0.009, 0.3, 8, '#c99a66', 0.06, 0.13, 0); q.rotation.z = -0.3; { const b = mesh(ladle, new THREE.SphereGeometry(0.028, 18, 12), mat('#c99a66', { flatShading: false }), 0.018, 0.0, 0); b.scale.set(1, 0.5, 0.8); } }
  /** Pentola sul fuoco: `dish` null la richiude; `turn` è quanto hai girato, `done` da 0 a 1. */
  function cooking(dish, turn = 0, done = 0, keys = null) {
    lidPot.visible = !dish; stew.visible = ladle.visible = !!dish; if (!dish) { float([], 0); return; }
    const mush = dish === 'poltiglia', mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), Math.round(t * 12) / 12).getHexString();
    broth.material = mush ? mat(mix('#f6e7b4', dishOf(dish).broth, done)) : yum(mix('#f6e7b4', dishOf(dish).broth, done), 0.2); float(keys || RECIPES[dish]?.sets[0] || ['patata'], mush ? Math.round(done * 4) * 0.16 : 0); bits.forEach((o, i) => { o.position.y = 0.004 + Math.sin(turn * 1.3 + i * 2) * 0.003; });
    stew.rotation.y = -turn * 0.6; ladle.position.set(PX + Math.cos(turn) * 0.045, 1.02, PZ + Math.sin(turn) * 0.045);
  }
  /** Pentola aperta con l'acqua e quello che c'è già dentro. */
  function openPot(keys, hop = 0) { lidPot.visible = ladle.visible = false; stew.visible = true; broth.material = yum(keys.length ? '#f6e7b4' : '#a9dff0', 0.15); float(keys, 0); stew.position.y = 1.015 + Math.sin(hop * 9) * 0.006 * Math.exp(-hop * 4); }
  cooking(null);
  // Tagliere: qui si affetta, si impasta, si sgrana, si rompe e si sciacqua
  const bd = group(kt, -0.28, 0.91, 0.04); box(bd, 0.46, 0.022, 0.32, '#f0cf9c', 0, 0.011, 0); cyl(bd, 0.018, 0.018, 0.024, 14, '#b98a58', 0.2, 0.012, -0.12).castShadow = false;
  const loaf = group(bd, 0, 0.058, 0.01), slices = [], marks = []; let LW = 0.05;
  for (let i = 0; i < SEG; i++) slices.push(group(loaf));
  for (let j = 0; j < SEG - 1; j++) { const m = mesh(loaf, new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#fffaf0' })); m.castShadow = m.receiveShadow = false; marks.push(m); }
  /** Mette sul tagliere l'ingrediente da affettare, già diviso in fette. */
  function layLoaf(food) {
    slices.forEach((q) => { loaf.add(q); q.scale.setScalar(1); q.rotation.set(0, 0, 0); }); const c = carve(food, slices); LW = c.W; loaf.position.y = 0.022 + c.low; loaf.userData.low = c.low;
    marks.forEach((m, j) => { m.geometry.dispose(); m.geometry = c.marks[j]; });
  }
  /** Una ciotolina da cucina, con il bordo tondo. */
  const cupOf = (c, inner) => { const g = group(bd), prof = (l) => l.map(([a, b]) => new THREE.Vector2(a, b)); mesh(g, new THREE.LatheGeometry(prof([[0.001, 0.002], [0.05, 0], [0.053, 0.007], [0.082, 0.024], [0.101, 0.05], [0.107, 0.07], [0.1045, 0.0735], [0.101, 0.071]]), 40), mat(c, { flatShading: false, roughness: 0.4, side: THREE.DoubleSide })); const q = mesh(g, new THREE.LatheGeometry(prof([[0.101, 0.071], [0.095, 0.05], [0.077, 0.028], [0.05, 0.013], [0.001, 0.01]]), 40), mat(inner, { flatShading: false, roughness: 0.4, side: THREE.DoubleSide })); q.receiveShadow = false; return g; };
  // Uova: due colpi e si aprono sopra la ciotolina
  const cup = cupOf('#e98f86', '#fff4ea'), CUP = [0, 0.022, -0.03], egg0 = [-0.165, 0.165], zig = (a) => Math.abs(((a / Math.PI * 7) % 2 + 2) % 2 - 1) * 0.011 - 0.0055;
  const albumen = cyl(cup, 0.09, 0.08, 0.004, 36, new THREE.MeshStandardMaterial({ color: '#fff6d2', transparent: true, opacity: 0.82, roughness: 0.12 }), 0, 0.04, 0); albumen.castShadow = false;
  const eggs = egg0.map((x, i) => {
    const q = group(bd, x, 0.022, 0.09), R = 0.043, side = (top, r, m) => { const g = new THREE.SphereGeometry(r, 42, 12, 0, Math.PI * 2, top ? 0 : Math.PI / 2, Math.PI / 2), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k), e = 1 - Math.min(1, Math.abs(y) / r * 2.2); p.setY(k, y * (top ? 1.42 : 1.05) + zig(Math.atan2(p.getZ(k), p.getX(k))) * e); } g.computeVertexNormals(); return new THREE.Mesh(g, m); };
    const shell = mat('#f2c9a2', { flatShading: false, roughness: 0.6 }), lining = mat('#fffaf2', { flatShading: false, side: THREE.BackSide }), half = (top) => { const g = group(q, 0, 0.046, 0); for (const m of [side(top, R, shell), side(top, R * 0.975, lining)]) { m.castShadow = m.material === shell; g.add(m); } return g; };
    const up = half(true), low = half(false), crack = mesh(q, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 42 }, (_, k) => { const a = k / 42 * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * R * 1.008, zig(a), Math.sin(a) * R * 1.008); }), true), 84, 0.0011, 5, true), '#8a5f45', 0, 0.046, 0); crack.castShadow = false;
    const yolk = mesh(cup, new THREE.SphereGeometry(0.029, 24, 16), mat('#ffa51c', { flatShading: false, roughness: 0.2, emissive: '#ff9a10', emissiveIntensity: 0.22 })); yolk.castShadow = false; return { q, up, low, crack, yolk, x, n: 0, t: 0, to: [i ? 0.036 : -0.036, i ? -0.012 : 0.014] };
  });
  const ease = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
  /** Un uovo al suo punto: 0 intero, 1 crepato contro il bordo, 2 aperto sopra la ciotolina. */
  function poseEgg(e) {
    const { q, up, low, yolk } = e, s = Math.sign(e.x), t = e.t; e.crack.visible = e.n === 1; let x = e.x, y = 0.022, z = 0.09, a = 0, open = 0, flat = 0; yolk.visible = false;
    if (e.n === 1) { const k = Math.sin(Math.min(1, t / 0.34) * Math.PI); x -= s * 0.05 * k; z -= 0.045 * k; y += 0.055 * k; a = s * 0.5 * k; }
    else if (e.n === 2) { const go = ease(0, 0.24, t), back = ease(0.8, 1.15, t), k = go * (1 - back); open = ease(0.24, 0.5, t); flat = back; x += (CUP[0] - x) * k; z += (CUP[2] - z) * k; y += 0.125 * k + 0.03 * Math.sin(back * Math.PI); const f = Math.max(0, t - 0.36), top = 0.15 - f * f * 2.6; if (f > 0) { const yy = Math.max(0.045, top), u = 1 - (yy - 0.045) / 0.105, wob = yy > 0.045 ? 1.15 : 0.72 + 0.16 * Math.sin((t - 0.56) * 22) * Math.exp(-(t - 0.56) * 5); yolk.visible = true; yolk.position.set(e.to[0] * u, yy, e.to[1] * u); yolk.scale.set(1.08, wob, 1.08); } }
    q.position.set(x, y, z); q.rotation.z = a; low.position.set(-0.05 * open, 0.046, 0); low.rotation.z = -0.9 * open * (1 - flat); up.position.set(0.05 * open, 0.046 + 0.016 * flat, 0); up.rotation.z = -0.9 * open - (Math.PI - 0.9) * flat;
  }
  // Riso nella ciotola d'acqua: da torbida diventa limpida
  const rice = cupOf('#5fa9c9', '#eaf6fa'), water = cyl(rice, 0.082, 0.07, 0.004, 32, '#efe9d8', 0, 0.05, 0), grains = group(rice, 0, 0.052, 0); rice.position.set(0, 0.022, 0.005); rice.scale.set(1.2, 1, 1.2); water.castShadow = false;
  for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.076 * Math.sqrt((i + 0.5) / 46), o = ball(grains, 0.0085, '#fffdf4', Math.cos(a) * r, 0, Math.sin(a) * r); o.scale.set(1.7, 0.8, 0.8); o.rotation.y = i * 1.3; o.castShadow = false; }
  // Baccelli: il coperchio scivola via e si vedono i piselli
  const pods = [[-0.12, -0.06], [0.1, -0.07], [-0.1, 0.08], [0.12, 0.07]].map(([x, z], n) => {
    const q = group(bd, x, 0.036, z), shell = (c, y) => { const m = mesh(q, new THREE.SphereGeometry(1, 24, 12), mat(c, { flatShading: false }), 0, y, 0); m.scale.set(0.09, 0.02, 0.032); return m; };
    q.rotation.y = (n % 2 ? -1 : 1) * 0.12; shell('#3f9a4a', 0); const peas = [-1.5, -0.5, 0.5, 1.5].map((i) => { const b = mesh(q, new THREE.SphereGeometry(0.0165 - Math.abs(i) * 0.0015, 14, 10), yum('#83bd58'), i * 0.033, 0.018, 0); return b; });
    return { q, peas, lid: shell('#63c24f', 0.014) };
  });
  const knife = group(bd); box(knife, 0.004, 0.06, 0.2, '#dfe6e8', 0, 0.03, -0.02); box(knife, 0.018, 0.026, 0.11, '#6b4634', 0, 0.045, 0.135);
  const BL = [[-0.12, -0.06], [0.1, -0.07], [-0.1, 0.08], [0.12, 0.07]];
  const lumps = [[-0.12, -0.06], [0.1, -0.07], [-0.1, 0.08], [0.12, 0.07]].map(([x, z], n) => { const q = group(bd, x, 0.05, z); return { q, rough: mesh(q, new THREE.DodecahedronGeometry(0.05, 0), '#b0665a', 0, 0, 0), round: mesh(q, new THREE.SphereGeometry(0.043, 20, 14), yum('#97553f', 0.55), 0, 0, 0), n }; });
  // ——— dal tagliere alla pentola: si inclina, e il coltello spinge giù tutto ———
  const plating = makePlating(kt); plating.g.position.set(-0.28, 0.911, 0.04); const V3 = THREE.Vector3; let push = null;
  function home() { if (push) for (const o of push.list) { if (o.extra) o.q.removeFromParent(); } for (const [g, y, z] of [[cup, 0.022, -0.03], [rice, 0.022, 0.005]]) { bd.add(g); g.position.set(0, y, z); g.rotation.set(0, 0, 0); } push = null; bd.position.set(-0.28, 0.91, 0.04); bd.rotation.set(0, 0, 0); bd.visible = true; plating.stop(); }
  /** Sul tagliere inclinato quello che hai toccato scivola giù da solo, e i pezzi si spingono a vicenda. */
  function roll({ list }, dt) {
    const live = list.filter((o) => !o.gone && !o.v);
    for (const o of live) if (o.on) { const small = o.r < 0.03; o.s = Math.min(0.75, (o.s || 0) + dt * (small ? 0.9 : 0.42)); o.q.position.z += o.s * dt; if (small) o.q.rotation.x += o.s * dt / o.r; }
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) { const a = live[i], b = live[j]; if (a.r > 0.03 || b.r > 0.03) continue; const p = a.q.position, q = b.q.position, x = q.x - p.x, z = q.z - p.z, d = Math.hypot(x, z) || 1e-4, k = (a.r + b.r) * 0.92 - d; if (k > 0) { const f = k / d * 0.5; p.x = Math.max(-0.15, Math.min(0.15, p.x - x * f)); q.x = Math.max(-0.15, Math.min(0.15, q.x + x * f)); p.z -= z * f; q.z += z * f; if (a.on !== b.on) a.on = b.on = true; } }
  }
  /** La ciotolina si porta sopra la pentola e si inclina: `push.z` dice quanto. */
  function tip(P) {
    const g = P.cup, e = ease(0, 1, P.k), u = Math.max(0, P.z), th = e * (0.3 + u * 1.25), s = Math.sin(th), c = Math.cos(th), lx = PX - 0.035, ly = 1.17, X = lx - 0.107 * c * g.scale.x - 0.07 * s, Y = ly + 0.107 * s * g.scale.x - 0.07 * c;
    g.position.set(P.from.x + (X - P.from.x) * e, P.from.y + (Y - P.from.y) * e + Math.sin(e * Math.PI) * 0.07, P.from.z + (PZ + 0.005 - P.from.z) * e); g.rotation.set(0, 0, -th);
    const n = P.list.length, left = 1 - P.out / n; if (P.food === 'uovo') { albumen.scale.set(0.35 + left * 0.65, 1, 0.35 + left * 0.65); albumen.position.set(0.04 * th, 0.022 + 0.018 * left + 0.012 * th, 0); albumen.rotation.z = th * 0.55; albumen.visible = left > 0.08; eggs.forEach((q, i) => { q.yolk.visible = !P.list[i ? 6 : 3].v; q.yolk.position.set(q.to[0] * 0.8 + 0.05 * th, 0.045 + 0.02 * th, q.to[1]); }); }
    else { grains.position.set(0.035 * th, 0.052 - 0.016 * (1 - left), 0); grains.rotation.z = th * 0.5; grains.children.forEach((o, i) => { o.visible = i < left * 46; }); }
    if (P.k > 0.95) while (P.out < n && (P.out + 0.5) / n < (P.z - 0.12) / 0.86) { const o = P.list[P.out++], a = P.out * 2.4; kt.add(o.q); o.q.visible = true; o.q.position.set(lx + 0.004, ly, PZ + Math.sin(a) * 0.022); o.v = new V3(0.13 + Math.random() * 0.06, 0.05, 0); }
  }
  const slide = {
    /** `before`: quello che è già in pentola. */
    start(food, before) {
      const work = FOODS[food].work, list = []; push = { list, before, food, k: 0, z: -0.155, in: 0, hop: 9 }; knife.visible = true; marks.forEach((m) => { m.visible = false; }); const add = (q, r, extra) => list.push({ q, r, extra, v: null, gone: false });
      if (work === 'chop') { slices.forEach((q, i) => { bd.attach(q); q.position.z += (i % 2 ? -0.012 : 0.012); q.position.x *= 0.82; add(q, 0.045); }); }
      else if (work === 'roll') lumps.forEach((l) => add(l.q, 0.043));
      else if (work === 'egg' || work === 'rinse') { // si versa dalla ciotolina
        const g = work === 'egg' ? cup : rice, n = work === 'egg' ? 9 : 26; kt.updateMatrixWorld(true); kt.attach(g); knife.visible = false; water.visible = false; Object.assign(push, { cup: g, from: g.position.clone(), z: 0, out: 0 });
        for (let i = 0; i < n; i++) { const y = work === 'egg' && (i === 3 || i === 6), q = work === 'rinse' ? bitOf('riso', i) : new THREE.Mesh(new THREE.SphereGeometry(y ? 0.027 : 0.013 + (i % 3) * 0.003, 16, 12), y ? eggs[0].yolk.material : albumen.material); if (work === 'egg') q.scale.set(0.9, 1.25, 0.9); q.visible = false; add(q, 0.013, true); }
      } else { pods.forEach((l) => { l.q.visible = false; }); const n = 18; for (let i = 0; i < n; i++) { const a = i * 2.4, d = 0.09 * Math.sqrt((i + 0.5) / n), q = bitOf(food, i); q.scale.setScalar(1.15); q.position.set(Math.cos(a) * d * 1.15, 0.033, Math.sin(a) * d); q.rotation.y = a; bd.add(q); add(q, 0.013, true); } }
      openPot(before);
    },
    /** `dz`: di quanto il dito ha spinto. Restituisce quanti sono caduti adesso. */
    step(dt, dz) {
      const P = push; if (!P) return 0; P.k = Math.min(1, P.k + dt * 1.7); P.hop += dt; if (P.cup) { if (P.k > 0.9) P.z = Math.max(0, Math.min(1, P.z + dz * 3.4)); tip(P); } const e = P.k * P.k * (3 - 2 * P.k); if (!P.cup) bd.position.set(-0.28 + (PX + 0.28) * e, 0.91 + 0.33 * e + Math.sin(e * Math.PI) * 0.06, 0.04 - 0.15 * e); if (!P.cup) bd.rotation.x = 0.72 * e;
      if (P.k > 0.9 && !P.cup) P.z = Math.max(-0.155, Math.min(0.185, P.z + dz)); knife.position.set(-0.03, 0.03, P.z - 0.012); if (P.k > 0.9 && !P.cup) roll(P, dt); knife.rotation.set(0, Math.PI / 2, 0); let fell = 0; kt.updateMatrixWorld(true);
      for (const o of P.list) {
        if (o.gone) continue; const p = o.q.position;
        if (!o.v) { if (P.cup) continue; if (p.z < P.z + o.r) { const d = P.z + o.r - p.z; p.z += d; o.on = true; o.s = Math.max(o.s || 0, Math.min(0.5, d / Math.max(dt, 0.008) * 0.5)); if (o.r < 0.03) o.q.rotation.x += d * 20; } if (p.z > 0.15) { kt.attach(o.q); o.v = new V3((PX - o.q.position.x) * 2.2, 0.1, 0.1 + Math.random() * 0.08); } }
        else { o.v.y -= 3.4 * dt; p.addScaledVector(o.v, dt); p.z += (PZ - p.z) * Math.min(1, dt * 5); p.x += (PX - p.x) * Math.min(1, dt * 4); o.q.rotation.x += dt * 5; if (p.y < 1.03) { o.gone = true; o.q.visible = false; P.in++; P.hop = 0; fell++; } }
      }
      openPot(P.in >= P.list.length ? [...P.before, P.food] : P.before, P.hop); return fell;
    },
    get done() { return push ? push.in / push.list.length : 0; },
  };
  const prep = {
    slide, plating, get plateAt() { return plating.g.getWorldPosition(new V3()); }, plate(keys, dish) { this.show(null); bd.visible = false; plating.start(keys, dish); },
    marks: SEG - 1, done: [],
    /** Prepara il tagliere per un ingrediente, oppure `null` per riporre tutto. */
    show(food) {
      const work = food && FOODS[food].work; this.done = []; home(); this.food = food; loaf.visible = knife.visible = work === 'chop'; slices.forEach((q) => { loaf.add(q); q.visible = true; }); if (work === 'chop') { layLoaf(food); this.lay(); this.tick(9); this.knife(0.16, 0); }
      lumps.forEach((l, i) => { bd.add(l.q); l.q.position.set(BL[i][0], 0.05, BL[i][1]); l.q.rotation.set(0, 0, 0); l.q.visible = work === 'roll'; this.roll(i, 0, 0); }); pods.forEach((l, i) => { l.q.visible = work === 'open'; this.open(i, 0); }); cup.visible = albumen.visible = work === 'egg'; albumen.position.set(0, 0.04, 0); albumen.rotation.z = 0; albumen.scale.set(0.001, 1, 0.001); eggs.forEach((l, i) => { l.q.visible = work === 'egg'; this.crack(i, 0); }); rice.visible = work === 'rinse'; water.visible = true; grains.position.set(0, 0.052, 0); grains.rotation.set(0, 0, 0); grains.children.forEach((o) => { o.visible = true; }); this.rinse(0, 0);
    },
    crack(i, n) { eggs[i].n = n; eggs[i].t = 0; poseEgg(eggs[i]); },
    /** Le uova si muovono: colpetto sul bordo, poi si aprono e il tuorlo cade nella ciotolina. */
    eggs(dt) { let r = 0; for (const e of eggs) { e.t += dt; poseEgg(e); if (e.n === 2) r += ease(0.4, 0.75, e.t) * 0.5; } const k = r ? 0.55 + r * 0.42 : 0.001; albumen.scale.set(k, 1, k); albumen.position.y = 0.024 + r * 0.014; },
    rinse(p, spin) { grains.rotation.y = -spin; water.material = mat('#' + new THREE.Color('#efe9d8').lerp(new THREE.Color('#a9dcec'), Math.round(p * 10) / 10).getHexString()); },
    /** Le fette già staccate si coricano una sull'altra e fanno vedere l'interno. */
    lay() {
      const cut = (i) => i < 0 || i >= SEG - 1 || !!this.done[i], lone = slices.map((_, i) => cut(i - 1) && cut(i) && this.done.some(Boolean)), xs = []; let x = 0;
      slices.forEach((q, i) => { if (i) x += LW + (this.done[i - 1] ? (lone[i] || lone[i - 1] ? 0.02 : 0.012) : 0); xs.push(x); }); const mid = x / 2;
      slices.forEach((q, i) => { q.userData.x = xs[i] - mid; q.userData.a = lone[i] ? 0.52 : 0; if (i < SEG - 1) { marks[i].position.x = q.userData.x + LW / 2; marks[i].visible = !this.done[i]; } });
    },
    tick(dt) { if (!loaf.visible) return; const k = Math.min(1, dt * 11), low = loaf.userData.low || 0; for (const q of slices) { if (q.parent !== loaf) continue; q.position.x += (q.userData.x - q.position.x) * k; q.rotation.z += (q.userData.a - q.rotation.z) * k; const s = Math.sin(q.rotation.z); q.position.y = LW / 2 * s - low * (1 - Math.cos(q.rotation.z)); q.position.z = 0; } },
    knife(x, down) { knife.position.set(Math.max(-0.21, Math.min(0.21, x)), 0.028 + 0.1 * (1 - down), 0.03); knife.rotation.set(0.12 * (1 - down), 0, 0); },
    /** Prova a tagliare in `x`: restituisce la distanza dal segno più vicino, o null se non c'era niente da tagliare. */
    cut(x) { let best = null, d = 0.04; marks.forEach((m, j) => { const q = Math.abs(m.position.x - x); if (!this.done[j] && q < d) { d = q; best = j; } }); if (best === null) return null; this.done[best] = true; this.lay(); return d; },
    roll(i, p, spin) { const l = lumps[i]; l.rough.scale.set(1.25 - p * 0.5, 0.75 + p * 0.05, 1.1 - p * 0.35); l.rough.visible = p < 0.95; l.round.scale.setScalar(0.55 + p * 0.45); l.q.rotation.y = spin; },
    open(i, p) { const { lid, peas } = pods[i]; lid.position.z = -p * 0.045; lid.rotation.x = -p * 0.9; peas.forEach((b, j) => { b.position.y = 0.018 + p * 0.008 + (p >= 1 ? (j % 2) * 0.004 : 0); b.position.z = p >= 1 ? 0.012 : 0; }); },
    /** I segni ancora da tagliare, in coordinate del mondo. */
    marksX() { loaf.updateWorldMatrix(true, true); return marks.filter((m, j) => !this.done[j]).map((m) => m.getWorldPosition(new THREE.Vector3()).toArray()); },
    /** Punto del mondo → coordinate sul tagliere. */
    local(v) { return bd.worldToLocal(v); }, world(x, z) { bd.updateWorldMatrix(true, false); return bd.localToWorld(new THREE.Vector3(x, 0.05, z)); }, top: 0.97,
  };
  prep.show(null);
  const potAt = new THREE.Vector3(-0.16 + PX, 1.03, B + 0.3 + PZ); for (const q of [-1, 1]) { const h = mesh(kt, new THREE.TorusGeometry(0.03, 0.0085, 10, 20, Math.PI), enamel, PX + q * 0.117, 1.012, PZ); h.rotation.set(-Math.PI / 2, 0, -q * Math.PI / 2); h.rotation.set(Math.PI / 2, 0, q > 0 ? -Math.PI / 2 : Math.PI / 2); }
  flatOn(kt, 1.12, 0.42, 0.015, '#dfe7df', 0, 1.12, -0.285); for (let i = 1; i < 5; i++) flatOn(kt, 0.008, 0.42, 0.004, '#cdd8ce', -0.56 + i * 0.224, 1.12, -0.276); flatOn(kt, 1.12, 0.008, 0.004, '#cdd8ce', 0, 1.12, -0.276);

  // Porta d'ingresso, in fondo a sinistra
  const fd = parts.front = group(scene, -1.14, 0, B), P = style.front;
  for (const q of [-1, 1]) flatOn(fd, 0.07, 2.02, 0.09, style.trim, q * 0.375, 1.01, 0.03); flatOn(fd, 0.82, 0.07, 0.09, style.trim, 0, 2.03, 0.03);
  flatOn(fd, 0.68, 2, 0.05, P.wood, 0, 1, 0.02); for (const [y, h] of [[0.5, 0.66], [1.42, 0.8]]) flatOn(fd, 0.46, h, 0.02, P.panel, 0, y, 0.045);
  ball(fd, 0.035, '#f0c04f', 0.26, 0.98, 0.08);

  // Lampade sopra il bancone
  const power = { on: null, k: 1, lit: false }, shades = new THREE.MeshStandardMaterial({ color: style.lamp, emissive: style.lamp, emissiveIntensity: 0.3, roughness: 0.9 });
  parts.lamps = [-0.3, 0.3].map((x) => { const p = group(scene, cx + x, 0, cz + 0.05); cyl(p, 0.008, 0.008, 0.75, 6, '#6b5a4c', 0, 2.38, 0).castShadow = false; const sh = cyl(p, 0.05, 0.16, 0.16, 20, shades, 0, 1.95, 0); sh.castShadow = false; return p; });
  const lamp = new THREE.PointLight('#ffc476', 0, 7, 1.4); lamp.position.set(cx - 0.2, 1.75, cz + 0.7); scene.add(lamp); scene.userData.lamp = lamp;

  // Cuccia
  const [bx, bz] = SPOTS.bed, cu = parts.bed = group(scene, bx, 0, bz);
  function setBed(shape, color) {
    for (const o of [...cu.children]) { cu.remove(o); o.traverse((q) => q.geometry && q.geometry.dispose()); }
    const c = COLORS[color] || COLORS.sabbia, soft = mat(c, { flatShading: false }), deep = '#' + new THREE.Color(c).multiplyScalar(0.8).getHexString();
    if (shape === 'cuscino') {
      const p = mesh(cu, new THREE.SphereGeometry(0.54, 32, 16), soft, 0, 0.07, 0); p.scale.y = 0.17; mesh(cu, new THREE.TorusGeometry(0.535, 0.014, 8, 40), deep, 0, 0.07, 0).rotation.x = Math.PI / 2; paw(cu, '#fffaf0', 0, 0.166, 0.02, 1.3).rotation.x = -Math.PI / 2;
    } else {
      const rope = shape === 'cesta' ? mat('#c99a66', { flatShading: false }) : soft;
      cyl(cu, 0.5, 0.54, 0.1, 28, shape === 'cesta' ? '#b9824c' : deep, 0, 0.05, 0); cyl(cu, 0.42, 0.42, 0.05, 28, shape === 'cesta' ? c : style.bed.pillow, 0, 0.105, 0);
      const arc = (y, R, t) => { const q = mesh(cu, new THREE.TorusGeometry(R, t, 10, 36, Math.PI * 1.6), rope, 0, y, 0); q.rotation.set(-Math.PI / 2, 0, -Math.PI * 0.62); return q; };
      if (shape === 'cesta') [0.1, 0.155, 0.21].forEach((y, i) => arc(y, 0.49 + i * 0.012, 0.034)); else arc(0.13, 0.47, 0.1).scale.z = 0.75;
    }
  }
  setBed('ciambella', 'sabbia');

  // Ciotole accanto al bancone: davanti il cibo, dietro l'acqua
  const bowl = parts.bowls = group(scene, SPOTS.bowl[0], 0, SPOTS.bowl[1] - 0.18), W = style.bowls;
  flatOn(bowl, 0.92, 0.012, 0.46, '#e9dcc3', 0.22, 0.006, 0.18);
  const dye = [], FB = group(bowl, 0, 0, 0.18);
  for (const [x, c, inside] of [[0, W.food, W.foodIn]]) {
    const a = cyl(FB, 0.15, 0.19, 0.11, 18, c, x, 0.07, 0), b = cyl(FB, 0.135, 0.135, 0.01, 18, inside, x, 0.122, 0);
    const d = mesh(FB, new THREE.TorusGeometry(0.143, 0.017, 6, 20), c, x, 0.126, 0); d.rotation.x = Math.PI / 2; if (!x) dye.push(a, d, b);
  }
  const serve = makeServe(bowl, FB);
  // La ciotola dell'acqua è cava: si vede il livello che scende
  const WB = group(bowl, 0.44, 0, 0.18), side = (g, side, c) => mesh(WB, g, mat(c, { side, flatShading: false }), 0, 0.07, 0); side(new THREE.CylinderGeometry(0.15, 0.19, 0.11, 24, 1, true), THREE.FrontSide, W.water); side(new THREE.CylinderGeometry(0.14, 0.118, 0.11, 24, 1, true), THREE.BackSide, '#6d93a8').castShadow = false;
  cyl(WB, 0.125, 0.125, 0.006, 24, '#6d93a8', 0, 0.026, 0).castShadow = false; mesh(WB, new THREE.TorusGeometry(0.143, 0.017, 6, 24), W.water, 0, 0.126, 0).rotation.x = Math.PI / 2;
  const pool = cyl(WB, 0.136, 0.136, 0.004, 24, mat(W.waterIn, { flatShading: false, roughness: 0.25 }), 0, 0.118, 0); pool.castShadow = false;
  // La brocca per riempirla
  const jug = group(WB, 0.235, 0.62, 0); jug.visible = false; cyl(jug, 0.085, 0.1, 0.24, 18, '#fffaf0', 0, 0, 0); cyl(jug, 0.074, 0.074, 0.01, 18, W.waterIn, 0, 0.118, 0); { const h = mesh(jug, new THREE.TorusGeometry(0.065, 0.014, 6, 16), '#fffaf0', 0.1, 0, 0); h.scale.y = 1.25; box(jug, 0.06, 0.03, 0.05, '#fffaf0', -0.09, 0.11, 0); }
  const stream = cyl(WB, 0.012, 0.018, 1, 8, mat(W.waterIn, { flatShading: false, roughness: 0.25 }), 0.03, 0.3, 0); stream.castShadow = false; stream.visible = false;
  /** Livello dell'acqua, 0–1. `pour`: 0 niente, poi quanto è inclinata la brocca; `ripple`: l'acqua si muove. */
  function fillWater(level, pour = 0, ripple = 0) {
    pool.visible = level > 0.01; pool.position.y = 0.032 + level * 0.086 + Math.sin(ripple) * (ripple ? 0.0025 : 0); pool.scale.setScalar(0.88 + level * 0.12);
    jug.visible = pour > 0; jug.rotation.z = pour * 1.25; jug.position.y = 0.7 - pour * 0.12; const y = pool.position.y; stream.visible = pour > 0.85; stream.scale.y = 0.6 - y; stream.position.y = (0.6 + y) / 2;
  }
  // Il cibo: tanti pezzetti che cadono dal sacchetto e riempiono la ciotola
  const N = 44, dishes = {};
  const piece = {
    crocchette: (g, i) => ball(g, 0.024, ['#a9713f', '#8c5a30', '#c08a4e'][i % 3], 0, 0, 0, 0),
    poltiglia: (g, i) => { const o = ball(g, 0.036, ['#7d7a4c', '#6d6a3f', '#8f8a58'][i % 3], 0, 0, 0, 1); o.scale.y = 0.55; return o; },
  };
  const other = (food) => { const [a, b] = looks(food); const set = RECIPES[food] && RECIPES[food].sets[0]; return (g, i) => { if (!set) return ball(g, 0.025, i % 2 ? a : b, 0, 0, 0, 0); const q = bitOf(set[i % set.length], i); q.scale.setScalar(1.15); g.add(q); return q; }; };
  const bag = group(bowl, 0.2, 0.62, 0.18); bag.visible = false; bag.rotation.z = 1.0;
  const bagBody = box(bag, 0.22, 0.32, 0.13, '#ffffff', 0, 0, 0); box(bag, 0.225, 0.05, 0.135, '#fffaf0', 0, 0.12, 0); paw(bag, '#fffaf0', 0, -0.03, 0.068, 0.55);
  function plate(k) {
    if (dishes[k]) return; const make = piece[k] || other(k);
    const g = dishes[k] = group(bowl, 0, 0, 0.18); g.visible = false;
    for (let i = 0; i < N; i++) {
      const o = group(g), layer = i < 20 ? 0 : i < 34 ? 1 : 2, a = i * 2.4, rad = [0.108, 0.078, 0.042][layer] * Math.sqrt(((i * 7) % 20 + 1) / 20);
      make(o, i); o.rotation.set(i * 1.1 % 0.7, i * 1.7, i * 0.9 % 0.6);
      o.position.set(Math.cos(a) * rad, 0.14 + layer * 0.027, Math.sin(a) * rad); o.userData.y = o.position.y;
    }
  }
  /** Riempie fino a `level` (0–1): i pezzi nuovi cadono dal sacchetto, quelli mangiati spariscono. */
  function fillBowl(food, level, dt = 0) {
    if (food) plate(food);
    for (const k in dishes) dishes[k].visible = k === food;
    if (food) dishes[food].children.forEach((o, i) => {
      const f = o.userData.f = i < level * N ? Math.min(1, (o.userData.f || 0) + dt * 3.2) : 0;
      o.visible = f > 0; o.position.y = o.userData.y + (1 - f * f) * 0.4;
    });
  }
  const setBowl = (color) => { const c = COLORS[color] || COLORS.corallo; dye.forEach((m, i) => { m.material = mat(i < 2 ? c : '#' + new THREE.Color(c).multiplyScalar(0.62).getHexString()); }); };
  // Le pappe cucinate si versano dal pentolino
  const pan = group(bag); cyl(pan, 0.12, 0.1, 0.17, 20, '#d98a70', 0, 0.02, 0); const inPan = cyl(pan, 0.108, 0.108, 0.01, 20, '#ffffff', 0, 0.108, 0); box(pan, 0.2, 0.025, 0.035, '#8d5a44', 0.21, 0.07, 0);
  /** La scatola in mano: `lift` segue il dito. */
  function holdBag(food, lift = 0, shake = 0) {
    bag.visible = !!food; if (!food) return;
    const cooked = food !== 'crocchette'; for (const o of bag.children) o.visible = (o === pan) === cooked; bagBody.material = mat('#4f86b5'); if (cooked) inPan.material = mat(dishOf(food).broth);
    bag.position.y = 0.66 + lift; bag.rotation.z = 1.05 + shake;
  }

  // Cassa dei giochi, con il coperchio aperto
  const crate = parts.crate = group(scene, SPOTS.crate[0], 0, SPOTS.crate[1]), K = style.crate; crate.rotation.y = Math.PI / 2;
  box(crate, 0.56, 0.05, 0.4, K.dark, 0, 0.05, 0); for (const s of [-1, 1]) { box(crate, 0.6, 0.3, 0.035, K.wood, 0, 0.17, s * 0.2); box(crate, 0.035, 0.3, 0.4, K.wood, s * 0.283, 0.17, 0); }
  for (const x of [-0.2, 0.2]) box(crate, 0.05, 0.3, 0.02, K.dark, x, 0.17, 0.222);
  const lid = group(crate, 0, 0.33, -0.2); lid.rotation.x = -1.74; box(lid, 0.62, 0.035, 0.42, K.wood, 0, 0, 0.21); paw(crate, '#fffaf0', 0, 0.17, 0.221, 0.6);
  box(crate, 0.53, 0.02, 0.37, '#8a5c36', 0, 0.17, 0).castShadow = false;

  // Giochi che si spostano
  const toy = {};
  toy.sock = new THREE.Group(); { box(toy.sock, 0.08, 0.035, 0.2, '#fffaf0', 0, 0, 0); box(toy.sock, 0.08, 0.035, 0.05, '#e8674f', 0, 0.001, -0.08); box(toy.sock, 0.081, 0.036, 0.03, '#e8674f', 0, 0, 0.0); box(toy.sock, 0.14, 0.035, 0.08, '#fffaf0', 0.04, 0, 0.1); }
  for (const k in toy) { toy[k].visible = false; scene.add(toy[k]); }

  // Pozzanghera da pulire
  const puddle = group(scene), pee = group(puddle), damp = makeStain(scene, 0.012, 18); puddle.visible = false;
  const wet = new THREE.MeshStandardMaterial({ color: '#f6e383', roughness: 0.15, transparent: true, opacity: 0.85 });
  for (const [x, z, r] of [[0, 0, 0.15], [0.13, 0.05, 0.09], [-0.11, 0.08, 0.1], [-0.03, -0.12, 0.08]]) { const m = cyl(pee, r, r, 0.004, 20, wet, x, r * 0.02, z); m.castShadow = false; }

  // La poltiglia tornata su: resta lì finché non lo pulisci
  const sick = group(scene), goo = new THREE.MeshStandardMaterial({ color: '#cdbf6a', roughness: 0.3 }); sick.visible = false;
  for (const [x, z, r] of [[0, 0, 0.13], [0.11, 0.04, 0.075], [-0.1, 0.06, 0.085], [-0.03, -0.1, 0.07], [0.07, -0.08, 0.05]]) cyl(sick, r, r * 1.06, 0.008, 20, goo, x, 0.002 + r * 0.02, z).castShadow = false;
  [[0.03, 0.03], [-0.06, 0.04], [0.09, 0.03], [-0.02, -0.07], [0.04, -0.04], [-0.1, 0.07], [0, 0.09]].forEach(([x, z], i) => { const m = cyl(sick, 0.013, 0.016, 0.016, 7, new THREE.MeshStandardMaterial({ color: i % 2 ? '#e39a4e' : '#a9b35a', roughness: 0.5 }), x, 0.012, z); m.castShadow = false; m.rotation.y = i; });

  const col = (a, b, u) => new THREE.Color(a).lerp(new THREE.Color(b), u);
  // Quello che non si muove mai diventa un pezzo unico
  melt(scene); melt(door); melt(g, true); for (const o of [cn, fr, ...parts.stools]) melt(o, true); for (const o of leaves) melt(o, true, [o.userData.foot]); melt(crate);
  // Miglioramenti: ciotola grande, distributore, porticina nell'anta di sinistra
  let feeder = null, flap = null, swing = 0;
  function upgrade(own, tall) {
    WB.scale.setScalar(own('up:ciotolona') ? 1.24 : 1); if (feeder && !own('up:dispenser')) { feeder.removeFromParent(); feeder = null; } if (own('up:dispenser') && !feeder) { feeder = makeFeeder(); feeder.position.set(0, 0, -0.13); bowl.add(feeder); }
    if (own('up:porticina') && (!flap || flap.tall !== tall)) { if (flap) flap.g.removeFromParent(); const q = makeFlap(tall); q.position.set((DW / 2 - 0.045) / 2, 0, 0); leaves[0].add(q); leaves[0].userData.foot.visible = false; leaves[0].userData.from(tall + 0.08); flap = { g: q, f: q.userData.f, tall }; }
  }
  makeTree(scene); let kennel = null, plot = null;
  /** La cuccia sul prato: `color` è il tetto, o null se non c'è; `size` la taglia del cane. */
  function setKennel(color, size) {
    if (kennel) { kennel.removeFromParent(); kennel.traverse((o) => o.geometry && o.geometry.dispose()); kennel = null; SOLID.splice(SOLID.indexOf(plot), 1); } if (!color) return;
    const k = 0.5 + 0.56 * size; kennel = makeHouse(color, k); kennel.position.set(HOUSE[0], 0, HOUSE[1]); kennel.rotation.y = FACE; melt(kennel, true); scene.add(kennel); plot = [...HOUSE, 0.42 * k]; SOLID.push(plot);
  }
  let open = 0;
  return {
    /** Colori scelti da te: `wall` e `tint` sono colori o null, `floor` il nome di un pavimento. */
    look(wall, floor, tint) { paint(wall); setFloor(floor); seats.color.set(tint || style.stools.seat); }, upgrade,
    /** Quanto è spinta la porticina: 1 verso fuori, -1 verso dentro. */
    push(v) { swing = v; }, get flap() { return flap; }, flapZ: DZ - (DW / 2 - 0.04) + (DW / 2 - 0.045) / 2,
    scene, power, toy, parts, serve, bowl: fillBowl, water: fillWater, bag: holdBag, setBed, setBowl, cooking, prep, potAt, puddle, pee, sick, damp, setKennel, get kennel() { return !!kennel; }, doorOpen: false,
    /** Porta e luce, secondo l'ora vera; `yard` porta le ombre in giardino. */
    light(hour, dt, yard) { damp.step(dt);
      open += ((this.doorOpen ? 1 : 0) - open) * Math.min(1, dt * 5);
      leaves[0].rotation.y = open * 1.75; leaves[1].rotation.y = -open * 1.75;
      if (flap) { const f = flap.f; f.v = ((f.v || 0) + (swing * 1.55 - f.rotation.x) * dt * 90) * Math.exp(-dt * (swing ? 15 : 6)); f.rotation.x += f.v * Math.min(dt, 0.04); }
      l.sun.target.position.set(yard ? WX + 2 : 0, 0, yard ? DZ : 0); l.sun.position.copy(SUN).add(l.sun.target.position);
      const day = Math.max(0, Math.min(1, Math.min((hour - 6) / 2, (20.5 - hour) / 2.5)));
      const dusk = Math.max(0, 1 - Math.abs(hour - 19) / 1.6);
      const k = 0.5 + 0.5 * day;
      l.hemi.intensity = 1.75 * k; l.sun.intensity = 2.3 * (0.42 + 0.58 * day);
      l.hemi.color.copy(col('#b9b4ea', '#fff6e8', day));
      l.sun.color.copy(col('#ffc890', '#ffe9c9', day));
      ceil.material.emissiveIntensity = 0.42 * day;
      { const auto = 1 - day, to = power.on === null ? auto : power.on ? Math.max(0.55, auto) : 0; power.lit = power.on === null ? day < 0.6 : !!power.on; power.k += (to - power.k) * (dt ? Math.min(1, dt * 14) : 1); lamp.intensity = power.k * 3.4; if (power.on === 0) { const d = 1 - 0.42 * (1 - day); l.hemi.intensity *= d; l.sun.intensity *= d; } shades.emissiveIntensity = power.lit ? 0.75 : 0.06; }
      scene.background.copy(col('#27325f', '#9ddcf0', day)).lerp(new THREE.Color('#f5a37a'), dusk * 0.6);
      grass.material.color.copy(col('#4c7a72', '#86c06b', day));
      sunOrb.material.color.set(day > 0.3 ? '#fff3b8' : '#f4f1ff');
    },
  };
}

export const PEN = 2.1; // distanza tra un box e l'altro
export function makeKennel(count) {
  const scene = new THREE.Scene(); lights(scene).sun.shadow.camera.right = 3.4;
  scene.background = new THREE.Color('#a9dcea'); scene.fog = new THREE.Fog('#a9dcea', 9, 19);
  const W = count * PEN;
  const ground = box(scene, W + 16, 0.1, 14, '#8cc271', W / 2, -0.06, 2); ground.castShadow = false;
  const path = box(scene, W + 16, 0.02, 1.5, '#ead2a4', W / 2, 0, 2.2); path.castShadow = false;
  for (let i = 0; i < 26; i++) { const x = -5 + i * (W + 10) / 26; const t = cyl(scene, 0, 0.7 + (i % 3) * 0.15, 1.6 + (i % 4) * 0.3, 6, i % 2 ? '#5b9c62' : '#4d8a5c', x, 1.3, -5 - (i % 3)); t.castShadow = false; }
  for (let i = 0; i < count; i++) {
    const g = group(scene, i * PEN, 0, 0), c = ['#e8674f', '#f4c04f', '#5c8fb0', '#6fae9f', '#c97b9a'][i % 5];
    box(g, PEN - 0.1, 0.03, 1.9, '#e9cf8f', 0, 0.005, 0).castShadow = false;
    for (let j = 0; j < 22; j++) { const s = box(g, 0.2, 0.012, 0.015, j % 2 ? '#d9b765' : '#f6e2ab', Math.sin(j * 12.9) * 0.85, 0.028, Math.cos(j * 7.7) * 0.8); s.rotation.y = j * 1.7; s.castShadow = false; }
    // Casetta con il tetto colorato: il timpano è la parete stessa, a punta
    const wall = new THREE.Shape([[-0.56, 0], [0.56, 0], [0.56, 0.9], [0, 1.3], [-0.56, 0.9]].map(([a, b]) => new THREE.Vector2(a, b)));
    mesh(g, new THREE.ExtrudeGeometry(wall, { depth: 0.8, bevelEnabled: false }), '#fff3dd', 0, 0, -1.6); box(g, 0.56, 0.5, 0.02, '#4a3431', 0, 0.26, -0.795);
    const arch = cyl(g, 0.28, 0.28, 0.02, 28, '#4a3431', 0, 0.5, -0.795); arch.rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) { const r = box(g, 0.86, 0.09, 1.06, c, s * 0.35, 1.106, -1.17); r.rotation.z = -s * 0.62; }
    const ridge = box(g, 0.13, 0.13, 1.1, c, 0, 1.335, -1.17); ridge.rotation.z = Math.PI / 4;
    paw(g, c, 0, 0.98, -0.79, 0.75);
    // Staccionata ai lati
    for (const s of [-1, 1]) for (let j = 0; j < 5; j++) box(g, 0.05, 0.62, 0.13, '#fffaf0', s * PEN / 2, 0.31, -0.85 + j * 0.4);
    for (const s of [-1, 1]) for (const y of [0.2, 0.46]) box(g, 0.03, 0.06, 1.85, '#fffaf0', s * PEN / 2, y, -0.02);
    cyl(g, 0.12, 0.15, 0.09, 10, c, 0.72, 0.05, -0.35); cyl(g, 0.1, 0.1, 0.01, 10, '#8fd6ea', 0.72, 0.098, -0.35);
  }
  return scene;
}
