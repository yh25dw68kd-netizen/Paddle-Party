// Ballphysik fürs Padel: Luftwiderstand, Magnus, Boden/Glas/Gitter/Netz mit Reibung und Drall. Rein rechnerisch (läuft auch in node).
// Court: x ±5 (Breite, Single-Court ±3), z ±10 (Länge), Netz bei z=0, y nach oben. Team 0 steht bei +z, Team 1 bei -z.
export let HX = 5; /** halbe Breite: 5 = Doppel, 3 = Single-Court */ export const setzeBreite = (h) => { HX = h; };
export const R = 0.0335, HZ = 10, LINIE = 6.95, G = 9.81, SUB = 4, DT = 1 / 60, H = DT / SUB;
const KD = 0.0202, KL = 0.0367, AL = 0.55; const { sqrt, abs, min, max, sign } = Math; const hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c); // sqrt ist überall bitgleich, hypot nicht
/** Tribünenfront seitlich und hinten: dahinter sitzt Publikum */
export const TRX = 10.7, TRZ = 15.1;
/** Tor neben dem Netz: Öffnung von der Netzmitte bis b, h hoch. Dasselbe Maß gilt für Metallrahmen, Gitterausschnitt, Ball und Spieler */ export const TOR = { b: 2, h: 2.1 };
const tuer = (z, y) => { const a = abs(z); return (a > 0.17 || y > 1.10) && a < TOR.b - 0.10 && y < TOR.h - 0.04; };
export const netzhoehe = (x) => 0.88 + 0.04 * min(1, abs(x) / HX);
/** Glas- und Gitterhöhe an der Wand; d = Abstand zur Rückwand bei Seitenwänden, sonst -1 */
export const wand = (d) => (d < 0 ? [3, 4] : d < 2 ? [3, 4] : d < 4 ? [2, 3] : [0, 3]);
export const ball = () => ({ x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, s: 1, q: 1, hup: 0, raus: false, tot: false }); // q = -1: dieses Gerät sieht den Platz um 180° gedreht
/** zersprungene Scheiben: Hier fliegt der Ball durch */ export const LOECHER = []; const loch = (x, z, y) => y < 3 && LOECHER.length > 0 && LOECHER.some((l) => (l.quer ? abs(x - l.x) < 0.95 && z * l.z > 0 : abs(z - l.z) < 0.95 && x * l.x > 0)); const kop = (a, b) => { a.x = b.x; a.y = b.y; a.z = b.z; a.vx = b.vx; a.vy = b.vy; a.vz = b.vz; a.wx = b.wx; a.wy = b.wy; a.wz = b.wz; a.s = b.s; a.q = b.q; a.hup = b.hup || 0; a.raus = b.raus; a.tot = b.tot; a.git = b.git; return a; }; export const kopiere = kop;
const rnd = (b) => { b.s = (Math.imul(b.s ^ (b.s >>> 15), 1 | b.s) + 0x6d2b79f5) >>> 0; return ((b.s ^ (b.s >>> 14)) >>> 0) / 4294967296; };
/** Abprall an Ebene mit Normale n: e Rückprall, mu Reibung */
function prall(b, nx, ny, nz, e, mu) {
  const vn = b.vx * nx + b.vy * ny + b.vz * nz; if (vn >= 0) return 0; const tx = b.vx - vn * nx, ty = b.vy - vn * ny, tz = b.vz - vn * nz;
  // Schlupf am Berührpunkt: vt + w × (-R n)
  const rx = -R * nx, ry = -R * ny, rz = -R * nz; const ux = tx + b.wy * rz - b.wz * ry, uy = ty + b.wz * rx - b.wx * rz, uz = tz + b.wx * ry - b.wy * rx, u = hypot(ux, uy, uz) + 1e-9;
  const J = min(mu * (1 + e) * -vn, u * 1.08 / (1 + 1 / AL)), jx = -ux / u * J, jy = -uy / u * J, jz = -uz / u * J;
  b.vx = tx + jx - e * vn * nx; b.vy = ty + jy - e * vn * ny; b.vz = tz + jz - e * vn * nz; const k = 1 / (AL * R * R); b.wx += (ry * jz - rz * jy) * k; b.wy += (rz * jx - rx * jz) * k; b.wz += (rx * jy - ry * jx) * k; return -vn;
}
/** Gitter ist unberechenbar: Mal springt der Ball fast sauber ab, mal erwischt er einen Draht oder Knoten und schießt schräg weg, steigt oder fällt tot herunter. b.git merkt sich 0..1, wie wild es war; der Zufall steckt im Ball, daher sehen online alle dasselbe */
function gitter(b, nx, nz) {
  const k = b.git = 0.10 + 0.90 * Math.pow(rnd(b), 1.2), s = prall(b, nx, 0, nz, 0.50 + (rnd(b) - 0.5) * (0.12 + 0.40 * k), 0.5), w = (rnd(b) - 0.5) * 1.25 * k, c = Math.cos(w), d = Math.sin(w), x = b.vx * c + b.vz * d, z = b.vz * c - b.vx * d; b.vx = x; b.vz = z; b.vy += (rnd(b) - 0.5) * s * (0.22 + 0.50 * k);
  const vn = b.vx * nx + b.vz * nz, mi = 0.5 + 0.06 * s; if (vn < mi) { b.vx += nx * (mi - vn); b.vz += nz * (mi - vn); } const t = 1 - 0.45 * k; b.wx *= t; b.wy *= t; b.wz *= t; return s;
}
/** ein Teilschritt; ruft ev(art, stärke) bei Berührungen */
export function teil(b, h, ev, frei) {
  const v = hypot(b.vx, b.vy, b.vz), w = hypot(b.wx, b.wy, b.wz); let ax = -KD * v * b.vx, ay = -G - KD * v * b.vy, az = -KD * v * b.vz;
  if (w > 1 && v > 0.5) { const S = R * w / v, C = KL * v * (S / (2 * S + 1)) / w * 1; ax += C * (b.wy * b.vz - b.wz * b.vy); ay += C * (b.wz * b.vx - b.wx * b.vz); az += C * (b.wx * b.vy - b.wy * b.vx); }
  b.vx += ax * h; b.vy += ay * h; b.vz += az * h; const x0 = b.x, z0 = b.z, y0 = b.y; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; const d = 1 - 0.12 * h; b.wx *= d; b.wy *= d; b.wz *= d; if (frei) return;
  if (!b.raus && (z0 > 0) !== (b.z > 0)) { const y = y0 + (b.y - y0) * abs(z0 / (z0 - b.z)), n = netzhoehe(b.x); if (y < n + R && abs(b.x) < HX) { if (y > n - 0.035) { b.vz *= 0.62; b.vy = abs(b.vy) * 0.25 + 1.1 + rnd(b) * 0.9; b.vx = b.vx * 0.8 + (rnd(b) - 0.5) * 1.2 * b.q; b.wx *= 0.3; b.y = n + R * 1.2; ev?.('kante', v); } else { b.z = z0 > 0 ? R * 1.5 : -R * 1.5; b.vz = -b.vz * 0.07; b.vx *= 0.25; b.vy *= 0.3; b.wx = b.wy = b.wz = 0; ev?.('netz', v); } } }
  if (b.y < R && b.vy < 0) { const s = prall(b, 0, 1, 0, max(0.56, 0.79 - 0.0092 * -b.vy) + (b.hup || 0), b.raus ? 0.7 : 0.52); b.hup = 0; b.y = R; /* weit draußen: Ball kommt dort am Boden auf und verliert Schwung */ const weit = b.raus && (abs(b.x) > TRX || abs(b.z) > TRZ); if (weit) { b.vx *= 0.6; b.vz *= 0.6; } if (s > 0.35) ev?.(weit ? 'publikum' : 'boden', s); else b.vy = 0; if (s < 1.2) { b.vx *= 0.96; b.vz *= 0.96; } }
  if (b.raus) { // draußen: zurück über die Wand, von außen ans Gitter oder ins Publikum
    if (abs(b.x) < HX && abs(b.z) < HZ) { const seit = abs(x0) >= HX, m = seit ? wand(HZ - abs(b.z))[1] : 4; if (b.y > m || (seit && tuer(b.z, b.y))) { b.raus = false; ev?.('rein', v); } else if (seit) { b.x = sign(x0) * (HX + R); b.vx *= -0.4; ev?.('aussen', v); } else { b.z = sign(z0) * (HZ + R); b.vz *= -0.4; ev?.('aussen', v); } }
    return; }
  if (abs(b.x) > HX - R && b.vx * b.x > 0) { const [g, m] = wand(HZ - abs(b.z)), n = -sign(b.x); if (b.y < m && !tuer(b.z, b.y) && !(abs(b.x) > HX - R && abs(b.z) > 6 && loch(b.x, b.z, b.y))) { const gl = b.y < g; if (gl) { const s = prall(b, n, 0, 0, max(0.62, 0.82 - 0.008 * abs(b.vx)), 0.2); b.x = (HX - R) * -n; ev?.('glas', s); } else { const s = gitter(b, n, 0); b.x = (HX - R) * -n; ev?.('gitter', s); } } else if (abs(b.x) > HX + R) { b.raus = true; ev?.('raus', v); } }
  if (abs(b.z) > HZ - R && b.vz * b.z > 0) { const [g, m] = wand(-1), n = -sign(b.z); if (b.y < m && !(HZ - abs(b.z) < HX - abs(b.x) && loch(b.x, b.z, b.y))) { const gl = b.y < g; if (gl) { const s = prall(b, 0, 0, n, max(0.62, 0.82 - 0.008 * abs(b.vz)), 0.2); b.z = (HZ - R) * -n; ev?.('glas', s); } else { const s = gitter(b, 0, n); b.z = (HZ - R) * -n; ev?.('gitter', s); } } else if (abs(b.z) > HZ + R) { b.raus = true; ev?.('raus', v); } }
}
export function schritt(b, ev) { for (let i = 0; i < SUB; i++) teil(b, H, ev); }
/** Flugbahn vorausrechnen: gleiche Schritte wie das Spiel, daher genau. n = Zahl der Punkte, f = Float32Array [x y z vx vy vz], bo = Bodenkontakte bisher, gl = Wand seit letztem Boden, ev = Ereignisse */
export class Bahn {
  constructor() { this.f = new Float64Array(420 * 6); this.bo = new Uint8Array(420); this.gl = new Uint8Array(420); this.ev = []; this.n = 0; this.b = ball(); this.land = null; this.land2 = null; }
  rechne(b0, seite /* +1/-1: wohin der Ball fliegt */, lang = 400) {
    const b = kop(this.b, b0), f = this.f, E = this.ev; E.length = 0; this.land = this.land2 = null; let bo = 0, gl = 0, t = 0, ende = 0; const ev = (art, s) => { E.push({ i: t, art, s, x: b.x, y: b.y, z: b.z }); if (art === 'boden') { bo++; if (bo === 1) this.land = { i: t, x: b.x, z: b.z }; else if (bo === 2) { this.land2 = { i: t, x: b.x, z: b.z }; ende = t + 2; } gl = 0; } else if (art === 'glas' || art === 'gitter') gl = 1; else if (art === 'raus') { if (!bo) ende = t + 40; } else if (art === 'publikum' || art === 'aussen') ende = t + 2; };
    for (t = 0; t < lang && t < 420; t++) { const o = t * 6; f[o] = b.x; f[o + 1] = b.y; f[o + 2] = b.z; f[o + 3] = b.vx; f[o + 4] = b.vy; f[o + 5] = b.vz; this.bo[t] = bo; this.gl[t] = gl; if (ende && t >= ende) { t++; break; } for (let i = 0; i < SUB; i++) teil(b, H, ev); } this.n = t; return this;
  }
}
const pb = ball();
/** Anfangstempo, damit der Ball nach ~T Sekunden bei (zx,zz) aufkommt und mit mindestens `luft` Metern übers Netz geht. dr = {top, seit} Drall in rad/s */
export function loese(p, zx, zz, T, dr = {}, luft = 0.2, frei = false) {
  const dx = zx - p.x, dz = zz - p.z; let l = hypot(dx, dz) || 1; const ex = dx / l, ez = dz / l; let vx = dx / T * 1.12, vz = dz / T * 1.12, vy = (R - p.y) / T + 0.5 * G * T; const wx = ez * (dr.top || 0), wz = -ex * (dr.top || 0), wy = dr.seit || 0; const h = 1 / 120; let ny = 9, tl = T;
  for (let runde = 0; runde < 26; runde++) {
    for (let k = 0; k < (runde ? 3 : 6); k++) { kop(pb, p); pb.raus = false; pb.vx = vx; pb.vy = vy; pb.vz = vz; pb.wx = wx; pb.wy = wy; pb.wz = wz; ny = 9; let t = 0; for (; t < 5; t += h) { const z0 = pb.z, y0 = pb.y; teil(pb, h, null, true); if ((z0 > 0) !== (pb.z > 0)) ny = y0 + (pb.y - y0) * abs(z0 / (z0 - pb.z)) - netzhoehe(pb.x); if (pb.y <= R && pb.vy < 0) { const u = (y0 - R) / (y0 - pb.y + 1e-9); t += h * u; break; } } tl = t; vx += (zx - pb.x) / tl; vz += (zz - pb.z) / tl; vy += (T - tl) * G * 0.55; }
    if (frei || ny >= luft) break; T *= 1.045;
  } return { vx, vy, vz, wx, wy, wz, T: tl, ny };
}

