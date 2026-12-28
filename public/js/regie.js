// Leben neben dem Spiel: reinkommen, rausgehen, hinsetzen, trinken, telefonieren, Handtuch, reden, zuschauen, abklatschen. Gilt für den eigenen Court und alle Nachbarn.
// Reine Darstellung in Courtkoordinaten: Regeln und Ball stehen in match.js
import { clamp, lerp, ss } from '../kern/js/kern.js';
const { sin, cos, PI, abs, hypot, max, min, random, atan2, exp } = Math; const z = (a, b) => a + random() * (b - a), aus = (l) => l[(random() * l.length) | 0]; const wk = (a, b) => { let d = (b - a) % (2 * PI); return d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d; };
export const TZ = 0.95; const HAND = ['trink', 'ohr', 'tipp', 'tuch', 'red', 'foto', 'selfie']; /** Aufwärmübungen */ export const WARM = [['mbHocke', 2.6, 6], ['mbBeuge', 4, 7.5], ['mbHuepf', 1.8, 3.2], ['huepf', 1.4, 2.4], ['dehnen', 2.6, 4.2], ['schuettel', 1.2, 2.0], ['mbDrehen', 1.6, 2.8], ['mbSaiten', 1.8, 2.6]];
/** Anordnungen neben den Courts */ export const VARIANTEN = 9, varianteVon = (k, r) => (((k * 7 + r * 13) % VARIANTEN) + VARIANTEN) % VARIANTEN;
/** Sessel eines Courts: s = Seite (-1 links, 1 rechts), je Team zwei. Sie schauen zum eigenen Court, stehen aber nie genau: 5 bis 50 cm verschoben, bis 30 Grad verdreht, ohne sich zu berühren. v = Variante */
const SES = new Map(); export function stuhl(hx, s, team, i, v = 0) { const key = hx + '/' + v; let P = SES.get(key); if (!P) { let h = hx * 131 + v * 7877 + 91; const r = () => { h = (h * 16807 + 12345) % 2147483647; return h / 2147483647; }; for (let k = 0; k < 5; k++) r(); P = []; for (const t of [0, 1]) for (let j = 0; j < 2; j++) { let p; for (let n = 0; n < 60; n++) { const w = r() * 2 * PI, d = 0.05 + r() * 0.45; p = { x: clamp(hx + 1.42 + sin(w) * d, hx + 1.02, hx + 1.95), z: (t ? -1 : 1) * (4.25 + 1.20 * j + cos(w) * d), dr: (r() * 2 - 1) * PI / 6 }; if (P.every((q) => hypot(q.x - p.x, q.z - p.z) > 0.78)) break; } P.push(p); } SES.set(key, P); } const p = P[team * 2 + i]; return { x: s * p.x, z: p.z, rot: -s * PI / 2 + p.dr }; }

/** Der Käfig, zu dem ein Punkt gehört, in eigenen Courtkoordinaten: Die Courts stehen im Raster 14 × 26 m, schmal (3) und breit (5) wechseln sich ab */
const RX = 14, RZ = 26, kaefig = (hx, x, zz) => { const k = Math.round(x / RX), r = Math.round(zz / RZ); return { x: k * RX, z: r * RZ, H: k & 1 ? 8 - hx : hx, fremd: k !== 0 || r !== 0 }; }, drinIn = (c, x, zz) => abs(x - c.x) < c.H && abs(zz - c.z) < 10;

