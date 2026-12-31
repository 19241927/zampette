// La macchia gialla della pipì: spunta sotto al cane e si allarga.
import * as THREE from 'three';

const geo = (() => { const s = new THREE.Shape(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, r = 0.15 * (1 + 0.16 * Math.sin(a * 3 + 0.6) + 0.09 * Math.sin(a * 5 + 2)); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 1.15, Math.sin(a) * r); } return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); })();
/** `y`: quanto sta sopra al terreno. Sul prato, dopo un po', se la beve la terra. */
export function makeStain(scene, y = 0.012, stay = 1e9) {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: '#f2c92e', emissive: '#e0a800', emissiveIntensity: 0.22, roughness: 0.12, transparent: true, opacity: 0.82, depthWrite: false }), rim = new THREE.MeshStandardMaterial({ color: '#c99a12', roughness: 0.3, transparent: true, opacity: 0.45, depthWrite: false });
  const a = new THREE.Mesh(geo, rim), b = new THREE.Mesh(geo, mat); a.scale.set(1.09, 1, 1.09); b.position.y = 0.002; a.renderOrder = 1; b.renderOrder = 2; a.receiveShadow = b.receiveShadow = true; g.add(a, b); g.visible = false; scene.add(g); let age = 0, size = 1;
  return {
    g,
    /** Sotto ai fianchi del cane. */
    under(dog, k = 1) { const r = dog.root, a = r.rotation.y, d = dog.L * dog.size * 0.5; age = 0; size = k * (0.75 + 0.85 * dog.size); g.position.set(r.position.x - Math.sin(a) * d, y, r.position.z - Math.cos(a) * d); g.rotation.y = a + 1; g.scale.setScalar(0.01); mat.opacity = 0.82; rim.opacity = 0.45; g.visible = true; },
    /** Da 0 a 1 mentre la fa. */
    grow(u) { const s = size * (0.12 + 0.88 * Math.sqrt(Math.min(1, u))); g.scale.set(s, 1, s); },
    step(dt) { if (!g.visible) return; age += dt; const k = Math.max(0, 1 - Math.max(0, age - stay) / 6); mat.opacity = 0.82 * k; rim.opacity = 0.45 * k; if (!k) g.visible = false; },
  };
}
