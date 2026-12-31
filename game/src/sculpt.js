// Scolpisce il cane come plastilina: tante forme semplici fuse in un'unica superficie, che poi si piega sulle ossa.
import * as THREE from 'three';

const blend = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * 0.25; };

/** Bastoncino arrotondato da `a` a `b`, con raggio che cambia; `wide` lo allarga di lato. */
function stick([a, b, ra, rb, , , wide = 1], x, y, z) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const t = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz || 1)));
  const ex = (px - dx * t) / wide, ey = py - dy * t, ez = pz - dz * t;
  return Math.sqrt(ex * ex + ey * ey + ez * ez) - (ra + (rb - ra) * t);
}

/** `sticks`: [a, b, raggioA, raggioB, osso, fusione, larghezza]. Restituisce la funzione distanza dalla superficie. */
export const field = (all) => { const sticks = all.filter((s) => !s.bone); return (x, y, z) => { let d = 9; for (const s of sticks) d = blend(d, s.shape ? s.shape(x, y, z) : stick(s, x, y, z), s[5]); return d; }; };

/** Superficie liscia attorno alla forma, con i pesi per piegarla sulle ossa. */
export function sculpt(sticks, cell, soft) {
  const f0 = field(sticks), lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const [a, b, ra, rb, , , w = 1] of sticks) for (let i = 0; i < 3; i++) { const r = Math.max(ra, rb) * (i ? 1 : w) + cell * 3; lo[i] = Math.min(lo[i], a[i] - r, b[i] - r); hi[i] = Math.max(hi[i], a[i] + r, b[i] + r); }
  const [nx, ny, nz] = lo.map((l, i) => Math.ceil((hi[i] - l) / cell) + 1), at = (i, j, k) => i + nx * (j + ny * k);
  const v = new Float32Array(nx * ny * nz).fill(1), B = 4, far = cell * B * 0.9 + Math.max(...sticks.map((s) => s[5])) * 0.3;
  // Per ogni blocco contano solo le forme vicine: le altre si saltano, ed è molto più veloce
  const solid = sticks.filter((q) => !q.bone), ks = Math.max(...solid.map((q) => q[5])), reach = cell * (B + 2) * 1.8, bx = Math.ceil(nx / B), by = Math.ceil(ny / B), local = [], close = [], sets = new Map(), ds = new Float32Array(solid.length);
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { // salta i blocchi lontani dalla superficie
    const X = lo[0] + (i + 1.5) * cell, Y = lo[1] + (j + 1.5) * cell, Z = lo[2] + (k + 1.5) * cell; let m = 9; solid.forEach((q, n) => { ds[n] = q.shape ? q.shape(X, Y, Z) : stick(q, X, Y, Z); m = Math.min(m, ds[n]); });
    const c = m - far > 0 ? m : f0(X, Y, Z), skip = Math.abs(c) > far; let f = null;
    if (!skip) { let key = ''; const on = solid.filter((q, n) => ds[n] < m + reach + ks && (key += n + ',')); f = sets.get(key); if (!f) sets.set(key, f = field(on)); const w = i / B + bx * (j / B + by * k / B); local[w] = f; close[w] = sticks.filter((q) => stick(q, X, Y, Z) < Math.max(0, m) + reach + soft * 5); }
    for (let c3 = k; c3 < Math.min(nz, k + B); c3++) for (let c2 = j; c2 < Math.min(ny, j + B); c2++) for (let c1 = i; c1 < Math.min(nx, i + B); c1++)
      v[at(c1, c2, c3)] = skip ? c : f(lo[0] + c1 * cell, lo[1] + c2 * cell, lo[2] + c3 * cell);
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], idx = [], si = [], sw = [];
  const bones = Math.max(...sticks.map((s) => s[4])) + 1, near = new Float32Array(bones), pick = [0, 0, 0, 0], wt = [0, 0, 0, 0], cube = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0; for (let q = 0; q < 8; q++) if ((cube[q] = v[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]) < 0) mask |= 1 << q;
    if (!mask || mask === 255) continue;
    const w = (i / B | 0) + bx * ((j / B | 0) + by * (k / B | 0)), f = local[w] || f0; let n = 0, x = 0, y = 0, z = 0;
    for (let q = 0; q < 8; q++) for (const e of [1, 2, 4]) {
      if (q & e || (mask >> q & 1) === (mask >> (q | e) & 1)) continue;
      const a = cube[q], t = a / (a - cube[q | e]);
      x += (q & 1) + (e === 1 ? t : 0); y += (q >> 1 & 1) + (e === 2 ? t : 0); z += (q >> 2) + (e === 4 ? t : 0); n++;
    }
    x = lo[0] + (i + x / n) * cell; y = lo[1] + (j + y / n) * cell; z = lo[2] + (k + z / n) * cell;
    // Appoggia il punto esattamente sulla superficie
    const h = cell * 0.35, [q0, q1, q2, q3, q4, q5, q6, q7] = cube; // prima la pendenza che la griglia sa già, poi quella precisa
    let gx = q1 + q3 + q5 + q7 - q0 - q2 - q4 - q6, gy = q2 + q3 + q6 + q7 - q0 - q1 - q4 - q5, gz = q4 + q5 + q6 + q7 - q0 - q1 - q2 - q3, l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
    const d = Math.max(-cell, Math.min(cell, f(x, y, z))) / l; x -= gx * d; y -= gy * d; z -= gz * d;
    const a = f(x + h, y - h, z - h), b = f(x - h, y - h, z + h), c = f(x - h, y + h, z - h), e = f(x + h, y + h, z + h); gx = a - b - c + e; gy = c + e - a - b; gz = b + e - a - c;
    l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= l; gy /= l; gz /= l;
    id[at(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(gx, gy, gz);
    near.fill(9); for (const s of close[w] || sticks) near[s[4]] = Math.min(near[s[4]], stick(s, x, y, z));
    let sum = 0, first = 0;
    for (let q = 0; q < 4; q++) { let m = 0; for (let b = 1; b < bones; b++) if (near[b] < near[m]) m = b; if (!q) first = near[m]; pick[q] = m; sum += wt[q] = near[m] > 8 ? 0 : Math.exp((first - near[m]) / soft); near[m] = 9; }
    for (let q = 0; q < 4; q++) { si.push(pick[q]); sw.push(wt[q] / sum); }
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = v[at(i, j, k)] < 0;
    for (const [e, a, b] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]]) {
      if (s === v[at(i + e[0], j + e[1], k + e[2])] < 0) continue;
      const c = (p, q) => id[at(i - a[0] * p - b[0] * q, j - a[1] * p - b[1] * q, k - a[2] * p - b[2] * q)], A = c(1, 1), C = c(0, 1), D = c(0, 0), E = c(1, 0);
      if (A < 0 || C < 0 || D < 0 || E < 0) continue;
      s ? idx.push(A, C, D, A, D, E) : idx.push(A, D, C, A, E, D);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(idx);
  return g;
}

