// Schläger als echte Körper: gelochte Fläche mit Kern, gerundeter Rahmen, Herz mit Durchbruch, gewickelter Griff. Maße und Formen aus pala.js
import { THREE } from '../kern/js/kern.js'; import { mergeGeometries, toCreasedNormals } from '../kern/vendor/addons/utils/BufferGeometryUtils.js'; import { pala, umriss, loecher, START } from './pala.js';
const { PI, sin, cos, abs, min, max } = Math; /** So weit liegt die Griffhand über dem Griffende */ export const HAND = 0.066; const DICK = 0.038, FASE = 0.0045;
const form = (p) => { const s = new THREE.Shape(), U = umriss(p.form); s.moveTo(START[0], START[1]); for (const q of U) s.bezierCurveTo(...q); let y0; const V = [[START[0], START[1]], ...U.map((q) => [q[4], q[5]])]; for (let i = U.length - 1; i >= 0; i--) { const [a, b, c, d] = U[i]; s.bezierCurveTo(-c, d, -a, b, -V[i][0], V[i][1]); } void y0; s.closePath(); return s; };
/** Durchbruch im Herz: gerundetes Dreieck über dem Griff */
const herz = () => { const h = new THREE.Path(); h.moveTo(0, 0.142); h.bezierCurveTo(-0.010, 0.144, -0.030, 0.170, -0.034, 0.181); h.bezierCurveTo(-0.036, 0.190, -0.018, 0.196, 0, 0.196); h.bezierCurveTo(0.018, 0.196, 0.036, 0.190, 0.034, 0.181); h.bezierCurveTo(0.030, 0.170, 0.010, 0.144, 0, 0.142); return h; };
const BX = 0.27, BY = 0.36, Y0 = 0.105;
function flaeche(p) {
  const W = 384, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), k = W / BX; c.setTransform(k, 0, 0, -k, W / 2, H + Y0 * k); const [a, b, d] = p.c; c.fillStyle = a; c.fillRect(-0.2, 0, 0.4, 0.6); const M = 0.325; c.fillStyle = c.strokeStyle = b; c.lineJoin = 'round';
  const poly = (...L) => { c.beginPath(); L.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
  if (p.muster === 'carbon') { const z = 0.0055; for (let i = -26; i < 26; i++) for (let j = 0; j < 68; j++) { c.fillStyle = (i + j) & 1 ? '#ffffff12' : '#00000030'; c.fillRect(i * z, 0.1 + j * z, z, z); } c.fillStyle = b; poly([-0.14, 0.272], [0.14, 0.412], [0.14, 0.386], [-0.14, 0.246]); poly([-0.14, 0.236], [0.14, 0.376], [0.14, 0.370], [-0.14, 0.230]); }
  else if (p.muster === 'bogen') { for (const [r, w] of [[0.150, 0.040], [0.108, 0.010]]) { c.lineWidth = w; c.beginPath(); c.arc(-0.07, 0.375, r, 0, 7); c.stroke(); } }
  else if (p.muster === 'stern') { for (let i = 0; i < 8; i++) { const w = i * PI / 4, l = i & 1 ? 0.060 : 0.135, q = 0.020; poly([sin(w) * l, M + cos(w) * l], [sin(w + PI / 2) * q, M + cos(w + PI / 2) * q], [sin(w - PI / 2) * q, M + cos(w - PI / 2) * q]); } c.lineWidth = 0.004; c.beginPath(); c.arc(0, M, 0.082, 0, 7); c.stroke(); }
  else if (p.muster === 'schraeg') for (let i = 0; i < 6; i++) poly([-0.20 + i * 0.055, 0.17], [-0.02 + i * 0.055, 0.47], [-0.006 + i * 0.055 + i * 0.003, 0.47], [-0.186 + i * 0.055 + i * 0.003, 0.17]);
  else if (p.muster === 'winkel') for (const [y, w] of [[0.300, 0.038], [0.254, 0.012], [0.372, 0.012]]) poly([-0.14, y - 0.07], [0, y + 0.03], [0.14, y - 0.07], [0.14, y - 0.07 + w], [0, y + 0.03 + w], [-0.14, y - 0.07 + w]);
  else if (p.muster === 'wellen') for (let j = 0; j < 4; j++) { const y = 0.235 + j * 0.052, w = 0.020 - j * 0.0035; c.lineWidth = w; c.beginPath(); for (let x = -0.14; x <= 0.141; x += 0.007) c.lineTo(x, y + 0.013 * sin(x * 48 + j)); c.stroke(); }
  else if (p.muster === 'mitte') { c.fillRect(-0.028, 0.1, 0.056, 0.4); c.fillRect(-0.043, 0.1, 0.006, 0.4); c.fillRect(0.037, 0.1, 0.006, 0.4); }
  else if (p.muster === 'fluegel') { poly([0, 0.225], [-0.14, 0.395], [-0.14, 0.455], [0, 0.300], [0.14, 0.455], [0.14, 0.395]); poly([0, 0.200], [-0.14, 0.362], [-0.14, 0.372], [0, 0.212], [0.14, 0.372], [0.14, 0.362]); }
  else if (p.muster === 'ring') for (const r of [0.034, 0.066, 0.098]) { c.lineWidth = 0.012; c.beginPath(); c.arc(0, M, r, 0, 7); c.stroke(); }
  else if (p.muster === 'raute') for (const r of [0.040, 0.078, 0.116]) { c.lineWidth = 0.013; c.beginPath(); c.moveTo(0, M + 0.01 + r * 1.15); c.lineTo(r, M + 0.01); c.lineTo(0, M + 0.01 - r * 1.15); c.lineTo(-r, M + 0.01); c.closePath(); c.stroke(); }
  else if (p.muster === 'blitz') { poly([0.05, 0.47], [-0.062, 0.312], [0.0, 0.312], [-0.045, 0.175], [0.078, 0.346], [0.014, 0.346], [0.09, 0.47]); poly([-0.055, 0.47], [-0.115, 0.36], [-0.105, 0.36], [-0.04, 0.47]); }
  // Rahmen auf der Fläche, Name am Herz, raue Fläche mit feinem Korn
  const s = form(p); c.lineWidth = 0.021; c.strokeStyle = d; c.beginPath(); s.getPoints(24).forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); c.closePath(); c.stroke(); c.lineWidth = 0.0012; c.strokeStyle = b; c.save(); c.translate(0, M); c.scale(0.905, 0.905); c.translate(0, -M); c.stroke(); c.restore(); c.fillStyle = d; c.beginPath(); c.moveTo(-0.075, 0.1); c.lineTo(-0.075, 0.196); c.quadraticCurveTo(0, 0.226, 0.075, 0.196); c.lineTo(0.075, 0.1); c.fill();
  c.save(); c.translate(0, 0.2010); c.scale(1, -1); c.fillStyle = b; c.font = '900 0.0135px Schulter, Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.scale(0.01, 0.01); c.font = '900 1.25px Schulter, Impact, sans-serif'; c.fillText(p.name.toUpperCase(), 0, -0.35); } catch { /* ohne Schrift */ } c.restore();
  if (p.rau) { c.setTransform(1, 0, 0, 1, 0, 0); const n = p.rau * 5200; for (let i = 0; i < n; i++) { c.fillStyle = i & 1 ? '#ffffff1c' : '#00000026'; c.fillRect(Math.random() * W, Math.random() * H, 1.3, 1.3); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const faerbe = (g, f) => { const C = new THREE.Color(f), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
function griff(p) {
  const [, b, d] = p.c, L = []; const hell = p.g % 4 === 2 ? '#e9e6dd' : p.g % 4 === 0 ? '#22252a' : '#f1efe8';
  { const P = []; for (let i = 0; i <= 44; i++) { const t = i / 44, y = 0.010 + t * 0.116; /* überlappende Wickel */ const w = (y / 0.0145) % 1; P.push(new THREE.Vector2(0.0163 + 0.0007 * (w < 0.16 ? w / 0.16 : 1 - (w - 0.16) * 0.35) + 0.0016 * max(0, 1 - y / 0.03), y)); } const g = new THREE.LatheGeometry(P, 18); g.scale(1, 1, 0.92); L.push(faerbe(g, hell)); }
  { const g = new THREE.LatheGeometry([[0, 0], [0.0165, 0], [0.0190, 0.0022], [0.0194, 0.0065], [0.0182, 0.0118], [0.016, 0.0125]].map(([x, y]) => new THREE.Vector2(x, y)), 18); L.push(faerbe(g, d)); }
  { const g = new THREE.CylinderGeometry(0.0182, 0.0180, 0.0085, 18); g.scale(1, 1, 0.95); g.translate(0, 0.127, 0); L.push(faerbe(g, b)); } return mergeGeometries(L);
}
const lager = new Map(); let GM = null;
/** Geometrie und Stoffe eines Modells, einmal gebaut */
function teile(nr) {
  const p = pala(nr); let q = lager.get(p); if (q) return q; const s = form(p); s.holes.push(herz()); for (const [x, y] of loecher(p)) { const h = new THREE.Path(); h.absarc(x, y, 0.0058, 0, PI * 2, true); s.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(s, { depth: DICK - 2 * FASE, bevelEnabled: true, bevelThickness: FASE, bevelSize: 0.0035, bevelOffset: -0.0035, bevelSegments: 2, curveSegments: 9 }); g.translate(0, 0, -(DICK - 2 * FASE) / 2);
  { const n = toCreasedNormals(g, 0.9); g.setAttribute('normal', n.attributes.normal); }
  const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / BX + 0.5, (P.getY(i) - Y0) / BY); /* Rahmen außen, Schaumkern in den Löchern */ g.translate(0, -HAND, 0);
  const deck = new THREE.MeshStandardMaterial({ map: flaeche(p), roughness: [0.34, 0.66, 0.88][p.rau], metalness: 0.04, envMapIntensity: 0.9 }), rand = new THREE.MeshStandardMaterial({ color: p.c[2], roughness: 0.36, metalness: 0.08, envMapIntensity: 0.9 }); const gr = griff(p); gr.translate(0, -HAND, 0); GM ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, envMapIntensity: 0.7 }); lager.set(p, q = { g, m: [deck, rand], gr }); return q;
}
/** neuer, leerer Schläger; setze() gibt ihm sein Modell */
export function neuerSchlaeger() { const o = new THREE.Group(); o.userData.nr = -1; const a = new THREE.Mesh(), b = new THREE.Mesh(); for (const m of [a, b]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; o.add(m); } o.userData.setze = (nr) => { if (o.userData.nr === nr) return; o.userData.nr = nr; const t = teile(nr); a.geometry = t.g; a.material = t.m; b.geometry = t.gr; b.material = GM; }; return o; }
/** Vereinfacht für die Nachbarcourts: gleiche Maße, eine Farbe je Person */
export function fernSchlaeger() { const s = form(pala(4)); s.holes.push(herz()); const g = new THREE.ExtrudeGeometry(s, { depth: DICK, bevelEnabled: false, curveSegments: 4 }); g.translate(0, -HAND, -DICK / 2); const P = g.attributes.position, N = g.attributes.normal, n = P.count, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const f = abs(N.getZ(i)) > 0.5 && P.getY(i) > 0.12 ? 1 : 0.10; C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = f; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.deleteAttribute('uv'); const h = new THREE.CylinderGeometry(0.0175, 0.018, 0.13, 7); h.translate(0, 0.062 - HAND, 0); return mergeGeometries([g, faerbe(h, '#26282c')]); }