const pg = ball(); let gl_ = 0, bo_ = 0, gi_ = 0; const evG = (art) => { if (art === 'glas') gl_++; else if (art === 'boden') bo_++; else if (art === 'gitter' || art === 'raus') gi_++; };
/** Schlag ans eigene Glas und von dort übers Netz nach (zx,zz). wand 1 = Rückglas, 2 = Seitenglas. Rechnet mit der echten Spielphysik; null, wenn es sich nicht ausgeht */
export function ueberGlas(p, zx, zz, wand_, S) {
  let gut = null; const flug = (vx, vy, vz) => { kop(pg, p); pg.raus = false; pg.vx = vx; pg.vy = vy; pg.vz = vz; pg.wx = pg.wy = pg.wz = 0; gl_ = bo_ = gi_ = 0; let ny = null; for (let i = 0; i < 700; i++) { const z0 = pg.z, y0 = pg.y; teil(pg, H, evG); if (ny == null && z0 * S > 0 && pg.z * S <= 0) ny = y0 + (pg.y - y0) * abs(z0 / (z0 - pg.z)) - netzhoehe(pg.x); if (bo_ || gi_) return { x: pg.x, z: pg.z, ny: ny ?? -1, ok: !gi_ && gl_ === 1 && ny != null, t: i * H }; } return { x: pg.x, z: pg.z, ny: -1, ok: false, t: 3 }; };
  for (const vy of [8.0, 9.0, 7.0, 10.0, 6.0, 5.0]) { const T = 0.18 + vy * 0.205; let vx, vz; if (wand_ === 1) { const weg = (HZ - abs(p.z)) + HZ + abs(zz); vz = S * weg / T * 1.62; vx = (zx - p.x) / T * 1.1; } else { const w = sign(p.x), weg = (HX - abs(p.x)) + HX - w * zx; vx = w * weg / T * 1.55; vz = (zz - p.z) / T * 1.2; }
    for (let r = 0; r < 9; r++) { const a = flug(vx, vy, vz), ex = zx - a.x, ez = zz - a.z; if (a.ok && hypot(ex, ez) < 0.25) { if (a.ny > 0.35 && (!gut || a.t < gut.T)) gut = { vx, vy, vz, wx: 0, wy: 0, wz: 0, T: a.t, ny: a.ny }; break; } const d = 0.4, b = flug(vx + d, vy, vz), c = flug(vx, vy, vz + d); const j11 = (b.x - a.x) / d, j21 = (b.z - a.z) / d, j12 = (c.x - a.x) / d, j22 = (c.z - a.z) / d, det = j11 * j22 - j12 * j21; if (abs(det) < 0.01) break; vx += max(-4, min(4, (ex * j22 - ez * j12) / det)); vz += max(-4, min(4, (ez * j11 - ex * j21) / det)); if (hypot(vx, vz) > 34) break; } if (gut) return gut; }
  return gut;
}