/** Il pelo è disegnato punto per punto dalla scheda grafica: macchie nitide e simmetriche a ogni distanza. */
function coat(uniforms, body, dirt, gape = { value: 0 }, mood = { value: new THREE.Vector2() }) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  const u = { ...Object.fromEntries(Object.entries(uniforms).map(([k, v]) => [k, { value: typeof v === 'string' ? new THREE.Color(v) : v }])), dirt, gape, mood, mug: { value: uniforms.H || 1 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest; attribute float wiped; varying float vWiped; uniform vec2 mood; uniform float mug;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position; vWiped = wiped; if (mood.y > 0.001) { float s = sign(position.x); vec3 e = (position / mug - vec3(s * 0.56, -0.34, 0.42)) / 0.62; transformed += normalize(vec3(s, -0.06, 0.5)) * mug * 0.46 * mood.y * exp(-dot(e, e) * 1.7) * smoothstep(0.04, 0.32, abs(position.x) / mug); }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRest; varying float vWiped; uniform float dirt; uniform float gape; uniform vec2 mood;
      ${Object.entries(uniforms).map(([k, v]) => `uniform ${typeof v === 'string' ? 'vec3' : 'float'} ${k};`).join('\n')}
      float edge(float f, float e) { return smoothstep(-e, e, f); }
      float mudMask = 0.0;
      float hash1(vec3 p) { p = fract(p * vec3(0.1031, 0.1130, 0.1370)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
      float haze(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash1(i), hash1(i + vec3(1, 0, 0)), f.x), mix(hash1(i + vec3(0, 1, 0)), hash1(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash1(i + vec3(0, 0, 1)), hash1(i + vec3(1, 0, 1)), f.x), mix(hash1(i + vec3(0, 1, 1)), hash1(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      // Fango: sale dalle zampe con un bordo irregolare, poi schizzi e un velo di polvere. low: 1 a terra, 0 sulla schiena
      vec3 mud(vec3 c, vec3 q, float low) {
        float d = dirt * (1.0 - clamp(vWiped, 0.0, 1.0)); if (d < 0.015) return c;
        float n = haze(q * 3.1 + 7.0) * 0.65 + haze(q * 7.3) * 0.35, deep = haze(q * 5.0 + 3.0);
        float coat = low * 1.1 + (n - 0.5) * 0.75 - mix(1.3, 0.34, d), m = smoothstep(0.0, 0.05, coat), wet = smoothstep(0.02, 0.2, coat);
        vec3 g = q * 2.7, b = floor(g - 0.5);
        for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) for (int k = 0; k < 2; k++) {
          vec3 e = b + vec3(float(i), float(j), float(k)), o = vec3(hash1(e + 1.7), hash1(e + 9.2), hash1(e + 17.1)); float on = step(hash1(e + 41.0), d * (0.25 + 0.6 * low)), r = (0.09 + 0.26 * o.x * o.y) * (0.6 + 0.5 * d);
          float s = on * smoothstep(0.035, -0.02, length(g - e - 0.25 - 0.5 * o) - r + (haze(q * 11.0) - 0.45) * 0.3); m = max(m, s); wet = max(wet, s * 0.6);
        }
        vec3 soil = mix(vec3(0.27, 0.165, 0.092), vec3(0.115, 0.06, 0.03), wet * (0.55 + 0.6 * deep));
        c = mix(c, c * vec3(0.78, 0.67, 0.53), smoothstep(0.0, 0.7, d) * (0.35 + 0.65 * n) * (0.55 + 0.45 * low));
        mudMask = m * wet; return mix(c, soil, m * 0.94);
      }
      // Macchie tonde sparse, una per cella
      float dots(vec3 q) {
        vec3 c = floor(q); float m = 1.0;
        for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) for (int k = -1; k < 2; k++) {
          vec3 n = c + vec3(float(i), float(j), float(k)), o = fract(sin(vec3(dot(n, vec3(12.7, 31.1, 7.4)), dot(n, vec3(26.9, 18.3, 24.6)), dot(n, vec3(11.3, 27.1, 12.4)))) * 437.58);
          m = min(m, length(q - n - 0.2 - 0.6 * o) - 0.17 - 0.16 * o.x);
        }
        return smoothstep(0.03, -0.03, m);
      }
      vec3 fur(vec3 p) { ${body} }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = fur(vRest);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.42, mudMask);')
      // Un filo di luce sui bordi: il pelo sembra morbido
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 2.6) * 0.5 * (1.0 - mudMask);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => body;
  m.userData.own = true;
  return m;
}

export const bodyCoat = (u, dirt) => coat(u, `
  float u = abs(p.x) / R, h = p.y / R, l = p.z / L;
  vec3 c = mix(base, dark, mask > 0.5 ? smoothstep(0.0, 0.7, h) : 0.4 * smoothstep(0.3, 1.0, h) * (1.0 - saddle));
  c = mix(c, dark, saddle * edge(1.0 - pow((l + 0.1) / 0.38, 2.0) - pow((1.05 - h) / 1.3, 2.0), 0.03));
  float t = (-0.5 * L - p.z) / tailStep;                       // coda
  c = mix(c, dark, max(saddle, mask) * smoothstep(-0.6, 0.2, t) * smoothstep(-0.25, 0.05, h));
  float front = (-0.54 * (p.y - 0.28 * R) + 0.84 * (p.z - 0.36 * L)) / R; // petto e gola
  float pale = max(edge(front - 0.3 - 0.5 * u * u, 0.05), edge(-h - under - 0.35 * u, 0.08));
  if (scarf > 0.5) pale = max(pale, edge((0.45 * (p.y - 0.3 * R) + 0.9 * (p.z - 0.36 * L)) / R - 0.02 + 0.12 * (haze(p / R * 3.0) - 0.5), 0.04)); // collo tutto bianco
  float fore = smoothstep(0.08, 0.3, l);
  float leg = socks > 0.5 ? smoothstep(mix(sock0, -0.5 * R, fore), mix(sock1, -1.0 * R, fore), p.y) : smoothstep(-(up + lo * 0.45), -(up + lo * 0.95), p.y);
  // La pancia chiara non scende lungo le zampe
  pale *= 1.0 - smoothstep(0.74, 0.95, -h) * smoothstep(0.2, 0.36, u) * (socks > 0.5 ? 1.0 - smoothstep(-0.2, 0.05, l) : 1.0);
  pale = max(pale * step(-0.5 * L, p.z), leg);
  pale = max(pale, tip * smoothstep(tailN - 1.5, tailN - 1.25, t) * step(-0.4, h));
  c = mix(c, light, pale); if (spots > 0.5) c = mix(light, dark, dots(p / R * 2.3));
  // Ciocche appena accennate, più lunghe lungo la schiena; sotto un po' più in ombra
  c *= 0.97 + 0.05 * haze(vec3(p.x, p.y + p.z * 0.25, p.z * 0.22) / R * 13.0);
  c *= 1.0 - 0.16 * smoothstep(-0.25, -1.05, h) * smoothstep(0.75, 0.2, u) * step(-1.3, h);
  // Le dita: due solchi su ogni zampina
  float fy = p.y + up + lo, legX = 0.56 * R, fx = abs(abs(p.x) - legX), hz = p.z - (p.z > 0.0 ? 0.4 : -0.4) * L;
  c *= 1.0 - 0.42 * smoothstep(0.045, 0.012, abs(fx - 0.23 * foot) / foot) * smoothstep(0.62, 0.82, hz / foot) * smoothstep(0.62, 0.4, fy / foot);
  return mud(c, p / R, clamp(0.12 - p.y / (up + lo), 0.0, 1.0));`, dirt);

/** `mood`: quanto è viola (x) e quanto ha le guance gonfie (y). */
export const faceCoat = (u, dirt, gape, mood) => coat(u, `
  vec3 q = p / H; float u = abs(q.x);
  float pale = edge(q.z - q.y * slope - u * 0.3 - cheek - 0.03 * (haze(q * 9.0) - 0.5), soft);
  float w = blaze * (0.05 + 0.2 * smoothstep(-0.1, 0.85, q.z)) * smoothstep(-0.3, 0.1, q.z);
  if (blaze > 0.0 && q.y > -0.2 && q.z > -0.3) pale = max(pale, edge(w - u, 0.018) * smoothstep(-0.3, -0.2, q.z));
  float patchy = 0.0;
  if (barry > 0.0) { // San Bernardo: bianchi solo la striscia, il muso e la gola; una macchia scura per occhio, che sale verso l'orecchio
    float n = 0.05 * (haze(q * 5.0) - 0.5), wide = 0.12 + 0.1 * max(0.0, q.y - 0.25) + 0.43 * smoothstep(0.2, -0.36, q.y) + 0.12 * smoothstep(-0.52, -0.82, q.y);
    pale = max(edge(wide - u + n * smoothstep(0.0, -0.3, q.y), 0.014) * smoothstep(-0.5, -0.4, q.z), edge(-0.62 - 0.5 * smoothstep(0.4, 0.55, u) - q.y + n, 0.03));
    // parte dalla striscia bianca, passa sopra il sopracciglio e scende di fianco all'occhio
    vec2 e = vec2(u - 0.335 + 0.22 * (q.y - 0.1), q.y - 0.1) / vec2(0.305, q.y > 0.1 ? 0.4 : 0.32); patchy = barry * edge(1.0 - length(e) + n * 0.8, 0.07) * smoothstep(0.0, 0.2, q.z);
  }
  vec3 c = mix(mix(base, dark, patchy), light, pale); if (spots > 0.5) c = mix(light, dark, dots(q * 2.4 + 5.0) * smoothstep(0.95, 0.6, q.z));
  if (ring > 0.0 && q.z > 0.0) c = mix(c, dark, ring * smoothstep(0.36, 0.2, length(vec2(u - eyeX, (q.y - eyeY) * 1.1))));
  c *= 0.97 + 0.05 * haze(vec3(q.x, q.y, q.z * 0.35) * 12.0);
  c = mud(c, q * 1.1 + 2.0, 0.42 * smoothstep(0.5, -0.8, q.y) + 0.2 * smoothstep(0.7, 1.4, q.z));
  // Bocca: una linea scende dal naso e si apre in un sorriso
  if (q.z > tipZ - 0.35) {
    float mouthY = -0.335;
    // Quando la apre, sotto il sorriso si vede l'interno
    float lip = mouthY - sqrt(max(0.0, smile * smile - (u - smile) * (u - smile))) / 1.35, deep = 0.02 + 0.2 * gape;
    float in1 = 1.0 - length(vec2(q.x / (smile * 1.6), (q.y - mouthY - 0.02) / deep));
    c = mix(c, vec3(0.19, 0.035, 0.045), smoothstep(0.05, 0.2, gape) * smoothstep(-0.03, 0.03, in1) * step(q.y, lip));
    float d = q.y < noseY && q.y > mouthY ? abs(q.x) : 9.0;
    vec2 k = vec2(u - smile, q.y - mouthY); if (k.y < 0.02) d = min(d, abs(length(k * vec2(1.0, 1.35)) - smile));
    c = mix(c, vec3(0.05, 0.025, 0.025), 1.0 - smoothstep(0.011, 0.02, d));
  }
  if (mood.x > 0.0) { // come nei manga: un alone viola che sfuma dalla fronte e tre lineette dritte da un lato
    float down = smoothstep(0.02, 0.85, q.y + tuft * 0.34 + 0.08 * (1.0 - u)) * smoothstep(-0.5, 0.2, q.z); c = mix(c, vec3(0.2, 0.09, 0.42), down * 0.7 * mood.x);
    float g = (q.x + (tuft > 0.5 ? 0.0 : 0.36) + (tuft > 0.5 ? 0.0 : 0.09) * (q.y - 0.6)) / 0.13, n = clamp(floor(g + 0.5), -1.0, 1.0), low = 0.4 - 0.18 * tuft + 0.05 * abs(n);
    c = mix(c, vec3(0.012, 0.006, 0.02), smoothstep(0.02, 0.012, abs(g - n) * 0.13) * smoothstep(low, low + 0.02, q.y) * smoothstep(0.86, 0.84, q.y) * step(0.0, q.z) * smoothstep(0.35, 0.6, mood.x));
  }
  return c;`, dirt, gape, mood);
