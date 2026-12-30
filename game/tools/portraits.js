import * as THREE from 'three';
import { Dog, BREEDS } from '../src/dog.js';

const S = 176, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(S * 2, S * 2, false);
const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight('#fff', '#c9a585', 2.2)); const sun = new THREE.DirectionalLight('#fff', 2.3); sun.position.set(-2, 4, 4); scene.add(sun);
const small = document.createElement('canvas'); small.width = small.height = S;
window.portraits = {};
for (const b in BREEDS) {
  const d = new Dog(b, 2); d.joy = 0.7; d.pant = 1; d.blink = 9; for (let i = 0; i < 60; i++) d.update(0.03); d.blink = 1; d.update(0.001);
  d.root.rotation.y = 0.72; scene.add(d.root); d.root.updateMatrixWorld(true);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20); cam.position.set(0, 1.5, 6); cam.lookAt(0, 0.4, 0); cam.updateMatrixWorld();
  const lo = [9, 9], hi = [-9, -9], v = new THREE.Vector3();
  d.root.traverse((o) => { if (!o.isMesh || !o.visible) return; for (let i = 0; i < o.geometry.attributes.position.count; i += 5) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse); lo[0] = Math.min(lo[0], v.x); hi[0] = Math.max(hi[0], v.x); lo[1] = Math.min(lo[1], v.y); hi[1] = Math.max(hi[1], v.y); } });
  const x = (lo[0] + hi[0]) / 2, y = (lo[1] + hi[1]) / 2, h = Math.max(hi[0] - lo[0], hi[1] - lo[1]) / 2 * 1.04;
  Object.assign(cam, { left: x - h, right: x + h, top: y + h, bottom: y - h }); cam.updateProjectionMatrix(); r.render(scene, cam); scene.remove(d.root);
  const c = small.getContext('2d'); c.clearRect(0, 0, S, S); c.imageSmoothingQuality = 'high'; c.drawImage(r.domElement, 0, 0, S, S); window.portraits[b] = small.toDataURL('image/webp', 0.86);
}
