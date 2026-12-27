// KI: vier echte Positionen, Abstimmung im Team, Schlagwahl. Füllt dieselbe Eingabe wie ein Mensch (a.e).
import { DT, HX } from './physik.js'; import { weg, seite as S } from './match.js';
const { abs, min, max, hypot, sign, random } = Math; const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
/** Grundstellung eines Akteurs, solange er den Ball nicht nimmt */
export function stellung(m, a, out) {
  const s = S(a.team), p = m.T[a.team].find((q) => q !== a), b = m.ball; let tk = m.taktik[a.team]; if (p) { if (!p.ki) { a.xs = abs(p.x) > 0.5 ? -sign(p.x) : a.xs; tk = p.z * s < 5 ? 'vorne' : tk === 'vorne' && p.z * s < 6.4 ? 'vorne' : 'hinten'; } else if (m.live && p.x * a.xs > 0.9 && p.schlag) a.xs = -a.xs; else if (p.xs === a.xs && p.i > a.i) p.xs = -a.xs; }
  const auf = m.aufschlagLaeuft && a.team !== m.schlagTeam && a !== m.nimmt; const mitte = p ? 2.25 * a.xs : 0; out.x = clamp(mitte + clamp(b.x, -HX, HX) * (p ? 0.24 : 0.35), 1.1 - HX, HX - 1.1); out.z = s * (tk === 'vorne' ? 2.9 + (b.y > 3.2 && m.schlagTeam !== a.team ? 1.2 : 0) : auf ? 6.4 : p ? 7.9 : 7.2); return out;
}
const Z = { x: 0, z: 0 };
export function denke(m, a) {
  const e = a.e, k = a.kd; e.x = e.y = 0; e.lauf = 0; for (const q of ['a', 'b', 'x', 'y', 'w']) { e.drueck[q] = e.los[q] = false; } const s = S(a.team), n = m.n;
  if (m.zu === 'aufschlag' && a === m.auf) { if (k.los == null) { k.los = 1.3 + random() * 2.1; } if (!k.kn && m.t > k.los) { k.kn = n; { const r_ = random(); k.btn = r_ < 0.07 ? 'b' : r_ < 0.38 ? 'x' : 'a'; } k.lang = clamp(lerp(0.2, 0.55, a.st) + (random() - 0.5) * 0.35, 0.1, 0.62); const aus = random(); k.ziel = { x: m.boxX * m.q * (aus < 0.45 ? 3.9 : aus < 0.75 ? 1.1 : 2.6), z: 5.1 + random() * 0.7 }; e.drueck[k.btn] = true; e.halt[k.btn] = true; } if (k.kn && (n - k.kn) * DT > k.lang) e.halt[k.btn] = false; return; }
  if (!m.live) { for (const q of ['a', 'b', 'x', 'y', 'w']) e.halt[q] = false; return; }
  const kommt = m.schlagTeam !== a.team;
  if (kommt && n >= a.reiz && m.laeufer[a.team] === a && a.treff) { // mein Ball
    const t = a.treff; if (k.lead == null) { k.lead = clamp(lerp(0.4, 0.8, a.st) + (random() - 0.5) * 0.4, 0.14, 0.85); k.zu = random() < lerp(0.10, 0.012, a.st) ? 0.3 : 0; const perf = random() < lerp(0.10, 0.62, a.st); k.frueh = perf ? random() * 0.13 : 0.18 + random() * 0.2; }
    if (!a.schlag) { const wp = weg(a, t.sx, t.sz, s), dx = wp.x - a.x, dz = wp.z - a.z, d = hypot(dx, dz), v = m.tempo(a), rest = max(0.05, (t.n - n) * DT), ganz = wp.l; if (t.raus || a.innen === false) { e.x = dx / (d || 1); e.y = dz / (d || 1); e.lauf = 1; } else if (d > 0.05) { const w = clamp(ganz / rest / v * 1.35 + 0.15, 0, 1) * min(1, d / 0.2); e.x = dx / d * w; e.y = dz / d * w; } if (d / rest > v * 0.9 && a.st > 0.35) e.lauf = 1; }
    const bis = (t.n - n) * DT; if (!k.btn && bis < k.lead - k.zu) { waehle(m, a, t, k); k.n = t.n; e.drueck[k.btn] = true; e.halt[k.btn] = true; k.kn = n; }
    if (k.btn && a.schlag && (a.schlag.n - n) * DT < k.frueh && (n - k.kn) > 4) e.halt[k.btn] = false; if (k.btn && !a.schlag && n - k.kn > 60) { e.halt[k.btn] = false; k.btn = null; k.lead = 0.4; } return;
  }
  if (k.btn && !a.schlag) { e.halt[k.btn] = false; k.btn = null; }
  if (!a.schlag) { stellung(m, a, Z); const wp = weg(a, Z.x, Z.z, s), dx = wp.x - a.x, dz = wp.z - a.z, d = hypot(dx, dz); if (d > 0.18) { const w = clamp(d / 1.1, 0.25, kommt ? 0.9 : 0.85); e.x = dx / d * w; e.y = dz / d * w; } }
}
function waehle(m, a, t, k) {
  const s = S(a.team), G = m.T[1 - a.team], vorne = G.filter((q) => abs(q.z) < 5).length, z = abs(t.z), y = t.y, r = random(), druck = t.ueber > 0.05 || t.art === 'tief' || t.art === 'hecht' || t.vb > 15; let btn = 'a';
  if (y > 1.78) btn = z < 7.6 && r < lerp(0.6, 0.9, a.st) ? "y" : r < 0.85 ? 'x' : 'a';
  else if (t.art === 'volley') btn = r < 0.62 ? 'a' : r < 0.9 ? 'x' : z < 3.5 && !vorne ? 'y' : 'a';
  else if (vorne) btn = r < (druck ? 0.6 : 0.26) ? 'b' : r < 0.78 ? 'a' : 'x';
  else btn = druck ? (r < 0.4 ? 'b' : r < 0.7 ? 'x' : 'a') : r < 0.60 ? 'a' : r < 0.82 ? 'x' : z < 6 && r < 0.92 ? 'y' : 'b';
  if (z > 7.4 && y < 1.4 && t.bo && r > 0.3 && r < 0.3 + 0.10 * a.st && m.treff(a, { wand: true, von: 4 })) btn = 'w'; // selten: übers eigene Glas
  // Richtung: dorthin, wo niemand steht – je besser, desto genauer
  let bx = 0, bk = -9; const stark = lerp(0.25, 1, a.st); for (let i = 0; i < 7; i++) { const x = (-3.6 + i * 1.2) * (m.einzel ? 0.55 : 1); let d = 9; for (const g of G) d = min(d, abs(g.x + g.vx * 0.25 - x)); const w = d * stark * 1.3 + random() * 2 - abs(x) * 0.10; if (w > bk) { bk = w; bx = x; } } let zz = null; if (btn === 'a' && vorne && t.art !== 'volley') zz = 4.6 + random() * 2.6; else if (t.art === 'volley' && btn === 'a') { zz = random() < lerp(0.3, 0.6, a.st) ? 3.2 + random() * 1.6 : 6.6 + random() * 1.8; if (zz < 5) bx = (bx < 0 ? -1 : 1) * (3.1 + random() * 0.8) * m.q; } else if (btn === 'a') zz = 6.4 + random() * 1.9; else if (btn === 'x') zz = 6.6 + random() * 1.8; else if (btn === 'b' || btn === 'w') zz = 7.6 + random() * lerp(0.6, 1.3, a.st); else if (y > 1.7) zz = random() < 0.5 ? 4.2 + random() * 1.4 : 6.8 + random() * 1.4; else zz = 1.9 + random() * 0.7;
  if (btn === 'y' && y <= 1.7) { btn = 'x'; k.stopp = true; } k.btn = btn; k.ziel = { x: bx, z: zz };
}
