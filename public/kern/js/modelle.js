// GLB aus Blender laden: Netze nach Namen, Farben aus Eckenfarben oder Materialien
import * as THREE from '../vendor/three.module.js'; import { GLTFLoader } from '../vendor/addons/loaders/GLTFLoader.js';
/** ladeModelle('assets/welt.glb') → { name: Object3D, … , szene }. Obere Ebene der Datei nach Namen. Netze werfen und fangen Schatten.
 *  M.neu('stuhl') gibt eine Kopie (Geometrie geteilt); M.geo('stuhl') die Geometrie des ersten Netzes; M.viele('stein', n) ein InstancedMesh */
export async function ladeModelle(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + url); const buf = await r.arrayBuffer(); const g = await new GLTFLoader().parseAsync(buf, ''); const M = { szene: g.scene, clips: g.animations }; const L = [...g.scene.children];
  g.scene.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (o.geometry.attributes.color) m.vertexColors = true; m.envMapIntensity = 1; if (m.map) m.map.anisotropy = 8; } });
  for (const o of L) M[o.name] = o; M.neu = (n) => { const o = M[n]; if (!o) throw new Error('Modell fehlt: ' + n + ' in ' + url); const k = o.clone(true); k.position.set(0, 0, 0); k.rotation.set(0, 0, 0); return k; };
  M.netz = (n) => { let x = null; M[n]?.traverse((o) => { if (!x && o.isMesh) x = o; }); return x; }; M.geo = (n) => M.netz(n)?.geometry; M.viele = (n, k) => { const x = M.netz(n), i = new THREE.InstancedMesh(x.geometry, x.material, k); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; return i; }; return M;
}
