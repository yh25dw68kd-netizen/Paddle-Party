// Skelett aus Restlicht, für Fußballer erweitert. Schritt-Technik, Arm-/Bein-IK. Alles im Figurenraum (Füße y=0, vorne +Z, links +X), ohne Allokationen je Bild.
export const BONES = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'jaw', 'claL', 'armL', 'foreL', 'handL', 'claR', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR', 'tail'];
export const B = {}; BONES.forEach((b, i) => { B[b] = i; });
export const NB = BONES.length;
/** zusätzliche Zeilen in der Knochentextur: Drehknochen Oberarm L, Unterarm L, Oberarm R, Unterarm R, halbe Schulter L, R */
export const ZUS = 8; const ZU = [B.armL, B.foreL, B.armR, B.foreR, B.armL, B.armR, B.handL, B.handR]; /* die letzten zwei: Hand im Maß des Körpers, damit sie nahtlos am Unterarm sitzt */
const PAR = [-1, 0, 1, 2, 3, 4, 5, 3, 7, 8, 9, 3, 11, 12, 13, 1, 15, 16, 17, 1, 19, 20, 21, 5];
const J = {
  root: [0, 0, 0], hips: [0, 0.9, 0], spine: [0, 0.99, 0], chest: [0, 1.12, -0.005], neck: [0, 1.345, -0.012], head: [0, 1.405, 0], jaw: [0, 1.475, 0.03], tail: [0, 1.57, -0.145],
  claL: [0.03, 1.3, 0], armL: [0.17, 1.3, -0.005], foreL: [0.3, 1.092, -0.005], handL: [0.419, 0.901, -0.005], thighL: [0.085, 0.86, 0], shinL: [0.095, 0.475, 0.012], footL: [0.1, 0.09, -0.01], toeL: [0.1, 0.03, 0.085],
};
for (const k of Object.keys(J)) if (k.endsWith('L')) J[k.slice(0, -1) + 'R'] = [-J[k][0], J[k][1], J[k][2]];
export const REST = new Float64Array(NB * 3); BONES.forEach((b, i) => REST.set(J[b], i * 3)); const REST_ = REST;

// ---- Haltungsvektor
let n = 0; const d = (k) => { const i = n; n += k; return i; };
export const P = {
  hx: d(1), hy: d(1), hz: d(1), hipP: d(1), hipY: d(1), hipR: d(1), spP: d(1), spY: d(1), spR: d(1), chP: d(1), chY: d(1), chR: d(1), neP: d(1), neY: d(1), neR: d(1), heP: d(1), heY: d(1), heR: d(1), jaw: d(1), shL: d(1), shR: d(1), shfL: d(1), shfR: d(1),
  aL: d(3), eL: d(1), wL: d(3), aR: d(3), eR: d(1), wR: d(3), // Handziel (Schulter-Koordinaten in Armlängen), Ellbogen auswärts, Handdrehung
  fw: d(1), fL: d(3), fpL: d(1), koL: d(1), fR: d(3), fpR: d(1), koR: d(1), // Füße: Gewicht der Haltung, Ziel relativ zur Hüfte (Beinlängen), Fußneigung, Knie auswärts
  fh: d(1), wl: d(1), wr: d(1), // Hüfte frei, linkes/rechtes Bein frei (0 = Fuß am Boden)
  hL: d(5), hR: d(5), // Hand an Knochen heften: Gewicht, Knochen, x, y, z (Meter, Knochenkoordinaten)
};
export const NP = n;