/** Ball von draußen über Glas oder Gitter zurück ins Feld nach (zx,zz). Höher, bis die Bahn wirklich über die Wand passt; null, wenn es sich nicht ausgeht */
export function vonDraussen(p, zx, zz, T0 = 1.1) {
  let ok = 0, tot = false; const ev = (art) => { if (art === 'rein') ok = 1; else if (art === 'boden') tot = true; else if (art === 'aussen' || art === 'publikum' || art === 'gitter' || art === 'glas' || art === 'netz') { ok = -1; tot = true; } };
  for (let T = T0; T < 3.7; T *= 1.09) { const v = loese(p, zx, zz, T, { top: -10 }, 0.35); kop(pg, p); pg.raus = true; pg.tot = false; pg.vx = v.vx; pg.vy = v.vy; pg.vz = v.vz; pg.wx = v.wx; pg.wy = v.wy; pg.wz = v.wz; ok = 0; tot = false; let i = 0; for (; i < 900 && !tot; i++) teil(pg, H, ev); if (ok === 1 && pg.z * zz > 0 && abs(pg.x) < HX) return v; } return null;
}
/** Smash aus Netznähe: mit viel Topspin steil auf den Boden, dann springt der Ball hinter den Gegnern übers Gitter. richt = seitliche Richtung -1..1. hup = wie viel höher er durch den Drall abspringt (so wenig wie nötig) */
export function hintenHinaus(p, S, richt, wucht, zufall = Math.random) {
  const HB = HX - 0.5, L = []; for (const zz of [1.7, 2.2, 2.8, 3.5, 4.3]) for (const V of [22, 25, 28 + 4 * wucht]) for (const hup of [0, 0.08, 0.16, 0.24, 0.32]) L.push([zz, V, hup, hup * 6 + zufall() * 0.7]); L.sort((a, c) => a[3] - c[3]);
  for (const ri of [richt, richt * 0.35, -p.x * 0.12]) for (const [zz, V, hup] of L) { const zx = max(-HB, min(HB, p.x + ri * (1.0 + zz * 0.28))), d = hypot(zx - p.x, p.y, -S * zz - p.z), v = loese(p, zx, -S * zz, d / V, { top: 260 }, 0.08); if (v.T > d / V * 1.4) continue; kop(pg, p); pg.raus = false; pg.hup = hup; pg.vx = v.vx; pg.vy = v.vy; pg.vz = v.vz; pg.wx = v.wx; pg.wy = v.wy; pg.wz = v.wz; let bo = 0, gut = false, ende = false; const ev = (art) => { if (art === 'boden' && ++bo > 1) ende = true; else if (art === 'raus') { gut = bo === 1 && abs(pg.z) > HZ && pg.z * S < 0; ende = true; } else if (art !== 'boden') ende = true; }; for (let i = 0; i < 700 && !ende; i++) teil(pg, H, ev); if (gut) return { ...v, hup }; }
  return null;
}
/** Smash, der nach einem Aufsprung über Glas oder Gitter aus dem Käfig fliegt. seite: gewünschte Richtung -1/0/1. null, wenn der Ball dafür zu tief oder zu weit weg ist */
export function ausDemKaefig(p, S, seite, wucht, zufall = Math.random) {
  let bo = 0, raus = false, ende = false, holbar = false; const ev = (art) => { if (art === 'boden') { if (++bo > 1) { ende = true; holbar = raus; } } else if (art === 'publikum') ende = true; else if (art === 'raus') { raus = bo === 1; if (!raus) ende = true; } else if (art === 'netz' || art === 'gitter') ende = true; };
  const L = [], bq = HX / 5; for (const zx of (seite ? [seite * 4.2, seite * 3.2, seite * 2] : [-3.8, 3.8, 0, -2, 2]).map((x) => x * bq)) for (const zz of [2.2, 3.2, 4.4]) for (const V of [30 + 6 * wucht, 36 + 5 * wucht]) L.push([zx, zz, V, zufall()]); L.sort((a, c) => a[3] - c[3]);
  const lieb = zufall() < 0.7; let erst = null, n = 0; // meist landet der Ball zwischen Käfig und Tribüne und ist für schnelle Leute zu holen
  for (const [zx, zz, V] of L) {
    if (n++ > 16 && erst) break;
    const d = hypot(zx - p.x, -S * zz - p.z), v = loese(p, zx, -S * zz, d / V, { top: 30 }, 0.1); if (v.T > d / V * 1.35) continue; kop(pg, p); pg.raus = false; pg.vx = v.vx; pg.vy = v.vy; pg.vz = v.vz; pg.wx = v.wx; pg.wy = v.wy; pg.wz = v.wz; bo = 0; raus = ende = holbar = false; for (let i = 0; i < 1100 && !ende; i++) teil(pg, H, ev); if (raus && (holbar || !lieb)) return v; if (raus) erst ||= v; }
  return erst;
}
