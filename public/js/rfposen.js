// Haltungen rund ums Spiel: abklopfen, jubeln, trösten. Links = freie Hand, rechts = Schläger; Linkshänder werden gespiegelt
import { AKT, H, P, B, lerp } from '../kern/js/kern.js'; import { spiegel } from './figuren.js';
const { sin, cos, max, abs, PI } = Math, S = H.S, { armL, armR, rumpf, kopf } = H;
const pose = (n, f) => { AKT[n] = (q, t, a, F) => { if (F.li) spiegel(q); f(q, t, a, F); if (F.li) spiegel(q); }; };
/** Nach dem Sturz: an sich hinunterschauen, Brust und Oberschenkel abklopfen */
pose('mbAbklopfen', (q, t, a) => { const D = a.dur || 2.7, w = S(0, 0.3, t) * (1 - S(D - 0.35, D, t)), u = S(1.0, 1.35, t), v = S(1.75, 2.0, t), k = max(0, sin(t * 15)); armL(q, 0.02 + 0.10 * u - 0.05 * v, -0.30 - 0.42 * u + 0.12 * v, 0.40 - 0.10 * u - 0.10 * k, w); q[P.eL] += 0.5 * w * (1 - u); armR(q, 0.14, -0.62 - 0.12 * u, 0.26 + 0.05 * k * u, w); kopf(q, (0.34 + 0.12 * u) * w, 0.18 * sin(t * 2.2) * w); rumpf(q, (0.10 + 0.26 * u) * w, 0.16 * sin(t * 2.2) * w); q[P.hy] -= 0.03 * u * w; });
/** Siegessprung mit Faust; a.v = Variante */
pose('jbSprung', (q, t, a, F) => { const D = a.dur || 1.5, w = S(0, 0.14, t) * (1 - S(D - 0.25, D, t)), T = 0.62, p = (t % T) / T, n = Math.floor(t / T), h = n < 2 ? 4 * p * (1 - p) : 0; F.hub = 0.30 * h * w; q[P.hy] -= 0.11 * (1 - h) * w * (n < 2 ? 1 : 0.3); q[P.hipP] += 0.10 * (1 - h) * w; if (a.v) armR(q, 0.16, 0.86 - 0.2 * (1 - h), 0.12, w); else armR(q, 0.34, -0.30, 0.20, w); armL(q, 0.18, 0.80 + 0.12 * h - 0.25 * (1 - h), 0.16, w); rumpf(q, -0.10 * h * w); kopf(q, -0.20 * w); q[P.jaw] = 0.75 * w; });
/** Arme hoch, auf und ab hüpfen */
pose('jbHoch', (q, t, a, F) => { const D = a.dur || 2, w = S(0, 0.2, t) * (1 - S(D - 0.3, D, t)), k = abs(sin(t * 5.6)); F.hub = 0.13 * k * w; q[P.hy] -= 0.05 * (1 - k) * w; armL(q, 0.34 + 0.06 * sin(t * 5.6), 0.78 + 0.06 * k, 0.10, w); armR(q, 0.34, 0.76 + 0.06 * k, 0.10, w); kopf(q, -0.18 * w, 0.10 * sin(t * 2.8)); q[P.jaw] = 0.6 * w; });
/** Kleine Faust, links */
pose('jbFaust', (q, t, a) => { const D = a.dur || 1.3, w = S(0, 0.2, t) * (1 - S(D - 0.3, D, t)), k = max(0, sin(t * 11)) * S(0.15, 0.3, t) * (1 - S(0.95, 1.1, t)); armL(q, 0.16, -0.26 + 0.14 * k, 0.36, w); q[P.eL] += 0.45 * w; rumpf(q, 0.06 * w + 0.07 * k, 0.10 * w); kopf(q, 0.02 - 0.08 * k); q[P.hy] -= 0.02 * k; q[P.jaw] = 0.35 * k; });
/** Beide Fäuste vor der Brust */
pose('jbBeide', (q, t, a) => { const D = a.dur || 1.4, w = S(0, 0.2, t) * (1 - S(D - 0.3, D, t)), k = max(0, sin(t * 10)) * (1 - S(1.0, 1.2, t)); armL(q, 0.20, -0.22 + 0.12 * k, 0.38, w); armR(q, 0.20, -0.24 + 0.12 * k, 0.36, w); q[P.eL] += 0.4 * w; q[P.eR] += 0.4 * w; rumpf(q, 0.12 * k * w); kopf(q, -0.10 * k); q[P.hy] -= 0.04 * k * w; q[P.jaw] = 0.7 * k; });
/** Arm um den Mitspieler: die freie Hand liegt auf seiner Schulter (Ziel kommt von außen), leicht angelehnt */
pose('jbArm', (q, t, a) => { const D = a.dur || 3, w = S(0, 0.4, t) * (1 - S(D - 0.4, D, t)), s = a.s || 1; q[P.spR] += 0.07 * s * w; q[P.heR] += 0.10 * s * w; q[P.hx] += 0.02 * s * w; armR(q, 0.26, -0.80, 0.12, w * 0.7); kopf(q, -0.03, 0.12 * sin(t * 1.4) * w); });
/** Gekränkt: Kopf gesenkt, Schultern fallen */
pose('jbTraurig', (q, t, a) => { const D = a.dur || 3, w = S(0, 0.5, t) * (1 - S(D - 0.5, D, t)); rumpf(q, 0.17 * w); kopf(q, (0.30 + 0.03 * sin(t * 1.3)) * w, 0.07 * sin(t * 0.8) * w); q[P.shL] -= 0.05 * w; q[P.shR] -= 0.05 * w; q[P.hx] += 0.02 * sin(t * 0.7); });
/** Aufmuntern: Hand auf der Schulter (Ziel von außen), nicken */
pose('jbTrost', (q, t, a) => { const D = a.dur || 2.5, w = S(0, 0.35, t) * (1 - S(D - 0.4, D, t)); kopf(q, (0.10 + 0.07 * max(0, sin(t * 6))) * w); rumpf(q, 0.06 * w); q[P.jaw] = 0.28 * w * max(0, sin(t * 9) * sin(t * 2.1)); });
/** Außer Atem: leicht in die Knie, Hände auf den Oberschenkeln, der Rücken hebt und senkt sich */
pose('mbAtmen', (q, t, a) => { const w = S(0, 0.55, t), f = a.f || 5.2, b = sin(t * f), c = max(0, sin(t * f - 0.5)); H.an(q, B.shinL, 0.015, 0.075, 0.075, true, w); H.an(q, B.shinR, -0.015, 0.075, 0.075, false, w); q[P.hy] -= (0.115 + 0.006 * b) * w; q[P.hipP] += 0.42 * w; q[P.hz] -= 0.05 * w; rumpf(q, (0.52 + 0.075 * b) * w); q[P.chP] -= 0.07 * b * w; kopf(q, (-0.10 - 0.09 * b) * w, 0.05 * sin(t * 0.7) * w); q[P.shL] += 0.035 * b * w; q[P.shR] += 0.035 * b * w; q[P.jaw] = (0.30 + 0.32 * c) * w; });
/** Taste am Automaten drücken */
pose('mbAutomat', (q, t, a) => { const D = a.dur || 1.5, w = S(0, 0.3, t) * (1 - S(0.75, 1.0, t)), d = S(0.38, 0.48, t) * (1 - S(0.52, 0.62, t)), u = S(0.95, 1.2, t) * (1 - S(D - 0.12, D, t)); armL(q, 0.10, 0.02, 0.62 + 0.14 * d, w); q[P.eL] += 0.25 * w; kopf(q, 0.10 * w + 0.35 * u); q[P.hy] -= 0.20 * u; q[P.hipP] += 0.36 * u; rumpf(q, 0.42 * u); if (u > 0.01) armL(q, 0.16, -0.62, 0.62, u); });
/** Schläger schleudern: weit ausholen, über die Schulter, a.los = Loslassen, danach zieht der Arm durch */
/** High Five im Sprung, a.jump = Höhe */ pose('jbHigh', (q, t, a, F) => { const D = a.dur || 1.1, w = S(0, 0.2, t) * (1 - S(D - 0.35, D, t)), h = t > 0.18 && t < 0.72 ? sin(PI * (t - 0.18) / 0.54) : 0; F.hub = (a.jump ?? 0.16) * h * w; q[P.hy] -= 0.09 * w * (1 - h) * S(0.05, 0.16, t); armR(q, 0.24, -0.55, 0.20, w * 0.7); kopf(q, -0.14 * w); q[P.jaw] = 0.65 * w; });
/** Ruhig abklatschen: Hand vorn auf Hüfthöhe, Kopfnicken */ pose('jbAb', (q, t, a) => { const D = a.dur || 1.0, w = S(0, 0.25, t) * (1 - S(D - 0.35, D, t)); armR(q, 0.20, -0.86, 0.08, w * 0.6); rumpf(q, 0.04 * w, (-0.16 + 0.34 * S(0.15, 0.55, t)) * w); kopf(q, (0.08 + 0.08 * max(0, sin(t * 7))) * w); });
void cos;
