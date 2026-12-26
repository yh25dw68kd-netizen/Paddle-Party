// Fußball-Bewegungen auf dem Haltungsvektor q. t Sekunden, a = Aktion aus dem Spielkern, F = Figur. Links = +x, vorne = +z
import { P, B } from './rig.js';
const { sin, cos, PI, min, max, abs, exp } = Math;
const S = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const puls = (a, b, c, d, x) => S(a, b, x) * (1 - S(c, d, x));
const set3 = (q, i, x, y, z, w = 1) => { q[i] += (x - q[i]) * w; q[i + 1] += (y - q[i + 1]) * w; q[i + 2] += (z - q[i + 2]) * w; };
const zu = (q, i, v, w = 1) => { q[i] += (v - q[i]) * w; };
const armL = (q, x, y, z, w = 1) => set3(q, P.aL, x, y, z, w), armR = (q, x, y, z, w = 1) => set3(q, P.aR, -x, y, z, w); // x nach außen
const arme = (q, x, y, z, w = 1) => { armL(q, x, y, z, w); armR(q, x, y, z, w); };
// Bein s (1 links, -1 rechts): x nach außen in Beinlängen ab Hüftgelenk, y runter -1, z vor; Fußneigung
const bein = (q, s, x, y, z, fp = 0, ko = 0.1, w = 1) => { const l = s > 0; const iw = l ? P.wl : P.wr; q[iw] = max(q[iw], w); set3(q, l ? P.fL : P.fR, x * s, y, z, 1); q[l ? P.fpL : P.fpR] = fp; q[l ? P.koL : P.koR] = ko; };
const an = (q, b, x, y, z, links, w) => { const i = links ? P.hL : P.hR; if (w <= 0.001) return; q[i] = w; q[i + 1] = b; q[i + 2] = x; q[i + 3] = y; q[i + 4] = z; };
const kopf = (q, p, y = 0, r = 0, w = 1) => { q[P.heP] += p * w; q[P.neP] += p * 0.4 * w; q[P.heY] += y * w; q[P.heR] += r * w; };
const rumpf = (q, p, y = 0, r = 0, w = 1) => { q[P.spP] += p * 0.5 * w; q[P.chP] += p * 0.5 * w; q[P.spY] += y * 0.4 * w; q[P.chY] += y * 0.6 * w; q[P.spR] += r * w; };
const mix = (k, L) => { // Stützstellen [zeit, werte…] weich verbinden
  let i = 0; while (i < L.length - 2 && k > L[i + 1][0]) i++; const a = L[i], b = L[i + 1], u = S(a[0], b[0], k); return a.map((v, j) => v + (b[j] - v) * u); };
