// Grundriss der Halle für alle, die frei herumlaufen, fliegen oder geworfen werden: Käfige, Türen, Netze, Wege. Ohne Grafik, läuft auch in node (Tests).
// Alles in Metern, Mitte = eigener Court. sp = Spalte des eigenen Courts (0 Doppel, -1 Einzel)
const { abs, sign, round, hypot, min, max } = Math;
export const RX = 14, RZ = 26, HZ = 10, TUER = 1.0, TU0 = 0.05, TU1 = 1.95; // Tor wie TOR in physik.js
let sp = 0; export const setzeSpalte = (k) => { sp = k; }; export const spalteVon = () => sp;
/** Courts, in die niemand hinein darf (dort wird gespielt): f(i, j) → true */ export const SPERRE = { f: null }; const zu = (c) => (c.i || c.j) && SPERRE.f?.(c.i, c.j);
/** zersprungene Scheiben am eigenen Court: {x, z, quer: Rückwand} */ export const LOCH = []; export const imLoch = (x, z, r = 0) => LOCH.some((l) => (l.quer ? abs(x - l.x) < 1 - r && abs(z - l.z) < 1.2 : abs(z - l.z) < 1 - r && abs(x - l.x) < 1.2));
/** feste Hindernisse draußen: {x, z, r} */ export const FEST = [];
/** Grenzen, in denen gelaufen wird: eine Spalte links und rechts, eine Reihe davor und dahinter */
export const rand = () => ({ x: 22.4, z: 41.4 });
/** Court, zu dem ein Ort gehört: {i, j Spalte/Reihe neben dem eigenen, cx, cz Mitte, hw halbe Breite} */
export const zelle = (x, z) => { const i = round(x / RX), j = round(z / RZ); return { i, j, cx: i * RX, cz: j * RZ, hw: (i + sp) & 1 ? 3 : 5 }; };
/** Steht man in einem Käfig? Dann dessen Court, sonst null */
export const drin = (x, z, r = 0) => { const c = zelle(x, z); return abs(x - c.cx) < c.hw + r && abs(z - c.cz) < HZ + r ? c : null; };
export const eigener = (x, z, r = 0) => { const c = drin(x, z, r); return !!c && !c.i && !c.j; };
/** o {x, z, vx, vz} kam von (x0, z0): an Glas, Gitter und Netz festhalten. y = Höhe der Unterkante, prall = wie viel Schwung zurückkommt. Gibt true, wenn etwas berührt wurde */
export function halte(o, x0, z0, r = 0.3, y = 0, prall = 0) {
  const c = zelle(o.x, o.z), hw = c.hw; let dx = o.x - c.cx, dz = o.z - c.cz, hit = false; const ax = abs(dx), az = abs(dz), u = x0 - c.cx, w = z0 - c.cz, in0 = abs(u) < hw && abs(w) < HZ, tuer = (y < 2 && az > TU0 + r * 0.5 && az < TU1 - r * 0.5 && (in0 || !zu(c))) || (LOCH.length > 0 && !c.i && !c.j && imLoch(o.x, o.z, r * 0.6)), hs = az > 8 ? 4 : 3;
  const vx = (s) => { if (o.vx * s > 0) { o.vx *= -prall; } hit = true; }, vz = (s) => { if (o.vz * s > 0) { o.vz *= -prall; } hit = true; };
  if (in0) {
    if (ax > hw - r && !tuer && y < hs) { const s = sign(dx); dx = s * (hw - r); vx(s); } if (az > HZ - r && y < 4 && !(LOCH.length && !c.i && !c.j && imLoch(o.x, o.z, r * 0.6))) { const s = sign(dz); dz = s * (HZ - r); vz(s); }
    const n = sign(w) || 1; if (y < 0.88 && dz * n < 0.24 && abs(dx) < hw) { dz = n * 0.24; vz(-n); }
  } else if (ax < hw + r && az < HZ + r && !tuer && y < (hw + r - ax < HZ + r - az ? hs : 4)) { const px = hw + r - ax, pz = HZ + r - az; if (px < pz) { const s = sign(dx) || 1; dx = s * (hw + r); vx(-s); } else { const s = sign(dz) || 1; dz = s * (HZ + r); vz(-s); } }
  o.x = c.cx + dx; o.z = c.cz + dz; if (y < 8) { const px = Math.round((o.x + 7) / 14) * 14 - 7, pz = Math.round((o.z - 13) / 26) * 26 + 13, ex = o.x - px, ez = o.z - pz, l = hypot(ex, ez), m = 0.17 + r; if (px < 0 && l < m) { o.x = px + ex / (l || 1) * m; o.z = pz + ez / (l || 1) * m; hit = true; } } if (y < 1.8) for (const f of FEST) { const ex = o.x - f.x, ez = o.z - f.z, l = hypot(ex, ez), m = f.r + r; if (l < m) { o.x = f.x + ex / (l || 1) * m; o.z = f.z + ez / (l || 1) * m; hit = true; } } const R = rand(); if (abs(o.x) > R.x) { vx(sign(o.x)); o.x = sign(o.x) * R.x; } if (abs(o.z) > R.z) { vz(sign(o.z)); o.z = sign(o.z) * R.z; } return hit;
}
/** Schneidet die Strecke den (etwas größeren) Käfig von Court c? */
const quert = (c, x0, z0, x1, z1, r) => { let a = 0, b = 1; for (const [p, d, m, h] of [[x0, x1 - x0, c.cx, c.hw + r], [z0, z1 - z0, c.cz, HZ + r]]) { if (abs(d) < 1e-6) { if (abs(p - m) > h) return false; continue; } let s = (m - h - p) / d, t = (m + h - p) / d; if (s > t) [s, t] = [t, s]; a = max(a, s); b = min(b, t); if (a >= b) return false; } return true; };
/** Außen herum: nächster Punkt auf dem Weg nach (tx, tz), ohne durch einen Käfig zu laufen */
function aussen(x, z, tx, tz) {
  { const c = zelle(x, z), dx = x - c.cx, dz = z - c.cz, px = c.hw + 0.35 - abs(dx), pz = HZ + 0.35 - abs(dz); if (px > 0 && pz > 0) return px < pz ? [c.cx + (sign(dx) || 1) * (c.hw + 0.9), z] : [x, c.cz + (sign(dz) || 1) * (HZ + 0.9)]; } /* erst weg von der Scheibe */
  let best = null; for (let i = round(min(x, tx) / RX) - 1; i <= round(max(x, tx) / RX) + 1; i++) for (let j = round(min(z, tz) / RZ) - 1; j <= round(max(z, tz) / RZ) + 1; j++) { const c = { cx: i * RX, cz: j * RZ, hw: (i + sp) & 1 ? 3 : 5 }; if (!quert(c, x, z, tx, tz, 0.31)) continue; const d = hypot(c.cx - x, c.cz - z); if (!best || d < best.d) best = { ...c, d }; }
  if (!best) return [tx, tz]; const E = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [best.cx + a * (best.hw + 0.85), best.cz + b * (HZ + 0.85)]), direkt = (p) => hypot(tx - p[0], tz - p[1]) + (quert(best, p[0], p[1], tx, tz, 0.30) ? 60 : 0), rest = E.map((p, n) => min(direkt(p), ...[1, 3].map((d) => { const q = E[(n + d) % 4]; return hypot(q[0] - p[0], q[1] - p[1]) + direkt(q); })));
  let k = null, kl = 1e9; E.forEach((p, n) => { const l0 = hypot(p[0] - x, p[1] - z); if (l0 < 0.4 || quert(best, x, z, p[0], p[1], 0.30)) return; const l = l0 + rest[n]; if (l < kl) { kl = l; k = p; } }); return k || [tx, tz];
}
/** Nächster Wegpunkt von (x, z) nach (tx, tz): durch die Tür neben dem Netz hinaus, außen herum, durch die Tür hinein */
export function weg(x, z, tx, tz) {
  const a = drin(x, z), b = drin(tx, tz), ha = a ? sign(z - a.cz) || 1 : 0, hb = b ? sign(tz - b.cz) || 1 : 0; if (a && b && a.i === b.i && a.j === b.j && ha === hb) return [tx, tz]; if (!a && !b) return aussen(x, z, tx, tz);
  if (a) { const zx = tx - a.cx, s = abs(zx) > 0.6 ? sign(zx) : sign(x - a.cx) || 1, pz = a.cz + ha * TUER, da = abs(z - pz) < 0.6 && (x - a.cx) * s > a.hw - 1.5; return da ? [a.cx + s * (a.hw + 0.75), pz] : [a.cx + s * (a.hw - 0.75), pz]; }
  const s = abs(x - b.cx) > b.hw ? sign(x - b.cx) : sign(tx - b.cx) || 1, pz = b.cz + hb * TUER; if (abs(z - pz) < 0.55 && abs(x - b.cx) < b.hw + 1.4 && (x - b.cx) * s > 0) return [b.cx + s * (b.hw - 0.8), pz]; return aussen(x, z, b.cx + s * (b.hw + 0.8), pz);
}
