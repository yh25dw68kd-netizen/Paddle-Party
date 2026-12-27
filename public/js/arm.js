// Schlagarm: aus der gewünschten Schlägerlage (Mitte P, Achse A, Handflächenrichtung N) werden Schulterblatt, Ellbogen, Unterarmdrehung und Handgelenk.
// Der Schläger sitzt fest in der Hand; was das Handgelenk nicht kann, dreht den Schläger statt das Gelenk zu brechen.
// Gerechnet wird immer für die rechte Hand; für Linkshänder ist der Raum an x gespiegelt.
import { B, clamp } from '../kern/js/kern.js'; import { REST } from '../kern/js/rig.js';
const { sin, cos, PI, hypot, abs, max, min, exp, sqrt, atan2, acos } = Math;
export const RL = 0.285, GR = { beta: 0.42, d: 0.083, t: 0.004, n: -0.0255, r: -0.0142 }; // Griff → Flächenmitte; Handgelenk → Griff in Handrichtungen (r = halbe Griffdicke, wächst nicht mit der Hand)
export const V = { nor(v) { const l = hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; }, add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: (a) => hypot(a[0], a[1], a[2]), mix: (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k],
  rot(v, u, w) { const c = cos(w), s = sin(w), k = V.dot(u, v) * (1 - c), x = V.cross(u, v); return [v[0] * c + x[0] * s + u[0] * k, v[1] * c + x[1] * s + u[1] * k, v[2] * c + x[2] * s + u[2] * k]; }, quer(n, a) { const k = V.dot(n, a); return V.nor([n[0] - a[0] * k, n[1] - a[1] * k, n[2] - a[2] * k]); } };
