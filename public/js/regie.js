// Leben neben dem Spiel: reinkommen, rausgehen, hinsetzen, trinken, telefonieren, Handtuch, reden, zuschauen, abklatschen. Gilt für den eigenen Court und alle Nachbarn.
// Reine Darstellung in Courtkoordinaten: Regeln und Ball stehen in match.js
import { clamp, ss } from '../kern/js/kern.js';
const { sin, cos, PI, abs, hypot, max, min, random, atan2, exp } = Math; const z = (a, b) => a + random() * (b - a), aus = (l) => l[(random() * l.length) | 0]; const wk = (a, b) => { let d = (b - a) % (2 * PI); return d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d; };
export const TZ = 0.95; const HAND = ['trink', 'ohr', 'tipp', 'tuch', 'red'];
/** Stühle eines Courts: s = Seite (-1 links, 1 rechts), je Team zwei; Blick nach außen zum Nachbarcourt */
export const stuhl = (hx, s, team, i) => ({ x: s * (hx + 1.30), z: (team ? -1 : 1) * (4.1 + 1.15 * i), rot: s * PI / 2 });
export const rucksack = (hx, s, team, i) => ({ x: s * (hx + 1.05), z: (team ? -1 : 1) * (4.1 + 1.15 * i + 0.56), rot: s * PI / 2 });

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
  schritt(dt) {
    const a = this.act; this.seit += dt; let zx = 0, zz = 0; const auf = a.sitz > 0.35;
    if (this.weg.length && !auf) {
      const p = this.weg[0], dx = p[0] - this.x, dy = p[1] - this.z, d = hypot(dx, dy), letzt = this.weg.length === 1; if (d < (letzt ? 0.06 : 0.45)) { this.weg.shift(); if (!this.weg.length) this.fertig = true; }
      else { let rest = d; for (let i = 1; i < this.weg.length; i++) rest += hypot(this.weg[i][0] - this.weg[i - 1][0], this.weg[i][1] - this.weg[i - 1][1]); const v = min(this.tempo, max(0.35, rest * 2.2)), k = p[2] ? 1 : 1; zx = dx / d * v * k; zz = dy / d * v * k; }
    }
    const k = 1 - exp(-7 * dt); this.vx += (zx - this.vx) * k; this.vz += (zz - this.vz) * k; if (!this.weg.length && hypot(this.vx, this.vz) < 0.05) this.vx = this.vz = 0; this.x += this.vx * dt; this.z += this.vz * dt; this.v = hypot(this.vx, this.vz);
    const zr = this.rueck ? this.rot : this.v > 0.25 ? atan2(this.vx, this.vz) : this.dreh; if (zr != null) { const d = wk(this.rot, zr); this.rot += clamp(d * (1 - exp(-(this.v > 0.25 ? 9 : 4.5) * dt)), -6 * dt, 6 * dt); }
    // hinsetzen und aufstehen: erst umdrehen, dann runter
    const s = this.sitzt && !this.weg.length && abs(wk(this.rot, this.platz.rot)) < 0.35 ? 1 : 0; a.sitz = clamp(a.sitz + clamp(s - a.sitz, -dt / 0.75, dt / 0.95)); const e = ss(0, 1, a.sitz); this.ax = this.sitzt || a.sitz > 0 ? (this.platz.x - this.x) * e : 0; this.az = this.sitzt || a.sitz > 0 ? (this.platz.z - this.z) * e : 0;
    if (this.sitzt) this.dreh = this.platz.rot; a.geh += (clamp(this.v / 0.7) - a.geh) * (1 - exp(-6 * dt));
    // freie Hand
    if (this.tat && (this.tatT -= dt) < 0) this.tat = null; for (const n of HAND) { const w = this.w[n] = clamp(this.w[n] + (this.tat === n ? dt / 0.55 : -dt / 0.5)); a[n] = ss(0, 1, w); } const u = this.tatD - this.tatT; const schluck = this.tat === 'trink' ? ss(0.6, 1.1, u % 4.2) * (1 - ss(2.5, 3.1, u % 4.2)) * ss(0, 0.5, this.tatT) : 0; a.hoch += (schluck - a.hoch) * (1 - exp(-8 * dt));
    a.vor += ((this.vor || 0) - a.vor) * (1 - exp(-2.5 * dt)); a.gruss += ((this.gruesst ? 1 : 0) - a.gruss) * (1 - exp(-8 * dt));
  }
  get px() { return this.x + (this.ax || 0); } get pz() { return this.z + (this.az || 0); }
  get istDa() { return !this.weg.length && this.v < 0.3; }
}
/** Alle Leute eines Courts. o: {hx, s (Seite der Stühle), P (Personen), team(i), fremd: Mitte des Nachbarcourts als x} */
export class Truppe {
  constructor(hx, s) { this.hx = hx; this.s = s; this.P = []; this.art = null; this.gr = null; }
  /** Weg von a nach b, wenn nötig durch die Tür neben dem Netz und um die Stühle herum */
  weg(p, x, zz) {
    const H = this.hx, innen = (x_, z_) => abs(x_) < H && abs(z_) < 10, i0 = innen(p.x, p.z), i1 = innen(x, zz), W = []; const s = this.s, S = (i0 ? p.z : zz) < 0 ? -1 : 1;
    if (i0 && !i1) W.push([s * (H - 0.85), S * TZ], [s * (H + 0.75), S * TZ]); else if (!i0 && i1) { if (abs(p.x) < H + 1.7 && abs(p.z) > 3) W.push([s * (H + 2.1), p.z]); if (p.x * s < H) W.push([-s * (H + 1.2), 11.4 * (p.z < 0 ? -1 : 1)], [s * (H + 1.2), 11.4 * (p.z < 0 ? -1 : 1)]); W.push([s * (H + 0.95), S * TZ], [s * (H - 0.85), S * TZ]); } else if (i0 && i1 && p.z * zz < 0) { W.push([s * (H - 0.85), S * TZ], [s * (H + 0.8), S * TZ], [s * (H + 0.8), -S * TZ], [s * (H - 0.85), -S * TZ]); }
    if (!i1 && abs(x) < H + 1.8 && abs(zz) > 3) W.push([s * (H + 2.0), zz]); W.push([x, zz]); return W;
  }
  zumStuhl(p, tempo = z(1.15, 1.6)) { const c = p.platz, x = c.x + sin(c.rot) * 0.52; p.geh(this.weg(p, x, c.z), tempo); p.sitzt = true; }
  frei(q) { return q && !q.mit && q.istDa; }
  /** Alle raus zu den Rucksäcken, dort macht jeder etwas anderes */
  raus(versatz = 0.5) { this.art = 'pause'; this.gr = null; this.P.forEach((p, i) => { p.an = true; p.mit = null; p.gruesst = false; p.zB = p.schl = null; p.lass(); p.wart = i * versatz * random(); p.ruhe = 0; p.nr = 0; p.dreh = null; }); }
  /** Zurück auf den Platz: ziel(i) → [x, z, rot] */
  rein(ziel, tempo = 3.2) { this.art = 'rein'; this.ziel = ziel; this.gr = null; this.P.forEach((p, i) => { p.an = true; p.mit = null; p.gruesst = false; p.zB = p.schl = null; p.lass(); p.vor = 0; p.wart = i * 0.12; const [x, zz] = ziel(i); p.geh(this.weg(p, x, zz), tempo * z(0.94, 1.08)); }); }
  get alleDrin() { return this.P.every((p) => !p.an); }
  /** Partie vorbei: zuerst der Mitspieler, dann über dem Netz jeder Gegner, danach raus */
  gruss(teams) {
    this.art = 'gruss'; const T = [0, 1].map((t) => this.P.filter((_, i) => teams[i] === t)), R = []; if (T[0].length > 1) R.push([[T[0][0], T[0][1]], [T[1][0], T[1][1]]]); if (T[0].length > 1) R.push([[T[0][0], T[1][0]], [T[0][1], T[1][1]]], [[T[0][0], T[1][1]], [T[0][1], T[1][0]]]); else R.push([[T[0][0], T[1][0]]]);
    this.gr = { R, i: -1, t: 0, L: [] }; for (const p of this.P) { p.an = true; p.mit = null; p.lass(); p.vor = 0; p.wart = 0; p.sitzt = false; }
  }
  grussSchritt(dt, klang) {
    const g = this.gr; if (g.i < 0 || g.L.every((e) => e.t > 1.05)) {
      if (++g.i >= g.R.length) { for (const p of this.P) { p.gruesst = false; p.zB = p.schl = null; p.rueck = false; } this.raus(0.9); return; }
      g.t = 0; g.L = g.R[g.i].map(([p, q], n) => { const netz = p.z * q.z < 0 || g.i > 0 || this.P.length < 3; let mx, mz, ux = 0, uz = 1; if (netz) { const mitte = g.R[g.i].length > 1 ? (n ? -1 : 1) : 0; mx = mitte ? (abs(p.x) + abs(q.x) > 0.5 && g.i > 1 ? -mitte : mitte) * min(1.1, this.hx * 0.3) : clamp((p.x + q.x) / 2, -1.5, 1.5); mz = 0; if (p.z < 0) [p, q] = [q, p]; uz = -1; } else { mx = clamp((p.x + q.x) / 2, -this.hx + 1.2, this.hx - 1.2); mz = (p.z + q.z) / 2; mz = (mz < 0 ? -1 : 1) * clamp(abs(mz), 1.6, 8); const l = hypot(q.x - p.x, q.z - p.z) || 1; ux = (q.x - p.x) / l; uz = (q.z - p.z) / l; }
        const ab = netz ? 0.56 : 0.50; for (const [a, s] of [[p, -1], [q, 1]]) { a.zB = a.schl = null; a.gruesst = false; a.geh([[mx + ux * ab * s, mz + uz * ab * s]], z(1.5, 2.1)); a.gr = atan2(-ux * s, -uz * s); } return { p, q, mx, mz, ux, uz, netz, t: -1, seit: 0, art: aus(netz ? ['tief', 'faust', 'tief', 'schlaeger', 'spitzen'] : ['high', 'tief', 'high', 'faust', 'schlaeger']) }; });
    }
    for (const e of g.L) { e.seit += dt; const { p, q } = e; for (const a of [p, q]) if (a.istDa) a.dreh = a.gr; if (e.t < 0) { if ((p.istDa && q.istDa && abs(wk(p.rot, p.gr)) < 0.5 && abs(wk(q.rot, q.gr)) < 0.5) || e.seit > 6) { e.t = 0; p.gruesst = q.gruesst = true; } continue; } const t0 = e.t; e.t += dt; if (t0 < 0.36 && e.t >= 0.36) klang?.({ high: 'klatsch', tief: 'klatsch', faust: 'faust', schlaeger: 'rahmen', spitzen: 'rahmen' }[e.art], e.mx, e.mz); grussZiele(e, e.t); if (e.t > 0.9) p.gruesst = q.gruesst = false; }
  }
  /** Was als Nächstes? Jeder nach Laune, nie zwei Mal dasselbe */
  weiter(p) {
    const P = this.P, H = this.hx, s = this.s; if (p.sitzt && p.act.sitz > 0.9) { // im Sitzen
      const nb = P.find((q) => q !== p && q.sitzt && q.act.sitz > 0.8 && abs(q.z - p.z) < 1.6); p.vor = random() < 0.4 ? z(0.4, 1) : z(0, 0.25); p.nr++; if (p.nr > 4 && random() < 0.35) { p.sitzt = false; p.nr = 0; p.ruhe = 0.4; return; }
      const w = random(); p.blick = null; if (nb && w < 0.38) { const d = z(5, 11); p.tu('red', d); p.laut = 1; p.blick = nb; nb.blick = p; if (!nb.tat) { nb.tu(random() < 0.4 ? 'red' : 'trink', d * 0.8); nb.laut = 0.25; nb.ruhe = max(nb.ruhe, d * 0.8); } p.ruhe = d; } else if (w < 0.58) { p.tu('trink', aus([4.2, 8.4])); p.ruhe = p.tatD + z(0.5, 2); } else if (w < 0.72) { p.tu('tipp', z(6, 14)); p.vor = 0.5; p.ruhe = p.tatD + 0.8; } else if (w < 0.84) { p.tu('tuch', z(2.6, 4.5)); p.ruhe = p.tatD + 1; } else { p.blick = { x: s * (H + 14), y: 1, z: z(-7, 7) }; p.ruhe = z(3, 7); } return;
    }
    const w = random(), n = p.nr++; p.blick = null; if (n === 0 || w < 0.30) { this.zumStuhl(p); if (n === 0 && random() < 0.55) { p.sitzt = random() < 0.6; } p.ruhe = 0.3; p.nach = n === 0 ? aus(['trink', 'tuch', 'trink']) : null; return; }
    const q = aus(P.filter((x) => x !== p && this.frei(x) && !x.sitzt && x.art !== 'weg')); if (q && w < 0.62) { const mx = s * (H + z(2.2, 3.4)), mz = z(-3.2, 3.2), d = z(8, 18); p.mit = q; q.mit = p; p.geh(this.weg(p, mx, mz - 0.52), 1.3); q.geh(this.weg(q, mx + z(-0.2, 0.2), mz + 0.52), 1.3); p.redT = q.redT = d; p.ruhe = q.ruhe = d + 8; p.dranT = 0; return; }
    if (w < 0.76) { p.geh(this.weg(p, s * (H + z(3.2, 4.6)), z(-6, 6)), z(1.0, 1.5)); p.dreh_ = s * PI / 2 + z(-0.4, 0.4); p.blick = { x: s * (H + 14), y: 1, z: z(-5, 5) }; p.nach = random() < 0.4 ? 'trink' : null; p.ruhe = z(6, 14); return; }
    if (w < 0.88) { p.geh(this.weg(p, s * (H + z(2.4, 4.4)), z(-5.5, 5.5)), z(0.8, 1.1)); p.nach = 'ohr'; p.ruhe = z(9, 18); p.streift = true; return; }
    p.nach = aus(['tipp', 'tuch', 'trink']); p.ruhe = z(5, 9);
  }
  /** ein Bild. klang(id, x, z) für Handschlag und Co. */
  schritt(dt, klang) {
    if (this.art === 'gruss') this.grussSchritt(dt, klang);
    for (let i = 0; i < this.P.length; i++) {
      const p = this.P[i]; if (!p.an) continue; if (p.wart > 0) { p.wart -= dt; p.schritt(dt); continue; }
      if (this.art === 'pause') {
        if (p.mit) { const q = p.mit; if (p.istDa && q.istDa) { p.dreh = atan2(q.x - p.x, q.z - p.z); p.blick = q; p.redT -= dt; if (p.dranT != null) { p.dranT -= dt; if (p.dranT < 0) { const [a, b] = random() < 0.5 ? [p, q] : [q, p]; const d = z(2.2, 5); a.tu('red', d); a.laut = 1; if (b.tat === 'red') b.lass(); if (random() < 0.3) b.tu('trink', 4.2); p.dranT = d * z(0.8, 1.1); } } if (p.redT < 0) { p.mit = q.mit = null; p.ruhe = z(0.3, 1.5); q.ruhe = z(1, 4); p.blick = q.blick = null; } } }
        else if (p.istDa) { if (p.nach && (!p.sitzt || p.act.sitz > 0.9)) { p.tu(p.nach, { trink: 4.2, tuch: z(3, 4.6), ohr: 60, tipp: z(6, 12) }[p.nach]); if (p.nach === 'ohr') { p.tatT = p.tatD = max(4, p.ruhe); p.laut = 1; } p.nach = null; } if (p.dreh_ != null) { p.dreh = p.dreh_; p.dreh_ = null; } if (p.streift && p.w.ohr > 0.9 && random() < dt * 0.35) p.geh([[clamp(p.x + z(-1.4, 1.4), this.s > 0 ? this.hx + 2 : -this.hx - 5, this.s > 0 ? this.hx + 5 : -this.hx - 2), clamp(p.z + z(-1.6, 1.6), -6, 6)]], 0.8); if ((p.ruhe -= dt) < 0) { p.streift = false; this.weiter(p); } } }
      else if (this.art === 'rein') { const [x, zz, rot] = this.ziel(i); if (p.weg.length === 1) { p.weg[0][0] = x; p.weg[0][1] = zz; } if (!p.weg.length || hypot(p.x - x, p.z - zz) < 0.12) { p.dreh = rot; if (hypot(p.x - x, p.z - zz) < 0.16 && p.v < 0.7) p.an = false; else if (!p.weg.length) p.geh([[x, zz]], p.tempo); } }
      p.act.laut = p.laut || 0; p.schritt(dt);
    }
  }
}
/** Hand- und Schlägerziele beim Abklatschen; t 0..1, Berührung bei 0.36 */
export function grussZiele(e, t) {
  const w = ss(0, 0.24, t) * (1 - ss(0.52, 0.80, t)), aush = 0.26 * (1 - ss(0.16, 0.36, t)) + 0.10 * ss(0.36, 0.61, t); for (const [a, s] of [[e.p, 1], [e.q, -1]]) { const ux = e.ux * s, uz = e.uz * s, h = 1; a.zB = a.schl = null; if (w < 0.004) continue;
    if (e.art === 'schlaeger' || e.art === 'spitzen') { const hi = e.art === 'schlaeger', y = hi ? 1.62 * h : max(1.02, e.netz ? 1.16 : 0), ab = 0.13 + aush; a.schl = { P: [e.mx - ux * ab, y, e.mz - uz * ab], A: hi ? [ux * 0.42, 0.90, uz * 0.42] : [ux * 0.95, 0.22, uz * 0.95], N: hi ? [ux, 0, uz] : [uz, 0, -ux], w }; }
    else { const y = e.art === 'high' ? 1.80 : e.art === 'tief' ? (e.netz ? 1.14 : 1.0) : 1.26, ab = 0.035 + aush; a.zB = { x: e.mx - ux * ab, y: y - (e.art === 'high' ? aush * 0.5 : 0), z: e.mz - uz * ab, w }; } }
}