// ---- kleine Matrixhelfer (3x3 zeilenweise in Float64Array mit Versatz)
const { sin, cos, sqrt, abs, min, max, PI, hypot, atan2 } = Math;
export function eul(o, i, x, y, z) { // Ry*Rx*Rz
  const a = cos(x), b = sin(x), c = cos(y), s = sin(y), e = cos(z), f = sin(z);
  o[i] = c * e + s * b * f; o[i + 1] = -c * f + s * b * e; o[i + 2] = s * a;
  o[i + 3] = a * f; o[i + 4] = a * e; o[i + 5] = -b;
  o[i + 6] = -s * e + c * b * f; o[i + 7] = s * f + c * b * e; o[i + 8] = c * a;
}
export function mul(o, i, a, j, b, k) { for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[i + r * 3 + c] = a[j + r * 3] * b[k + c] + a[j + r * 3 + 1] * b[k + 3 + c] + a[j + r * 3 + 2] * b[k + 6 + c]; }
const T9 = new Float64Array(9), T9b = new Float64Array(9), ID = new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
function basis(o, dx, dy, dz, hx, hy, hz) { // Spalten d, p=h×d, h
  o[0] = dx; o[3] = dy; o[6] = dz; o[2] = hx; o[5] = hy; o[8] = hz; o[1] = hy * dz - hz * dy; o[4] = hz * dx - hx * dz; o[7] = hx * dy - hy * dx;
}
function mulT(o, i, a, b) { for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[i + r * 3 + c] = a[r * 3] * b[c * 3] + a[r * 3 + 1] * b[c * 3 + 1] + a[r * 3 + 2] * b[c * 3 + 2]; }
export function restBasis(b1, b2, pz, REST = REST_) { const a = b1 * 3, b = b2 * 3; let x = REST[b] - REST[a], y = REST[b + 1] - REST[a + 1], z = REST[b + 2] - REST[a + 2]; const l = hypot(x, y, z); x /= l; y /= l; z /= l; let hx = y * pz, hy = -x * pz, hz = 0; const m = hypot(hx, hy, hz); const o = new Float64Array(9); basis(o, x, y, z, hx / m, hy / m, hz); return o; }
const RB = {}; for (const s of ['L', 'R']) { RB['arm' + s] = restBasis(B['arm' + s], B['fore' + s], -1); RB['fore' + s] = restBasis(B['fore' + s], B['hand' + s], -1); RB['thigh' + s] = restBasis(B['thigh' + s], B['shin' + s], 1); RB['shin' + s] = restBasis(B['shin' + s], B['foot' + s], 1); }
// Hand-Ruhebasis: Finger d, Daumen t(+z), Handfläche n=d×t
const HB = {}; for (const s of ['L', 'R']) { const a = B['fore' + s] * 3, b = B['hand' + s] * 3; let x = REST[b] - REST[a], y = REST[b + 1] - REST[a + 1]; const l = hypot(x, y); x /= l; y /= l; HB[s] = new Float64Array([x, 0, y, y, 0, -x, 0, 1, 0]); }