const { nor, add, sub, dot, cross, len, mix, rot, quer } = V; const CB = cos(GR.beta), SB = sin(GR.beta);
const weich = (x, a, b) => { const o = x > b ? x - b : x < a ? a - x : 0; return o * o; };
/** Handrichtungen (Finger d, Daumen t, Handrücken n) aus Schlägerachse A und Handflächenrichtung N */
export const hand = (A, N) => { const E = cross(N, A); return { d: [A[0] * SB + E[0] * CB, A[1] * SB + E[1] * CB, A[2] * SB + E[2] * CB], t: [A[0] * CB - E[0] * SB, A[1] * CB - E[1] * SB, A[2] * CB - E[2] * SB], n: [-N[0], -N[1], -N[2]] }; };
/** umgekehrt: Schläger aus der Hand */
export const ausHand = (d, t) => ({ A: [t[0] * CB + d[0] * SB, t[1] * CB + d[1] * SB, t[2] * CB + d[2] * SB], N: cross(t, d) });
export class Schlagarm {
  constructor() { this.li = false; this.reset(); }
  reset() { this.phi = null; this.dl = null; this.psi = 0; this.heb = 0; this.vorn = 0; }
  sp(v) { return this.li ? [-v[0], v[1], v[2]] : v; }
  /** Weltpunkt des Griffs aus der jetzigen Handlage */
  griff(rig) { const s = this.li ? 'L' : 'R', h = B['hand' + s], X = rig.X, R = rig.R, i = h * 9, hs = rig.S[i]; const r = HR; const W = this.sp([X[h * 3], X[h * 3 + 1], X[h * 3 + 2]]); const f = (v) => this.sp([R[i] * v[0] + R[i + 1] * v[1] + R[i + 2] * v[2], R[i + 3] * v[0] + R[i + 4] * v[1] + R[i + 5] * v[2], R[i + 6] * v[0] + R[i + 7] * v[1] + R[i + 8] * v[2]]); const d = f(this.li ? [-r.d[0], r.d[1], r.d[2]] : r.d), t = f(r.t), n = this.li ? cross(d, t) : cross(d, t); return { G: add(add(add(W, d, GR.d * hs), t, GR.t * hs), n, GR.n * hs + GR.r), ...ausHand(d, t) }; }
  /** P Mitte der Schlagfläche, A Griff→Spitze, N Handfläche; frei: wie weit der Schläger um N ausweichen darf (0..1); fest: 1 = Mitte muss exakt sitzen. Schreibt Arm und Hand ins Rig, gibt {G,A,N} zurück */
  loese(rig, dt, P, A, N, frei = 1, fest = 0) {
    const li = this.li, s = li ? 'L' : 'R', X = rig.X, R = rig.R, m = li ? -1 : 1, hs = rig.S[B['hand' + s] * 9], ab = B['arm' + s], cb = B.chest * 9, l1 = rig.a1, l2 = rig.a2, lang = (l1 + l2) * 0.992; A = nor([...A]); N = quer(N, A);
    // Brustkorbachsen (gespiegelt für links)
    const ch = (c) => (c ? [R[cb + c] * m, R[cb + 3 + c], R[cb + 6 + c]] : [R[cb], R[cb + 3] * m, R[cb + 6] * m]), cx = ch(0), cy = ch(1), cz = ch(2);
    // Schulterblatt geht mit: hoch bei erhobenem Arm, nach vorn beim Greifen
    { const S = this.sp([X[ab * 3], X[ab * 3 + 1], X[ab * 3 + 2]]), G = add(P, A, -RL), v = sub(G, S), l = max(0.2, len(v)); const y = dot(v, cy) / l, z = dot(v, cz) / l, x = dot(v, cx) / l, w = clamp(l / lang, 0.4, 1.1); const zh = clamp((y + 0.25) * (y < -0.25 ? -0.12 : 0.42) * w, -0.21, 0.50), zv = clamp(z * 0.24 * w + max(0, x) * 0.22, -0.22, 0.42), k = 1 - exp(-26 * dt); this.heb += (zh - this.heb) * k; this.vorn += (zv - this.vorn) * k; rig.fk(B['cla' + s], 0, this.vorn * m, -this.heb * m); rig.pos(ab); }
    const S = this.sp([X[ab * 3], X[ab * 3 + 1], X[ab * 3 + 2]]); const o = [GR.d * hs, GR.t * hs, GR.n * hs + GR.r];
    const kopf = this.sp([X[B.head * 3] + R[B.head * 9 + 1] * 0.10, X[B.head * 3 + 1] + 0.10, X[B.head * 3 + 2] + R[B.head * 9 + 7] * 0.10]);
    // Suche: phi = Ellbogen um die Achse Schulter–Handgelenk, psi = Schläger um die Flächennormale
    let best = null, bk = 1e9; const lage = (phi, psi) => {
      const a = psi ? rot(A, N, psi) : A, h = hand(a, N), G = add(P, a, -RL); let W = [G[0] - h.d[0] * o[0] - h.t[0] * o[1] - h.n[0] * o[2], G[1] - h.d[1] * o[0] - h.t[1] * o[1] - h.n[1] * o[2], G[2] - h.d[2] * o[0] - h.t[2] * o[1] - h.n[2] * o[2]]; let q = sub(W, S), D = len(q); let c = 0; if (D > lang) { c += (D - lang) * (D - lang) * 60 * (1 + 3 * fest); W = add(S, q, lang / D); D = lang; } const mn = abs(l1 - l2) + 0.10; if (D < mn) { c += (mn - D) * 20; W = add(S, q, mn / max(D, 1e-4)); D = mn; } const u = nor(sub(W, S));
      let e1 = [-cy[0] - cz[0] * 0.35 - cx[0] * 0.45, -cy[1] - cz[1] * 0.35 - cx[1] * 0.45, -cy[2] - cz[2] * 0.35 - cx[2] * 0.45]; { const k = dot(e1, u); e1 = [e1[0] - u[0] * k, e1[1] - u[1] * k, e1[2] - u[2] * k]; if (len(e1) < 0.12) e1 = add(e1, quer([-cx[0], -cx[1], -cx[2]], u), 0.3); nor(e1); } const e2 = cross(u, e1);
      const ca = (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), sa = sqrt(max(0, 1 - ca * ca)), p = [e1[0] * cos(phi) + e2[0] * sin(phi), e1[1] * cos(phi) + e2[1] * sin(phi), e1[2] * cos(phi) + e2[2] * sin(phi)]; const E = [S[0] + (u[0] * ca + p[0] * sa) * l1, S[1] + (u[1] * ca + p[1] * sa) * l1, S[2] + (u[2] * ca + p[2] * sa) * l1], f = nor(sub(W, E));
      const fx = clamp(dot(f, h.d), -1, 1), fy = dot(f, h.t), fz = dot(f, h.n), fs = hypot(fy, fz), th = acos(fx) / max(fs, 1e-4), seit = fs < 1e-4 ? 0 : fy * th, beug = fs < 1e-4 ? 0 : fz * th; // Handgelenk als ein Ausschlag in eine Richtung: kippt nirgends um
      const q0 = quer([-p[0], -p[1], -p[2]], f), tq = quer(h.t, f), pron = atan2(dot(cross(q0, tq), f), dot(q0, tq)); // Unterarmdrehung
      const es = sub(E, S), ey = dot(es, cy) / l1, ex = dot(es, cx) / l1; // Ellbogen: nicht in den Bauch, nicht unnötig hoch
      c += weich(beug, -0.75, 0.65) * 5 + beug * beug * 0.25 + weich(seit, -0.15, 0.58) * 7 + (seit - 0.22) ** 2 * 0.25 + weich(pron, -1.15, 1.15) * 3 + pron * pron * 0.06; c += max(0, ex - 0.25 - 0.6 * max(0, dot(es, cz) / l1)) ** 2 * 4; const wy = dot(sub(W, S), cy) / lang; c += max(0, ey - max(0.02, wy + 0.25)) ** 2 * 3; { const d = len(sub(E, kopf)); if (d < 0.20) c += (0.20 - d) * 14; } c += psi * psi * (0.45 + 1.4 * (1 - frei)); if (this.phi != null) { let dp = phi - this.phi; dp -= Math.round(dp / (2 * PI)) * 2 * PI; c += dp * dp * 0.45 + (psi - this.psi) ** 2 * 0.5; }
      return { c, W, E, f, h, a, G, p, beug, seit, pron, phi, psi, D };
    };
    const np = frei > 0.02 ? [-0.7, -0.35, 0, 0.35, 0.7] : [0]; for (let i = 0; i < 24; i++) { const phi = -PI + (i + 0.5) * PI / 12; for (const psi of np) { const l = lage(phi, psi * frei); if (l.c < bk) { bk = l.c; best = l; } } } if (!best) return { G: P, A, N, P }; for (let st = 0.13; st > 0.01; st *= 0.5) for (const [x, y] of [[st, 0], [-st, 0], [0, st], [0, -st]]) { const l = lage(best.phi + x, best.psi + y * (frei > 0.02 ? 1 : 0)); if (l.c < best.c) best = l; }
    // glätten: Winkel laufen nach, die Lage der Fläche bleibt
    if (this.phi == null) { this.phi = best.phi; this.psi = best.psi; } else { let dp = best.phi - this.phi; dp -= Math.round(dp / (2 * PI)) * 2 * PI; const k = 1 - exp(-(16 + 14 * fest) * dt); this.phi += clamp(dp * k, -0.35, 0.35); this.psi += (best.psi - this.psi) * k; }
    let l = lage(this.phi, this.psi); this.kosten = l.c; this.werte = l;
    // harte Grenzen des Handgelenks: Rest wird vom Schläger übernommen
    let { d, t, n } = l.h, a = l.a, NN = N, G = l.G, W = l.W; const th = hypot(l.beug, l.seit), tm = 1 / max(1e-4, hypot(l.beug / (l.beug > 0 ? 0.95 : 1.05), l.seit / (l.seit > 0 ? 0.72 : 0.35))) * th;
    if (th > tm) { const q = cross(d, l.f), ql = len(q); if (ql > 1e-4) { const u = [q[0] / ql, q[1] / ql, q[2] / ql]; d = rot(d, u, th - tm); t = rot(t, u, th - tm); } nor(d); t = quer(t, d); const k = ausHand(d, t); a = nor(k.A); NN = nor(k.N); if (fest > 0.01) W = mix(W, add(add(add(add(P, a, -RL), d, -o[0]), t, -o[1]), cross(d, t), -o[2]), fest); }
    // Die Hand dreht nie schneller, als ein Mensch es kann; kurz vor dem Treffer darf sie aufholen
    if (this.dl) { const w = max(acos(clamp(dot(d, this.dl), -1, 1)), acos(clamp(dot(t, this.tl), -1, 1))), m = 0.40 * dt * 60 * (1 + 5 * fest); if (w > m && w < 2.9) { const k = m / w; d = nor(mix(this.dl, d, k)); t = quer(mix(this.tl, t, k), d); const q = ausHand(d, t); a = nor(q.A); NN = nor(q.N); } } this.dl = [...d]; this.tl = [...t];
    // ins Rig schreiben
    const T = this.sp(W), pe = this.sp(l.p); rig.arm(s, T[0], T[1], T[2], pe[0], pe[1], pe[2]); const dd = this.sp(d), tt = this.sp(t); rig.handTo(s, dd[0], dd[1], dd[2], tt[0], tt[1], tt[2], 1); const hb = B['hand' + s] * 3, H = this.sp([X[hb], X[hb + 1], X[hb + 2]]); n = cross(d, t); G = add(add(add(H, d, o[0]), t, o[1]), n, o[2]); return { G, A: a, N: NN, P: add(G, a, RL) };
  }
}
const HR = (() => { const a = B.foreR * 3, b = B.handR * 3; const d = nor([REST[b] - REST[a], REST[b + 1] - REST[a + 1], REST[b + 2] - REST[a + 2]]); return { d, t: [0, 0, 1] }; })();