// Schusskurve: Ausholen → Kontakt bei k=1 → Durchschwung
function schwung(q, s, k, f, kraft, innen) {
  const w = 1 - S(0.62, 1, f); const [, x, y, z, fp, ko] = mix(k < 1 ? k : 1 + f, [[0, 0.05, -0.95, 0, 0, 0.1], [0.55, 0.12, -0.72 + 0.1 * kraft, -0.42 - 0.24 * kraft, 1.25, 0.25], [1, innen ? 0.1 : 0.05, -0.965, 0.20, innen ? 0.05 : 0.75, innen ? 0.7 : 0.1], [1.28, 0.0, -0.80 + 0.30 * kraft * 0.5, 0.55 + 0.22 * kraft, 0.55, 0.2], [1.55, -0.1, -0.62 + 0.14 * (1 - kraft), 0.60 + 0.18 * kraft, 0.3, 0.2], [2, 0.03, -0.93, 0.12, 0, 0.1]]);
  bein(q, s, x, y, z, fp, ko, w); const aus = puls(0, 0.5, 0.8, 1, k) * (k < 1 ? 1 : 0), dur = k < 1 ? S(0.7, 1, k) : 1 - S(0.35, 1, f);
  const g = 0.45 + 0.55 * kraft; q[P.hipY] += s * (-0.42 * aus + 0.38 * dur) * -1 * g; rumpf(q, -0.10 * aus + 0.20 * dur * (1 - kraft * 0.7) - 0.16 * dur * kraft, s * (0.35 * aus - 0.45 * dur) * g, -s * 0.12 * dur * g); q[P.hipR] += -s * 0.14 * g * max(aus, dur); q[P.hipP] += -0.10 * dur * kraft; q[P.hy] -= 0.035 * g * max(aus, dur);
  const ge = s > 0 ? armR : armL, gl = s > 0 ? armL : armR; ge(q, 0.72, -0.30 + 0.2 * aus, 0.42 * aus - 0.30 * dur, g * max(aus, dur) * 0.9); gl(q, 0.50, -0.62, -0.42 * aus + 0.38 * dur, g * max(aus, dur) * 0.85); kopf(q, 0.30 * max(aus, dur * (1 - f)), 0, 0);
}
const lage = (q, w = 1) => { q[P.fh] = max(q[P.fh], w); };
export const AKT = {
  pass(q, t, a, F) { const k = t / a.kick, f = (t - a.kick) / (a.dur - a.kick); schwung(q, F.fuss, k, max(0, f), 0.18, true); },
  schuss(q, t, a, F) { const k = t / a.kick, f = (t - a.kick) / (a.dur - a.kick); if (a.lauf && k < 0.55) return; schwung(q, F.fuss, a.lauf ? S(0.55, 1, k) * (k < 1 ? 1 : 1) + (k >= 1 ? k - 1 : 0) : k, max(0, f), 0.6 + 0.4 * (a.hoch || 0.5), false); },
  flanke(q, t, a, F) { const k = t / a.kick, f = (t - a.kick) / (a.dur - a.kick); if (a.lauf && k < 0.55) return; schwung(q, F.fuss, a.lauf ? S(0.55, 1, k) + (k >= 1 ? k - 1 : 0) : k, max(0, f), 0.62, false); rumpf(q, -0.12 * puls(0.6, 1, 1.4, 2, k)); },
  volley(q, t, a, F) { const k = t / 0.2; schwung(q, F.fuss, k, max(0, (t - 0.2) / 0.3), 0.85, false); q[P.spR] += -F.fuss * 0.35 * puls(0, 0.8, 1.6, 2.6, k); },
  kopf(q, t, a, F) { const u = t / a.dur, h = sin(PI * min(1, u * 1.25)); F.hub = min(0.95, max(0.16, (a.h || 2) - F.groesse + 0.15)) * h; const aus = puls(0, 0.22, 0.3, 0.42, u), st = puls(0.32, 0.45, 0.6, 0.95, u); lage(q, h > 0.05 ? 1 : 0); bein(q, 1, 0.08, -0.80, -0.22 - 0.2 * aus + 0.25 * st, 0.9, 0.2, S(0, 0.15, u) * (1 - S(0.82, 1, u))); bein(q, -1, 0.08, -0.88, -0.05 - 0.2 * aus + 0.3 * st, 0.9, 0.2, S(0, 0.15, u) * (1 - S(0.82, 1, u))); rumpf(q, -0.55 * aus + 0.65 * st, 0); kopf(q, -0.35 * aus + 0.55 * st); arme(q, 0.72, -0.25 + 0.3 * aus, 0.25 * aus - 0.35 * st, 0.9 * max(aus, st)); },
  annahme(q, t, a, F) { const w = puls(0, 0.22, 0.6, 1, t / a.dur); q[P.hipY] -= F.fuss * 0.22 * w; q[P.hx] -= F.fuss * 0.04 * w; bein(q, F.fuss, 0.06, -0.86, 0.26, 0.1, 0.5, w * 0.8); arme(q, 0.5, -0.7, 0.1, w * 0.5); q[P.hy] -= 0.03 * w; kopf(q, 0.25 * w); },
  brust(q, t, a) { const w = puls(0, 0.25, 0.6, 1, t / a.dur); rumpf(q, -0.55 * w); arme(q, 0.8, -0.25, -0.15, 0.9 * w); q[P.hy] -= 0.05 * w; kopf(q, 0.3 * w); },
  tackle(q, t, a, F) { const w = puls(0, 0.3, 0.55, 1, t / a.dur); const s = F.fuss; bein(q, s, 0.06, -0.80, 0.64, -0.2, 0.5, w); q[P.hy] -= 0.15 * w; q[P.hipP] += 0.10 * w; q[P.hipY] -= s * 0.30 * w; rumpf(q, 0.30 * w, s * 0.35 * w, 0); (s > 0 ? armR : armL)(q, 0.62, -0.35, 0.40, 0.9 * w); (s > 0 ? armL : armR)(q, 0.72, -0.30, -0.35, 0.9 * w); kopf(q, 0.18 * w); },
  block(q, t, a, F) { const w = puls(0, 0.25, 0.6, 1, t / a.dur); bein(q, F.fuss, 0.45, -0.75, 0.42, 0, 0.4, w); arme(q, 0.35, -0.85, -0.35, w); q[P.hy] -= 0.07 * w; },
  graetsche(q, t, a, F) { const u = t / a.dur, w = S(0, 0.12, u) * (1 - S(0.72, 0.98, u)), s = F.fuss; lage(q, w); zu(q, P.hy, -0.735, w); zu(q, P.hipP, -0.85, w); zu(q, P.hipY, -s * 0.5, w); zu(q, P.hipR, s * 0.28, w); bein(q, s, 0.02, -0.62, 0.78, -0.35, 0.1, w); bein(q, -s, 0.12, -0.42, 0.36, 0.6, 0.9, w); rumpf(q, 0.55, 0, 0, w); kopf(q, 0.35, 0, 0, w); (s > 0 ? armR : armL)(q, 0.45, -0.55, -0.75, w); (s > 0 ? armL : armR)(q, 0.75, 0.1, 0.35, w); },
  fall(q, t, a, F) { // stürzen, ausrutschen, über das Knie wieder hoch
    const u = t / a.dur, sd = F.seite, w = S(0, 0.2, u) * (1 - S(0.54, 0.72, u)), kn = S(0.54, 0.70, u) * (1 - S(0.80, 0.99, u)), auf = puls(0, 0.1, 0.14, 0.26, u); lage(q, max(w, kn)); F.hub = 0.12 * puls(0, 0.07, 0.09, 0.2, u);
    zu(q, P.hy, -0.86, w); zu(q, P.hipP, 1.40, w); zu(q, P.hipR, 0.18 * sd * (1 - auf), w); arme(q, 0.62 - 0.1 * auf, 0.38 + 0.2 * auf, 0.10 + 0.35 * auf, w); q[P.eL] += 0.5 * w; q[P.eR] += 0.5 * w; const z = 0.12 * sin(t * 13) * (1 - S(0.2, 0.45, u));
    if (w >= kn) { bein(q, sd, 0.14, -0.94 + abs(z), -0.05 - abs(z) * 2, 1.2, 0.2, w); bein(q, -sd, 0.26, -0.72, 0.06, 1.1, 0.9, w); kopf(q, -0.55 + 0.25 * S(0.2, 0.4, u), 0.35 * sd * S(0.25, 0.4, u), 0, w); }
    else { bein(q, -sd, 0.13, -0.60, 0.42, 0, 0.3, kn); bein(q, sd, 0.10, -0.46, -0.42, 1.0, 0.2, kn); }
    zu(q, P.hy, -0.44, kn); zu(q, P.hipP, 0.30, kn); rumpf(q, 0.38, 0, 0, kn); kopf(q, -0.15, 0, 0, kn); an(q, sd > 0 ? B.shinR : B.shinL, 0.0, 0.05, 0.10, sd < 0, kn); (sd > 0 ? armL : armR)(q, 0.30, -0.92, 0.35, kn); },
  stolper(q, t, a, F) { const u = t / a.dur, w = puls(0, 0.18, 0.5, 1, u), k = sin(t * 16); rumpf(q, 0.62 * w, 0.25 * a.s * w, 0.12 * a.s * w); q[P.hipP] += 0.30 * w; q[P.hy] -= 0.13 * w; armL(q, 0.72, -0.05 + 0.45 * k, 0.42 - 0.2 * k, w); armR(q, 0.72, -0.05 - 0.45 * k, 0.42 + 0.2 * k, w); kopf(q, -0.35 * w); },
  verlust(q, t, a, F) { const u = t / a.dur, w = puls(0, 0.14, 0.42, 1, u), s = a.s || 1; bein(q, -s, 0.10, -0.62, -0.42, 0.9, 0.2, puls(0, 0.12, 0.28, 0.5, u)); rumpf(q, 0.42 * w, -0.45 * s * w, 0); q[P.hipP] += 0.16 * w; q[P.hy] -= 0.10 * w; armL(q, 0.80, 0.05 * s, 0.25, w * 0.95); armR(q, 0.80, -0.05 * s, 0.25, w * 0.95); kopf(q, -0.1 * w, 0.4 * s * w); },
  // ---- vor dem Anpfiff
  huepf(q, t, a) { const w = puls(0, 0.12, 0.8, 1, t / a.dur), k = abs(sin(t * 8.6)); F_h(0.13 * k * w); arme(q, 0.24, -0.72 + 0.10 * k, 0.30, 0.8 * w); q[P.eL] += 0.4 * w; q[P.eR] += 0.4 * w; bein(q, 1, 0.05, -0.93, 0.02, 0.55, 0.1, k * w); bein(q, -1, 0.05, -0.93, 0.02, 0.55, 0.1, k * w); q[P.hy] -= 0.03 * (1 - k) * w; kopf(q, 0.06 * sin(t * 4)); },
  schuettel(q, t, a) { const w = puls(0, 0.15, 0.75, 1, t / a.dur), k = sin(t * 26); arme(q, 0.26, -0.95, 0.06, w); q[P.aL] += 0.04 * k * w; q[P.aR] += 0.04 * k * w; q[P.wL + 2] += 0.7 * k * w; q[P.wR + 2] += 0.7 * k * w; q[P.shL] += 0.03 * w; q[P.shR] += 0.03 * w; kopf(q, 0, 0, 0.28 * sin(t * 4.2) * w); q[P.hx] += 0.03 * sin(t * 4.2) * w; },
  klatsch(q, t, a) { const w = puls(0, 0.2, 0.8, 1, t / a.dur), k = 0.5 + 0.5 * sin(t * 15); arme(q, -0.05 + 0.14 * k, -0.18, 0.52, w); q[P.wL + 1] -= 0.9 * w; q[P.wR + 1] += 0.9 * w; kopf(q, 0.05 * w, 0.35 * a.s * w); q[P.jaw] = 0.45 * w; },
  deuten(q, t, a) { const w = puls(0, 0.2, 0.75, 1, t / a.dur); (a.s > 0 ? armL : armR)(q, 0.72, 0.12, 0.62, w); kopf(q, -0.05, 0.55 * a.s * w); q[P.chY] += 0.22 * a.s * w; q[P.jaw] = 0.5 * w * (0.5 + 0.5 * sin(t * 14)); },
  socken(q, t, a) { const w = puls(0, 0.28, 0.72, 1, t / a.dur), s = a.s || 1; q[P.hy] -= 0.20 * w; q[P.hipP] += 0.72 * w; rumpf(q, 0.80 * w); kopf(q, 0.1 * w); an(q, s > 0 ? B.shinL : B.shinR, 0.06, -0.06, 0.03, true, w); an(q, s > 0 ? B.shinL : B.shinR, -0.06, -0.06, 0.03, false, w); },
  dehnen(q, t, a) { const w = puls(0, 0.22, 0.78, 1, t / a.dur), s = a.s || 1; bein(q, s, 0.03, -0.62, -0.40, 1.5, 0.1, w); (s > 0 ? armL : armR)(q, 0.10, -0.95, -0.42, w); (s > 0 ? armR : armL)(q, 0.70, -0.25, 0.10, w); rumpf(q, 0.08 * w); q[P.hx] -= 0.05 * s * w; },
  lauer(q, t, a, F) { const k = sin(t * 5.5 + F.z); q[P.hy] -= 0.055 + 0.012 * k; q[P.hipP] += 0.14; rumpf(q, 0.12); arme(q, 0.34, -0.70, 0.24, 0.8); q[P.hx] += 0.035 * sin(t * 2.7 + F.z); kopf(q, -0.2); },
  sohle(q, t, a, F) { const s = F.fuss; bein(q, s, 0.04, -0.74, 0.40, -0.12, 0.15, 1); q[P.hx] -= 0.055 * s; q[P.hipR] += 0.05 * s; rumpf(q, 0.03, 0.05 * sin(t * 0.8)); an(q, B.hips, -0.155 * s, 0.08, 0.0, s < 0, 0.95 * S(0.2, 0.6, t)); q[s < 0 ? P.eL : P.eR] += 1.3; (s > 0 ? armL : armR)(q, 0.24, -0.92, 0.12, 0.8); },
  vorlegen(q, t, a, F) { const w = puls(0, 0.25, 0.5, 1, t / a.dur); bein(q, F.fuss, 0.04, -0.86, 0.48, 0.5, 0.1, w); rumpf(q, 0.2 * w); arme(q, 0.5, -0.5, -0.4, 0.5 * w); },
  zurueck(q, t, a, F) { const u = t / a.dur, w = puls(0, 0.18, 0.45, 0.8, u); bein(q, F.fuss, 0.05, -0.80, 0.32 - 0.6 * S(0.15, 0.5, u), -0.2, 0.3, w); rumpf(q, 0.12 * w); arme(q, 0.7, -0.4, 0, 0.7 * w); q[P.hy] -= 0.05 * w; },
  roulette(q, t, a, F) { const u = t / a.dur, w = puls(0, 0.15, 0.8, 1, u), s = sin(u * PI * 2); bein(q, s > 0 ? 1 : -1, 0.12, -0.84, 0.26, -0.15, 0.3, w * abs(s)); arme(q, 0.75, -0.35, 0.05, 0.85 * w); q[P.hy] -= 0.06 * w; rumpf(q, 0.12 * w, 0.3 * w * F.seite); },
  uebersteiger(q, t, a) { const u = t / a.dur, w = puls(0, 0.15, 0.75, 1, u), s = a.s || 1, k = u * PI * 2; bein(q, -s, 0.12 - 0.42 * sin(k * 0.8), -0.82, 0.38 + 0.2 * cos(k), 0.3, 0.4, w); q[P.hx] += s * -0.10 * puls(0, 0.3, 0.45, 0.7, u); rumpf(q, 0.15 * w, s * 0.35 * puls(0, 0.3, 0.4, 0.7, u), s * 0.2 * puls(0, 0.3, 0.4, 0.7, u)); arme(q, 0.7, -0.45, 0.1 * sin(k), 0.8 * w); q[P.hy] -= 0.07 * w; },
  heber(q, t, a, F) { AKT.uebersteiger(q, t, a, F); },
  hecht(q, t, a, F) { // a.s Seite in Feldkoordinaten → F.lokal rechnet Links/Rechts um
    const fl = a.flug, s = F.links(a.s), u = t / fl, auf = S(a.dur - 0.45, a.dur, t), ab = S(0, 0.45, u), w = S(0, 0.25, u) * (1 - auf), h = a.h ?? 1, land = S(0.85, 1.5, u); lage(q, w); const hoch = max(0, h - 0.55) * 0.75; F.hub = hoch * sin(PI * min(1, u * 0.62)) * (1 - land) * (u < 1.62 ? 1 : 0); const roll = (0.55 + 0.85 * ab) * (h < 0.7 ? 1 : 0.92);
    zu(q, P.hipR, -s * (roll + 0.12 * land), w); zu(q, P.hy, (-0.16 - 0.55 * (h < 0.7 ? ab : 0)) * (1 - land) - 0.80 * land, w); zu(q, P.hipP, 0.10, w); q[P.spR] += -s * 0.18 * w * (1 - land); const oben = 0.72; (s > 0 ? armL : armR)(q, 0.30, oben, 0.34, w); (s > 0 ? armR : armL)(q, 0.02, oben + 0.05, 0.42, w); bein(q, s, 0.05, -0.93, -0.05, 0.8, 0.1, w); bein(q, -s, 0.12, -0.60, 0.28 * (1 - land), 0.5, 0.4, w); kopf(q, -0.05, 0, s * 0.35, w); },
  fangen(q, t, a) { const u = t / a.dur, w = S(0, 0.25, u), h = a.h ?? 1; if (h < 0.8) { const k = w * (1 - S(0.6, 1, u)); q[P.hy] -= 0.30 * k; q[P.hipP] += 0.45 * k; rumpf(q, 0.7 * k); arme(q, 0.0, -0.80, 0.45, k); kopf(q, -0.3 * k); } else if (h > 1.75) { const j = sin(PI * min(1, u * 1.3)); this_hub = 0.38 * j; arme(q, 0.06, 0.88, 0.28, w * (1 - S(0.55, 1, u))); rumpf(q, -0.12 * j); kopf(q, -0.35 * j); bein(q, 1, 0.05, -0.72, 0.18, 0.7, 0.2, j); } else arme(q, 0.02, -0.12, 0.62, w * (1 - S(0.6, 1, u))); },
  faust(q, t, a) { const u = t / a.dur, j = sin(PI * min(1, u * 1.2)); this_hub = 0.40 * j; armR(q, 0.0, 0.82, 0.35, puls(0, 0.25, 0.6, 1, u)); armL(q, 0.05, 0.62, 0.45, puls(0, 0.25, 0.6, 1, u)); bein(q, 1, 0.05, -0.65, 0.28, 0.6, 0.2, j); rumpf(q, 0.1 * j, 0.3 * j); },
  abwurf(q, t, a) { const k = t / a.kick, f = max(0, (t - a.kick) / (a.dur - a.kick)), aus = puls(0, 0.6, 0.75, 1, min(k, 1)), v = k < 1 ? S(0.7, 1, k) : 1 - S(0.3, 1, f); armR(q, 0.35, 0.45 * aus + 0.55 * v, -0.55 * aus + 0.55 * v, max(aus, v)); armL(q, 0.45, -0.1, 0.55 * aus - 0.2 * v, 0.8 * max(aus, v)); rumpf(q, -0.12 * aus + 0.28 * v, -0.55 * aus + 0.55 * v); bein(q, 1, 0.06, -0.92, 0.34, 0, 0.1, max(aus, v) * 0.7); },
  abschlag(q, t, a, F) { const k = t / a.kick; if (k < 0.5) arme(q, 0.05, -0.35, 0.65, S(0, 0.2, k)); else schwung(q, -1, (k - 0.5) * 2, max(0, (t - a.kick) / (a.dur - a.kick)), 1, false); },
  einwurf(q, t, a) { const k = min(1, t / a.kick), f = max(0, (t - a.kick) / (a.dur - a.kick)), aus = S(0, 0.6, k) * (1 - S(0.7, 1, k)), v = S(0.65, 1, k) * (1 - S(0.3, 1, f)), w = 1 - S(0.4, 1, f); arme(q, 0.02, 0.86 - 0.35 * aus - 0.1 * v, -0.32 * aus + 0.55 * v + 0.05, w); rumpf(q, -0.42 * aus + 0.35 * v); q[P.hipP] += -0.1 * aus + 0.12 * v; kopf(q, -0.1 * aus); },
  halten(q, t, a, F) { arme(q, 0.02, -0.42, 0.42, 1); q[P.wL + 1] -= 0.6; q[P.wR + 1] += 0.6; },
  einwurfbereit(q) { arme(q, 0.03, 0.80, 0.12, 1); },
  mauer(q, t, a, F) { arme(q, -0.06, -0.80, 0.30, 1); q[P.shL] += 0.06; q[P.shR] += 0.06; F.hub = 0; },
  bereit(q, t) { q[P.hy] -= 0.10; q[P.hipP] += 0.18; rumpf(q, 0.18); arme(q, 0.42, -0.62, 0.36, 0.9); q[P.hx] += 0.03 * sin(t * 5); kopf(q, -0.25); }, // Torwart in Erwartung
  // ---- Jubel
  jubel0(q, t, a, F) { const u = S(0, 0.25, t), w = u * (1 - S(a.dur - 0.5, a.dur, t)); lage(q, w); zu(q, P.hy, -0.50, w); zu(q, P.hipP, -0.18, w); bein(q, 1, 0.16, -0.50, -0.56, 1.45, 0.35, w); bein(q, -1, 0.16, -0.50, -0.56, 1.45, 0.35, w); arme(q, 0.72, 0.42 + 0.05 * sin(t * 6), 0.15, w); rumpf(q, -0.25, 0, 0, w); kopf(q, -0.35, 0, 0, w); q[P.jaw] = 0.9 * w; }, // Knierutscher
  jubel1(q, t) { const w = S(0, 0.2, t), k = abs(sin(t * 5.2)); F_h(k * 0.32); armR(q, 0.18, 0.75 + 0.15 * k, 0.12, w); armL(q, 0.35, -0.55, 0.25, w); rumpf(q, -0.1 * k); kopf(q, -0.2); q[P.jaw] = 0.8; bein(q, 1, 0.05, -0.78, 0.16, 0.6, 0.2, k * w); bein(q, -1, 0.05, -0.92, -0.1, 0.6, 0.2, k * w); }, // Faustsprünge
  jubel2(q, t) { const w = S(0, 0.3, t), k = sin(t * 2.6); arme(q, 0.98, 0.10 + 0.05 * k, 0.05, w); q[P.spR] += 0.28 * k * w; q[P.hipR] += -0.10 * k * w; rumpf(q, 0.12 * w); kopf(q, -0.1, 0, -0.2 * k); q[P.jaw] = 0.5; }, // Flieger
  jubel3(q, t) { const w = S(0, 0.25, t); an(q, B.head, 0.16, 0.12, 0.02, true, w); armR(q, 0.55, 0.35, 0.5, w); kopf(q, -0.05, -0.35 * w, 0.12); q[P.chY] -= 0.25 * w; q[P.hx] += 0.03 * sin(t * 3); }, // Hand ans Ohr
  jubel4(q, t) { const w = S(0, 0.2, t), k = sin(t * 9); arme(q, 0.34, -0.10 + 0.10 * k, 0.48, w); q[P.wL + 2] += 0.6 * k; q[P.hipY] += 0.28 * sin(t * 4.5); q[P.hx] += 0.06 * sin(t * 4.5); q[P.hy] -= 0.06 * abs(sin(t * 4.5)); q[P.spR] += 0.12 * sin(t * 4.5); kopf(q, 0.08 * k); q[P.jaw] = 0.5; }, // Tänzchen
  jubel5(q, t) { const u = t % 1.6, j = puls(0, 0.18, 0.4, 0.62, u); F_h(0.55 * sin(PI * min(1, u / 0.6))); const l = S(0.5, 0.65, u); arme(q, 0.45 + 0.25 * j, 0.7 * j - 0.75 * l, 0.2 * j - 0.3 * l, max(j, l)); rumpf(q, -0.15 * j - 0.1 * l); q[P.hy] -= 0.10 * puls(0.55, 0.65, 0.9, 1.2, u); q[P.jaw] = l; bein(q, 1, 0.16, -0.95, 0, 0.2, 0.2, j); bein(q, -1, 0.16, -0.95, 0, 0.2, 0.2, j); }, // Sprung und breit landen
  freu0(q, t) { const w = S(0, 0.25, t), k = abs(sin(t * 5)); F_h(k * 0.22); arme(q, 0.32, 0.78, 0.15, w); q[P.jaw] = 0.8; kopf(q, -0.2); },
  freu1(q, t) { const w = S(0, 0.2, t), k = sin(t * 11); armR(q, 0.12, -0.05 + 0.14 * k, 0.55, w); armL(q, 0.12, -0.05 + 0.14 * k, 0.55, w); rumpf(q, 0.12 + 0.05 * k); q[P.hy] -= 0.05; q[P.jaw] = 0.9; },
  freu2(q, t) { const w = S(0, 0.25, t), k = 0.5 + 0.5 * sin(t * 12); arme(q, -0.02 + 0.16 * k, 0.42, 0.52, w); q[P.jaw] = 0.4; kopf(q, -0.15); }, // Applaus über Kopf
  kopfrunter(q, t) { const w = S(0, 0.6, t); kopf(q, 0.55 * w); rumpf(q, 0.18 * w); q[P.shL] -= 0.03; q[P.shR] -= 0.03; },
  haende_huefte(q, t, a, F) { const w = S(0, 0.5, t); an(q, B.hips, 0.155, 0.08, 0.0, true, w); an(q, B.hips, -0.155, 0.08, 0.0, false, w); q[P.eL] += 1.3 * w; q[P.eR] += 1.3 * w; kopf(q, 0.12 * w, 0.4 * sin(t * 0.9)); },
  haende_kopf(q, t) { const w = S(0, 0.4, t); an(q, B.head, 0.10, 0.25, -0.02, true, w); an(q, B.head, -0.10, 0.25, -0.02, false, w); q[P.eL] += 1.2 * w; q[P.eR] += 1.2 * w; rumpf(q, -0.12 * w); kopf(q, -0.2 * w + 0.15 * sin(t)); q[P.jaw] = 0.4 * w; },
  // ---- Lobby und Schiedsrichter
  stolz(q, t, a, F) { an(q, B.chest, -0.06, -0.01, 0.17, true, 1); an(q, B.chest, 0.06, 0.04, 0.19, false, 1); q[P.wL + 1] -= 1.4; q[P.wR + 1] += 1.4; kopf(q, -0.04 + 0.03 * sin(t * 1.4)); },
  winken(q, t) { armR(q, 0.35 + 0.16 * sin(t * 7), 0.72, 0.15, 1); kopf(q, -0.1, -0.1); q[P.jaw] = 0.3; },
  pfeifen(q, t) { const w = puls(0, 0.15, 0.7, 1, t / 1.2); an(q, B.head, -0.02, 0.0, 0.14, false, w); armL(q, 0.85, 0.15, 0.35, w); rumpf(q, 0.05 * w); },
  karte(q, t, a, F) { const w = puls(0, 0.2, 0.85, 1, t / a.dur); armR(q, 0.12, 0.86, 0.22, w); kopf(q, -0.15 * w); },
  zeigen(q, t, a) { const w = puls(0, 0.2, 0.8, 1, t / a.dur); armR(q, 0.15, 0.05, 0.95, w); },
};
let this_hub = 0; const F_h = (v) => { this_hub = v; };
export const hub = () => { const h = this_hub; this_hub = 0; return h; };
AKT.trab = () => {};
// ---- Ergänzungen der Spielefamilie. Dauerhaltungen als st.haltung, einmalige als st.act = {n, t, dur} (t zählt das Spiel hoch)
export const H = { S, puls, set3, zu, armL, armR, arme, bein, an, kopf, rumpf, lage, mix };
Object.assign(AKT, {
  sprung(q, t, a) { const v = a.vy ?? 3, k = max(-1, min(1, v / 5)); arme(q, 0.62, 0.05 + 0.45 * max(0, k), 0.15, 0.85); bein(q, 1, 0.07, -0.74 + 0.1 * max(0, -k), 0.24, 0.55, 0.15, 0.9); bein(q, -1, 0.07, -0.88, -0.16 - 0.1 * k, 0.8, 0.15, 0.9); rumpf(q, 0.1 - 0.16 * k); kopf(q, -0.1 * k); lage(q, 1); }, // in der Luft; a.vy = Steigtempo
  flattern(q, t) { const k = sin(t * 19), l = cos(t * 19); lage(q, 1); armL(q, 0.85, 0.25 + 0.4 * k, 0.1 + 0.2 * l, 1); armR(q, 0.85, 0.25 - 0.4 * k, 0.1 - 0.2 * l, 1); bein(q, 1, 0.12, -0.72 + 0.12 * l, 0.28 * k, 0.6, 0.2, 1); bein(q, -1, 0.12, -0.72 - 0.12 * l, -0.28 * k, 0.6, 0.2, 1); rumpf(q, 0.15); kopf(q, -0.2); q[P.jaw] = 1; }, // fallen und zappeln
  tragen(q) { arme(q, 0.10, -0.42, 0.62, 0.95); rumpf(q, -0.08); q[P.wL + 1] -= 0.6; q[P.wR + 1] += 0.6; }, // Kiste vor dem Bauch
  hochtragen(q) { arme(q, 0.12, 0.88, 0.05, 1); q[P.jaw] = 0.1; }, // über dem Kopf
  schieben(q, t) { arme(q, 0.12, -0.12, 0.88, 0.95); q[P.hipP] += 0.30; rumpf(q, 0.22); kopf(q, -0.35); q[P.hy] -= 0.05; },
  ziehen(q, t) { arme(q, 0.08, -0.30, 0.78, 0.95); q[P.hipP] -= 0.24; rumpf(q, -0.14); kopf(q, 0.2); q[P.hy] -= 0.10; },
  haengen(q, t, a) { const k = sin(t * 2.6); lage(q, 1); arme(q, 0.14, 0.96, 0.10, 1); bein(q, 1, 0.05, -0.93, 0.05 + 0.10 * k, 0.9, 0.1, 1); bein(q, -1, 0.05, -0.90, -0.05 + 0.13 * sin(t * 2.6 + 0.5), 0.9, 0.1, 1); kopf(q, -0.35); }, // an der Kante oder am Seil
  klettern(q, t, a) { const k = sin((a.ph ?? t * 7)), l = -k; lage(q, 1); armL(q, 0.18, 0.62 + 0.28 * k, 0.34, 1); armR(q, 0.18, 0.62 + 0.28 * l, 0.34, 1); bein(q, 1, 0.14, -0.62 + 0.16 * l, 0.30, 0.5, 0.5, 1); bein(q, -1, 0.14, -0.62 + 0.16 * k, 0.30, 0.5, 0.5, 1); kopf(q, -0.4); q[P.spR] += 0.08 * k; },
  schlagL(q, t, a) { haken(q, t / a.dur, 1); }, schlagR(q, t, a) { haken(q, t / a.dur, -1); },
  kopfstoss(q, t, a) { const u = t / a.dur, z = puls(0, 0.25, 0.32, 0.45, u), v = puls(0.35, 0.48, 0.6, 1, u); rumpf(q, -0.45 * z + 0.65 * v); q[P.hipP] += -0.1 * z + 0.25 * v; kopf(q, -0.4 * z + 0.45 * v); arme(q, 0.5, -0.45, -0.45 * v, max(z, v)); },
  tritt(q, t, a) { const u = t / a.dur, z = puls(0, 0.22, 0.3, 0.45, u), v = puls(0.28, 0.42, 0.58, 1, u); bein(q, -1, 0.05, -0.62 + 0.25 * v, -0.35 * z + 0.92 * v, 0.2 * z - 0.3 * v, 0.1, max(z, v)); rumpf(q, 0.1 * z - 0.35 * v); arme(q, 0.7, -0.25, 0.1, max(z, v)); q[P.hy] -= 0.05 * v; },
  wurf(q, t, a) { const u = t / a.dur, z = puls(0, 0.3, 0.38, 0.5, u), v = puls(0.38, 0.5, 0.62, 1, u); armR(q, 0.35 * z + 0.05 * v, 0.55 * z + 0.25 * v, -0.55 * z + 0.80 * v, max(z, v)); armL(q, 0.4, -0.15, 0.6 * z - 0.2 * v, 0.8 * max(z, v)); rumpf(q, -0.15 * z + 0.3 * v, -0.55 * z + 0.5 * v); },
  getroffen(q, t, a) { const w = puls(0, 0.12, 0.35, 1, t / a.dur), s = a.s || 1; rumpf(q, -0.45 * w, 0.5 * s * w, 0.15 * s * w); kopf(q, -0.4 * w, 0.5 * s * w); arme(q, 0.7, -0.1, 0.2, w); q[P.hy] -= 0.08 * w; q[P.jaw] = 0.8 * w; },
  haemmern(q, t) { const k = abs(sin(t * 9)); armR(q, 0.12, 0.35 - 0.75 * k, 0.55 + 0.15 * k, 1); armL(q, 0.16, -0.45, 0.62, 0.95); rumpf(q, 0.22 + 0.08 * k); kopf(q, 0.2); q[P.hy] -= 0.06; },
  kurbeln(q, t) { const k = t * 8; arme(q, 0.10, -0.35 + 0.16 * sin(k), 0.62 + 0.16 * cos(k), 1); rumpf(q, 0.18 + 0.06 * sin(k)); },
  ducken(q, t) { q[P.hy] -= 0.34; q[P.hipP] += 0.35; rumpf(q, 0.45); arme(q, 0.25, -0.2, 0.45, 0.8); kopf(q, -0.5); },
  liegen(q, t) { lage(q, 1); q[P.hy] = -0.86; q[P.hipP] = -1.5; arme(q, 0.75, 0.0, -0.05, 1); bein(q, 1, 0.14, -0.96, 0, 0.2, 0.2, 1); bein(q, -1, 0.14, -0.96, 0, 0.2, 0.2, 1); },
  sitzen(q, t) { lage(q, 1); q[P.hy] = -0.52; bein(q, 1, 0.07, -0.42, 0.62, 0, 0.1, 1); bein(q, -1, 0.07, -0.42, 0.62, 0, 0.1, 1); arme(q, 0.14, -0.72, 0.42, 1); },
  zeigenRunter(q, t) { armR(q, 0.12, -0.45, 0.75, 1); kopf(q, 0.35); },
});
function haken(q, u, s) { const z = puls(0, 0.22, 0.28, 0.42, u), v = puls(0.26, 0.40, 0.56, 1, u), g = s > 0 ? armL : armR, d = s > 0 ? armR : armL; g(q, 0.42 * z + 0.02 * v, -0.25 * z + 0.08 * v, -0.48 * z + 0.98 * v, max(z, v)); d(q, 0.2, -0.18, 0.42, 0.9 * max(z, v)); rumpf(q, 0.12 * v, s * (0.55 * z - 0.7 * v)); q[P.hipY] += s * (0.2 * z - 0.3 * v); q[P.hy] -= 0.05 * v; kopf(q, 0, s * (-0.4 * z + 0.6 * v)); }