/** eine Person außerhalb des laufenden Spiels */
export class Person {
  constructor(x, zz, rot, platz) {
    Object.assign(this, { an: true, x, z: zz, rot, vx: 0, vz: 0, v: 0, weg: [], tempo: 1.4, platz, sitzt: false, dreh: null, blick: null, tat: null, tatT: 0, ruhe: z(0, 1.5), mit: null, fertig: true, ziel: null, zB: null, schl: null, seit: 0 });
    this.act = { n: 'plTat', t: random() * 20, dur: 1e9, dauer: true, sitz: 0, geh: 0, vor: 0, trink: 0, hoch: 0, ohr: 0, tipp: 0, tuch: 0, red: 0, laut: 0, gruss: 0 }; this.w = { trink: 0, ohr: 0, tipp: 0, tuch: 0, red: 0 };
  }
  geh(weg, tempo = 1.4) { this.weg = weg.map((p) => [...p]); this.tempo = tempo; this.sitzt = false; this.fertig = false; this.dreh = null; }
  /** Handlung mit der freien Hand: trink, ohr, tipp, tuch, red */
  tu(was, dauer) { this.tat = was; this.tatT = dauer; this.tatD = dauer; }
  lass() { this.tat = null; }
  /** kurze Geste mit dem ganzen Körper, z. B. lachen, dehnen, erschrecken */ geste(n, dur, o = {}, in_ = 0) { this.reactZ = { n, t: 0, dur, ...o }; this.reactIn = in_; }
  gesteSchritt(dt) { if (this.reactZ && (this.reactIn -= dt) <= 0) { this.react = this.reactZ; this.reactZ = null; if (/Schreck|jb/.test(this.react.n)) this.lass(); } if (this.react && (this.react.t += dt) > this.react.dur) this.react = null; }
  schritt(dt) {
    const a = this.act; this.seit += dt; this.gesteSchritt(dt); let zx = 0, zz = 0; const auf = a.sitz > 0.35, W = this.weg, renn = clamp((this.tempo - 1.6) / 2.4);
    if (W.length && !auf) {
      const p = W[0], dx = p[0] - this.x, dy = p[1] - this.z, d = hypot(dx, dy) || 1e-4, letzt = W.length === 1, nahe = letzt ? 0.07 : p[2] === 2 ? 0.50 : p[2] ? 0.34 : 0.75 + 0.35 * renn;
      const n = W[1], vorbei = n && d < (p[2] === 2 ? 1.3 : p[2] ? 0.45 : 1.6) && (dx * (n[0] - p[0]) + dy * (n[1] - p[1])) < 0; if (p !== this.wpA) { this.wpA = p; this.wpT = 0; } this.wpT += dt; /* zu lange am selben Punkt: nicht mehr höflich ausweichen */ const stur = this.wpT > 1.2 + d / max(0.5, this.tempo) + (letzt ? 1 : 0); if (d < nahe || vorbei) { W.shift(); if (!W.length) this.fertig = true; }
      else { let rest = d; for (let i = 1; i < W.length; i++) rest += hypot(W[i][0] - W[i - 1][0], W[i][1] - W[i - 1][1]); let ux = dx / d, uz = dy / d; if (n) { /* schon in die nächste Richtung einschwenken: Bogen statt Ecke */ const l = hypot(n[0] - p[0], n[1] - p[1]) || 1, w = ss(1.9 + renn, nahe, d) * (p[2] ? 0.25 : 0.60); ux += ((n[0] - p[0]) / l - ux) * w; uz += ((n[1] - p[1]) / l - uz) * w; const q = hypot(ux, uz) || 1; ux /= q; uz /= q; }
        const eng = p[2] ? lerp(p[2] === 2 ? 3.5 : 3.1, 9, ss(0.5, 2.4, d)) : 9; /* um den Netzpfosten herum etwas langsamer */ const v = min(this.tempo, eng, max(0.35, rest * 1.9)); zx = ux * v; zz = uz * v; if (this.meide && rest > 0.35 && !stur) { [zx, zz] = this.meide(this, zx, zz, v); } }
    }
    // Trägheit: Niemand ändert Tempo oder Richtung auf der Stelle
    { const ex = zx - this.vx, ez = zz - this.vz, m = hypot(ex, ez), g = 1 - exp(-(4.6 + 2 * renn) * dt), gr = (W.length ? 3.4 + 3.6 * renn : 5.5) * dt, f = m > 1e-5 ? min(g, gr / m) : 0; this.vx += ex * f; this.vz += ez * f; } if (!W.length && hypot(this.vx, this.vz) < 0.05) this.vx = this.vz = 0; this.x += this.vx * dt; this.z += this.vz * dt; this.v = hypot(this.vx, this.vz);
    const zr = this.rueck ? this.rot : this.v > 0.25 ? atan2(this.vx, this.vz) : this.dreh; if (zr != null) { const d = wk(this.rot, zr); const g = this.v > 0.25 ? 3.2 + 1.6 * this.v : 3.4; this.dv = (this.dv || 0) + (clamp(d * (this.v > 0.25 ? 6.5 : 4.2), -g, g) - (this.dv || 0)) * (1 - exp(-12 * dt)); this.rot += this.dv * dt; } else this.dv = 0;
    // hinsetzen und aufstehen: erst umdrehen, dann runter
    /* bekommt er im Sitzen einen anderen Stuhl, steht er erst vom alten auf */ if (a.sitz <= 0 || !this.sp || hypot(this.sp.x - this.platz.x, this.sp.z - this.platz.z) < 0.1) this.sp = this.platz; const s = this.sitzt && this.sp === this.platz && !this.weg.length && abs(wk(this.rot, this.platz.rot)) < 0.35 ? 1 : 0; a.sitz = clamp(a.sitz + clamp(s - a.sitz, -dt / 0.75, dt / 0.95)); const e = ss(0, 1, a.sitz); this.ax = this.sitzt || a.sitz > 0 ? (this.sp.x - this.x) * e : 0; this.az = this.sitzt || a.sitz > 0 ? (this.sp.z - this.z) * e : 0;
    if (this.sitzt) this.dreh = this.platz.rot; a.geh += (clamp(this.v / 0.7) - a.geh) * (1 - exp(-6 * dt));
    // freie Hand
    if (this.tat && (this.tatT -= dt) < 0) this.tat = null; for (const n of HAND) { const w = this.w[n] = clamp((this.w[n] || 0) + (this.tat === n ? dt / 0.55 : -dt / 0.5)); a[n] = ss(0, 1, w); } const u = this.tatD - this.tatT; const schluck = this.tat === 'trink' ? ss(0.6, 1.1, u % 4.2) * (1 - ss(2.5, 3.1, u % 4.2)) * ss(0, 0.5, this.tatT) : 0; a.hoch += (schluck - a.hoch) * (1 - exp(-8 * dt));
    a.vor += ((this.vor || 0) - a.vor) * (1 - exp(-2.5 * dt)); a.gruss += ((this.gruesst ? 1 : 0) - a.gruss) * (1 - exp(-8 * dt));
  }
  get px() { return this.x + (this.ax || 0); } get pz() { return this.z + (this.az || 0); }
  get istDa() { return !this.weg.length && this.v < 0.3; }
}
/** Alle Leute eines Courts. o: {hx, s (Seite der Stühle), P (Personen), team(i), fremd: Mitte des Nachbarcourts als x} */
export class Truppe {
  constructor(hx, s, v = 0) { this.hx = hx; this.s = s; this.v = v; this.P = []; this.art = null; this.gr = null; }
  /** Vorausschauend ausweichen wie im echten Leben: Wer sich gleich zu nahe käme, geht früh einen kleinen Bogen, beide zur selben Seite. Stühle und Rucksäcke umgeht man genauso */
  meide(p, zx, zz, v) {
    const l = hypot(zx, zz) || 1e-4, ux = zx / l, uz = zz / l; let q = 0, br = 0; const vx = hypot(p.vx, p.vz) > 0.2 ? p.vx : zx, vz = hypot(p.vx, p.vz) > 0.2 ? p.vz : zz;
    const um = (ox, oz, ovx, ovz, r, fest) => { const dx = ox - p.px, dz = oz - p.pz, d = hypot(dx, dz); if (d > 4.2 || d < 1e-3) return; const rx = vx - ovx, rz = vz - ovz, rr = rx * rx + rz * rz; if (rr < 0.03) { if (d < r + 0.15) q -= Math.sign(dx * uz - dz * ux || 1) * 0.5; return; } const t = clamp((dx * rx + dz * rz) / rr, 0, 2.6); if (t <= 0) return; const mx = dx - rx * t, mz = dz - rz * t, m = hypot(mx, mz); if (m > r) return; /* seitlich: positiv = Hindernis liegt rechts vom Weg */ const seit = mx * uz - mz * ux, w = (1 - m / r) * (1 - t / 2.6) ** 0.8 * (fest ? 1.5 : 1.15); q -= (abs(seit) < 0.09 ? 1 : Math.sign(seit)) * w; if (!fest && t < 0.9 && dx * ux + dz * uz > 0 && m < r * 0.6) br = max(br, (1 - t / 0.9) * 0.55); };
    for (const o of this.leute?.() || this.P) { if (o === p) continue; const sitz = o.act?.sitz > 0.4; um(o.px, o.pz, o.vx || 0, o.vz || 0, sitz ? 0.72 : 0.86, false); }
    if (abs(p.x) > this.hx) { for (const t of [0, 1]) for (let i = 0; i < 2; i++) { const c = stuhl(this.hx, this.s, t, i, this.v); if (!(p.platz && abs(p.platz.z - c.z) < 0.2 && abs(p.platz.x - c.x) < 0.2 && p.sitzt)) um(c.x, c.z, 0, 0, 0.62, true); } }
    { const w = p.weg[0]; if (w?.[2]) { const e = ss(0.5, 2.2, hypot(w[0] - p.x, w[1] - p.z)); q *= 0.25 + 0.75 * e; br *= 0.4 + 0.6 * e; } } /* in der Tür geht es der Reihe nach, nicht zur Seite */
    q = clamp(q, -1.15, 1.15); const c = cos(q), si = sin(q), k = (1 - br) * (1 - 0.18 * abs(q)); return [(zx * c + zz * si) * k, (zz * c - zx * si) * k];
  }
  /** Körper bleiben Körper: Wer sich trotzdem berührt, schiebt sich sanft aneinander vorbei; Scheiben und Gitter sind fest */
  koerper(dt) {
    const L = this.leute?.() || this.P; for (const p of this.P) { if (!p.an || p.act.sitz > 0.2 || p.gruesst) continue; for (const o of L) { if (o === p) continue; const dx = p.x - o.px, dz = p.z - o.pz, d = hypot(dx, dz) || 0.01, r = o.act?.sitz > 0.4 ? 0.46 : 0.50; if (d < r) { const k = (r - d) * min(1, 9 * dt) * (o.an === false || o.act?.sitz > 0.2 ? 1 : 0.55); p.x += dx / d * k - dz / d * k * 0.35; p.z += dz / d * k + dx / d * k * 0.35; } }
      { const S = p.z < 0 ? -1 : 1; if (p.netzS && S !== p.netzS && abs(p.x) < this.hx + 0.06 && abs(p.z) < 1) { /* das Netz ist fest: zurück und außen herum */ p.z = p.netzS * 0.2; p.vz = 0; const l = p.weg.at(-1); if (l && l[1] * p.netzS < 0) { const alt = this.s; this.s = p.x < 0 ? -1 : 1; p.weg = this.weg(p, l[0], l[1]); this.s = alt; } } else p.netzS = S; }
      /* Scheiben und Gitter sind fest, auch die der Nachbarn: hinein und hinaus geht es nur durch die Öffnung neben dem Netz */ const f = kaefig(this.hx, p.x, p.z), H = f.H, lx = p.x - f.x, lz = p.z - f.z; if (abs(abs(lz) - TZ) >= 0.74) { const ax = abs(lx), az = abs(lz), R = 0.26, v = p.wandS; let nx = ax, nz = az; const drin = v && v.k === f.x + '/' + f.z && hypot(v.x - p.x, v.z - p.z) < 0.6 ? v.d : ax < H && az < 10; if (drin) { if (az < 10 + R && ax > H - R) nx = H - R; if (nx < H && az > 10 - R) nz = 10 - R; } else if (ax < H + R && az < 10 + R) { if (H + R - ax < 10 + R - az) nx = H + R; else nz = 10 + R; } if (nx !== ax) { p.x = f.x + Math.sign(lx) * nx; p.vx *= 0.3; } if (nz !== az) { p.z = f.z + Math.sign(lz) * nz; p.vz *= 0.3; } p.wandS = { k: f.x + '/' + f.z, d: drin, x: p.x, z: p.z }; } else p.wandS = null; }
  }
  /** Weg von a nach b, wenn nötig durch die Tür neben dem Netz und um die Stühle herum */
  weg(p, x, zz) {
    /* steht er noch in einem anderen Käfig (Wechsel zwischen Einzel und Doppel), dann erst dort durch die Tür hinaus */ const f = kaefig(this.hx, p.x, p.z); if (f.fremd && drinIn(f, p.x, p.z)) { const q = Math.sign(x - f.x) || 1, T = f.z + (p.z < f.z ? -1 : 1) * TZ; return [[f.x + q * (f.H - 0.75), T, 1], [f.x + q * (f.H + 0.95), T, 1], ...this.weg({ x: f.x + q * (f.H + 0.95), z: T }, x, zz)]; }
    const H = this.hx, innen = (x_, z_) => abs(x_) < H && abs(z_) < 10, i0 = innen(p.x, p.z), i1 = innen(x, zz), W = [], neben = !i0 && abs(p.x) > H; const s = i1 && neben ? Math.sign(p.x) : this.s, S = (i0 || !i1 ? p.z : zz) < 0 ? -1 : 1; /* von draußen immer durch die Tür auf der eigenen Seite */
    if (i0 && !i1) W.push([s * (H - 0.75), S * TZ, 1], [s * (H + 0.75), S * TZ, 1]); else if (!i0 && i1) { if (neben && abs(p.x) < H + 1.7 && abs(p.z) > 3) W.push([s * (H + 2.1), p.z]); if (!neben) W.push([-s * (H + 1.2), 11.4 * (p.z < 0 ? -1 : 1)], [s * (H + 1.2), 11.4 * (p.z < 0 ? -1 : 1)]); W.push([s * (H + 0.95), S * TZ, 1], [s * (H - 0.75), S * TZ, 1]); } else if (i0 && i1 && p.z * zz < 0) { W.push([s * (H - 0.75), S * TZ, 1], [s * (H + 0.85), S * TZ, 1], [s * (H + 0.85), -S * TZ, 1], [s * (H - 0.75), -S * TZ, 1]); } else if (neben && !i1 && abs(x) > H && p.x * x < 0) { const q = Math.sign(p.x); /* zur anderen Außenseite quer über die Hälfte */ if (abs(p.x) < H + 1.7 && abs(p.z) > 3) W.push([q * (H + 2.1), p.z]); W.push([q * (H + 0.95), S * TZ, 1], [q * (H - 0.75), S * TZ, 1], [-q * (H - 0.75), S * TZ, 1], [-q * (H + 0.85), S * TZ, 1]); }
    if (!i1 && abs(x) < H + 1.8 && abs(zz) > 3) W.push([s * (H + 2.0), zz]); W.push([x, zz]); return W;
  }
  /** auf der anderen Seite hinaus und den Gang entlang davon */
  fort(p, i) { const H = this.hx, s = -this.s, S = p.z < 0 ? -1 : 1, W = []; if (abs(p.x) < H && abs(p.z) < 10) W.push([s * (H - 0.75), S * TZ, 1], [s * (H + 0.75), S * TZ, 1]); else if (p.x * s < 0) W.push([-s * (H + 2.4), 12.2], [s * (H + 1.4), 12.8]); W.push([s * (H + 2.6 + (i % 2) * 0.9), 5 + i], [s * (H + 3.0 + (i % 2) * 0.9), 13], [s * (H + 3.4 + (i % 2) * 0.9), 22 + i]); p.geh(W, z(2.5, 3.1)); }
  zumStuhl(p, tempo = z(1.15, 1.6)) { const c = p.platz, x = c.x + sin(c.rot) * 0.52; p.geh(this.weg(p, x, c.z + cos(c.rot) * 0.52), tempo); p.sitzt = true; }
  frei(q) { return q && !q.mit && q.istDa; }
  /** Alle raus zu den Rucksäcken, dort macht jeder etwas anderes */
  raus(versatz = 0.5, ort = null) { this.art = 'pause'; this.gr = null; this.kreis = ort && this.P.length > 1 ? this.neuerKreis(ort) : null; this.P.forEach((p, i) => { p.an = true; p.mit = null; p.gruesst = false; p.zB = p.schl = null; p.lass(); p.wart = i * versatz * random(); p.ruhe = 0; p.nr = 0; p.dreh = null; }); }
  /** Locker im Kreis: jeder hat seinen Platz, keiner steht wie abgezirkelt. ort: {x, z, holen(i) → erst zur Flasche?} */
  neuerKreis(ort) { const n = this.P.length, r = n > 2 ? 0.98 : 0.66, w0 = ort.w ?? PI / 4; return { ...ort, dran: 1.2, rede: null, L: this.P.map((p, i) => { const w = w0 + i * 2 * PI / n + (random() - 0.5) * 0.30, q = r * z(0.92, 1.10); return { w, x: ort.x + sin(w) * q, z: ort.z + cos(w) * q, holt: ort.holen ? ort.holen(i) : random() < 0.75, da: false, los: false, trank: z(0.5, 4) }; }) }; }
  kreisSchritt(p, i, dt) {
    const K = this.kreis, k = K.L[i]; if (!k.los) { k.los = true; p.sitzt = false; if (k.holt) { const c = p.platz, x = c.x + sin(c.rot) * 0.42; p.geh(this.weg(p, x, c.z + 0.35), z(2.7, 3.2)); } else { const W = this.weg(p, k.x, k.z); p.geh(W, W.length > 1 ? z(2.9, 3.3) : z(1.8, 2.2)); } return; }
    if (!p.istDa) return; if (k.holt) { if (k.nimmt == null) { k.nimmt = z(0.35, 0.7); p.vor = 0.8; } if ((k.nimmt -= dt) < 0) { k.holt = false; k.flasche = true; p.vor = 0; if (random() < 0.6) p.tu('trink', 1.4); p.geh(this.weg(p, k.x, k.z), z(2.3, 2.7)); } return; }
    // angekommen: zur Mitte schauen, mit dem Kopf zum Redner
    if (!k.da) { k.da = true; p.ruhe = z(0.2, 1); if (k.flasche) K.flaschen = true; } const R = K.rede != null && K.rede !== i ? this.P[K.rede] : null, zm = atan2(K.x - p.x, K.z - p.z), zr = R ? atan2(R.px - p.x, R.pz - p.z) : zm; p.dreh = zm + clamp(wk(zm, zr), -0.45, 0.45); if (R) p.blick = R; else if (K.rede === i) { if ((k.schau = (k.schau || 0) - dt) < 0) { k.schau = z(0.9, 2.2); const L = this.P.filter((q) => q !== p); p.blick = aus(L); } } else p.blick = this.P[(i + 1) % this.P.length];
    p.vor = K.rede === i ? 0.25 : 0; if (K.rede === i) return; k.trank -= dt; if (!p.tat && k.trank < 0) { const w = random(); if ((k.flasche || K.flaschen) && w < 0.72) { p.tu('trink', aus([4.2, 4.2, 8.4])); k.trank = p.tatD + z(2.5, 8); } else if (w < 0.86) { p.tu('tuch', z(2.6, 4)); k.trank = p.tatD + z(3, 9); } else { p.tu('red', z(1.0, 1.8)); p.laut = 0.6; k.trank = z(3, 7); } }
  }
  /** Einer redet, die anderen hören zu, nicken, antworten */
  redeSchritt(dt) { const K = this.kreis, da = this.P.map((p, i) => i).filter((i) => K.L[i].da && this.P[i].istDa); if (da.length < 2) { K.rede = null; return; } if ((K.dran -= dt) > 0) return; const L = da.filter((i) => i !== K.rede && this.P[i].tat !== 'trink'); if (!L.length || random() < 0.16) { K.rede = null; K.dran = z(0.5, 1.4); return; } const i = aus(L), d = z(2.0, 5.2); K.rede = i; K.dran = d * z(0.85, 1.05); const p = this.P[i]; p.tu('red', d); p.laut = 1; if (random() < 0.35 && L.length > 1) { const q = this.P[aus(L.filter((j) => j !== i))]; if (!q.tat) { q.tu('red', d * 0.4); q.laut = 0.3; } } }
  /** Zurück auf den Platz: ziel(i) → [x, z, rot] */
  rein(ziel, tempo = 3.2) { this.art = 'rein'; this.ziel = ziel; this.gr = null; this.P.forEach((p, i) => { p.an = true; p.mit = null; p.gruesst = false; p.zB = p.schl = null; p.lass(); p.vor = 0; p.wart = i * 0.12; const [x, zz] = ziel(i); p.geh(this.weg(p, x, zz), tempo * z(0.94, 1.08)); p.reinT = 0; }); }
  /** Seitenwechsel: jeder läuft durch die Tür neben dem Netz auf die andere Hälfte, die Teams auf verschiedenen Seiten. ziel(i) → [x, z, rot], aussen(i) = Seite */
  wechsle(ziel, aussen, dauer = 5) {
    this.art = 'rein'; this.ziel = ziel; this.gr = null; const H = this.hx, alt = this.s, vor = [];
    this.P.forEach((p, i) => { p.an = true; p.mit = null; p.gruesst = false; p.zB = p.schl = null; p.lass(); p.vor = 0; p.sitzt = false; const [x, zz] = ziel(i), s = this.s = abs(p.x) > H ? Math.sign(p.x) : aussen(i), S = p.z < 0 ? -1 : 1, W = abs(p.x) < H && abs(p.z) < 10 && p.z * zz < 0 ? /* runder Bogen um den Netzpfosten */ [...[[-0.75, 1.20], [0.15, 0.98], [0.75, 0.62], [0.95, 0], [0.75, -0.62], [0.15, -0.98], [-0.75, -1.20]].map(([a, b]) => [s * (H + a), S * b, 2]), [x, zz]] : this.weg(p, x, zz); let l = 0, q = [p.x, p.z]; for (const w of W) { l += hypot(w[0] - q[0], w[1] - q[1]); q = w; } p.geh(W, clamp(l / dauer, 2.6, 5.0)); p.reinT = 0; vor.push([i, s, hypot(p.x - s * H, abs(p.z) - TZ)]); });
    this.s = alt; /* wer näher an der Tür steht, geht zuerst */ for (const [i, s, d] of vor) this.P[i].wart = 0.1 + (vor.some((v) => v[1] === s && (v[2] < d || (v[2] === d && v[0] < i))) ? 0.35 : 0);
  }
  get alleDrin() { return this.P.every((p) => !p.an); }
  /** Treffpunkt am Platzrand bei der eigenen Tür */ kreisOrt() { return { x: this.s * (this.hx - 1.9), z: (random() < 0.5 ? -1 : 1) * z(2.2, 3.2), w: random() * 6 }; }
  /** Partie vorbei: zuerst der Mitspieler, dann über dem Netz jeder Gegner, danach raus */
  gruss(teams) {
    this.art = 'gruss'; const T = [0, 1].map((t) => this.P.filter((_, i) => teams[i] === t)), R = []; if (T[0].length > 1) R.push([[T[0][0], T[0][1]], [T[1][0], T[1][1]]]); if (T[0].length > 1) R.push([[T[0][0], T[1][0]], [T[0][1], T[1][1]]], [[T[0][0], T[1][1]], [T[0][1], T[1][0]]]); else R.push([[T[0][0], T[1][0]]]);
    this.gr = { R, i: -1, t: 0, L: [] }; for (const p of this.P) { p.an = true; p.mit = null; p.lass(); p.vor = 0; p.wart = 0; p.sitzt = false; }
  }
  grussSchritt(dt, klang) {
    const g = this.gr; if (g.i < 0 || g.L.every((e) => e.t > 0.74)) {
      if (++g.i >= g.R.length) { for (const p of this.P) { p.gruesst = false; p.zB = p.schl = null; p.rueck = false; } this.raus(0.9, this.kreisOrt()); return; }
      g.t = 0; g.L = g.R[g.i].map(([p, q], n) => { const netz = p.z * q.z < 0 || g.i > 0 || this.P.length < 3; let mx, mz, ux = 0, uz = 1; if (netz) { const mitte = g.R[g.i].length > 1 ? (n ? -1 : 1) : 0; mx = mitte ? (abs(p.x) + abs(q.x) > 0.5 && g.i > 1 ? -mitte : mitte) * min(1.1, this.hx * 0.3) : clamp((p.x + q.x) / 2, -1.5, 1.5); mz = 0; if (p.z < 0) [p, q] = [q, p]; uz = -1; } else { mx = clamp((p.x + q.x) / 2, -this.hx + 1.2, this.hx - 1.2); mz = (p.z + q.z) / 2; mz = (mz < 0 ? -1 : 1) * clamp(abs(mz), 1.6, 8); const l = hypot(q.x - p.x, q.z - p.z) || 1; ux = (q.x - p.x) / l; uz = (q.z - p.z) / l; }
        const ab = netz ? 0.56 : 0.50; for (const [a, s] of [[p, -1], [q, 1]]) { a.zB = a.schl = null; a.gruesst = false; a.geh([[mx + ux * ab * s, mz + uz * ab * s]], z(1.5, 2.1)); a.gr = atan2(-ux * s, -uz * s); } return { p, q, mx, mz, ux, uz, netz, t: -1, seit: 0, art: aus(netz ? ['tief', 'faust', 'tief', 'schlaeger', 'spitzen'] : ['high', 'tief', 'high', 'faust', 'schlaeger']) }; });
    }
    for (const e of g.L) { e.seit += dt; const { p, q } = e; for (const a of [p, q]) if (a.istDa) a.dreh = a.gr; if (e.t < 0) { const nah = (a) => { const w = a.weg[0]; return a.weg.length < 2 && (!w || hypot(w[0] - a.x, w[1] - a.z) < 0.16 + a.v * 0.30); }; for (const a of [p, q]) if (nah(a) && a.v < 0.9) a.dreh = a.gr; /* die Hand geht schon auf den letzten Schritten hinaus */ if ((nah(p) && nah(q) && abs(wk(p.rot, p.gr)) < 0.75 && abs(wk(q.rot, q.gr)) < 0.75) || e.seit > 6) { e.t = 0; p.gruesst = q.gruesst = true; } continue; } const t0 = e.t; e.t += dt; if (t0 < 0.36 && e.t >= 0.36) klang?.({ high: 'klatsch', tief: 'klatsch', faust: 'faust', schlaeger: 'rahmen', spitzen: 'rahmen' }[e.art], e.mx, e.mz); grussZiele(e, e.t); if (e.t > 0.9) p.gruesst = q.gruesst = false; }
  }
  /** Was als Nächstes? Jeder nach Laune, nie zwei Mal dasselbe */
  weiter(p) {
    const P = this.P, H = this.hx, s = this.s; if (p.sitzt && p.act.sitz > 0.9) { // im Sitzen
      const nb = P.find((q) => q !== p && q.sitzt && q.act.sitz > 0.8 && abs(q.z - p.z) < 1.6); p.vor = random() < 0.4 ? z(0.4, 1) : z(0, 0.25); p.nr++; if (p.nr > 4 && random() < 0.35) { p.sitzt = false; p.nr = 0; p.ruhe = 0.4; return; }
      const w = random(); p.blick = null; if (nb && w < 0.38) { const d = z(5, 11); p.tu('red', d); p.laut = 1; p.blick = nb; nb.blick = p; if (!nb.tat) { nb.tu(random() < 0.4 ? 'red' : 'trink', d * 0.8); nb.laut = 0.25; nb.ruhe = max(nb.ruhe, d * 0.8); } p.ruhe = d; } else if (w < 0.58) { p.tu('trink', aus([4.2, 8.4])); p.ruhe = p.tatD + z(0.5, 2); } else if (w < 0.72) { p.tu('tipp', z(6, 14)); p.vor = 0.5; p.ruhe = p.tatD + 0.8; } else if (w < 0.84) { p.tu('tuch', z(2.6, 4.5)); p.ruhe = p.tatD + 1; } else { p.blick = { x: 0, y: 1, z: z(-7, 7) }; p.ruhe = z(3, 7); } return;
    }
    const w = random(), n = p.nr++; p.blick = null; if (n === 0 || w < 0.30) { this.zumStuhl(p); if (n === 0 && random() < 0.55) { p.sitzt = random() < 0.6; } p.ruhe = 0.3; p.nach = n === 0 ? aus(['trink', 'tuch', 'trink']) : null; return; }
    const q = aus(P.filter((x) => x !== p && this.frei(x) && !x.sitzt && x.art !== 'weg')); if (q && w < 0.54) { const mx = s * (H + z(2.2, 3.4)), mz = z(-3.2, 3.2), d = z(8, 18); p.mit = q; q.mit = p; p.geh(this.weg(p, mx, mz - 0.52), 1.3); q.geh(this.weg(q, mx + z(-0.2, 0.2), mz + 0.52), 1.3); p.redT = q.redT = d; p.ruhe = q.ruhe = d + 8; p.dranT = 0; return; }
    if (w < 0.70) { /* aufwärmen, dehnen, Schläger drehen */ const [n_, u, v_] = aus(WARM), d = z(u, v_); p.geh(this.weg(p, s * (H + z(2.2, 3.6)), z(-3.4, 3.4)), z(1.1, 1.7)); p.geste(n_, d, { s: random() < 0.5 ? 1 : -1 }, z(2.4, 3.6)); p.ruhe = d + z(0.4, 1.5); return; }
    if (w < 0.79) { p.geh(this.weg(p, s * (H + z(2.4, 3.3)), z(-6, 6)), z(1.0, 1.5)); p.dreh_ = s * PI / 2 + z(-0.4, 0.4); p.blick = { x: s * (H + 14), y: 1, z: z(-5, 5) }; p.nach = random() < 0.4 ? 'trink' : null; p.ruhe = z(6, 14); return; }
    if (w < 0.88) { p.geh(this.weg(p, s * (H + z(2.2, 3.4)), z(-5.5, 5.5)), z(0.8, 1.1)); p.nach = 'ohr'; p.ruhe = z(9, 18); p.streift = true; return; }
    p.nach = aus(['tipp', 'tuch', 'trink']); p.ruhe = z(5, 9);
  }
  /** ein Bild. klang(id, x, z) für Handschlag und Co. */
  schritt(dt, klang) {
    if (this.art === 'gruss') this.grussSchritt(dt, klang); if (this.hf) { /* zwischendurch abklatschen */ const e = this.hf; e.t += dt; if (e.t > 0.9 || this.art !== 'pause') { e.p.gruesst = e.q.gruesst = false; e.p.zB = e.q.zB = null; this.hf = null; } else grussZiele(e, e.t); }
    for (let i = 0; i < this.P.length; i++) {
      const p = this.P[i]; if (!p.an) continue; if (p.wart > 0) { p.wart -= dt; p.schritt(dt); continue; }
      if (this.art === 'pause' && this.kreis) this.kreisSchritt(p, i, dt);
      else if (this.art === 'pause') {
        if (p.mit) { const q = p.mit; if (p.istDa && q.istDa) { p.dreh = atan2(q.x - p.x, q.z - p.z); p.blick = q; p.redT -= dt; if (p.dranT != null) { p.dranT -= dt; if (p.dranT < 0) { const [a, b] = random() < 0.5 ? [p, q] : [q, p]; const d = z(2.2, 5); a.tu('red', d); a.laut = 1; if (b.tat === 'red') b.lass(); if (random() < 0.3) b.tu('trink', 4.2); p.dranT = d * z(0.8, 1.1); } } if (random() < dt * 0.10 && !p.react && !q.react) { /* zusammen lachen */ p.geste('mbLachen', z(1.2, 2.4), { v: random() < 0.4 ? 1 : 0 }); if (random() < 0.8) q.geste('mbLachen', z(1.0, 2.2), { v: random() < 0.4 ? 1 : 0 }, z(0.1, 0.4)); } if (p.redT < 0) { if (random() < 0.45 && !this.hf) { const l = hypot(q.x - p.x, q.z - p.z) || 1; this.hf = { p, q, t: 0, mx: (p.x + q.x) / 2, mz: (p.z + q.z) / 2, ux: (q.x - p.x) / l, uz: (q.z - p.z) / l, art: aus(['high', 'tief', 'faust']) }; p.gruesst = q.gruesst = true; } p.mit = q.mit = null; p.ruhe = z(0.3, 1.5); q.ruhe = z(1, 4); p.blick = q.blick = null; } } }
        else if (p.istDa) { if (p.nach && (!p.sitzt || p.act.sitz > 0.9)) { p.tu(p.nach, { trink: 4.2, tuch: z(3, 4.6), ohr: 60, tipp: z(6, 12) }[p.nach]); if (p.nach === 'ohr') { p.tatT = p.tatD = max(4, p.ruhe); p.laut = 1; } p.nach = null; } if (p.dreh_ != null) { p.dreh = p.dreh_; p.dreh_ = null; } if (p.streift && p.w.ohr > 0.9 && random() < dt * 0.35) p.geh([[clamp(p.x + z(-1.4, 1.4), this.s > 0 ? this.hx + 2 : -this.hx - 3.6, this.s > 0 ? this.hx + 3.6 : -this.hx - 2), clamp(p.z + z(-1.6, 1.6), -6, 6)]], 0.8); if ((p.ruhe -= dt) < 0) { p.streift = false; this.weiter(p); } } }
      else if (this.art === 'rein') { const [x, zz, rot] = this.ziel(i); if ((p.reinT = (p.reinT || 0) + dt) > 15) { /* niemand darf eine Partie aufhalten */ p.x = x; p.z = zz; p.weg = []; p.vx = p.vz = 0; p.netzS = 0; } if (p.weg.length === 1) { p.weg[0][0] = x; p.weg[0][1] = zz; } if (!p.weg.length || hypot(p.x - x, p.z - zz) < 0.12) { p.dreh = rot; if (hypot(p.x - x, p.z - zz) < 0.16 && p.v < 0.7) p.an = false; else if (!p.weg.length) p.geh([[x, zz]], p.tempo); } }
      /* steht eine Wand zwischen ihm und dem Ziel, ohne dass der Weg noch durch eine Tür führt: Weg neu suchen */ if (this.art !== 'geht' && this.art !== 'zieht' && p.weg.length && !p.weg.some((w) => w[2])) { const l = p.weg.at(-1), H = this.hx, drin = abs(p.x) < H - 0.2 && abs(p.z) < 9.8, raus = abs(p.x) > H + 0.2, zi = abs(l[0]) < H && abs(l[1]) < 10; const f = kaefig(H, p.x, p.z), fern = f.fremd && drinIn(f, p.x, p.z) && !drinIn(f, l[0], l[1]); if ((raus && zi) || (drin && !zi) || fern) p.weg = this.weg(p, l[0], l[1]); }
      p.act.laut = p.laut || 0; p.meide = this.mf ||= (q, x, y, v) => this.meide(q, x, y, v); p.schritt(dt);
    } if (this.art === 'pause' && this.kreis) this.redeSchritt(dt); this.koerper(dt);
  }
}
/** Hand- und Schlägerziele beim Abklatschen; t 0..1, Berührung bei 0.36 */
export function grussZiele(e, t) {
  const w = ss(0, 0.24, t) * (1 - ss(0.52, 0.80, t)), aush = 0.26 * (1 - ss(0.16, 0.36, t)) + 0.10 * ss(0.36, 0.61, t); for (const [a, s] of [[e.p, 1], [e.q, -1]]) { const ux = e.ux * s, uz = e.uz * s, h = 1; a.zB = a.schl = null; if (w < 0.004) continue;
    if (e.art === 'schlaeger' || e.art === 'spitzen') { const hi = e.art === 'schlaeger', y = hi ? 1.62 * h : max(1.02, e.netz ? 1.16 : 0), ab = 0.13 + aush; a.schl = { P: [e.mx - ux * ab, y, e.mz - uz * ab], A: hi ? [ux * 0.42, 0.90, uz * 0.42] : [ux * 0.95, 0.22, uz * 0.95], N: hi ? [ux, 0, uz] : [uz, 0, -ux], w }; }
    else { const y = e.art === 'high' ? 1.80 : e.art === 'tief' ? (e.netz ? 1.14 : 1.0) : 1.26, ab = 0.035 + aush; a.zB = { x: e.mx - ux * ab, y: y - (e.art === 'high' ? aush * 0.5 : 0), z: e.mz - uz * ab, w }; } }
}
