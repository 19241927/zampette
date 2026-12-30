// Esporta i cani in file .glb da aprire in Blender: forma, colori e scheletro. Si usa con tools/blender.cjs.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { Dog, BREEDS } from '../src/dog.js';

const renderer = new THREE.WebGLRenderer(), cam = new THREE.Camera();

/** Il pelo è disegnato dalla scheda grafica: qui le si chiede il colore di ogni punto, uno per pixel. */
function bake(o) {
  const shader = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <color_fragment>' };
  o.material.onBeforeCompile(shader);
  const head = shader.fragmentShader.split('#include <color_fragment>')[0].replace('#include <common>', ''), n = o.geometry.attributes.position.count, W = 256, H = Math.ceil(n / W);
  const g = new THREE.BufferGeometry(), at = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { at[i * 3] = (i % W + 0.5) / W * 2 - 1; at[i * 3 + 1] = (Math.floor(i / W) + 0.5) / H * 2 - 1; }
  g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('rest', o.geometry.attributes.position);
  const m = new THREE.ShaderMaterial({ uniforms: shader.uniforms, vertexShader: 'attribute vec3 rest; varying vec3 vRest; void main() { vRest = rest; gl_PointSize = 1.0; gl_Position = vec4(position, 1.0); }', fragmentShader: `${head}\nvoid main() { gl_FragColor = vec4(fur(vRest), 1.0); }` });
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }), s = new THREE.Scene(), p = new THREE.Points(g, m); p.frustumCulled = false; s.add(p);
  renderer.setRenderTarget(rt); renderer.render(s, cam);
  const px = new Float32Array(W * H * 4), c = new Float32Array(n * 3); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[i * 3 + k] = px[i * 4 + k];
  o.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); o.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, name: 'pelo' });
}

window.dogs = Object.keys(BREEDS);
window.make = async (breed, stage) => {
  const dog = new Dog(breed, stage); dog.wear({ collar: 'rosso' }); for (let i = 0; i < 60; i++) dog.update(0.03);
  dog.root.name = breed; dog.body.name = 'corpo'; dog.neck.name = 'collo'; dog.head.name = 'testa'; dog.jawG.name = 'mandibola'; dog.tail.forEach((b, i) => { b.name = `coda${i + 1}`; });
  dog.legs.forEach((l) => { const n = `${l.hind ? 'dietro' : 'davanti'}_${l.s < 0 ? 'dx' : 'sx'}`; l.upper.name = `coscia_${n}`; l.lower.name = `gamba_${n}`; l.foot.name = `zampa_${n}`; });
  const bones = [], hidden = [];
  dog.root.traverse((o) => { if (o.isSkinnedMesh) { o.name = 'pelle'; bones.push(...o.skeleton.bones); } if (o.isMesh && !o.visible) hidden.push(o); if (o.isMesh && o.material.userData.own) bake(o); });
  for (const b of bones) { b.isBone = true; b.type = 'Bone'; } hidden.forEach((o) => o.removeFromParent());
  const bytes = new Uint8Array(await new GLTFExporter().parseAsync(dog.root, { binary: true })); let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
};
