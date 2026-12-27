// Rückblick: merkt sich die schönsten Ballwechsel der letzten Partie und spielt sie am Startbild auf dem eigenen Court wieder ab.
// Aufgezeichnet werden nur Wege, Ball und Schläge (keine Bilder), etwa 30 KB je Partie, nur auf diesem Gerät.
import { pruefeSturz } from './sturzwahl.js'; import { SD } from './match.js';
const { round, min, max, hypot, PI } = Math, r2 = (v) => round(v * 100) / 100, r3 = (v) => round(v * 1000) / 1000;
const SCHR = 3, KEY = (e) => 'paddleparty.rueck.' + (e ? 'einzel' : 'doppel'), MEHR = 4, LANG = 60 * 26;
const zu64 = (a) => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096)); return btoa(s); }, aus64 = (t) => { const s = atob(t), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return new Int16Array(b.buffer); };
const wink = (a, b) => { const d = (b - a) % (2 * PI); return d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d; };
export class Aufnahme {
  constructor(A, einzel) { this.einzel = einzel; this.A = A; this.L = []; this.c = null; this.leute = A.map((a) => ({ id: String(a.id ?? ''), look: a.look, outfit: a.kluft, li: a.li ? 1 : 0, team: a.team })); }
  ereignis(art, d) {
    if (art === 'bereit') { this.c = { P: [], B: [], E: [], n: 0, sl: 0, aus: -1, los: 0 }; return; } const c = this.c; if (!c) return; const i = d?.a ? this.A.indexOf(d.a) : -1;
    if (art === 'aushol' && d.s) { const s = d.s; if (s.art === 'aufschlag' && !c.sl) c.los = max(0, c.n - 45); c.E.push([c.n, 'a', i, { art: s.art, seit: s.seit, k: s.k, v: s.n - this.m.n, x: r2(s.x * SD), y: r2(s.y), z: r2(s.z * SD), dir: s.dir ? s.dir.map((v) => r2(v * SD)) : 0, slice: s.slice ? 1 : 0, wand: s.wand || 0 }]); }
    else if (art === 'schlag') { c.sl++; const b = this.m.ball; c.E.push([c.n, 's', i, r2(d.p || 0), r2(b.vx * SD), r2(b.vz * SD)]); } else if (art === 'sturz' || art === 'stolper') c.E.push([c.n, art, i, d.w || 0, r2((d.nx || 0) * SD), r2((d.nz || 0) * SD)]); else if (art === 'punkt') { c.aus = c.n; c.E.push([c.n, 'p', d.team]); } else if (art === 'fehler' || art === 'let') this.c = null;
  }
  schritt(m) {
    this.m = m; const c = this.c; if (!c) return; if (c.n % SCHR === 0) for (const a of this.A) c.P.push(round(a.x * SD * 1000), round(a.z * SD * 1000), round(wink(0, a.rot + (SD < 0 ? PI : 0)) * 10000) /* immer so, als spielte Team 0 vorne: sonst liefen sie bei der Wiedergabe durchs Netz */); const b = m.ball; if (c.n % 2 === 0) c.B.push(b.tot ? 0 : round(min(30, max(-30, b.x)) * SD * 1000), b.tot ? -1 : round(min(30, b.y) * 1000), b.tot ? 0 : round(min(30, max(-30, b.z)) * SD * 1000)); c.n++;
    if (c.n > LANG) { this.c = null; return; } if (c.aus >= 0 && c.n - c.aus > 100) { this.c = null; if (c.sl >= 2) { c.wert = c.sl + Math.random() * 0.5; this.L.push(c); if (this.L.length > MEHR) this.L.splice(this.L.reduce((k, q, i, L) => (q.wert < L[k].wert ? i : k), 0), 1); } }
  }
  /** Partie vorbei oder verlassen */
  ende() { const L = this.L; this.c = null; if (!L.length) return; const N = this.A.length; const daten = { v: 1, t: Date.now(), leute: this.leute, L: L.map((c) => { const p0 = Math.floor(c.los / SCHR), s0 = p0 * SCHR, b0 = Math.floor(s0 / 2); return { n: c.n - s0, h: s0 % 2, P: zu64(new Int16Array(c.P.slice(p0 * N * 3))), B: zu64(new Int16Array(c.B.slice(b0 * 3))), E: c.E.filter((e) => e[0] >= s0).map((e) => [e[0] - s0, ...e.slice(1)]) }; }) }; try { localStorage.setItem(KEY(this.einzel), JSON.stringify(daten)); } catch { /* kein Platz: dann eben nicht */ } merk[this.einzel ? 1 : 0] = undefined; }
}
const merk = [undefined, undefined];
/** gespeicherte Ballwechsel oder null */
export function hole(einzel) {
  const k = einzel ? 1 : 0; if (merk[k] !== undefined) return merk[k]; merk[k] = null; try { const d = JSON.parse(localStorage.getItem(KEY(einzel))), N = einzel ? 2 : 4; if (d?.v === 1 && d.leute?.length === N && d.L?.length) { const L = d.L.map((q) => ({ n: q.n | 0, h: q.h | 0, P: aus64(q.P), B: aus64(q.B), E: q.E })).filter((q) => q.n > 60 && q.P.length >= N * 6 && q.B.length >= 6); if (L.length) merk[k] = { key: String(d.t), leute: d.leute, L }; } } catch { /* unlesbar: dann ohne */ } return merk[k];
}
/** Wiedergabe: verhält sich für die Darstellung wie ein Match (n, ball, zu) */
export class Wiedergabe {
  constructor(d, A, melde) { this.d = d; this.A = A; this.N = A.length; this.melde = melde; this.ball = { x: 0, y: 1, z: 0, vx: 0, vz: 0, tot: true }; this.n = 0; this.zu = 'ballwechsel'; this.i = 0; this.gehT = 0; this.von = null; this.beginne(0); }
  ort(q, a, t) { const N = this.N, m = q.P.length / (N * 3) - 1, f = min(m, max(0, t / SCHR)), i = min(m - 1, Math.floor(f)), u = f - i, o = (i * N + a) * 3, p = o + N * 3; const P = q.P, r0 = P[o + 2] / 1e4; return [P[o] / 1e3 + (P[p] - P[o]) / 1e3 * u, P[o + 1] / 1e3 + (P[p + 1] - P[o + 1]) / 1e3 * u, r0 + wink(r0, P[p + 2] / 1e4) * u]; }
  beginne(i) { this.i = i; this.q = this.d.L[i]; this.t = 0; this.e = 0; this.ball.tot = true; this.zu = 'aufschlag'; }
  /** Startplätze des nächsten Ballwechsels */ start(a) { return this.ort(this.q, a, 0); }
  schritt(dt) {
    const q = this.q, b = this.ball; if (this.gehT > 0) { // zwischen zwei Ballwechseln geht jeder an seinen Platz
      this.gehT -= dt; const u = 1 - max(0, this.gehT) / this.gehD, e = u * u * (3 - 2 * u); this.A.forEach((a, i) => { const [x, z, r] = this.start(i), v = this.von[i], x1 = v[0] + (x - v[0]) * e, z1 = v[1] + (z - v[1]) * e; a.vx = (x1 - a.x) / dt; a.vz = (z1 - a.z) / dt; const l = hypot(a.vx, a.vz), zr = l > 0.5 && u < 0.8 ? Math.atan2(a.vx, a.vz) : r; a.rot += wink(a.rot, zr) * min(1, 5 * dt); a.x = x1; a.z = z1; }); this.zu = 'punkt'; this.n += dt * 60; return; }
    const t0 = this.t; this.t += dt * 60; this.n += dt * 60; this.A.forEach((a, i) => { const [x, z, r] = this.ort(q, i, this.t); if (dt > 0) { const k = min(1, 14 * dt); a.vx += ((x - a.x) / dt - a.vx) * k; a.vz += ((z - a.z) / dt - a.vz) * k; } a.x = x; a.z = z; a.rot = r; });
    { const m = q.B.length / 3 - 1, f = min(m, max(0, (this.t - q.h) / 2)), i = min(m - 1, Math.floor(f)), u = f - i, o = i * 3, B = q.B; b.tot = B[o + 1] < 0 || B[o + 4] < 0; if (!b.tot) { b.x = (B[o] + (B[o + 3] - B[o]) * u) / 1e3; b.y = (B[o + 1] + (B[o + 4] - B[o + 1]) * u) / 1e3; b.z = (B[o + 2] + (B[o + 5] - B[o + 2]) * u) / 1e3; b.vx = (B[o + 3] - B[o]) / 1e3 * 30; b.vz = (B[o + 5] - B[o + 2]) / 1e3 * 30; } }
    while (this.e < q.E.length && q.E[this.e][0] <= this.t) { const e = q.E[this.e++], a = this.A[e[2]]; if (e[1] === 'a') { this.zu = 'ballwechsel'; this.melde('aushol', { a, s: { ...e[3], n: this.n - (this.t - e[0]) + e[3].v, dir: e[3].dir || undefined } }); } else if (e[1] === 's') { b.vx = e[4]; b.vz = e[5]; this.melde('schlag', { a, p: e[3] }); } else if (e[1] === 'p') { this.zu = 'punkt'; this.melde('punkt', { team: e[2] }); } else this.melde(e[1], { a, w: pruefeSturz(e[3]) || undefined, nx: e[4], nz: e[5] }); }
    if (this.t >= q.n - 1) { this.von = this.A.map((a) => [a.x, a.z]); this.beginne((this.i + 1) % this.d.L.length); const weit = max(...this.von.map((v, i) => { const s = this.start(i); return hypot(s[0] - v[0], s[1] - v[1]); })); this.gehD = this.gehT = max(1.2, weit / 1.7); this.melde('aufbau', {}); }
  }
}