export class Rig {
  constructor(shape) {
    this.R = new Float64Array(NB * 9); this.X = new Float64Array(NB * 3); this.S = new Float64Array(NB * 9); this.off = new Float64Array(NB * 3); this.hide = new Uint8Array(NB); this.bigHead = 1; this.dreh = false; this.D = new Float64Array(ZUS * 9); this.drehO = [0, 0]; this.drehU = [0, 0];
    this.setShape(shape || {});
  }
  // shape: {h Größe, girth, belly, chest, hips, head, hand, arm, leg, shoulders, neck, foot, armG, legG}
  setShape(q) {
    const s = this.shape = { h: 1, girth: 1, belly: 1, chest: 1, hips: 1, head: 1, hand: 1, arm: 1, leg: 1, shoulders: 1, neck: 1, foot: 1, armG: 1, legG: 1, torso: 1, armR: 1, armLen: 1, ...q };
    const h = s.h, S = this.S;
    const diag = (b, x, y, z) => { const i = B[b] * 9; S.fill(0, i, i + 9); S[i] = x; S[i + 4] = y; S[i + 8] = z; };
    const limb = (b, to, w, l) => { const i = B[b] * 9, a = B[b] * 3, c = B[to] * 3; const v = [REST[c] - REST[a], REST[c + 1] - REST[a + 1], REST[c + 2] - REST[a + 2]], m = hypot(...v); for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) S[i + r * 3 + k] = (r === k ? w : 0) + (l - w) * v[r] * v[k] / (m * m); };
    const g = s.girth * h, t = h * s.torso;
    diag('root', h, h, h); diag('hips', g * s.hips, t, g * s.hips); diag('spine', g * s.belly, t, g * s.belly * (s.belly > 1 ? 1.12 : 1)); diag('chest', g * s.chest, t, g * s.chest);
    diag('neck', g * s.neck, h, g * s.neck); const hd = h * s.head; diag('head', hd, hd, hd); diag('jaw', hd, hd, hd); diag('tail', hd, hd, hd);
    for (const k of ['L', 'R']) {
      const aw = g * s.armG * (k === 'R' ? s.armR : 1), al = h * s.arm * s.armLen; diag('cla' + k, g * s.chest * s.shoulders, t, g * s.chest); limb('arm' + k, 'fore' + k, aw, al); limb('fore' + k, 'hand' + k, aw, al); const hs = h * s.hand * (k === 'R' ? s.armR : 1); diag('hand' + k, hs, hs, hs);
      const lw = g * s.legG, ll = h * s.leg; limb('thigh' + k, 'shin' + k, lw, ll); limb('shin' + k, 'foot' + k, lw, ll); const f = h * s.foot; diag('foot' + k, f, f, f); diag('toe' + k, f, f, f);
    }
    for (let i = 1; i < NB; i++) { const p = PAR[i], a = REST[i * 3] - REST[p * 3], b = REST[i * 3 + 1] - REST[p * 3 + 1], c = REST[i * 3 + 2] - REST[p * 3 + 2], j = p * 9; for (let r = 0; r < 3; r++) this.off[i * 3 + r] = S[j + r * 3] * a + S[j + r * 3 + 1] * b + S[j + r * 3 + 2] * c; }
    const L = (b) => hypot(this.off[b * 3], this.off[b * 3 + 1], this.off[b * 3 + 2]);
    this.a1 = L(B.foreL); this.a2 = L(B.handL); this.l1 = L(B.shinL); this.l2 = L(B.footL); this.legLen = this.l1 + this.l2; this.armLen = this.a1 + this.a2;
    this.ankle = REST[B.footL * 3 + 1] * h * s.foot; this.hipUp = this.off[B.thighL * 3 + 1]; // negativ
    this.stand = this.ankle + this.legLen * 0.992 - this.hipUp; this.hipW = abs(this.off[B.thighL * 3]);
    this.height = this.stand + (REST[B.head * 3 + 1] - REST[B.hips * 3 + 1]) * t + 0.33 * hd;
  }
  /** Echter Körper: jedes Geschlecht hat eigene Gelenke G (Meter). Kopf, Hände und Füße liegen in ihrer eigenen Ruhelage und werden passend verkleinert oder vergrößert */
  setMensch(q) {
    const s = this.shape = { h: q.h, head: q.kopf, hand: q.hand, foot: q.fuss, belly: 1, girth: 1, torso: 1, arm: 1, leg: 1 }, h = s.h, S = this.S, G = this.gel = new Float64Array(REST), K = this.rest = new Float64Array(REST); for (const k in q.J) { const i = B[k] * 3; for (let j = 0; j < 3; j++) { G[i + j] = q.J[k][j]; if (!/^(head|hand|foot|toe)/.test(k)) K[i + j] = q.J[k][j]; } }
    for (let i = 0; i < NB; i++) { const n = BONES[i], v = h * (/^(head|jaw|tail)/.test(n) ? s.head : /^hand/.test(n) ? s.hand : /^(foot|toe)/.test(n) ? s.foot : 1), a = i * 9; S.fill(0, a, a + 9); S[a] = S[a + 4] = S[a + 8] = v; if (!i) continue; const p = PAR[i], R_ = /^(jaw|tail|toe)/.test(n) ? K : G, sp = S[p * 9]; for (let r = 0; r < 3; r++) this.off[i * 3 + r] = sp * (R_[i * 3 + r] - R_[p * 3 + r]); }
    const L = (b) => hypot(this.off[b * 3], this.off[b * 3 + 1], this.off[b * 3 + 2]); this.a1 = L(B.foreL); this.a2 = L(B.handL); this.l1 = L(B.shinL); this.l2 = L(B.footL); this.legLen = this.l1 + this.l2; this.armLen = this.a1 + this.a2; this.ankle = K[B.footL * 3 + 1] * h * s.foot; this.hipUp = this.off[B.thighL * 3 + 1]; this.stand = this.ankle + this.legLen * 0.996 - this.hipUp; this.hipW = abs(this.off[B.thighL * 3]); this.height = this.stand + (G[B.head * 3 + 1] - G[B.hips * 3 + 1]) * h + 0.278 * h * s.head;
  }
  fk(b, x, y, z) { const p = PAR[b]; eul(T9, 0, x, y, z); mul(this.R, b * 9, this.R, p * 9, T9, 0); this.pos(b); }
  pos(b) { const p = PAR[b] * 3, R = this.R, i = PAR[b] * 9, o = this.off, k = b * 3, X = this.X, a = o[k], c = o[k + 1], e = o[k + 2]; X[k] = X[p] + R[i] * a + R[i + 1] * c + R[i + 2] * e; X[k + 1] = X[p + 1] + R[i + 3] * a + R[i + 4] * c + R[i + 5] * e; X[k + 2] = X[p + 2] + R[i + 6] * a + R[i + 7] * c + R[i + 8] * e; }
  // Zweiknochen-IK: b1,b2 drehen, Endknochen e platzieren; (px,py,pz) Richtung, in die Knie/Ellbogen zeigt
  ik(b1, b2, e, tx, ty, tz, px, py, pz, l1, l2, r1, r2) {
    const X = this.X, i = b1 * 3; const ax = X[i], ay = X[i + 1], az = X[i + 2]; let x = tx - ax, y = ty - ay, z = tz - az; let D = hypot(x, y, z) || 1e-5; x /= D; y /= D; z /= D; D = min(max(D, abs(l1 - l2) + 0.03), (l1 + l2) * 0.9995);
    let dt = px * x + py * y + pz * z; px -= dt * x; py -= dt * y; pz -= dt * z; let m = hypot(px, py, pz); if (m < 1e-4) { px = 0.01; py = y; pz = 1; dt = px * x + py * y + pz * z; px -= dt * x; py -= dt * y; pz -= dt * z; m = hypot(px, py, pz) || 1; } px /= m; py /= m; pz /= m;
    const ca = (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), sa = sqrt(max(0, 1 - ca * ca));
    const ux = x * ca + px * sa, uy = y * ca + py * sa, uz = z * ca + pz * sa; const ex = ax + ux * l1, ey = ay + uy * l1, ez = az + uz * l1;
    const hx = y * pz - z * py, hy = z * px - x * pz, hz = x * py - y * px; // d×p
    basis(T9b, ux, uy, uz, hx, hy, hz); mulT(this.R, b1 * 9, T9b, r1);
    const gx = ax + x * D, gy = ay + y * D, gz = az + z * D; let vx = gx - ex, vy = gy - ey, vz = gz - ez; const q = hypot(vx, vy, vz) || 1; vx /= q; vy /= q; vz /= q; basis(T9b, vx, vy, vz, hx, hy, hz); mulT(this.R, b2 * 9, T9b, r2);
    const j = b2 * 3, k = e * 3; X[j] = ex; X[j + 1] = ey; X[j + 2] = ez; X[k] = gx; X[k + 1] = gy; X[k + 2] = gz;
  }
  leg(s, tx, ty, tz, px, py, pz) { this.ik(B['thigh' + s], B['shin' + s], B['foot' + s], tx, ty, tz, px, py, pz, this.l1, this.l2, RB['thigh' + s], RB['shin' + s]); }
  arm(s, tx, ty, tz, px, py, pz) { this.ik(B['arm' + s], B['fore' + s], B['hand' + s], tx, ty, tz, px, py, pz, this.a1, this.a2, RB['arm' + s], RB['fore' + s]); }
  // Hand: Finger f, Daumen t (Weltrichtungen als Spalten einer Matrix W mal lokale Achsen)
  handTo(s, fx, fy, fz, tx, ty, tz, w) {
    const nx = fy * tz - fz * ty, ny = fz * tx - fx * tz, nz = fx * ty - fy * tx; const o = T9b; o[0] = fx; o[3] = fy; o[6] = fz; o[1] = tx; o[4] = ty; o[7] = tz; o[2] = nx; o[5] = ny; o[8] = nz;
    const h = HB[s], b = B['hand' + s] * 9, R = this.R; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) T9[r * 3 + c] = o[r * 3] * h[c * 3] + o[r * 3 + 1] * h[c * 3 + 1] + o[r * 3 + 2] * h[c * 3 + 2];
    if (w >= 0.999) { for (let i = 0; i < 9; i++) R[b + i] = T9[i]; return; }
    for (let i = 0; i < 9; i++) R[b + i] += (T9[i] - R[b + i]) * w; ortho(R, b);
  }
  /** Drehknochen: Oberarm oben folgt nur der Richtung (keine Verwringung an der Schulter), Unterarm unten folgt der Hand */
  verdrehe() {
    const R = this.R, D = this.D; for (let i = 0; i < 2; i++) {
      const s = i ? 'R' : 'L', sg = i ? -1 : 1, c = B['cla' + s] * 9, a = B['arm' + s] * 9, f = B['fore' + s] * 9, h = B['hand' + s] * 9, u = RD[s], v = RU[s];
      // Oberarmrichtung im Schlüsselbeinraum
      const wx = R[a] * u[0] + R[a + 1] * u[1] + R[a + 2] * u[2], wy = R[a + 3] * u[0] + R[a + 4] * u[1] + R[a + 5] * u[2], wz = R[a + 6] * u[0] + R[a + 7] * u[1] + R[a + 8] * u[2]; const dx = R[c] * wx + R[c + 3] * wy + R[c + 6] * wz, dy = R[c + 1] * wx + R[c + 4] * wy + R[c + 7] * wz, dz = R[c + 2] * wx + R[c + 5] * wy + R[c + 8] * wz;
      kurz(DA, sg, 0, 0, dx, dy, dz); mulT3(DB, DA, 0, RL0[s], 0); mulT3(D, R, c, DB, 0, i * 18); halb(DA, DB); mulT3(D, R, c, DA, 0, (4 + i) * 9); this.drehO[i] = dreh(D, i * 18, R, a, u);
      const w = dreh(R, f, R, h, v); this.drehU[i] = w; achse(DA, v, w * 0.92); mulT3(D, R, f, DA, 0, i * 18 + 9);
    }
  }
  // Knochenmatrizen in die Textur-Daten schreiben (inkl. Entpacken der quantisierten Positionen: p*2.6 + o)
  write(out) {
    const R = this.R, S = this.S, X = this.X, REST0 = this.rest || REST, K = 2.6, ox = -1.2, oy = -0.2, oz = -1.2; if (this.dreh) this.verdrehe(); const D = this.dreh ? this.D : null;
    for (let z = 0; z < NB + ZUS; z++) {
      const b = z < NB ? z : ZU[z - NB]; const i = b * 9, k = b * 3, o = z * 16; if (this.hide[b]) { const h = this.hide[b] - 1; const x = X[h * 3], y = X[h * 3 + 1], q3 = X[h * 3 + 2]; for (let q = 0; q < 12; q++) out[o + q] = 0; out[o] = out[o + 5] = out[o + 10] = 1e-5; out[o + 12] = x; out[o + 13] = y; out[o + 14] = q3; out[o + 15] = 1; continue; }
      const hd = z >= NB + 6, Q = z >= NB && D && !hd ? D : R, qi = Q === R ? i : (z - NB) * 9; const RE_ = hd && this.gel ? this.gel : REST0, rx = RE_[k], ry = RE_[k + 1], rz = RE_[k + 2], hS = hd && this.gel ? this.shape.h : 0;
      for (let r = 0; r < 3; r++) {
        const a = Q[qi + r * 3], c = Q[qi + r * 3 + 1], e = Q[qi + r * 3 + 2]; const m0 = hS ? a * hS : a * S[i] + c * S[i + 3] + e * S[i + 6], m1 = hS ? c * hS : a * S[i + 1] + c * S[i + 4] + e * S[i + 7], m2 = hS ? e * hS : a * S[i + 2] + c * S[i + 5] + e * S[i + 8];
        out[o + r] = m0 * K; out[o + 4 + r] = m1 * K; out[o + 8 + r] = m2 * K; out[o + 12 + r] = X[k + r] + m0 * (ox - rx) + m1 * (oy - ry) + m2 * (oz - rz);
      }
      out[o + 3] = out[o + 7] = out[o + 11] = 0; out[o + 15] = 1;
    }
  }
}
// ---- Hilfen für die Drehknochen
const DA = new Float64Array(9), DB = new Float64Array(9), RD = {}, RU = {}, RL0 = {};
function mulT3(o, a, i, b, j, z = 0) { for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[z + r * 3 + c] = a[i + r * 3] * b[j + c] + a[i + r * 3 + 1] * b[j + 3 + c] + a[i + r * 3 + 2] * b[j + 6 + c]; }
/** Drehung um Achse u (normiert) um w */
export function achse(o, u, w) { const c = cos(w), s = sin(w), t = 1 - c, [x, y, z] = u; o[0] = t * x * x + c; o[1] = t * x * y - s * z; o[2] = t * x * z + s * y; o[3] = t * x * y + s * z; o[4] = t * y * y + c; o[5] = t * y * z - s * x; o[6] = t * x * z - s * y; o[7] = t * y * z + s * x; o[8] = t * z * z + c; return o; }
/** kürzeste Drehung von a nach b (normiert) */
function kurz(o, ax, ay, az, bx, by, bz) { const vx = ay * bz - az * by, vy = az * bx - ax * bz, vz = ax * by - ay * bx, c = ax * bx + ay * by + az * bz, k = 1 / max(0.02, 1 + c); o[0] = vx * vx * k + c; o[1] = vx * vy * k - vz; o[2] = vx * vz * k + vy; o[3] = vx * vy * k + vz; o[4] = vy * vy * k + c; o[5] = vy * vz * k - vx; o[6] = vx * vz * k - vy; o[7] = vy * vz * k + vx; o[8] = vz * vz * k + c; }
/** halbe Drehung, leicht aufgeblasen gegen das Einfallen des Gelenks */
function halb(o, m) { let w = sqrt(max(0, 1 + m[0] + m[4] + m[8])) / 2, x, y, z; if (w > 1e-3) { x = (m[7] - m[5]) / (4 * w); y = (m[2] - m[6]) / (4 * w); z = (m[3] - m[1]) / (4 * w); } else { x = 0; y = 0; z = 1; } { const g = sqrt(w * w + x * x + y * y + z * z) || 1; w /= g; x /= g; y /= g; z /= g; } const l = sqrt((1 + w) * 2), a = min(1, sqrt(x * x + y * y + z * z)); w = (1 + w) / l; x /= l; y /= l; z /= l; const k = 1 + 0.10 * a; o[0] = k * (1 - 2 * (y * y + z * z)); o[1] = k * 2 * (x * y - z * w); o[2] = k * 2 * (x * z + y * w); o[3] = k * 2 * (x * y + z * w); o[4] = k * (1 - 2 * (x * x + z * z)); o[5] = k * 2 * (y * z - x * w); o[6] = k * 2 * (x * z - y * w); o[7] = k * 2 * (y * z + x * w); o[8] = k * (1 - 2 * (x * x + y * y)); }
/** Verdrehung von B gegenüber A um die lokale Achse u, -PI..PI */
function dreh(A, i, Bm, j, u) { const q = (r, c) => A[i + r] * Bm[j + c] + A[i + 3 + r] * Bm[j + 3 + c] + A[i + 6 + r] * Bm[j + 6 + c]; const w = 1 + q(0, 0) + q(1, 1) + q(2, 2), x = q(2, 1) - q(1, 2), y = q(0, 2) - q(2, 0), z = q(1, 0) - q(0, 1); return 2 * atan2((x * u[0] + y * u[1] + z * u[2]) , w) * 1; }
for (const s of ['L', 'R']) { const r = (a, b) => { const i = B[a + s] * 3, j = B[b + s] * 3, v = [REST_[j] - REST_[i], REST_[j + 1] - REST_[i + 1], REST_[j + 2] - REST_[i + 2]], l = hypot(...v); return v.map((q) => q / l); }; RD[s] = r('arm', 'fore'); RU[s] = r('fore', 'hand'); const sg = s === 'L' ? 1 : -1; const w = atan2(-RD[s][1], RD[s][0] * sg) * sg; RL0[s] = achse(new Float64Array(9), [0, 0, 1], w); }
export function ortho(R, b) {
  let x = R[b], y = R[b + 3], z = R[b + 6], m = hypot(x, y, z) || 1; x /= m; y /= m; z /= m; let u = R[b + 1], v = R[b + 4], w = R[b + 7]; const q = x * u + y * v + z * w; u -= q * x; v -= q * y; w -= q * z; m = hypot(u, v, w) || 1; u /= m; v /= m; w /= m;
  R[b] = x; R[b + 3] = y; R[b + 6] = z; R[b + 1] = u; R[b + 4] = v; R[b + 7] = w; R[b + 2] = y * w - z * v; R[b + 5] = z * u - x * w; R[b + 8] = x * v - y * u;
}
